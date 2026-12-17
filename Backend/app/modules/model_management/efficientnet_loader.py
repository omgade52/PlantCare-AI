import base64
import io
import json
from pathlib import Path
from typing import Any, Dict, List, Optional

import numpy as np
from PIL import Image, ImageOps
import torch
import torch.nn as nn
from torchvision import models

from .base import BaseDiseaseClassifier, ClassPrediction


class EfficientNetB0Classifier(BaseDiseaseClassifier):
    """PyTorch EfficientNetB0 classifier loaded from a trained checkpoint."""

    def __init__(self, model_path: Path, class_mapping_path: Path):
        self.model_path = model_path
        self.class_mapping_path = class_mapping_path
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.model: nn.Module | None = None
        self.idx_to_class: Dict[int, str] = {}
        self._meta: Dict[str, Any] = {}
        self.last_normalized_entropy: float = 0.0

    def load(self) -> None:
        if not self.model_path.exists():
            raise FileNotFoundError(f"Model artifact not found at: {self.model_path}")
        if not self.class_mapping_path.exists():
            raise FileNotFoundError(f"Class mapping not found at: {self.class_mapping_path}")

        with open(self.class_mapping_path, "r", encoding="utf-8") as f:
            class_to_idx: Dict[str, int] = json.load(f)
        self.idx_to_class = {int(idx): name for name, idx in class_to_idx.items()}
        num_classes = len(self.idx_to_class)

        checkpoint = torch.load(self.model_path, map_location=self.device, weights_only=False)

        model = models.efficientnet_b0(weights=None)
        in_features = model.classifier[1].in_features
        model.classifier[1] = nn.Linear(in_features, num_classes)

        state_dict = checkpoint["model_state_dict"] if isinstance(checkpoint, dict) and "model_state_dict" in checkpoint else checkpoint
        model.load_state_dict(state_dict)
        model.to(self.device)
        model.eval()
        self.model = model

        self._meta = {
            "model_name": checkpoint.get("model_name", "EfficientNetB0") if isinstance(checkpoint, dict) else "EfficientNetB0",
            "num_classes": num_classes,
            "input_size": checkpoint.get("input_size", 224) if isinstance(checkpoint, dict) else 224,
            "device": str(self.device),
            "test_accuracy": checkpoint.get("test_accuracy") if isinstance(checkpoint, dict) else None,
            "best_validation_accuracy": checkpoint.get("best_validation_accuracy") if isinstance(checkpoint, dict) else None,
        }

    def predict(self, input_tensor: torch.Tensor, top_k: int = 3) -> List[ClassPrediction]:
        if self.model is None:
            raise RuntimeError("Model is not loaded. Call load() before predict().")

        k = max(1, min(top_k, len(self.idx_to_class)))
        with torch.no_grad():
            logits = self.model(input_tensor.to(self.device))
            probabilities = torch.softmax(logits, dim=1)
            self.last_normalized_entropy = self._normalized_entropy(probabilities)
            top_probs, top_indices = torch.topk(probabilities, k=k, dim=1)

        results: List[ClassPrediction] = []
        for prob, idx in zip(top_probs[0].tolist(), top_indices[0].tolist()):
            results.append(
                ClassPrediction(
                    class_id=self.idx_to_class[int(idx)],
                    confidence=round(float(prob), 6),
                )
            )
        return results

    def predict_with_gradcam(
        self,
        input_tensor: torch.Tensor,
        original_image_bytes: Optional[bytes] = None,
        original_rgb_image: Optional[Image.Image] = None,
        top_k: int = 3,
    ) -> tuple[List[ClassPrediction], Optional[str]]:
        """Run inference and generate a base64 JPEG Grad-CAM attention overlay."""
        if self.model is None:
            raise RuntimeError("Model is not loaded. Call load() before predict().")

        activations: List[torch.Tensor] = []
        gradients: List[torch.Tensor] = []

        target_layer = self.model.features[-1]
        fwd_hook = target_layer.register_forward_hook(lambda _m, _inp, out: activations.append(out.detach()))
        bwd_hook = target_layer.register_full_backward_hook(
            lambda _m, _gin, gout: gradients.append(gout[0].detach())
        )

        try:
            tensor = input_tensor.to(self.device).requires_grad_(True)
            self.model.zero_grad()
            logits = self.model(tensor)
            probabilities = torch.softmax(logits, dim=1)

            self.last_normalized_entropy = self._normalized_entropy(probabilities)
            k = max(1, min(top_k, len(self.idx_to_class)))
            top_probs, top_indices = torch.topk(probabilities, k=k, dim=1)

            top_idx = int(top_indices[0][0].item())
            logits[0, top_idx].backward()

            results: List[ClassPrediction] = []
            for prob, idx in zip(top_probs[0].tolist(), top_indices[0].tolist()):
                results.append(
                    ClassPrediction(
                        class_id=self.idx_to_class[int(idx)],
                        confidence=round(float(prob), 6),
                    )
                )

            gradcam_uri = None
            if (original_rgb_image is not None or original_image_bytes) and activations and gradients:
                act = activations[0][0]  # (C, H, W)
                grad = gradients[0][0]   # (C, H, W)
                weights = grad.mean(dim=(1, 2), keepdim=True)
                cam = torch.relu((weights * act).sum(dim=0))
                cam_np = cam.cpu().numpy()
                if cam_np.max() > 0:
                    cam_np = (cam_np - cam_np.min()) / (cam_np.max() - cam_np.min() + 1e-8)
                gradcam_uri = self._render_heatmap_overlay(
                    cam_np,
                    image_bytes=original_image_bytes,
                    rgb_image=original_rgb_image,
                )

            return results, gradcam_uri
        finally:
            fwd_hook.remove()
            bwd_hook.remove()

    @staticmethod
    def _normalized_entropy(probabilities: torch.Tensor) -> float:
        """Return Shannon entropy normalized to [0, 1] across all classes."""
        num_classes = probabilities.shape[1]
        if num_classes <= 1:
            return 0.0
        probs = probabilities.clamp(min=1e-12)
        entropy = -(probs * torch.log(probs)).sum(dim=1).item()
        max_entropy = float(np.log(num_classes))
        return round(float(entropy / max_entropy), 6)

    @staticmethod
    def _render_heatmap_overlay(
        cam_np: np.ndarray,
        image_bytes: Optional[bytes] = None,
        rgb_image: Optional[Image.Image] = None,
    ) -> str:
        if rgb_image is not None:
            base = rgb_image
        else:
            with Image.open(io.BytesIO(image_bytes)) as img:
                base = ImageOps.exif_transpose(img).convert("RGB")

        w, h = base.size
        max_dim = 420
        if max(w, h) > max_dim:
            scale = max_dim / max(w, h)
            base = base.resize((int(w * scale), int(h * scale)), Image.Resampling.BILINEAR)
            w, h = base.size

        cam_img = Image.fromarray(np.uint8(cam_np * 255)).resize((w, h), Image.Resampling.BILINEAR)
        heat = np.asarray(cam_img, dtype=np.float32) / 255.0

        # Smooth warm colormap (amber -> orange -> red) with transparent low-activation background
        r = np.clip(heat * 1.6, 0.0, 1.0)
        g = np.clip(1.2 - heat * 1.1, 0.0, 1.0) * np.clip(heat * 2.0, 0.0, 1.0)
        b = np.zeros_like(heat)
        heatmap_rgb = np.stack([r, g, b], axis=-1) * 255.0

        # Only highlight regions where normalized attention exceeds 0.25
        alpha = (np.clip((heat - 0.25) / 0.75, 0.0, 1.0) * 0.58)[..., None]
        base_np = np.asarray(base, dtype=np.float32)
        blended = np.clip((1.0 - alpha) * base_np + alpha * heatmap_rgb, 0, 255).astype(np.uint8)
        out_buf = io.BytesIO()
        Image.fromarray(blended).save(out_buf, format="JPEG", quality=88)
        b64 = base64.b64encode(out_buf.getvalue()).decode("ascii")
        return f"data:image/jpeg;base64,{b64}"

    def metadata(self) -> Dict[str, Any]:
        return dict(self._meta)
