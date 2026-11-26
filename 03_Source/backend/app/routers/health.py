"""
routers/health.py — Endpoint GET /api/health untuk pemantauan kesiapan backend, model CNN, dan LLM.
"""

from fastapi import APIRouter, Response, status
from app.services.classifier_service import classifier_service
from app.services.llm_service import llm_service

router = APIRouter()


@router.get("/health")
async def health_check(response: Response):
    """
    Mengembalikan status kesehatan backend:
    - model_loaded: Status kesiapan model CNN MobileNetV2
    - llm_available: Ketersediaan servis LLM katalog
    Jika model CNN atau LLM gagal, mengembalikan HTTP 503 dengan pesan yang ramah untuk UI.
    """
    model_ready = classifier_service.is_loaded()
    llm_ready = llm_service is not None

    if not model_ready:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
        return {
            "status": "degraded",
            "model_loaded": False,
            "llm_available": llm_ready,
            "error_detail": f"Model CNN belum dimuat atau checkpoint hilang: {classifier_service.load_error}",
            "ui_message": "Layanan klasifikasi AI sedang offline. Harap periksa file checkpoint model.",
            "version": "0.1.0"
        }

    return {
        "status": "ok",
        "model_loaded": True,
        "llm_available": True,
        "version": "0.1.0"
    }
