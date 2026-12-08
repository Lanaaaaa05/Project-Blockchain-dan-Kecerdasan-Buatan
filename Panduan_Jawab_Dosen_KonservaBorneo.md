# Panduan Menjawab Dosen (Sidang & Demo) — **KonservaBorneo**

> **Proyek Terpadu**: Kecerdasan Buatan (TIM-501) & Teknologi Blockchain (TIM4201) — Tema P10  
> **Kelompok 10 — Kelas TIM5A** | D4 Teknik Informatika Multimedia, Politeknik Negeri Samarinda  
> **Anggota**: Subulus Salam (`246651014`), Yudistira Ramadhan (`246651025`), Fahrul Maulana (`24665101`)

Dokumen ini disusun sebagai **pegangan siap pakai saat ditanya dosen** (baik pertanyaan konsep, teknis kode, maupun alasan pemilihan teknologi/metode).

---

## 1. Pengenalan Aplikasi

### A. Aplikasi Ini Tentang Apa?
**KonservaBorneo** adalah aplikasi web terdesentralisasi (**DApp**) untuk edukasi konservasi flora endemik Kalimantan dalam bentuk **kartu edukasi digital berbasis NFT (ERC-1155)**. Aplikasi ini menggabungkan:
- **Kecerdasan Buatan (AI)**: klasifikasi gambar flora menggunakan CNN (*MobileNetV2*) dan pembuatan draf narasi edukasi menggunakan LLM yang dikunci pada katalog resmi (*context-grounded*).
- **Teknologi Blockchain & IPFS**: peninjauan oleh kurator manusia, penyimpanan metadata & gambar di IPFS (Pinata), serta pencatatan keaslian, persetujuan, versi, dan kuota pencetakan kartu di smart contract Ethereum (`KonservaCard.sol`).

Fokus flora pada aplikasi ini ada **3 kelas endemik Kalimantan**:
1. **Ulin** (*Eusideroxylon zwageri*)
2. **Anggrek Hitam** (*Coelogyne pandurata*)
3. **Kantong Semar** (*Nepenthes ampullaria*)

> **Kalau ditanya dosen: *"Coba jelaskan singkat, aplikasi kalian ini sebenarnya bikin apa?"***  
> **Jawab:** *"KonservaBorneo adalah DApp kartu edukasi flora endemik Kalimantan — Ulin, Anggrek Hitam, dan Kantong Semar. Alurnya: pengguna mengunggah foto flora, AI (CNN MobileNetV2) memprediksi spesiesnya dan LLM menyusun draf narasi edukasi sesuai jenjang SMP atau SMA berdasarkan katalog resmi. Sebelum terbit, kurator manusia meninjau atau mengoreksi narasi tersebut, lalu metadata di-pin ke IPFS dan kartu dicetak sebagai token ERC-1155 di blockchain lewat MetaMask."*

### B. Kegunaan Aplikasi
1. **Untuk Siswa / Pengguna Umum (`StudentPage`)**:
   - Mengunggah foto flora untuk mendapatkan prediksi awal spesies + tingkat keyakinan (*confidence score*).
   - Membaca narasi edukasi yang disesuaikan untuk jenjang **SMP** (komunikatif/santai) atau **SMA** (formal/saintifik).
   - Memeriksa keaslian kartu, status persetujuan kurator, kuota, versi kartu, dan saldo kepemilikan ERC-1155 di blockchain.
2. **Untuk Kurator & Penerbit (`CuratorPage`)**:
   - Meninjau hasil prediksi AI dan menyunting draf narasi LLM agar akurat secara botani.
   - Mendaftarkan edisi kartu (`createCard`), menyetujui konten & membekukan URI (`approveCard`), serta mencetak token (`mintCard`) melalui MetaMask.

> **Kalau ditanya dosen: *"Apa bedanya fitur untuk siswa dan untuk kurator?"***  
> **Jawab:** *"Halaman Siswa bersifat eksploratif dan read-only untuk belajar flora serta mengecek kepemilikan kartu on-chain. Sedangkan Halaman Kurator punya alur transaksional: kurator bisa mengoreksi draf narasi AI, lalu mengeksekusi transaksi `createCard`, `approveCard`, dan `mintCard` menggunakan wallet MetaMask yang memiliki role `PUBLISHER_ROLE` atau `CURATOR_ROLE`."*

### C. Manfaat Aplikasi
- **Edukasi Konservasi yang Terstruktur**: Materi dibedakan antara jenjang SMP dan SMA, dengan rujukan katalog resmi (`katalog_konservaborneo.json`).
- **Mencegah Halusinasi AI**: LLM tidak bebas mengarang; jawaban dikunci pada fakta katalog, ada kurator manusia sebelum terbit, dan ada penolakan otomatis jika ditanya khasiat obat atau keamanan konsumsi.
- **Integritas & Transparansi Data (Anti-Manipulasi)**: Smart contract menjamin hanya akun berwenang yang bisa menerbitkan/menyetujui kartu, `tokenURI` dibekukan setelah *approved*, kuota `maxSupply` tidak bisa ditembus, dan revisi label membuat `cardId` versi baru (`previousCardId`) tanpa menghapus histori kartu lama.

> **Kalau ditanya dosen: *"Kenapa harus pakai blockchain segala? Memangnya tidak cukup pakai database biasa?"***  
> **Jawab:** *"Database biasa bisa diubah diam-diam oleh admin tanpa jejak audit. Di KonservaBorneo, blockchain dipakai untuk menegakkan tiga aturan bisnis yang tidak bisa dimanipulasi: pemisahan hak akses Penerbit dan Kurator, pembekuan `tokenURI` setelah disetujui kurator agar konten tidak diganti sepihak, dan pencatatan versi kartu (`previousCardId`) serta kuota pencetakan secara transparan on-chain."*

---

## 2. Teknologi yang Digunakan

### A. Bahasa Pemrograman per Lapisan
| Bagian | Bahasa | Alasan & Peran |
|---|---|---|
| **Frontend** | **JavaScript (ES Modules, JSX), HTML5, CSS3** | Membangun UI interaktif React, custom hooks Web3, dan styling responsif. |
| **Backend & AI** | **Python** (`3.14.7`) | Menjalankan server REST API FastAPI, praproses citra, training CNN/SVM, dan service LLM. |
| **Smart Contract** | **Solidity** (`^0.8.24`) | Menulis kontrak `KonservaCard.sol` berbasis OpenZeppelin ERC-1155 & AccessControl. |
| **Script & Pengujian** | **JavaScript (Node.js `v24.21.0`)**, **PowerShell** | Unit test Hardhat (Mocha/Chai), deploy Sepolia/lokal, pinning IPFS Pinata, dan packaging (`package_submission.ps1`). |

### B. Stack Library & Infrastruktur
- **Frontend (`03_Source/frontend/`)**: React (`18.x`), Vite (`5.x`), **Ethers.js v6** (`BrowserProvider`, `Contract`), MetaMask (`window.ethereum`).
- **Backend & AI (`03_Source/backend/`)**: FastAPI (`0.165.0`), Uvicorn (`0.54.0`), **PyTorch** (`2.15.0`), **TorchVision** (`0.29.2`), **scikit-learn** (`1.9.0`), **scikit-image** (`0.26.0`), OpenCV, Pillow, Pandas, Matplotlib, Pytest.
- **Blockchain & IPFS (`03_Source/contracts/`, `03_Source/scripts/`)**: **Hardhat** (`2.29.2`), **OpenZeppelin Contracts** (`5.x`: `ERC1155`, `AccessControl`), `solidity-coverage`, **Pinata IPFS**, jaringan Hardhat Localhost (`chainId 31337`) dan **Sepolia Testnet** (`chainId 11155111`, alamat kontrak: `0xFa65FD2cFf89bf08A011712b80C362d2f1Da9bc0`).

> **Kalau ditanya dosen: *"Kenapa pinning IPFS lewat backend/script, bukan langsung dari frontend React?"***  
> **Jawab:** *"Karena proses pinning ke Pinata membutuhkan API key/JWT secret. Jika diletakkan di frontend (`VITE_*`), secret tersebut akan ikut ter-bundle ke JavaScript client dan bisa dilihat siapa saja lewat DevTools browser. Jadi pinning dilakukan aman di sisi server/script (`POST /api/pin` atau `pin-card.js`), sedangkan frontend hanya menerima atau memasukkan CID `ipfs://...`."*

---

## 3. Model, Model AI, dan Metode yang Dipakai

### A. Model & Model AI di Dalam Aplikasi
1. **Model AI Utama (Computer Vision) — MobileNetV2 (CNN)**:
   - Lokasi: `03_Source/backend/training/model_cnn.py`.
   - Menggunakan bobot *pretrained* ImageNet-1K (`MobileNet_V2_Weights.DEFAULT`) dengan kepala klasifikasi kustom: `Dropout(0.2) -> Linear(1280, 3)`.
   - Checkpoint `best_model.pt` berasal dari skema **Frozen Backbone** (akurasi validasi `66,67%`, lebih baik dari *Fine-Tuned* `33,33%`; akurasi test di *dummy set* `43,33%`).
2. **Model Pembanding (Baseline ML) — Support Vector Machine (SVM)**:
   - Lokasi: `03_Source/backend/training/model_svm.py`.
   - Pipeline `StandardScaler()` + `SVC(kernel="rbf", C=1.0, probability=True)` (`svm_baseline.joblib`), mencapai akurasi test `60,00%` (macro-F1 `0,589`) pada *dummy set* yang sama.
3. **Model AI Generatif (NLP / LLM) — Grounded LLM Service**:
   - Lokasi: `03_Source/backend/app/services/llm_service.py`.
   - **Default (`LocalCatalogGroundedAdapter`)**: adaptor deterministik lokal berbasis aturan dan katalog `katalog_konservaborneo.json` (menjamin 0% halusinasi saat berjalan tanpa API key eksternal).
   - **Opsional Eksternal (`OpenAILLMAdapter`)**: memanggil model **`gpt-4o-mini`** (`temperature=0.2`) jika `LLM_PROVIDER=openai` dan `LLM_API_KEY` diisi di `.env`.

### B. Metode yang Dipakai
- **Dataset Split Bebas Leakage (`id_sesi`)**: Pembagian train (`60`), validation (`15`), dan test (`30`) dikelompokkan berdasarkan sesi pengambilan foto (`id_sesi`), dan augmentasi hanya diterapkan pada data `train` setelah split.
- **Praproses Citra**: Resize `224x224`, konversi RGB ke Tensor, dan normalisasi mean/std ImageNet.
- **Transfer Learning & Uji Ketahanan (*Robustness*)**: Membandingkan *frozen backbone* vs *fine-tuned*, menggunakan *confidence threshold* (`is_uncertain`), serta menguji gambar blur, noise, dan *out-of-distribution* (OOD).
- **Ekstraksi Fitur Klasik (SVM)**: Fitur warna **HSV** + fitur tekstur **GLCM** (*Gray-Level Co-occurrence Matrix* via `graycomatrix` & `graycoprops`, 76 fitur).
- **Context-Grounding & Guardrail LLM**: System prompt mengunci jawaban ke katalog resmi, menolak pertanyaan klaim obat/aman dimakan (`MEDICINE_FOOD_KEYWORDS`), menolak pertanyaan di luar katalog, dan membatasi memori chat maksimal 6 pesan terakhir.
- **Metode Rekayasa Smart Contract (`KonservaCard.sol`)**:
  - Standar **ERC-1155** (multi-token) + **AccessControl** (`DEFAULT_ADMIN_ROLE`, `PUBLISHER_ROLE`, `CURATOR_ROLE`).
  - Pola **Checks-Effects-Interactions (CEI)** pada `mintCard` untuk mencegah *reentrancy*.
  - **Pembekuan URI (`URIBoundAfterApproval`)**, **Versioning (`previousCardId`)**, **Kuota (`maxSupply`)**, dan **10 Custom Errors** untuk efisiensi gas.

---

## 4. "Ini Kalau Ditanya Sama Dosen Jawab Apa?" (Bank Jawaban Cepat)

Berikut pertanyaan-pertanyaan yang paling sering ditanyakan dosen penguji AI & Blockchain beserta cara menjawabnya:

**1. *"Kenapa akurasi test CNN MobileNetV2 kalian (43,33%) lebih rendah daripada SVM (60,00%)? Apakah modelnya gagal?"***  
> **Jawab:** *"Tidak gagal, Pak/Bu. Pertama, data uji yang dipakai adalah `dummy_test` berukuran kecil (60 train / 15 val / 30 test) dengan split ketat berbasis `id_sesi` agar tidak terjadi data leakage. Kedua, pada dataset kecil dan terbatas, fitur tangan (HSV + GLCM 76 fitur) pada SVM memang lebih mudah memisahkan warna/tekstur sederhana dibanding deep network seperti MobileNetV2 yang butuh variasi data lebih besar. Karena itu di UI kami juga menampilkan skor keyakinan, status `Tidak Yakin` saat confidence rendah, serta tetap mewajibkan kurator manusia sebelum kartu masuk blockchain."*

**2. *"Bagaimana cara kalian memastikan tidak ada data leakage saat melatih model?"***  
> **Jawab:** *"Kami melakukan split dataset berdasarkan kolom `id_sesi`, bukan split acak per gambar, sehingga gambar dari sesi/objek yang sama tidak tersebar di train dan test sekaligus. Selain itu, augmentasi gambar hanya dilakukan pada subset `train` setelah proses split selesai."*

**3. *"Kenapa memilih arsitektur MobileNetV2? Kenapa tidak ResNet50 atau YOLO?"***  
> **Jawab:** *"MobileNetV2 ringan dan cepat untuk inferensi di CPU lokal (sekitar ~28–81 ms per gambar) sehingga cocok untuk demo web real-time di laptop tanpa GPU khusus. Kami juga memang membatasi ruang lingkup hanya pada klasifikasi gambar tunggal (bukan deteksi multi-objek real-time YOLO) agar fokus pada kualitas integrasi AI dan Blockchain."*

**4. *"Bagaimana kalian mencegah LLM berhalusinasi, misalnya mengarang khasiat obat dari tanaman?"***  
> **Jawab:** *"Kami menerapkan context-grounding dan guardrail berlapis di `llm_service.py`: system prompt mengunci LLM agar hanya memakai fakta dari `katalog_konservaborneo.json`, ada filter kata kunci sensitif (`MEDICINE_FOOD_KEYWORDS` seperti obat, khasiat, dimakan) yang langsung memicu penolakan tegas, topik di luar katalog dijawab 'informasi belum tersedia di katalog', dan di UI selalu tampil disclaimer batas lingkup."*

**5. *"Kenapa standar tokennya pakai ERC-1155, bukan ERC-721?"***  
> **Jawab:** *"Karena satu jenis kartu edukasi flora (misalnya kartu edukasi Ulin edisi tertentu) perlu dicetak dalam jumlah kuota tertentu (`maxSupply`, misalnya 50 kartu untuk dibagikan ke banyak siswa). ERC-1155 mendukung token semi-fungible dalam satu kontrak dengan kuota per `cardId` secara efisien, sedangkan ERC-721 mengharuskan satu token ID per satu unit unik sehingga lebih boros gas."*

**6. *"Apa yang terjadi di smart contract kalau AI salah menebak spesies, lalu kurator mau memperbaiki label setelah kartu terlanjur disetujui?"***  
> **Jawab:** *"Kontrak melarang pengubahan `tokenURI` kartu yang sudah berstatus `isApproved` (melempar error `URIBoundAfterApproval`) demi menjaga keaslian histori. Sebagai gantinya, penerbit membuat edisi kartu baru dengan `cardId` baru dan mengisi `previousCardId` menunjuk ke kartu lama, sehingga versi naik (`version` bertambah) tanpa menimpa kartu lama."*

**7. *"Bagaimana kontrak mencegah transaksi tidak sah atau serangan reentrancy?"***  
> **Jawab:** *"Pertama, akses fungsi sensitif dikunci dengan `AccessControl` OpenZeppelin: `createCard` dan `mintCard` hanya untuk `PUBLISHER_ROLE`, sedangkan `approveCard` hanya untuk `CURATOR_ROLE`. Kedua, `mintCard` mewajibkan kartu sudah `isApproved`, penerima bukan `address(0)`, `amount > 0`, dan `totalIssued + amount <= maxSupply`. Ketiga, kontrak menerapkan pola Checks-Effects-Interactions (CEI), yaitu `totalIssued` diperbarui terlebih dahulu sebelum memanggil `_mint()`."*

**8. *"Apa bukti bahwa aturan penolakan blockchain kalian benar-benar jalan?"***  
> **Jawab:** *"Kami punya 16 unit test Hardhat (`KonservaCard.test.js`) yang seluruhnya lulus dengan `100%` statement/line coverage dan `95%` branch coverage, termasuk pengujian negatif (mint sebelum approve, melebihi kuota, akun tanpa role, dan ubah URI setelah approve). Selain itu, kontrak sudah di-deploy ke jaringan publik Sepolia (`0xFa65FD2cFf89bf08A011712b80C362d2f1Da9bc0`) dan alur `create -> approve -> mint` sudah diuji langsung."*

**9. *"Kalau API backend FastAPI mati atau model gagal dimuat, apakah aplikasi crash?"***  
> **Jawab:** *"Tidak. Backend memiliki endpoint `/api/health` untuk mengecek kesiapan CNN dan LLM, serta validasi input pada `/api/classify` yang mengembalikan HTTP `400` untuk file kosong/corrupt/non-gambar dan HTTP `503` jika model belum siap. Frontend menangkap respons error tersebut dan menampilkan pesan yang jelas ke pengguna."*

**10. *"Apa keterbatasan utama sistem kalian saat ini yang kalian sadari?"***  
> **Jawab:** *"Pertama, model CNN saat ini dilatih pada `dummy_test` dengan jumlah sampel terbatas sehingga akurasi test-nya masih 43,33% dan belum bisa menggantikan verifikasi ahli botani. Kedua, pada frontend halaman kurator, pengisian `tokenURI` masih berupa input manual CID (belum langsung memanggil tombol pin ke `/api/pin` dari UI) dan penanganan error RPC mentah seperti `0xe2517d3f` masih perlu dirapikan sesuai hasil uji usability."*
