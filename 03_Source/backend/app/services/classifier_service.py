"""
services/classifier_service.py — Service pembungkus model CNN MobileNetV2 untuk inferensi FastAPI.
"""

import io
from pathlib import Path
from PIL import Image
import sys

backend_dir = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(backend_dir))
from verify_model import FloraClassifier


class ClassifierService:
    def __init__(self):
        self.classifier = None
        self.load_error = None
        self.init_classifier()

    def init_classifier(self):
        """Inisialisasi classifier jika checkpoint tersedia."""
        try:
            self.classifier = FloraClassifier()
            self.load_error = None
        except Exception as e:
            self.classifier = None
            self.load_error = str(e)

    def is_loaded(self):
        """Memeriksa apakah model CNN siap melayani inferensi."""
        return self.classifier is not None and self.classifier.model is not None

    def classify_image_bytes(self, image_bytes: bytes, confidence_threshold: float = 0.60):
        """
        Validasi berkas gambar dan jalankan inferensi.
        Memicu ValueError jika berkas gambar rusak / tidak dapat dibaca.
        """
        if not self.is_loaded():
            self.init_classifier()
            if not self.is_loaded():
                raise RuntimeError(f"Model CNN belum siap: {self.load_error}")

        try:
            img = Image.open(io.BytesIO(image_bytes))
            # Verifikasi bahwa gambar benar-benar bisa di-decode
            img.verify()
        except Exception as e:
            raise ValueError(f"Berkas gambar rusak atau format tidak didukung: {e}")

        # Buka kembali setelah verify() karena verify() memajukan pointer stream
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        return self.classifier.predict(img, confidence_threshold=confidence_threshold)


# Singleton instance
classifier_service = ClassifierService()
