from collections import defaultdict, deque
import time

from flask import Blueprint, current_app, jsonify, request

from ...modules.image_processing.processor import ImageValidationError


api_v1 = Blueprint("api_v1", __name__, url_prefix="/api/v1")

_RATE_BUCKETS: dict[str, deque[float]] = defaultdict(deque)


def _check_rate_limit() -> tuple[bool, int]:
    """Simple sliding-window per-IP rate limiter for heavy inference/LLM endpoints."""
    if current_app.config.get("TESTING"):
        return True, 0
    limit = int(current_app.config.get("RATE_LIMIT_PER_MINUTE", 30))
    if limit <= 0:
        return True, 0

    now = time.monotonic()
    client_ip = request.headers.get("X-Forwarded-For", request.remote_addr or "local").split(",")[0].strip()
    bucket = _RATE_BUCKETS[client_ip]
    cutoff = now - 60.0
    while bucket and bucket[0] < cutoff:
        bucket.popleft()
    if len(_RATE_BUCKETS) > 1000:
        stale_ips = [ip for ip, b in _RATE_BUCKETS.items() if not b or b[-1] < cutoff]
        for ip in stale_ips:
            _RATE_BUCKETS.pop(ip, None)
    if len(bucket) >= limit:
        retry_after = max(1, int(60 - (now - bucket[0])))
        return False, retry_after
    bucket.append(now)
    return True, 0


def _session_id() -> str:
    return (request.headers.get("X-Session-ID") or "default").strip()[:64] or "default"


@api_v1.route("/health", methods=["GET"])
def health_check():
    classifier = current_app.extensions["classifier"]
    knowledge_repo = current_app.extensions["knowledge_repo"]
    return (
        jsonify(
            {
                "status": "ok",
                "service": "PlantCare AI API",
                "version": "v1",
                "model": classifier.metadata(),
                "knowledge_records": knowledge_repo.count(),
            }
        ),
        200,
    )


@api_v1.route("/predict", methods=["POST"])
def predict_leaf_disease():
    allowed, retry_after = _check_rate_limit()
    if not allowed:
        return (
            jsonify({"status": "error", "error": f"Rate limit exceeded. Try again in {retry_after}s."}),
            429,
        )

    if "image" not in request.files:
        return (
            jsonify(
                {
                    "status": "error",
                    "error": "No image file provided. Send multipart/form-data with field name 'image'.",
                }
            ),
            400,
        )

    uploaded_file = request.files["image"]
    if not uploaded_file or not uploaded_file.filename:
        return jsonify({"status": "error", "error": "No image file selected."}), 400

    image_bytes = uploaded_file.read()
    prediction_service = current_app.extensions["prediction_service"]

    try:
        result = prediction_service.predict_image(image_bytes, filename=uploaded_file.filename)
        return jsonify(result), 200
    except ImageValidationError as exc:
        return jsonify({"status": "error", "error": exc.message}), exc.status_code


@api_v1.route("/diseases", methods=["GET"])
def list_diseases():
    knowledge_repo = current_app.extensions["knowledge_repo"]
    plant = request.args.get("plant")
    healthy_param = request.args.get("healthy")

    is_healthy = None
    if healthy_param is not None:
        val = healthy_param.strip().lower()
        if val in ("true", "1", "yes"):
            is_healthy = True
        elif val in ("false", "0", "no"):
            is_healthy = False
        else:
            return jsonify({"status": "error", "error": "Invalid 'healthy' query parameter."}), 400

    records = knowledge_repo.list_all(plant=plant, is_healthy=is_healthy)
    return jsonify({"status": "success", "count": len(records), "diseases": records}), 200


@api_v1.route("/diseases/<path:disease_id>", methods=["GET"])
def get_disease(disease_id: str):
    knowledge_repo = current_app.extensions["knowledge_repo"]
    record = knowledge_repo.get_by_class_id(disease_id)
    if record is None:
        return jsonify({"status": "error", "error": f"Disease record '{disease_id}' not found."}), 404
    return jsonify({"status": "success", "disease": record}), 200


@api_v1.route("/chat/farming/status", methods=["GET"])
def farming_chat_status():
    chatbot = current_app.extensions["farming_chatbot"]
    return jsonify({"status": "success", **chatbot.status(session_id=_session_id())}), 200


@api_v1.route("/chat/farming/upload-pdf", methods=["POST"])
def upload_farming_pdf():
    allowed, retry_after = _check_rate_limit()
    if not allowed:
        return (
            jsonify({"status": "error", "error": f"Rate limit exceeded. Try again in {retry_after}s."}),
            429,
        )

    if "pdf" not in request.files:
        return jsonify({"status": "error", "error": "No PDF file provided. Use field name 'pdf'."}), 400
    pdf_file = request.files["pdf"]
    if not pdf_file or not pdf_file.filename or not pdf_file.filename.lower().endswith(".pdf"):
        return jsonify({"status": "error", "error": "Please upload a valid .pdf file."}), 400

    chatbot = current_app.extensions["farming_chatbot"]
    try:
        info = chatbot.load_pdf_bytes(
            pdf_file.read(),
            filename=pdf_file.filename,
            session_id=_session_id(),
        )
        return jsonify({"status": "success", **info}), 200
    except ValueError as exc:
        return jsonify({"status": "error", "error": str(exc)}), 400
    except Exception:
        return jsonify({"status": "error", "error": "Failed to parse the uploaded PDF file."}), 400


@api_v1.route("/chat/farming", methods=["POST"])
def ask_farming_chatbot():
    allowed, retry_after = _check_rate_limit()
    if not allowed:
        return (
            jsonify({"status": "error", "error": f"Rate limit exceeded. Try again in {retry_after}s."}),
            429,
        )

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        data = {}
    question = data.get("question", "")
    history = data.get("history", [])
    chatbot = current_app.extensions["farming_chatbot"]
    try:
        reply = chatbot.ask(question, history=history, session_id=_session_id())
        return jsonify({"status": "success", **reply}), 200
    except ValueError as exc:
        return jsonify({"status": "error", "error": str(exc)}), 400


@api_v1.route("/chat/prediction", methods=["POST"])
def ask_prediction_chatbot():
    allowed, retry_after = _check_rate_limit()
    if not allowed:
        return (
            jsonify({"status": "error", "error": f"Rate limit exceeded. Try again in {retry_after}s."}),
            429,
        )

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        data = {}
    question = data.get("question", "")
    prediction_context = data.get("prediction_context")
    if prediction_context is None:
        prediction_context = {}
    history = data.get("history", [])
    chatbot = current_app.extensions["prediction_chatbot"]
    try:
        reply = chatbot.ask(question, prediction_context=prediction_context, history=history)
        return jsonify({"status": "success", **reply}), 200
    except ValueError as exc:
        return jsonify({"status": "error", "error": str(exc)}), 400
