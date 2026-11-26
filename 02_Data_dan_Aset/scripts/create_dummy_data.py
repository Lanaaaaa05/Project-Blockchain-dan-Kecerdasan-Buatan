#!/usr/bin/env python3
"""
scripts/create_dummy_data.py — Membuat data dummy kecil HANYA untuk menguji script build_manifest.py.
TANDAI JELAS: Data dummy ini bukan data riil KonservaBorneo dan jangan masuk manifest asli.
"""

import os
from pathlib import Path
from PIL import Image, ImageDraw

CLASSES = ["ulin", "anggrek_hitam", "kantong_semar"]
BASE_DIR = Path("02_Data_dan_Aset/dummy_test/raw")

# Konfigurasi sesi dummy: tiap kelas memiliki 4 sesi, tiap sesi 5 gambar (total 20 gambar per kelas = 60 gambar)
SESSIONS = ["sesi01", "sesi02", "sesi03", "sesi04"]
IMAGES_PER_SESSION = 5


def generate_dummy_dataset():
    print(f"Menghasilkan data dummy di: {BASE_DIR}")
    total_created = 0

    for cls_idx, cls in enumerate(CLASSES):
        cls_dir = BASE_DIR / cls
        cls_dir.mkdir(parents=True, exist_ok=True)

        for s_idx, session in enumerate(SESSIONS):
            for img_num in range(1, IMAGES_PER_SESSION + 1):
                fname = f"{session}_sample_{img_num:02d}.jpg"
                fpath = cls_dir / fname

                # Buat gambar sintetis sederhana 224x224 dengan warna berbeda per kelas
                img = Image.new("RGB", (224, 224), color=(30 + cls_idx * 70, 80 + s_idx * 30, 40 + img_num * 30))
                draw = ImageDraw.Draw(img)
                draw.text((20, 20), f"DUMMY {cls.upper()}", fill=(255, 255, 255))
                draw.text((20, 50), f"Session: {session}", fill=(255, 255, 255))
                draw.text((20, 80), f"Sample: {img_num}", fill=(255, 255, 255))

                img.save(fpath, "JPEG", quality=85)
                total_created += 1

    print(f"Selesai! Dibuat {total_created} gambar dummy sintetis pada {len(CLASSES)} kelas.")


if __name__ == "__main__":
    generate_dummy_dataset()
