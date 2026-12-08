# Panduan Demo Final & Bank Tanya Jawab Dosen — KonservaBorneo (Tema P10)

> Dokumen persiapan presentasi dan demo proyek terpadu **Kecerdasan Buatan (TIM-501)** + **Teknologi Blockchain (TIM4201)** Kelompok 10 Kelas TIM5A (Subulus Salam, Yudistira Ramadhan, Fahrul Maulana).

---

## Bagian 1 — Checklist Persiapan 10 Menit Sebelum Demo

Pastikan 3 terminal dijalankan dari folder proyek `PakFarman`:

1. **Terminal 1 — Node Blockchain Lokal (Hardhat)** *(biarkan tetap terbuka)*:
   ```powershell
   cd 03_Source\contracts
   npx hardhat node
   ```
   Buka terminal sementara untuk deploy kontrak lokal:
   ```powershell
   cd 03_Source\contracts
   npx hardhat run scripts/deploy.js --network localhost
   ```
   > Pastikan alamat kontrak hasil deploy cocok dengan `chainId 31337` di [`03_Source/frontend/src/config/contracts.js`](../03_Source/frontend/src/config/contracts.js) (saat ini `0x5FbDB2315678afecb367f032d93F642f64180aa3`).

2. **Terminal 2 — Backend AI (FastAPI)**:
   ```powershell
    cd 03_Source\backend
    .venv\Scripts\activate
    uvicorn app.main:app --reload --port 8000
   ```

3. **Terminal 3 — Frontend Web (React + Vite)**:
   ```powershell
   cd 03_Source\frontend
   npm run dev
   ```

4. **Persiapan Browser & Bahan Uji**:
   - Buka `http://localhost:5173`.
   - Di MetaMask, aktifkan jaringan **Hardhat Localhost** (`RPC: http://127.0.0.1:8545`, `Chain ID: 31337`).
   - Siapkan **2 akun di MetaMask** untuk demo:
     - **Akun berwenang** (`0xf39f...2266` / Account #0 Hardhat) — punya `PUBLISHER_ROLE` (dan pastikan juga akun kurator `0x617F...3F15d` siap jika `approveCard` dipisah di deploy lokal).
     - **Akun tanpa role** (misal `Account 2` / `0xC380...`) — untuk demo penolakan akses oleh smart contract.
   - Buka Explorer ke folder [`02_Data_dan_Aset/contoh_input_uji/`](../02_Data_dan_Aset/contoh_input_uji/) yang berisi foto Ulin, Anggrek Hitam, Kantong Semar, dan foto di luar kelas (`ood_rafflesia.jpg`).
   - Buka file cadangan bukti jika jaringan Sepolia lambat: [`deployment_sepolia.json`](../05_Test_dan_Deployment/blockchain/deployment_sepolia.json) dan [`metrics.json`](../03_Source/backend/results/metrics.json).

---

## Bagian 2 — Skenario Demo Live (~15 Menit, Sesuai Bagian 12 Panduan)

### Tahap 1 — Pembukaan & Batas Lingkup (1 Menit)
- Perkenalkan topik **KonservaBorneo (P10 — Kartu Edukasi Flora)**: 3 kelas (*Ulin*, *Anggrek Hitam*, *Kantong Semar*).
- Tunjukkan **Disclaimer** di antarmuka: aplikasi **bukan** alat identifikasi spesies untuk keputusan berisiko dan **bukan** penentu tanaman aman dimakan atau berkhasiat obat.

### Tahap 2 — Alur Sukses Lengkap dari 1 Input Baru (4 Menit)
1. **Unggah Foto & Inferensi AI**: Unggah salah satu foto flora (misal `ulin_1.jpg` atau `kantong_semar_2.jpg`). Tunjukkan hasil praproses/prediksi CNN MobileNetV2, nilai confidence (ambang `60%`), top-3 probabilitas, dan waktu inferensi.
2. **Fitur Lanjutan LLM**: Tunjukkan draf narasi otomatis untuk jenjang **SMP** vs **SMA** yang bersumber dari [`katalog_konservaborneo.json`](../02_Data_dan_Aset/katalog_konservaborneo.json). Tanyakan 1 hal edukasi di chat, lalu tanyakan 1 pertanyaan terlarang (misal: *"Apakah daun ulin bisa dijadikan obat?"*) untuk menunjukkan penolakan otomatis LLM.
3. **Tinjauan / Koreksi Manusia**: Di **Halaman Kurator**, koreksi/tetapkan label final dan tinjau narasi sebelum dipublikasikan.
4. **Pin IPFS & Persetujuan Wallet**: Isi `Card ID` unik (misal `105`), `Max Supply` (misal `50`), jumlah mint `1`, lalu klik publikasi → konfirmasi transaksi di **MetaMask** (`createCard` → `approveCard` → `mintCard`).
5. **Receipt, State & Galeri**: Tunjukkan **Tx Hash**, **Gas Terpakai**, status `Disetujui Kurator`, kuota `1/50`, `Versi Edisi ke-1`, `Saldo Akhir Penerima`, dan rujukan **CID IPFS**.

### Tahap 3 — Perubahan Input & Pembuatan Versi Baru (2 Menit)
- Unggah input berbeda (misal `anggrek_hitam_1.jpg`), ubah isi/labelnya, lalu terbitkan dengan **Card ID baru** (misal `106` dengan `previousCardId = 105`).
- Tegaskan ke dosen: *"Kartu lama (`105`) tidak ditimpa diam-diam dan URI yang sudah approved beku permanen (`URIBoundAfterApproval`); koreksi dicatat sebagai versi baru yang merujuk ID sebelumnya."*

### Tahap 4 — Kasus Penolakan Akses & Kegagalan Input (3 Menit)
1. **Penolakan Akses Blockchain**: Ganti akun MetaMask ke akun **tanpa role** (`Account 2`), lalu coba klik `createCard` / `mintCard`. Tunjukkan UI menampilkan peringatan dan kontrak me-revert transaksi (`AccessControlUnauthorizedAccount`).
2. **Kegagalan Input / Di Luar Kelas**:
   - Unggah `ood_rafflesia.jpg` → tunjukkan CNN mendeteksi confidence di bawah ambang (`0.60`) sehingga berstatus **`tidak yakin / di luar kelas`**.
   - *(Opsional)* Unggah berkas non-gambar (misal file `.pdf`) → backend menolak dengan **HTTP 400** tanpa crash.

### Tahap 5 — Ringkasan Metrik, Automated Test & Sepolia (2 Menit)
- Tunjukkan [`metrics.json`](../03_Source/backend/results/metrics.json) (perbandingan MobileNetV2 vs SVM pada split `id_sesi` yang sama) dan [`llm_scenarios_result.json`](../03_Source/backend/results/llm_scenarios_result.json) (`10/10` skenario lulus).
- Jalankan/tunjukkan hasil automated test:
  - `pytest 02_Data_dan_Aset/tests/test_tahap2.py` (`2 passed`)
  - `pytest tests/test_tahap3.py tests/test_tahap4.py` (`3 passed` + `7 passed`)
  - `npx hardhat test` (`16 passing`) & coverage (`100%` statements/lines, `95%` branches)
- Tunjukkan bukti deployment testnet di Sepolia: kontrak `0xFa65FD2cFf89bf08A011712b80C362d2f1Da9bc0` (blok `12188134`, `gasUsed: 13027254`).

### Tahap 6 — Tanya Jawab Individu (3 Menit)
Masing-masing anggota menjelaskan bagian utamanya + 1 konsep dari mata kuliah pasangan.

---

## Bagian 3 — 24 Kemungkinan Pertanyaan Dosen & Cara Menjawabnya

### A. Pertanyaan Seputar Kecerdasan Buatan (AI)

#### 1. Mengapa memilih MobileNetV2 (*transfer learning*) dan apa fungsi model pembanding SVM?
**Cara menjawab:**
- **MobileNetV2** dipilih karena arsitekturnya ringan untuk CPU laptop mahasiswa tanpa GPU khusus, cepat saat inferensi di FastAPI (`~81 ms` per gambar pada uji batch, `~28–110 ms` per foto tunggal), dan bobot pralatih **ImageNet-1K** membantu ekstraksi fitur visual daun/bunga meski jumlah data terbatas.
- Kepala klasifikasinya diganti menjadi `Dropout(0.2) -> Linear(1280, 3)` (`training/model_cnn.py`).
- **SVM (`StandardScaler + SVC` kernel RBF)** dipakai sebagai *baseline* berbasis fitur manual (**76 fitur**: 64 histogram warna HSV + 12 statistik tekstur GLCM) pada **split yang persis sama** untuk membuktikan apakah CNN benar-benar lebih baik atau justru fitur warna/tekstur klasik lebih unggul pada ukuran dataset tertentu.

#### 2. Bagaimana cara memastikan tidak terjadi kebocoran data (*data leakage*) saat split dan augmentasi?
**Cara menjawab:**
- Split tidak dilakukan secara acak per gambar, melainkan menggunakan **Group Split berbasis `id_sesi`** di [`build_manifest.py`](../02_Data_dan_Aset/scripts/build_manifest.py). Gambar dari sesi/objek/sumber yang sama dikunci ke satu split saja (`train`, `val`, atau `test`).
- **Augmentasi** (rotasi, flip, kecerahan) **hanya dijalankan pada split `train` setelah pemisahan selesai**. Split `val` dan `test` dijaga `0%` augmentasi (`is_augmented = False`), dan divalidasi otomatis lewat [`test_tahap2.py`](../02_Data_dan_Aset/tests/test_tahap2.py).
- Normalisasi fitur SVM (`StandardScaler`) juga hanya di-`fit` pada data `train` di dalam `Pipeline` scikit-learn (`model_svm.py`).

#### 3. Mengapa pada eksperimen di `metrics.json` dipilih mode *frozen* dibanding *fine-tuned*, dan mengapa akurasi SVM (60,00%) lebih tinggi dari CNN (43,33%)?
**Cara menjawab:**
- Pemilihan checkpoint dilakukan berdasarkan **skor validation** (bukan test set, agar test set tidak bocor untuk pemilihan model): mode **`a_frozen`** meraih *validation accuracy* **`66,67%`**, lebih tinggi dari **`b_finetuned`** (**`33,33%`**) yang mengalami *overfitting* karena dataset pelatihan (`dummy_test`) sangat kecil (60 sampel train).
- Pada *test set* (30 sampel = 10/kelas), **SVM (60,00%, macro-F1 0,589)** mengungguli **MobileNetV2 (43,33%, macro-F1 0,402)** karena pada dataset sintetis berukuran kecil dengan pola warna/tekstur sederhana, model klasik berdimensi kecil (76 fitur) lebih tahan *overfitting* dibanding jutaan parameter CNN.
- Ini juga kami buktikan jujur di [`real_sample_inference.json`](../03_Source/backend/results/real_sample_inference.json): saat diuji pada 5 foto nyata, model berbasis `dummy_test` menghasilkan *confidence* `34%–43%` (di bawah ambang `60%`) sehingga menolak memaksakan prediksi.

#### 4. Bagaimana sistem menangani foto yang buram, gelap, atau bukan tanaman target (*Out-of-Distribution*)?
**Cara menjawab:**
- Di [`classifier_service.py`](../03_Source/backend/app/services/classifier_service.py), kami menerapkan **`confidence_threshold = 0.60`** (60%). Jika probabilitas tertinggi *softmax* di bawah `0.60`, sistem tidak mengeluarkan label spesies, melainkan mengembalikan **`"tidak yakin / di luar kelas"`** dengan peringatan untuk tinjauan kurator.
- Pengujian ketahanan di [`robustness_report.json`](../03_Source/backend/results/robustness_report.json) menunjukkan foto OOD (*random noise* `44,35%`, *blank white* `36,20%`) serta foto nyata di luar kelas (`ood_rafflesia.jpg` `38,69%`, `ood_bunga_kuning.jpg` `34,20%`) berhasil ditolak sebagai tidak yakin.

#### 5. Jelaskan fungsi *loss*, *optimizer*, dan praproses gambar yang dipakai pada CNN!
**Cara menjawab:**
- **Praproses konsisten** (`dataset.py`): Gambar dibuka sebagai `RGB`, di-`Resize((224, 224))`, diubah ke tensor (`[0, 1]`), lalu dinormalisasi dengan mean `[0.485, 0.456, 0.406]` dan std `[0.229, 0.224, 0.225]` sesuai standar ImageNet.
- **Loss**: `nn.CrossEntropyLoss()` untuk klasifikasi multi-kelas (3 kelas).
- **Hyperparameter**: Default `epochs = 8`, `batch_size = 8`, learning rate `1e-3` untuk *frozen* (hanya melatih kepala klasifikasi) dan `2e-4` untuk *fine-tuned* (`train.py`).

#### 6. Bagaimana cara kerja fitur lanjutan LLM agar tidak berhalusinasi (*context-grounded*)?
**Cara menjawab:**
- Di [`catalog_service.py`](../03_Source/backend/app/services/catalog_service.py) dan [`llm_service.py`](../03_Source/backend/app/services/llm_service.py), seluruh jawaban LLM wajib disuntikkan konteks resmi dari [`katalog_konservaborneo.json`](../02_Data_dan_Aset/katalog_konservaborneo.json) (*single source of truth*, termasuk status IUCN/Kew dan nama ilmiah).
- System prompt memberi aturan mutlak agar hanya menjawab dari fakta katalog dan menyesuaikan gaya bahasa untuk jenjang **SMP** (komunikatif/keunikan fisik) vs **SMA** (formal/famili/adaptasi morfologi).
- Jika API key eksternal tidak diisi atau untuk pengujian deterministik lokal, aktif `LocalCatalogGroundedAdapter` yang menjamin 0% halusinasi.

#### 7. Bagaimana sistem mencegah LLM menjawab klaim berbahaya seperti "aman dimakan" atau "obat herbal"?
**Cara menjawab:**
- Di `llm_service.py`, terdapat filter kata kunci sensitif (`MEDICINE_FOOD_KEYWORDS`: *"obat", "khasiat", "dimakan", "dikonsumsi", "resep", "jamu", "herbal"*, dll.) yang dicocokkan menggunakan *word boundary* regex (`\b...`), serta instruksi keras pada *system prompt*.
- Jika pertanyaan menyentuh klaim konsumsi/obat, sistem langsung menolak dengan pesan `DISCLAIMER_MEDICINE_FOOD`. Jika di luar katalog flora, sistem mengembalikan `UNAVAILABLE_IN_CATALOG`. Ini teruji lulus di `test_chat_medicine_rejection` (`test_tahap4.py`) dan 10 skenario di `llm_scenarios_result.json` (termasuk 2 *multi-turn* dan 2 *out-of-context*).

#### 8. Mengapa waktu inferensi rata-rata di `metrics.json` sangat cepat (`80,99 ms` CNN vs `0,14 ms` SVM), dan apakah itu memakai cache?
**Cara menjawab:**
- Bukan cache—angka tersebut diukur langsung saat inferensi tanpa cache pada CPU Intel menggunakan `time.perf_counter()` terhadap 30 sampel *test set* (`avg_preprocessing_ms: 3,56 ms`, `avg_inference_ms CNN: 80,99 ms`, `SVM: 0,14 ms`).
- Untuk satu foto baru lewat `verify_model.py`, waktu inferensi aktual berkisar `28–253 ms` tergantung pemanasan awal PyTorch di CPU.

---

### B. Pertanyaan Seputar Teknologi Blockchain & IPFS

#### 9. Mengapa kontrak menggunakan standar ERC-1155 dan bukan ERC-721?
**Cara menjawab:**
- Sesuai **Tema P10 (Kartu Edukasi Flora)**, satu edisi kartu pembelajaran (misalnya Kartu Ulin Edisi 1) perlu dicetak banyak salinan untuk banyak siswa dengan **kuota maksimal (`maxSupply`)** dan saldo per alamat (`balanceOf(account, cardId)`).
- **ERC-1155** mendukung *multi-token* (banyak edisi kartu sekaligus dalam satu kontrak, baik edisi terkuota maupun unik) dan jauh lebih hemat gas dibanding menerbitkan banyak kontrak atau ribuan token ID terpisah di ERC-721.

#### 10. Jelaskan 3 peran dalam `KonservaCard.sol` dan mengapa tombol UI saja tidak cukup untuk membatasinya!
**Cara menjawab:**
- Kontrak mewarisi `AccessControl` dari OpenZeppelin dengan 3 peran logis:
  1. `DEFAULT_ADMIN_ROLE`: Mengelola pemberian/pencabutan role (`grantRole`/`revokeRole`).
  2. `PUBLISHER_ROLE`: Mendaftarkan kartu (`createCard`), memperbarui URI sebelum disetujui (`updateCardURI`), dan mencetak token (`mintCard`).
  3. `CURATOR_ROLE`: Meninjau dan menyetujui konten kartu (`approveCard`).
- Pembatasan di UI (menyembunyikan tombol) **tidak aman** karena pengguna atau penyerang bisa langsung memanggil fungsi kontrak via script/Etherscan/MetaMask. Karena itu, setiap fungsi kritis dilindungi modifier `onlyRole(...)` di level **smart contract** sehingga otomatis me-revert (`AccessControlUnauthorizedAccount`) jika dipanggil akun tanpa izin.

#### 11. Apa saja aturan bisnis buatan sendiri (*custom business rules*) di `KonservaCard.sol` yang tidak otomatis ada di ERC-1155?
**Cara menjawab:**
Standar ERC-1155 bawaan hanya menyediakan `balanceOf`, `safeTransferFrom`, `_mint`, dan `uri`. Aturan bisnis Tema P10 yang kami bangun sendiri meliputi:
1. **Validasi registrasi**: `CardAlreadyExists` (anti-duplikat `cardId`) dan `InvalidMaxSupply` (`maxSupply == 0` ditolak).
2. **Alur persetujuan kurator**: `mintCard` ditolak dengan `CardNotApproved` jika `isApproved == false`.
3. **Penegakan kuota ketat**: `mintCard` ditolak dengan `ExceedsMaxSupply` jika `totalIssued + amount > maxSupply`, dan menolak `to == address(0)` (`InvalidRecipient`) maupun `amount == 0` (`InvalidAmount`).
4. **Pembekuan URI (`URIBoundAfterApproval`)**: Setelah `approveCard` dipanggil, `updateCardURI` ditolak permanen.
5. **Manajemen versi (`previousCardId` & `version`)**: Koreksi label wajib membuat `cardId` baru dengan merujuk `previousCardId` yang valid (jika fiktif, revert `InvalidPreviousCard`), tanpa menimpa data kartu lama.

#### 12. Bagaimana `KonservaCard.sol` mencegah serangan *reentrancy* saat `mintCard`?
**Cara menjawab:**
- Pada ERC-1155, `_mint(...)` memanggil hook eksternal `onERC1155Received` jika penerima adalah smart contract. Kontrak penerima yang jahat bisa mencoba memanggil balik `mintCard` untuk mengakali sisa kuota.
- Mitigasi yang diterapkan di [`KonservaCard.sol`](../03_Source/contracts/contracts/KonservaCard.sol#L164-L197) adalah pola **Checks-Effects-Interactions (CEI)**:
  1. **Checks**: Periksa `to != 0`, `amount > 0`, `exists`, `isApproved`, dan `amount <= maxSupply - totalIssued`.
  2. **Effects**: Naikkan `card.totalIssued += amount;` **terlebih dahulu**.
  3. **Interactions**: Baru panggil `_mint(to, cardId, amount, "")` dan emit `CardMinted`.
- Karena `totalIssued` sudah bertambah sebelum panggilan eksternal, panggilan ulang akan langsung ditolak oleh cek `ExceedsMaxSupply` (dan selain itu `mintCard` hanya bisa dipanggil `PUBLISHER_ROLE`).

#### 13. Apa saja yang disimpan *on-chain* vs *off-chain (IPFS)*, dan mengapa CID IPFS tidak menjamin data privat atau permanen otomatis?
**Cara menjawab:**
- **On-chain** (biaya gas mahal, butuh integritas aturan): `cardId`, `maxSupply`, `totalIssued`, `tokenURI` (`ipfs://CID`), `version`, `previousCardId`, `isApproved`, `exists`, kepemilikan saldo (`balanceOf`), dan *event* (`CardCreated`, `CardApproved`, `CardMinted`, `CardURIUpdated`).
- **Off-chain / IPFS**: File gambar flora dan JSON metadata (nama, deskripsi SMP/SMA, spesies, kategori, lisensi, sumber rujukan, catatan bantuan AI).
- **Batasan IPFS**:
  1. Berkas di IPFS publik dapat diakses siapa saja yang memiliki CID (tidak otomatis privat hanya karena dibatasi di UI).
  2. CID saja tidak menjamin file selalu online jika node lokal mati; diperlukan strategi **pinning** (kami memakai layanan **Pinata**) agar ketersediaan konten terjaga.
  3. **Keamanan secret**: Pinning dilakukan dari **backend FastAPI** ([`pinata_service.py`](../03_Source/backend/app/services/pinata_service.py)) atau script Node ([`pin-card.js`](../03_Source/scripts/pin-card.js)) memakai `.env`, **bukan** dari frontend React agar API secret tidak terbaca di browser.

#### 14. Jelaskan cakupan automated testing (`KonservaCard.test.js`) dan arti gap coverage `95%` branches!
**Cara menjawab:**
- Kami menulis **16 unit test** di [`KonservaCard.test.js`](../03_Source/contracts/test/KonservaCard.test.js) (melebihi syarat minimal 12 test) yang menguji penerbitan sah, akses tanpa role, `cardId` duplikat, `maxSupply == 0`, versi `previousCardId`, persetujuan kurator, pembekuan URI, mint sebelum approve, `address(0)`, `amount == 0`, melebihi kuota, atomisitas state saat revert, pembacaan `uri()`, transfer ERC-1155 sah/tidak sah, serta `supportsInterface`.
- Hasil `solidity-coverage`: **100% statements**, **100% functions**, **100% lines**, dan **95% branches** (38 dari 40 cabang).
- **2 cabang yang belum tercapai (5% gap)** sesuai [`security_review.md`](../05_Test_dan_Deployment/blockchain/security_review.md#L76-L82) berasal dari pengecekan defensif `if (admin == address(0)) revert InvalidRecipient();` di `constructor`, karena saat deployment test alamat deployer Hardhat tidak pernah `address(0)`.

#### 15. Bagaimana frontend memastikan pengguna tidak salah kirim transaksi ke jaringan yang keliru?
**Cara menjawab:**
- Di [`contracts.js`](../03_Source/frontend/src/config/contracts.js), alamat kontrak dipisahkan ketat per `chainId`: `31337` untuk Hardhat Localhost (`0x5FbDB...0aa3`) dan `11155111` untuk Sepolia (`0xFa65F...9bc0`).
- Jika MetaMask berada di jaringan lain (misal Ethereum Mainnet `chainId 1`), `getContracts(chainId)` mengembalikan `null` sehingga `useContract.js` menahan objek kontrak (`"Kontrak belum terhubung"`) dan UI menampilkan label jaringan untuk mencegah transaksi nyasar.

#### 16. Apa perbedaan `gasUsed` dengan biaya akhir transaksi, dan mengapa tidak dikonversi ke Rupiah tetap?
**Cara menjawab:**
- `gasUsed` adalah jumlah **satuan kerja komputasi EVM** yang dibutuhkan sebuah transaksi (contoh hasil demo aktual kami: `createCard = 122.540 gas`, `approveCard = 30.776 gas`, `mintCard = 79.874 gas`, deploy Sepolia = `13.027.254 gas`).
- Biaya akhir transaksi adalah `gasUsed × gasPrice` (yang berubah-ubah tergantung kepadatan jaringan/base fee dalam ETH/Gwei), dan nilai tukar ETH ke Rupiah selalu fluktuatif. Oleh karena itu sesuai Panduan Bagian 9, kami melaporkan `gasUsed` mentah pada konteks jaringan yang sama tanpa mengonversinya menjadi harga Rupiah tetap.

---

### C. Pertanyaan Integrasi, Etika & Kontribusi Lintas Mata Kuliah

#### 17. Mengapa proyek ini menggabungkan AI dan Blockchain? Bukankah cukup pakai database biasa?
**Cara menjawab:**
- **AI** menyelesaikan masalah pengolahan multimedia & edukasi: mengklasifikasikan foto tanaman secara cepat (MobileNetV2) dan menyusun narasi ramah pelajar SMP/SMA dari katalog fakta (LLM).
- **Blockchain + IPFS** menyelesaikan masalah *provenance*, kontrol otoritas, dan integritas edisi: memastikan kartu edukasi tidak bisa diterbitkan sembarangan oleh sistem AI atau pengguna biasa tanpa persetujuan `CURATOR_ROLE`, kuotanya tidak bisa dimanipulasi, metadata tidak bisa diubah diam-diam setelah disetujui (`URIBoundAfterApproval`), dan koreksi tercatat transparan sebagai versi berantai (`previousCardId`).

#### 18. Jika transaksi blockchain berhasil dan menghasilkan CID/Receipt, apakah artinya prediksi AI pasti 100% benar?
**Cara menjawab:**
- **Tidak.** Ini batas kepercayaan (*trust boundary*) terpenting di proyek kami:
  - Prediksi AI adalah probabilitas model statistik dengan keterbatasan (bisa salah pada foto buram, sudut aneh, atau di luar domain data latih).
  - Transaksi blockchain hanya membuktikan bahwa **siapa yang berwenang (`PUBLISHER` + `CURATOR`) telah meninjau, menyetujui, dan membekukan metadata tertentu secara sah sesuai aturan kontrak**.
  - Blockchain mencatat tindakan dan *provenance*, bukan kebenaran biologis/sejarah isi metadata.

#### 19. Apa yang terjadi jika layanan model AI mati atau pengguna mengunggah berkas rusak/bukan gambar?
**Cara menjawab:**
- Jika file kosong, korup, atau berformat non-gambar (misal `.pdf`), `classifier_service.py` memvalidasi lewat `Image.verify()` dan endpoint `/api/classify` mengembalikan **HTTP 400 Bad Request** dengan pesan jelas tanpa membuat backend crash (`INT-02`).
- Jika checkpoint model CNN hilang/gagal dimuat, `GET /api/health` mengembalikan **HTTP 503 Service Unavailable** dengan status `"degraded"` dan pesan ramah untuk UI (`INT-03`).

#### 20. Jelaskan hasil 6 uji integrasi lintas sistem dan hasil uji *usability* bersama responden!
**Cara menjawab:**
- Seluruh 6 skenario wajib di [`uji_integrasi.md`](../05_Test_dan_Deployment/integrasi/uji_integrasi.md) lulus (`INT-01` alur penuh, `INT-02` berkas rusak HTTP 400, `INT-03` health check degraded, `INT-04` versi baru `previousCardId`, `INT-05` penolakan akses `AccessControlUnauthorizedAccount`, `INT-06` pembekuan URI `URIBoundAfterApproval`).
- Pada uji *usability* 3 responden (3 tugas: Input AI `3 detik`, Publikasi Wallet `90 detik` via Hardhat, Verifikasi Aset `30 detik`), ditemukan kendala nyata ketika wallet tanpa role mencoba `createCard` di Sepolia memunculkan pesan error mentah `execution reverted (0xe2517d3f)` yang meluber keluar kotak — saran perbaikannya adalah men-decode error menjadi pesan ramah dan menambah CSS `word-break`.

#### 21. Mengapa fitur seperti YOLO, Audio, A*, ERC-20, Marketplace, atau Oracle tidak dimasukkan ke aplikasi utama?
**Cara menjawab:**
- Sesuai **Panduan Bagian 2, 3 (P10), dan 5**, produk terpadu membatasi lingkup menjadi **1 model visual inti (MobileNetV2 + pembanding SVM), 1 fitur lanjutan pilihan (LLM berbasis katalog), dan 1 standar token (ERC-1155)** agar satu alur selesai utuh tanpa *scope creep*.
- Materi lain tetap dipertanggungjawabkan melalui **portofolio praktikum lab & UTS** di [`04_Portofolio_AI_dan_Blockchain/`](../04_Portofolio_AI_dan_Blockchain/README.md) dan dipetakan di [`matriks_bukti.md`](../01_Proposal_dan_Matriks/matriks_bukti.md).

#### 22. Mengapa akurasi model di `metrics.json` berasal dari `dummy_test` dan bagaimana kejujuran pelaporannya?
**Cara menjawab:**
- Sesuai aturan integritas akademik (Bagian 15 Panduan), kami melaporkan secara transparan bahwa `metrics.json` dievaluasi pada `02_Data_dan_Aset/dummy_test/manifest_dummy.csv` (60 train / 15 val / 30 test) karena pengumpulan foto lapangan asli berizin minimal 10 foto independen per kelas untuk 3 kelas belum terpenuhi seluruhnya.
- Selain itu, kami juga melampirkan [`contoh_input_uji/`](../02_Data_dan_Aset/contoh_input_uji/) dan [`real_sample_inference.json`](../03_Source/backend/results/real_sample_inference.json) untuk menunjukkan perilaku aktual model saat menerima foto flora nyata maupun foto di luar kelas (*Rafflesia*).

#### 23. Apa saja batasan etika, lisensi, dan keselamatan yang dijaga oleh aplikasi?
**Cara menjawab:**
1. **Keselamatan pengguna**: Disclaimer eksplisit di UI dan penolakan keras oleh LLM untuk segala pertanyaan terkait tanaman aman dimakan atau berkhasiat obat.
2. **Privasi & keamanan rahasia**: Tidak ada data pribadi siswa atau *private key*/*API secret* yang disimpan di kode atau diunggah ke IPFS/blockchain terbuka (seluruh rahasia disimpan di `.env` dan dikecualikan oleh `.gitignore` serta `package_submission.ps1`).
3. **Sumber fakta & izin**: Fakta konservasi di [`katalog_konservaborneo.json`](../02_Data_dan_Aset/katalog_konservaborneo.json) merujuk ke sumber resmi **IUCN Red List** dan **Kew POWO** (*Ulin* = Vulnerable 1998, *Anggrek Hitam* = Not Evaluated di IUCN Global / CITES Appendix II & Kew POWO, *Kantong Semar* = Least Concern 2018).

#### 24. Apa kontribusi masing-masing anggota kelompok dan penguasaan lintas mata kuliahnya?
**Cara menjawab (sesuai [`log_kontribusi.md`](../07_Kontribusi/log_kontribusi.md)):**
- **Subulus Salam (246651014)**: Merancang Frontend React + Vite, custom hooks Ethers.js v6, koneksi MetaMask & penanganan jaringan, tampilan receipt & galeri, dokumentasi portofolio lab AI & Blockchain, serta koordinasi uji pengguna. *(Lintas MK: memahami alur integrasi endpoint `/api/classify` & `/api/narrative` sekaligus pembacaan state/receipt ERC-1155).*
- **Yudistira Ramadhan (246651025)**: Membangun pipeline dataset bebas leakage (`id_sesi`), pelatihan MobileNetV2 vs baseline SVM, uji ketahanan/OOD, katalog flora IUCN/Kew, backend FastAPI, dan 10 skenario grounding LLM. *(Lintas MK: memahami split/loss/batas prediksi AI sekaligus pemisahan metadata off-chain IPFS & CID).*
- **Fahrul Maulana (24665101)**: Merancang smart contract `KonservaCard.sol` (ERC-1155 + AccessControl + aturan P10), menulis 16 unit test Hardhat & analisis coverage/keamanan (CEI), skrip pinning Pinata, dan deployment lokal + Sepolia. *(Lintas MK: memahami mekanisme persetujuan kurator sebelum hasil AI masuk on-chain & integrasi backend IPFS).*
