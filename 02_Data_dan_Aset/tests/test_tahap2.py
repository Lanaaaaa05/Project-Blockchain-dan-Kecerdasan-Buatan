"""
Test untuk Tahap 2: Dataset, Manifest & Katalog Fakta
Memverifikasi:
1. Validitas sintaks dan kelengkapan field katalog_konservaborneo.json
2. Tidak ada fakta konservasi yang dikarang (status_iucn dsb tetap 'BELUM_DIISI')
3. build_manifest.py menghasilkan Group split tanpa kebocoran sesi
4. Augmentasi HANYA pada split train (val dan test 0% augmentasi)
"""

import json
import os
import pandas as pd
import pytest
from pathlib import Path


def test_katalog_json_validity():
    katalog_path = Path("02_Data_dan_Aset/katalog_konservaborneo.json")
    assert katalog_path.is_file(), "File katalog_konservaborneo.json tidak ditemukan!"

    with open(katalog_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    expected_species = ["ulin", "anggrek_hitam", "kantong_semar"]
    required_keys = [
        "nama_ilmiah",
        "nama_lokal",
        "ringkasan_smp",
        "ringkasan_sma",
        "status_iucn",
        "tahun_penilaian_iucn",
        "sumber",
        "tanggal_akses",
        "catatan_batas",
    ]

    for sp in expected_species:
        assert sp in data, f"Spesies '{sp}' wajib ada di katalog!"
        for key in required_keys:
            assert key in data[sp], f"Field '{key}' wajib ada pada spesies '{sp}'!"
            assert data[sp][key] is not None and len(str(data[sp][key]).strip()) > 0

        # Verifikasi larangan mengarang fakta: status IUCN harus BELUM_DIISI sebelum diverifikasi resmi
        assert data[sp]["status_iucn"] == "BELUM_DIISI", (
            f"Status IUCN untuk {sp} harus BELUM_DIISI sebelum verifikasi manual pengguna!"
        )
        assert data[sp]["tahun_penilaian_iucn"] == "BELUM_DIISI"
        assert data[sp]["sumber"] == "BELUM_DIISI"
        assert data[sp]["tanggal_akses"] == "BELUM_DIISI"

        # Verifikasi catatan batas (disclaimer keamanan pangan / obat)
        assert "obat" in data[sp]["catatan_batas"].lower()
        assert "dimakan" in data[sp]["catatan_batas"].lower() or "konsumsi" in data[sp]["catatan_batas"].lower()


def test_dummy_manifest_no_leakage_and_aug_policy():
    manifest_path = Path("02_Data_dan_Aset/dummy_test/manifest_dummy.csv")
    assert manifest_path.is_file(), "File dummy manifest belum terbentuk!"

    df = pd.read_csv(manifest_path)

    # 1. Pastikan kolom sesuai
    for col in ["filename", "label", "sumber_url", "lisensi_izin", "id_sesi", "split", "is_augmented"]:
        assert col in df.columns, f"Kolom {col} wajib ada di manifest!"

    # 2. Validasi kebocoran sesi antar split
    train_sessions = set(df[df["split"] == "train"]["id_sesi"])
    val_sessions = set(df[df["split"] == "val"]["id_sesi"])
    test_sessions = set(df[df["split"] == "test"]["id_sesi"])

    assert len(train_sessions.intersection(val_sessions)) == 0, "Ditemukan kebocoran id_sesi antara train dan val!"
    assert len(train_sessions.intersection(test_sessions)) == 0, "Ditemukan kebocoran id_sesi antara train dan test!"
    assert len(val_sessions.intersection(test_sessions)) == 0, "Ditemukan kebocoran id_sesi antara val dan test!"

    # 3. Kebijakan Augmentasi: HANYA untuk train
    val_aug = df[(df["split"] == "val") & (df["is_augmented"] == True)]
    test_aug = df[(df["split"] == "test") & (df["is_augmented"] == True)]

    assert len(val_aug) == 0, "Data val DILARANG diaugmentasi!"
    assert len(test_aug) == 0, "Data test DILARANG diaugmentasi!"

    train_aug = df[(df["split"] == "train") & (df["is_augmented"] == True)]
    assert len(train_aug) > 0, "Augmentasi train harus menghasilkan sampel!"
