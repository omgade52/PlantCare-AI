import io
import json
import sys
import unittest
from pathlib import Path

from PIL import Image

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app import create_app


class PlantCareApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.app = create_app()
        cls.app.config["TESTING"] = True
        cls.client = cls.app.test_client()

    def test_health_endpoint(self):
        resp = self.client.get("/api/v1/health")
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertEqual(data["status"], "ok")
        self.assertEqual(data["model"]["num_classes"], 38)
        self.assertEqual(data["knowledge_records"], 38)

    def test_all_38_classes_have_knowledge_records(self):
        mapping_path = BACKEND_DIR.parent / "Model_Artifacts" / "class_mapping.json"
        with open(mapping_path, "r", encoding="utf-8") as f:
            class_mapping = json.load(f)

        resp = self.client.get("/api/v1/diseases")
        self.assertEqual(resp.status_code, 200)
        diseases = resp.get_json()["diseases"]
        knowledge_ids = {d["id"] for d in diseases}
        self.assertEqual(set(class_mapping.keys()), knowledge_ids)

    def test_get_single_disease(self):
        resp = self.client.get("/api/v1/diseases/Tomato___Early_blight")
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertEqual(data["disease"]["plant"], "Tomato")
        self.assertFalse(data["disease"]["is_healthy"])

        missing = self.client.get("/api/v1/diseases/NonExistent___Class")
        self.assertEqual(missing.status_code, 404)

    def test_predict_valid_image(self):
        buf = io.BytesIO()
        Image.new("RGB", (256, 256), color=(60, 140, 60)).save(buf, format="JPEG")
        buf.seek(0)

        resp = self.client.post(
            "/api/v1/predict",
            data={"image": (buf, "leaf.jpg")},
            content_type="multipart/form-data",
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertIn(data["status"], ("success", "uncertain"))
        self.assertIn("prediction", data)
        self.assertEqual(len(data["top_predictions"]), 3)
        self.assertIn("gradcam_image", data)
        self.assertTrue(
            data["gradcam_image"].startswith(("data:image/jpeg;base64,", "data:image/png;base64,"))
        )
        self.assertIn("uncertainty_reason", data)
        self.assertIn("confidence_margin", data["meta"])
        self.assertIn("normalized_entropy", data["meta"])
        self.assertIn("explanation", data)
        self.assertIn("disclaimer", data)

    def test_farming_pdf_chatbot_and_session_isolation(self):
        status_resp = self.client.get("/api/v1/chat/farming/status", headers={"X-Session-ID": "user-a"})
        self.assertEqual(status_resp.status_code, 200)
        status_data = status_resp.get_json()
        self.assertTrue(status_data["loaded"])
        self.assertGreaterEqual(status_data["page_count"], 4)

        chat_resp = self.client.post(
            "/api/v1/chat/farming",
            headers={"X-Session-ID": "user-a"},
            json={"question": "How should I water crops to prevent fungal diseases?"},
        )
        self.assertEqual(chat_resp.status_code, 200)
        chat_data = chat_resp.get_json()
        self.assertIn("answer", chat_data)
        self.assertGreater(len(chat_data["citations"]), 0)

        # Verify default session still points to farming_guide.pdf
        default_status = self.client.get("/api/v1/chat/farming/status").get_json()
        self.assertEqual(default_status["pdf_name"], "farming_guide.pdf")

    def test_prediction_chatbot(self):
        resp = self.client.post(
            "/api/v1/chat/prediction",
            json={
                "question": "How do I prevent this from spreading?",
                "prediction_context": {
                    "class_id": "Tomato___Early_blight",
                    "plant": "Tomato",
                    "disease": "Early Blight",
                    "is_healthy": False,
                    "confidence": 0.94,
                    "is_uncertain": False,
                },
            },
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertIn("answer", data)
        ans_lower = data["answer"].lower()
        self.assertTrue("tomato" in ans_lower or "early blight" in ans_lower)

    def test_malformed_chat_payloads_never_500(self):
        r1 = self.client.post(
            "/api/v1/chat/farming",
            json={"question": "What about monsoon?", "history": [123, None]},
        )
        self.assertIn(r1.status_code, (200, 400))

        r2 = self.client.post(
            "/api/v1/chat/prediction",
            json={
                "question": "How to treat?",
                "history": "bad",
                "prediction_context": {"class_id": "Tomato___Early_blight", "confidence": "not_a_float"},
            },
        )
        self.assertEqual(r2.status_code, 400)

        r3 = self.client.post("/api/v1/chat/farming", json=["not", "a", "dict"])
        self.assertEqual(r3.status_code, 400)

    def test_predict_uncertain_for_blank_and_non_leaf_images(self):
        # Blank/low-detail image -> blurry_or_low_detail
        blank_buf = io.BytesIO()
        Image.new("RGB", (256, 256), color=(200, 200, 200)).save(blank_buf, format="JPEG")
        blank_buf.seek(0)
        resp_blank = self.client.post(
            "/api/v1/predict",
            data={"image": (blank_buf, "blank.jpg")},
            content_type="multipart/form-data",
        )
        self.assertEqual(resp_blank.status_code, 200)
        data_blank = resp_blank.get_json()
        self.assertTrue(data_blank["is_uncertain"])
        self.assertEqual(data_blank["uncertainty_reason"], "blurry_or_low_detail")

        # High-contrast non-foliage blue checkerboard -> non_leaf_likely
        non_leaf = Image.new("RGB", (128, 128), color=(20, 40, 220))
        pixels = non_leaf.load()
        for y in range(128):
            for x in range(128):
                if (x // 16 + y // 16) % 2 == 0:
                    pixels[x, y] = (230, 240, 255)
        nl_buf = io.BytesIO()
        non_leaf.save(nl_buf, format="JPEG")
        nl_buf.seek(0)
        resp_nl = self.client.post(
            "/api/v1/predict",
            data={"image": (nl_buf, "sky.jpg")},
            content_type="multipart/form-data",
        )
        self.assertEqual(resp_nl.status_code, 200)
        data_nl = resp_nl.get_json()
        self.assertTrue(data_nl["is_uncertain"])
        self.assertEqual(data_nl["uncertainty_reason"], "non_leaf_likely")

    def test_predict_rejects_invalid_extension(self):
        resp = self.client.post(
            "/api/v1/predict",
            data={"image": (io.BytesIO(b"not an image"), "notes.txt")},
            content_type="multipart/form-data",
        )
        self.assertEqual(resp.status_code, 400)
        self.assertEqual(resp.get_json()["status"], "error")

    def test_predict_rejects_corrupt_image(self):
        resp = self.client.post(
            "/api/v1/predict",
            data={"image": (io.BytesIO(b"corrupt-bytes"), "leaf.jpg")},
            content_type="multipart/form-data",
        )
        self.assertEqual(resp.status_code, 400)
        self.assertEqual(resp.get_json()["status"], "error")

    def test_predict_missing_file(self):
        resp = self.client.post("/api/v1/predict")
        self.assertEqual(resp.status_code, 400)


if __name__ == "__main__":
    unittest.main()
