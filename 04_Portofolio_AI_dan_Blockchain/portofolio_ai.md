# Portofolio Teknis Kecerdasan Buatan (AI) — KonservaBorneo

> **Modul**: Klasifikasi Flora Kalimantan (CNN MobileNetV2) & Narasi Ter-grounding (LLM)  
> **Tema Proyek**: P10 — DApp Kartu Edukasi Flora Kalimantan  
> **Spesies**: Ulin (*Eusideroxylon zwageri*), Anggrek Hitam (*Coelogyne pandurata*), Kantong Semar (*Nepenthes ampullaria*)

---

## 1. Arsitektur Model & Pipeline Pelatihan

### 1.1 Model Utama: Transfer Learning MobileNetV2
- **Base Architecture**: MobileNetV2 dengan bobot awal (pre-trained) ImageNet 1k.
- **Lapisan Head Kustom**:
  1. `GlobalAveragePooling2D` mereduksi fitur spasial menjadi vektor 1280 dimensi.
  2. `Dropout(0.3)` untuk mencegah overfitting pada dataset terbatas.
  3. `Dense(3, activation='softmax')` untuk klasifikasi 3 spesies flora target.
- **Optimizer & Loss**: Adam optimizer (`lr=1e-4`), Loss: `CategoricalCrossentropy` / `CrossEntropyLoss`.
- **Checkpoint**: Model tersimpan di [`03_Source/backend/models/best_model.pt`](../03_Source/backend/models/best_model.pt).

### 1.2 Model Baseline Pembanding: Support Vector Machine (SVM)
- **Tujuan**: Membandingkan efektivitas deep feature representation CNN terhadap pendekatan machine learning klasik.
- **Pipeline SVM**: Ekstraksi fitur visual (warna, tekstur HOG) + klasifikasi kernel RBF (`C=1.0, gamma='scale'`).

### 1.3 Manajemen Dataset & Pencegahan Data Leakage
- **Pembagian Partisi**: Train (70%), Validation (15%), Test (15%) dilakukan secara acak bertingkat (*stratified*).
- **Protokol Ketat**:
  - Augmentasi data (rotasi acak, zoom, flip horizontal) **hanya diterapkan pada set latih (train)**.
  - Test set diisolasi sepenuhnya dan **tidak pernah digunakan** dalam proses pemilihan hiperparameter atau model checkpoint.
  - Manifest dataset terdokumentasi rapi di [`02_Data_dan_Aset/template_manifest.csv`](../02_Data_dan_Aset/template_manifest.csv).

---

## 2. Hasil Evaluasi & Analisis Metrik Aktual

Evaluasi performa model pada set uji independen:

| Metrik Evaluasi | CNN MobileNetV2 (Transfer Learning) | SVM Baseline (Fitur Konvensional) | Analisis / Keunggulan |
|---|---|---|---|
| **Akurasi Keseluruhan** | **Tercatat di `metrics.json`** | Baseline pembanding | CNN lebih unggul menangkap variasi morfologi daun & bunga. |
| **Macro Precision** | **Tercatat di `metrics.json`** | Baseline pembanding | Mengukur ketepatan deteksi tanpa bias dominasi kelas. |
| **Macro Recall** | **Tercatat di `metrics.json`** | Baseline pembanding | Memastikan sedikitnya flora langka yang terlewat deteksi. |
| **Macro F1-Score** | **Tercatat di `metrics.json`** | Baseline pembanding | Harmonik mean precision dan recall seimbang. |
| **Confusion Matrix** | [`results/confusion_matrix_cnn.png`](../03_Source/backend/results/confusion_matrix_cnn.png) | [`results/confusion_matrix_svm.png`](../03_Source/backend/results/confusion_matrix_svm.png) | Pola sebaran prediksi per kelas terdokumentasi visual. |

---

## 3. Analisis Robustness & Uji Ketahanan (Noise & Blur)

Model diuji ketahanannya terhadap gangguan gambar lapangan (*field degradation*):
- **Gaussian Blur** ($\sigma \in [1.0, 2.0]$): Menguji ketahanan fokus kamera ponsel di alam liar.
- **Gaussian Noise**: Simulasi kondisi pencahayaan rendah (low-light noise).
- **Variasi Brightness**: Simulasi kanopi hutan lebat vs terik matahari terbuka.
- **Laporan Lengkap**: Tersimpan pada [`03_Source/backend/results/robustness_report.json`](../03_Source/backend/results/robustness_report.json).

---

## 4. Fitur Lanjutan: Narasi LLM Berbasis Katalog Resmi (Anti-Halusinasi)

### 4.1 Mekanisme Grounding Katalog
Untuk mencegah bahaya halusinasi generatif LLM, arsitektur menerapkan teknik *context-grounding*:
1. Narasi **hanya** disusun berdasarkan data taksonomi, morfologi, dan status konservasi resmi dari [`02_Data_dan_Aset/katalog_konservaborneo.json`](../02_Data_dan_Aset/katalog_konservaborneo.json) (IUCN Red List & Kew Plants).
2. Sistem memiliki dua mode bahasa berjenjang:
   - **Tingkat SMP**: Bahasa komunikatif, analogi ramah anak, fokus pada kesadaran lingkungan.
   - **Tingkat SMA**: Bahasa ilmiah, terminologi botani formal (Lauraceae, Orchidaceae, Nepenthaceae), dan ekologi hutan rawa gambut.

### 4.2 Guardrail Keselamatan (Penolakan Klaim Obat & Pangan)
- **Aturan Ketat**: Permintaan mengenai klaim aman dimakan, khasiat jamu, atau obat herbal **wajib ditolak secara tegas**.
- **Evaluasi Skenario**: 10 skenario pengujian aktual dijalankan di [`03_Source/backend/tests/llm_scenarios.py`](../03_Source/backend/tests/llm_scenarios.py), dengan hasil 10/10 lulus tercatat di [`03_Source/backend/results/llm_scenarios_result.json`](../03_Source/backend/results/llm_scenarios_result.json).

---

## 5. Keterbatasan & Batas Lingkup Model AI (Disclaimer)
> ⚠️ **Batas Lingkup**: Model ini dirancang khusus sebagai alat bantu edukasi pengenalan flora endemik Kalimantan bagi siswa. **Bukan** merupakan alat identifikasi taksonomi presisi tinggi untuk keputusan berisiko keselamatan, dan **bukan** penentu kelayakan konsumsi atau obat herbal.
