"""
verify_model.py — Memuat checkpoint MobileNetV2 dan melakukan inferensi pada 1 gambar baru.
Dapat dijalankan secara mandiri via CLI maupun diimpor sebagai servis backend FastAPI.
"""

import argparse
import json
import os
import sys
import time
from pathlib import Path
from PIL import Image
import torch
import torch.nn.functional as F
from torchvision import transforms

# Konfigurasi praproses konsisten ImageNet
IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]
DEFAULT_THRESHOLD = 0.60


class FloraClassifier:
    """Kelas inferensi mandiri untuk model MobileNetV2 KonservaBorneo."""

    def __init__(self, checkpoint_path=None, class_names_path=None, version_path=None, device=None):
        backend_dir = Path(__file__).resolve().parent
        self.checkpoint_path = checkpoint_path or (backend_dir / "models" / "best_model.pt")
        self.class_names_path = class_names_path or (backend_dir / "models" / "class_names.json")
        self.version_path = version_path or (backend_dir / "models" / "model_version.json")

        self.device = device or torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.model = None
        self.class_names = []
        self.model_version = "v1.0.0-mobilenetv2"

        self.transform = transforms.Compose([
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD)
        ])

        self.load_model()

    def load_model(self):
        """Memuat checkpoint bobot model dan nama kelas."""
        if not os.path.exists(self.checkpoint_path):
            raise FileNotFoundError(f"Checkpoint model tidak ditemukan: {self.checkpoint_path}")

        # Muat daftar kelas
        if os.path.exists(self.class_names_path):
            with open(self.class_names_path, "r", encoding="utf-8") as f:
                self.class_names = json.load(f)
        else:
            self.class_names = ["ulin", "anggrek_hitam", "kantong_semar"]

        # Muat versi model jika ada
        if os.path.exists(self.version_path):
            with open(self.version_path, "r", encoding="utf-8") as f:
                ver_info = json.load(f)
                self.model_version = ver_info.get("model_version", self.model_version)

        # Muat checkpoint PyTorch
        checkpoint = torch.load(self.checkpoint_path, map_location=self.device)
        from torchvision.models import mobilenet_v2
        import torch.nn as nn

        model = mobilenet_v2(weights=None)
        in_features = model.classifier[1].in_features
        model.classifier = nn.Sequential(
            nn.Dropout(p=0.2),
            nn.Linear(in_features, len(self.class_names))
        )

        state_dict = checkpoint["state_dict"] if "state_dict" in checkpoint else checkpoint
        model.load_state_dict(state_dict)
        model.to(self.device)
        model.eval()
        self.model = model

    def predict(self, image_input, confidence_threshold=DEFAULT_THRESHOLD):
        """
        Melakukan inferensi pada gambar (berupa path file string atau objek PIL Image).
        Mengembalikan:
        - label: Nama kelas prediksi atau 'tidak yakin / di luar kelas'
        - confidence: Nilai probabilitas tertinggi (0.0 s/d 1.0)
        - top3: Daftar 3 probabilitas tertinggi [{label, prob}]
        - is_uncertain: Boolean apakah confidence berada di bawah ambang batas
        - inference_ms: Waktu inferensi dalam milidetik
        - model_version: Versi model yang digunakan
        """
        if isinstance(image_input, (str, Path)):
            if not os.path.exists(image_input):
                raise FileNotFoundError(f"File gambar tidak ditemukan: {image_input}")
            img = Image.open(image_input).convert("RGB")
        elif isinstance(image_input, Image.Image):
            img = image_input.convert("RGB")
        else:
            raise ValueError("Input harus berupa path berkas atau objek PIL Image.")

        t0 = time.perf_counter()
        img_tensor = self.transform(img).unsqueeze(0).to(self.device)

        with torch.no_grad():
            outputs = self.model(img_tensor)
            probs = F.softmax(outputs, dim=1).squeeze(0)

        t1 = time.perf_counter()
        inference_ms = round((t1 - t0) * 1000.0, 2)

        # Ambil top-K
        top_k = min(3, len(self.class_names))
        top_probs, top_indices = torch.topk(probs, top_k)

        top3 = []
        for p, idx in zip(top_probs, top_indices):
            top3.append({
                "label": self.class_names[idx.item()],
                "confidence": round(float(p.item()), 4)
            })

        best_label = top3[0]["label"]
        best_conf = top3[0]["confidence"]
        is_uncertain = best_conf < confidence_threshold

        final_label = best_label if not is_uncertain else "tidak yakin / di luar kelas"

        return {
            "predicted_label": final_label,
            "raw_predicted_label": best_label,
            "confidence": best_conf,
            "is_uncertain": is_uncertain,
            "top3": top3,
            "inference_ms": inference_ms,
            "model_version": self.model_version
        }


def main():
    parser = argparse.ArgumentParser(description="Verifikasi Inferensi 1 Gambar Baru")
    parser.add_argument("--image", type=str, required=True, help="Path ke gambar yang akan diuji.")
    parser.add_argument("--threshold", type=float, default=DEFAULT_THRESHOLD, help="Ambang batas confidence (default: 0.60).")
    args = parser.parse_args()

    classifier = FloraClassifier()
    res = classifier.predict(args.image, confidence_threshold=args.threshold)

    print("=" * 60)
    print("  HASIL INFERENSI GAMBAR (KonservaBorneo)")
    print("=" * 60)
    print(f"File Gambar       : {args.image}")
    print(f"Hasil Klasifikasi : {res['predicted_label']}")
    print(f"Tingkat Keyakinan : {res['confidence']*100:.2f}%")
    print(f"Status Ambang     : {'⚠️ PERINGATAN: Di Bawah Ambang' if res['is_uncertain'] else '✅ Yakin'}")
    print(f"Waktu Inferensi   : {res['inference_ms']} ms")
    print(f"Versi Model       : {res['model_version']}")
    print("-" * 60)
    print("Top Probabilitas:")
    for rank, item in enumerate(res["top3"], 1):
        print(f"  {rank}. {item['label']:<18}: {item['confidence']*100:.2f}%")
    print("=" * 60)


if __name__ == "__main__":
    main()
