# 02 — Data dan Aset (KonservaBorneo)

Folder ini mengelola dataset gambar flora Kalimantan, script pembangunan manifest, pembagian split berbasis sesi (Group Split), dan katalog fakta resmi spesies.

---

## Struktur Folder

```
02_Data_dan_Aset/
├── raw/                         # Letakkan dataset asli di sini (ulin/, anggrek_hitam/, kantong_semar/)
├── augmented/                   # Direktori output hasil augmentasi HANYA pada split train
├── dummy_test/                  # Data sintetis dummy HANYA untuk pengujian script (bukan data asli)
│   ├── raw/
│   ├── augmented/
│   └── manifest_dummy.csv
├── scripts/
│   ├── build_manifest.py        # Script utama pembangun manifest, group split, validasi, & augmentasi
│   └── create_dummy_data.py     # Script pembuat data dummy sintetis untuk pengujian
├── tests/
│   └── test_tahap2.py           # Unit test otomatis untuk validasi JSON & kebocoran data
├── template_manifest.csv        # Template isian manual jika metadata belum lengkap
├── katalog_konservaborneo.json  # Katalog fakta 3 spesies (status IUCN/Kew resmi)
└── README.md                    # Dokumentasi ini
```

---

## 3 Kelas Spesies Flora

1. **Ulin** (*Eusideroxylon zwageri*)
2. **Anggrek Hitam** (*Coelogyne pandurata*)
3. **Kantong Semar** (*Nepenthes ampullaria*)

---

## Cara Menjalankan

### 1. Menguji Script dengan Data Dummy Sintetis
```bash
# Buat data dummy
python 02_Data_dan_Aset/scripts/create_dummy_data.py

# Bangun manifest dari data dummy
python 02_Data_dan_Aset/scripts/build_manifest.py \
  --raw-dir 02_Data_dan_Aset/dummy_test/raw \
  --output-csv 02_Data_dan_Aset/dummy_test/manifest_dummy.csv \
  --augmented-dir 02_Data_dan_Aset/dummy_test/augmented \
  --min-test-per-class 10
```

### 2. Menjalankan pada Dataset Asli
Setelah foto asli diletakkan pada `02_Data_dan_Aset/raw/{ulin, anggrek_hitam, kantong_semar}`:
```bash
python 02_Data_dan_Aset/scripts/build_manifest.py \
  --raw-dir 02_Data_dan_Aset/raw \
  --output-csv 02_Data_dan_Aset/manifest_dataset.csv \
  --augmented-dir 02_Data_dan_Aset/augmented \
  --min-test-per-class 10
```

### 3. Menjalankan Unit Test Tahap 2
```bash
python -m pytest 02_Data_dan_Aset/tests/test_tahap2.py -v
```

---

## Aturan Ketat Split & Augmentasi

- **Group Split**: Pembagian data dilakukan per **sesi/objek/sumber** (`id_sesi`), BUKAN per gambar individual secara acak, guna mencegah kebocoran data (*data leakage*).
- **Zero Leakage**: Sesi yang berada di `train` tidak boleh muncul di `val` atau `test`.
- **Target Test Set**: Minimal 10 sampel per kelas (total minimal 30 sampel test untuk evaluasi model di Tahap 3).
- **Augmentasi**: HANYA diaplikasikan pada split `train` setelah pemisahan dilakukan. Split `val` dan `test` **dilarang** diaugmentasi.
- **Katalog Fakta**: Status konservasi IUCN, tahun penilaian, dan sumber diisi `BELUM_DIISI` sampai diverifikasi secara manual dari portal resmi IUCN Red List / Kew POWO.
