"""
routers/classify.py — Endpoint POST /api/classify untuk klasifikasi foto flora Kalimantan.
"""

from fastapi import APIRouter, File, HTTPException, UploadFile, status
from app.services.classifier_service import classifier_service

router = APIRouter()

ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


@router.post("/classify")
async def classify_flora(file: UploadFile = File(...)):
    """
    Mengunggah berkas foto flora, melakukan validasi tipe/ukuran,
    menjalankan inferensi CNN MobileNetV2, dan mengembalikan hasil klasifikasi.
    """
    # 1. Validasi MIME Type
    if file.content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Tipe file tidak didukung: {file.content_type}. Gunakan format JPEG, PNG, atau WebP."
        )

    # 2. Baca isi berkas dan validasi ukuran
    try:
        contents = await file.read()
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Gagal membaca file yang diunggah: {e}"
        )

    if len(contents) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Berkas gambar kosong (0 bytes)."
        )

    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Ukuran berkas melebihi batas maksimum 10 MB (ukuran: {len(contents)/(1024*1024):.2f} MB)."
        )

    # 3. Jalankan inferensi CNN
    try:
        result = classifier_service.classify_image_bytes(contents)
    except ValueError as ve:
        # Berkas rusak / decoding gagal
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Berkas gambar rusak atau tidak dapat didekode: {ve}"
        )
    except RuntimeError as re:
        # Model belum siap / checkpoint hilang
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Layanan inferensi AI sedang tidak tersedia: {re}"
        )

    return {
        "label": result["predicted_label"],
        "raw_label": result["raw_predicted_label"],
        "confidence": result["confidence"],
        "top3": result["top3"],
        "is_uncertain": result["is_uncertain"],
        "model_version": result["model_version"],
        "inference_ms": result["inference_ms"]
    }
