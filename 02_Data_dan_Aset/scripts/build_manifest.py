#!/usr/bin/env python3
"""
scripts/build_manifest.py — Pindai dataset, split berbasis grup (id_sesi),
validasi kebocoran data, dan augmentasi HANYA pada train split.

Penggunaan:
    python scripts/build_manifest.py [--raw-dir PATH] [--output-csv PATH] [--augmented-dir PATH] [--seed SEED]
"""

import argparse
import csv
import os
import random
import sys
from pathlib import Path
from PIL import Image, ImageEnhance

# Kelas flora yang diizinkan (KonservaBorneo P10)
VALID_CLASSES = ["ulin", "anggrek_hitam", "kantong_semar"]
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


def parse_args():
    parser = argparse.ArgumentParser(description="Build dataset manifest with group split and train-only augmentation.")
    parser.add_argument("--raw-dir", type=str, default="02_Data_dan_Aset/raw",
                        help="Direktori data mentah yang berisi subfolder per kelas.")
    parser.add_argument("--metadata-csv", type=str, default=None,
                        help="Path opsional ke file metadata CSV (filename, label, sumber_url, lisensi_izin, id_sesi).")
    parser.add_argument("--output-csv", type=str, default="02_Data_dan_Aset/manifest_dataset.csv",
                        help="Path file output manifest CSV.")
    parser.add_argument("--augmented-dir", type=str, default="02_Data_dan_Aset/augmented",
                        help="Direktori penyimpanan gambar hasil augmentasi.")
    parser.add_argument("--min-test-per-class", type=int, default=10,
                        help="Jumlah minimum sampel test per kelas (default: 10).")
    parser.add_argument("--seed", type=int, default=42,
                        help="Random seed untuk reprodusibilitas.")
    parser.add_argument("--no-augment", action="store_true",
                        help="Lewati tahap augmentasi jika disetel.")
    return parser.parse_args()


def load_metadata_lookup(metadata_csv_path):
    """Membaca CSV metadata jika disediakan oleh pengguna."""
    lookup = {}
    if metadata_csv_path and os.path.isfile(metadata_csv_path):
        with open(metadata_csv_path, mode="r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for row in reader:
                fname = os.path.basename(row.get("filename", "").strip())
                lookup[fname] = {
                    "sumber_url": row.get("sumber_url", "BELUM_DIISI").strip() or "BELUM_DIISI",
                    "lisensi_izin": row.get("lisensi_izin", "BELUM_DIISI").strip() or "BELUM_DIISI",
                    "id_sesi": row.get("id_sesi", "").strip(),
                }
    return lookup


def scan_raw_images(raw_dir, metadata_lookup):
    """
    Pindai folder data mentah per kelas.
    Mengelompokkan berdasarkan id_sesi/objek/sumber agar tidak terjadi kebocoran data.
    """
    raw_path = Path(raw_dir)
    if not raw_path.exists():
        raise FileNotFoundError(f"Direktori data mentah tidak ditemukan: {raw_dir}")

    samples = []
    for cls in VALID_CLASSES:
        cls_dir = raw_path / cls
        if not cls_dir.is_dir():
            continue

        for file_path in sorted(cls_dir.iterdir()):
            if file_path.suffix.lower() in IMAGE_EXTENSIONS:
                fname = file_path.name
                meta = metadata_lookup.get(fname, {})
                sumber_url = meta.get("sumber_url", "BELUM_DIISI")
                lisensi_izin = meta.get("lisensi_izin", "BELUM_DIISI")
                
                # Jika id_sesi tidak ada di metadata CSV, coba ekstrak dari nama berkas (format: sesiXX_...)
                # atau kelompokkan berdasarkan prefix nama berkas
                id_sesi = meta.get("id_sesi")
                if not id_sesi:
                    parts = fname.split("_")
                    if len(parts) >= 2 and parts[0].lower().startswith("sesi"):
                        id_sesi = f"{cls}_{parts[0]}"
                    elif len(parts) >= 3 and parts[1].lower().startswith("sesi"):
                        id_sesi = f"{cls}_{parts[1]}"
                    else:
                        # Fallback id_sesi berbasis nama berkas individual
                        id_sesi = f"{cls}_sesi_auto_{file_path.stem}"

                samples.append({
                    "filename": str(file_path.as_posix()),
                    "label": cls,
                    "sumber_url": sumber_url,
                    "lisensi_izin": lisensi_izin,
                    "id_sesi": id_sesi,
                    "is_augmented": False
                })

    return samples


def perform_group_split(samples, min_test_per_class=10, seed=42):
    """
    Split dataset berdasarkan grup (id_sesi), BUKAN per gambar individual.
    Memastikan tidak ada id_sesi yang muncul di dua split berbeda (zero data leakage).
    """
    rng = random.Random(seed)
    split_samples = []

    # Kelompokkan data per kelas
    by_class = {cls: [] for cls in VALID_CLASSES}
    for s in samples:
        by_class[s["label"]].append(s)

    for cls, items in by_class.items():
        if not items:
            continue

        # Kumpulkan sampel per id_sesi
        sessions = {}
        for item in items:
            ses = item["id_sesi"]
            sessions.setdefault(ses, []).append(item)

        session_keys = list(sessions.keys())
        rng.shuffle(session_keys)

        total_cls_samples = len(items)
        test_sessions = []
        val_sessions = []
        train_sessions = []

        test_count = 0
        val_count = 0

        # Alokasikan sesi untuk test set hingga mencapai min_test_per_class atau porsi ~20%
        target_test = max(min_test_per_class, int(0.20 * total_cls_samples))
        target_val = max(5, int(0.15 * total_cls_samples))

        for sk in session_keys:
            ses_size = len(sessions[sk])
            if test_count < target_test:
                test_sessions.append(sk)
                test_count += ses_size
            elif val_count < target_val:
                val_sessions.append(sk)
                val_count += ses_size
            else:
                train_sessions.append(sk)

        # Jika sesi sangat sedikit sehingga train kosong, pindahkan satu sesi dari test/val ke train
        if not train_sessions and val_sessions:
            train_sessions.append(val_sessions.pop())
        if not train_sessions and len(test_sessions) > 1:
            train_sessions.append(test_sessions.pop())

        # Tandai split pada setiap sampel
        for sk in test_sessions:
            for item in sessions[sk]:
                item_copy = dict(item)
                item_copy["split"] = "test"
                split_samples.append(item_copy)

        for sk in val_sessions:
            for item in sessions[sk]:
                item_copy = dict(item)
                item_copy["split"] = "val"
                split_samples.append(item_copy)

        for sk in train_sessions:
            for item in sessions[sk]:
                item_copy = dict(item)
                item_copy["split"] = "train"
                split_samples.append(item_copy)

    return split_samples


def validate_splits(split_samples, min_test_per_class=10):
    """
    Validasi ketat:
    1. Tidak ada id_sesi di dua split berbeda (kebocoran data = DILARANG).
    2. Test minimal min_test_per_class per kelas.
    3. Train dan val terpisah dan tidak kosong.
    """
    sessions_by_split = {"train": set(), "val": set(), "test": set()}
    counts_by_class_split = {cls: {"train": 0, "val": 0, "test": 0} for cls in VALID_CLASSES}

    for s in split_samples:
        split = s["split"]
        sessions_by_split[split].add(s["id_sesi"])
        counts_by_class_split[s["label"]][split] += 1

    # Cek kebocoran sesi
    train_val_leak = sessions_by_split["train"].intersection(sessions_by_split["val"])
    train_test_leak = sessions_by_split["train"].intersection(sessions_by_split["test"])
    val_test_leak = sessions_by_split["val"].intersection(sessions_by_split["test"])

    if train_val_leak:
        raise ValueError(f"CRITICAL: Data leakage train-val pada id_sesi: {train_val_leak}")
    if train_test_leak:
        raise ValueError(f"CRITICAL: Data leakage train-test pada id_sesi: {train_test_leak}")
    if val_test_leak:
        raise ValueError(f"CRITICAL: Data leakage val-test pada id_sesi: {val_test_leak}")

    print("\n" + "=" * 65)
    print("  HASIL DISTRIBUSI SPLIT (VALIDASI KEBOCORAN LOLOS: 0 LEAKAGE)")
    print("=" * 65)
    print(f"{'Kelas':<18} | {'Train':<8} | {'Val':<8} | {'Test':<8} | {'Total':<8}")
    print("-" * 65)

    total_test = 0
    warnings = []
    for cls in VALID_CLASSES:
        c = counts_by_class_split[cls]
        tot = c["train"] + c["val"] + c["test"]
        print(f"{cls:<18} | {c['train']:<8} | {c['val']:<8} | {c['test']:<8} | {tot:<8}")
        total_test += c["test"]
        if c["test"] < min_test_per_class:
            warnings.append(
                f"[PERINGATAN] Sampel test kelas '{cls}' = {c['test']} (< {min_test_per_class}). "
                f"Wajib minimal {min_test_per_class} per kelas (total >= 30) pada dataset final!"
            )

    print("-" * 65)
    print(f"Total Sampel Test Semua Kelas: {total_test}")
    print("=" * 65)

    for w in warnings:
        print(w, file=sys.stderr)


def apply_train_augmentation(split_samples, augmented_dir, seed=42):
    """
    Augmentasi (rotasi, flip horizontal, pengaturan brightness)
    HANYA pada data TRAIN setelah proses split.
    Data val dan test TIDAK PERNAH diaugmentasi.
    """
    rng = random.Random(seed)
    aug_path = Path(augmented_dir)
    aug_samples = []

    train_items = [s for s in split_samples if s["split"] == "train" and not s.get("is_augmented", False)]
    print(f"\nMemproses augmentasi HANYA untuk {len(train_items)} sampel train...")

    for item in train_items:
        src_file = Path(item["filename"])
        if not src_file.exists():
            continue

        cls = item["label"]
        out_cls_dir = aug_path / cls
        out_cls_dir.mkdir(parents=True, exist_ok=True)

        try:
            with Image.open(src_file) as img:
                img_rgb = img.convert("RGB")

                # Variasi 1: Horizontal Flip
                flipped = img_rgb.transpose(Image.FLIP_LEFT_RIGHT)
                flip_fname = f"aug_flip_{src_file.stem}.jpg"
                flip_path = out_cls_dir / flip_fname
                flipped.save(flip_path, "JPEG", quality=90)
                aug_samples.append({
                    "filename": str(flip_path.as_posix()),
                    "label": cls,
                    "sumber_url": f"augmented_from:{item['filename']}",
                    "lisensi_izin": item["lisensi_izin"],
                    "id_sesi": item["id_sesi"],  # id_sesi tetap sama agar tidak leak ke split lain
                    "split": "train",
                    "is_augmented": True
                })

                # Variasi 2: Random Rotation (-25 s/d 25 derajat)
                angle = rng.choice([-20, -15, 15, 20])
                rotated = img_rgb.rotate(angle, resample=Image.BICUBIC, expand=False)
                rot_fname = f"aug_rot_{src_file.stem}.jpg"
                rot_path = out_cls_dir / rot_fname
                rotated.save(rot_path, "JPEG", quality=90)
                aug_samples.append({
                    "filename": str(rot_path.as_posix()),
                    "label": cls,
                    "sumber_url": f"augmented_from:{item['filename']}",
                    "lisensi_izin": item["lisensi_izin"],
                    "id_sesi": item["id_sesi"],
                    "split": "train",
                    "is_augmented": True
                })

                # Variasi 3: Brightness Adjustment
                factor = rng.choice([0.85, 1.15])
                enhancer = ImageEnhance.Brightness(img_rgb)
                brightened = enhancer.enhance(factor)
                bri_fname = f"aug_bri_{src_file.stem}.jpg"
                bri_path = out_cls_dir / bri_fname
                brightened.save(bri_path, "JPEG", quality=90)
                aug_samples.append({
                    "filename": str(bri_path.as_posix()),
                    "label": cls,
                    "sumber_url": f"augmented_from:{item['filename']}",
                    "lisensi_izin": item["lisensi_izin"],
                    "id_sesi": item["id_sesi"],
                    "split": "train",
                    "is_augmented": True
                })
        except Exception as e:
            print(f"Gagal mengaugmentasi {src_file}: {e}", file=sys.stderr)

    print(f"Berhasil menghasilkan {len(aug_samples)} sampel augmentasi train di '{augmented_dir}'.")
    return split_samples + aug_samples


def write_manifest_csv(samples, output_csv_path):
    """Menulis seluruh sampel ke file manifest_dataset.csv."""
    fieldnames = ["filename", "label", "sumber_url", "lisensi_izin", "id_sesi", "split", "is_augmented"]
    out_path = Path(output_csv_path)
    out_path.parent.mkdir(parents=True, exist_ok=True)

    with open(out_path, mode="w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for s in samples:
            writer.writerow({
                "filename": s["filename"],
                "label": s["label"],
                "sumber_url": s["sumber_url"],
                "lisensi_izin": s["lisensi_izin"],
                "id_sesi": s["id_sesi"],
                "split": s["split"],
                "is_augmented": s.get("is_augmented", False)
            })

    print(f"\nManifest berhasil disimpan ke: {output_csv_path} ({len(samples)} baris).")


def main():
    args = parse_args()
    print("=" * 65)
    print("  KonservaBorneo — Pembangunan Manifest Dataset (Tahap 2)")
    print("=" * 65)
    print(f"Direktori Data Mentah: {args.raw_dir}")
    print(f"Output Manifest CSV   : {args.output_csv}")
    print(f"Seed Reprodusibilitas : {args.seed}")

    meta_lookup = load_metadata_lookup(args.metadata_csv)
    raw_samples = scan_raw_images(args.raw_dir, meta_lookup)

    if not raw_samples:
        print(f"\nTidak ditemukan gambar di '{args.raw_dir}'.")
        print("Pastikan subfolder 'ulin', 'anggrek_hitam', dan 'kantong_semar' sudah terisi.")
        return 1

    print(f"Ditemukan {len(raw_samples)} gambar mentah teridentifikasi.")

    # Split dataset berbasis grup
    split_samples = perform_group_split(raw_samples, min_test_per_class=args.min_test_per_class, seed=args.seed)

    # Validasi kebocoran
    validate_splits(split_samples, min_test_per_class=args.min_test_per_class)

    # Augmentasi HANYA untuk split train
    if not args.no_augment:
        final_samples = apply_train_augmentation(split_samples, args.augmented_dir, seed=args.seed)
    else:
        final_samples = split_samples

    # Simpan manifest CSV
    write_manifest_csv(final_samples, args.output_csv)
    return 0


if __name__ == "__main__":
    sys.exit(main())
