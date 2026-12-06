from flask import Flask, jsonify
from flask_cors import CORS
from werkzeug.exceptions import RequestEntityTooLarge

from .api.v1.routes import api_v1
from .config import Config
from .modules.chatbots.pdf_rag_chatbot import FarmingPdfChatbot
from .modules.chatbots.prediction_chatbot import PredictionChatbot
from .modules.disease_knowledge.json_store import JsonDiseaseKnowledgeStore
from .modules.image_processing.processor import ImageProcessor
from .modules.model_management.efficientnet_loader import EfficientNetB0Classifier
from .modules.prediction.service import PredictionService
from .modules.recommendations.explainer import GroundedExplainer
from .modules.recommendations.llm_client import LLMClient


def create_app(config_class: type[Config] = Config) -> Flask:
    """Application factory for the PlantCare AI modular monolith."""
    app = Flask(__name__)
    app.config.from_object(config_class)

    CORS(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}})

    image_processor = ImageProcessor(
        preprocessing_config_path=app.config["PREPROCESSING_PATH"],
        allowed_extensions=app.config["ALLOWED_EXTENSIONS"],
    )

    classifier = EfficientNetB0Classifier(
        model_path=app.config["MODEL_PATH"],
        class_mapping_path=app.config["CLASS_MAPPING_PATH"],
    )
    classifier.load()

    knowledge_repo = JsonDiseaseKnowledgeStore(app.config["DISEASE_KNOWLEDGE_PATH"])

    llm_client = LLMClient(
        provider=app.config["LLM_PROVIDER"],
        api_key=app.config["LLM_API_KEY"],
        model=app.config["LLM_MODEL"],
    )

    explainer = GroundedExplainer(llm_client=llm_client)

    farming_chatbot = FarmingPdfChatbot(
        llm_client=llm_client,
        default_pdf_path=app.config["FARMING_PDF_PATH"],
    )
    prediction_chatbot = PredictionChatbot(
        knowledge_repo=knowledge_repo,
        llm_client=llm_client,
    )

    prediction_service = PredictionService(
        image_processor=image_processor,
        classifier=classifier,
        knowledge_repo=knowledge_repo,
        explainer=explainer,
        uncertain_threshold=app.config["UNCERTAIN_THRESHOLD"],
        high_confidence_threshold=app.config["HIGH_CONFIDENCE_THRESHOLD"],
        min_confidence_margin=app.config["MIN_CONFIDENCE_MARGIN"],
        max_normalized_entropy=app.config["MAX_NORMALIZED_ENTROPY"],
        min_foliage_ratio=app.config["MIN_FOLIAGE_RATIO"],
        min_detail_std=app.config["MIN_DETAIL_STD"],
    )

    app.extensions["classifier"] = classifier
    app.extensions["knowledge_repo"] = knowledge_repo
    app.extensions["prediction_service"] = prediction_service
    app.extensions["farming_chatbot"] = farming_chatbot
    app.extensions["prediction_chatbot"] = prediction_chatbot

    app.register_blueprint(api_v1)

    @app.errorhandler(RequestEntityTooLarge)
    def handle_file_too_large(_err):
        max_mb = app.config["MAX_CONTENT_LENGTH"] // (1024 * 1024)
        return (
            jsonify(
                {
                    "status": "error",
                    "error": f"Uploaded file exceeds the {max_mb} MB size limit.",
                }
            ),
            413,
        )

    @app.errorhandler(500)
    def handle_internal_error(_err):
        return (
            jsonify({"status": "error", "error": "An unexpected server error occurred."}),
            500,
        )

    return app
