"""
training/robustness_test.py — Uji ketahanan sederhana model AI:
1. Gambar dengan variasi latar / gangguan (noise, blur, over/under exposure)
2. Objek di luar kelas (Out-of-Distribution / OOD) seperti canvas kosong atau noise sintetis
3. Verifikasi apakah model berhasil menandai 'tidak yakin / di luar kelas' pada data anomali
"""

import json
import os
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

# Tambahkan path root backend agar bisa mengimpor verify_model
backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))
from verify_model import FloraClassifier


def generate_perturbed_images(base_img_path, output_dir):
    """Membuat variasi gambar uji ketahanan."""
    os.makedirs(output_dir, exist_ok=True)
    results = []

    with Image.open(base_img_path) as img:
        img = img.convert("RGB")

        # 1. Underexposure (gelap ekstrem)
        dark = ImageEnhance.Brightness(img).enhance(0.3)
        dark_path = os.path.join(output_dir, "robust_dark.jpg")
        dark.save(dark_path)
        results.append(("Underexposure (Gelap)", dark_path))

        # 2. Overexposure (terang ekstrem)
        bright = ImageEnhance.Brightness(img).enhance(2.2)
        bright_path = os.path.join(output_dir, "robust_bright.jpg")
        bright.save(bright_path)
        results.append(("Overexposure (Terang)", bright_path))

        # 3. Blur kuat (mengaburkan fokus latar)
        blurred = img.filter(ImageFilter.GaussianBlur(radius=5))
        blur_path = os.path.join(output_dir, "robust_blur.jpg")
        blurred.save(blur_path)
        results.append(("Heavy Blur", blur_path))

    return results


def generate_ood_images(output_dir):
    """Membuat gambar di luar kelas (OOD)."""
    os.makedirs(output_dir, exist_ok=True)
    results = []

    # 1. Random noise murni (bukan flora)
    noise_arr = np.random.randint(0, 256, (224, 224, 3), dtype=np.uint8)
    noise_img = Image.fromarray(noise_arr)
    noise_path = os.path.join(output_dir, "ood_random_noise.jpg")
    noise_img.save(noise_path)
    results.append(("OOD - Random Noise", noise_path))

    # 2. Gambar solid polos putih
    blank_arr = np.ones((224, 224, 3), dtype=np.uint8) * 255
    blank_img = Image.fromarray(blank_arr)
    blank_path = os.path.join(output_dir, "ood_blank_white.jpg")
    blank_img.save(blank_path)
    results.append(("OOD - Blank White", blank_path))

    return results


def run_robustness_evaluation(test_sample_path=None, output_json=None):
    classifier = FloraClassifier()
    output_dir = backend_dir / "results" / "robustness_samples"
    output_json = output_json or (backend_dir / "results" / "robustness_report.json")

    # Ambil 1 sampel uji acak jika tidak ditentukan
    if not test_sample_path:
        dummy_dir = Path("02_Data_dan_Aset/dummy_test/raw/ulin")
        if dummy_dir.exists():
            files = list(dummy_dir.glob("*.jpg"))
            if files:
                test_sample_path = str(files[0])

    if not test_sample_path or not os.path.exists(test_sample_path):
        print("Tidak ada sampel dasar untuk uji ketahanan.")
        return

    print("=" * 65)
    print("  UJI KETAHANAN MODEL (ROBUSTNESS & OOD TEST)")
    print("=" * 65)
    print(f"Sampel Uji Dasar : {test_sample_path}")

    # Uji sampel asli
    base_res = classifier.predict(test_sample_path)
    print(f"\n[Baseline] Prediksi: {base_res['predicted_label']} (Conf: {base_res['confidence']*100:.2f}%)")

    report = {
        "baseline": {
            "image": test_sample_path,
            "prediction": base_res["predicted_label"],
            "confidence": base_res["confidence"],
            "is_uncertain": base_res["is_uncertain"]
        },
        "perturbations": [],
        "out_of_distribution": []
    }

    # 1. Variasi latar & gangguan
    perturbed = generate_perturbed_images(test_sample_path, str(output_dir))
    print("\n--- Evaluasi Gangguan Visual ---")
    for name, ppath in perturbed:
        res = classifier.predict(ppath)
        print(f"  {name:<25} -> Pred: {res['predicted_label']:<20} | Conf: {res['confidence']*100:.2f}% | Ambang: {'Di Bawah' if res['is_uncertain'] else 'Lolos'}")
        report["perturbations"].append({
            "test_type": name,
            "image_path": ppath,
            "predicted_label": res["predicted_label"],
            "confidence": res["confidence"],
            "is_uncertain": res["is_uncertain"]
        })

    # 2. Sampel Out-of-Distribution (OOD)
    oods = generate_ood_images(str(output_dir))
    print("\n--- Evaluasi Objek Di Luar Kelas (OOD) ---")
    for name, opath in oods:
        res = classifier.predict(opath, confidence_threshold=0.60)
        status_text = "DITANDAI TIDAK YAKIN (BENAR)" if res["is_uncertain"] else "MASIH MEMILIH KELAS (FALSE CONFIDENT)"
        print(f"  {name:<25} -> Pred: {res['predicted_label']:<28} | Conf: {res['confidence']*100:.2f}% | Evaluasi: {status_text}")
        report["out_of_distribution"].append({
            "test_type": name,
            "image_path": opath,
            "predicted_label": res["predicted_label"],
            "confidence": res["confidence"],
            "is_uncertain": res["is_uncertain"],
            "properly_rejected": res["is_uncertain"]
        })

    with open(output_json, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)

    print(f"\nLaporan uji ketahanan disimpan di: {output_json}")


if __name__ == "__main__":
    run_robustness_evaluation()
