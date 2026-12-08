# Analisis Lengkap Proyek **KonservaBorneo** & Panduan Mendalam Bidang **Subulus Salam**

> **Proyek Terpadu**: Kecerdasan Buatan (TIM-501) & Teknologi Blockchain (TIM4201) — Tema P10  
> **Kelompok 10 — Kelas TIM5A** | D4 Teknik Informatika Multimedia, Politeknik Negeri Samarinda  
> **Anggota**: Subulus Salam (`246651014`), Yudistira Ramadhan (`246651025`), Fahrul Maulana (`24665101`)

---

## 1. Pengenalan Aplikasi

### A. Aplikasi Ini Tentang Apa?
**KonservaBorneo** adalah aplikasi web terdesentralisasi (**DApp / *Decentralized Application***) untuk edukasi konservasi flora endemik Kalimantan dalam bentuk **kartu edukasi digital berbasis NFT (ERC-1155)** yang menggabungkan **Deep Learning (CNN)**, **Large Language Model (LLM) ter-grounding katalog**, penyimpanan terdesentralisasi **IPFS**, dan **Smart Contract Ethereum**.

Aplikasi ini berfokus pada **3 kelas flora endemik Kalimantan**:
1. **Ulin** (*Eusideroxylon zwageri*)
2. **Anggrek Hitam** (*Coelogyne pandurata*)
3. **Kantong Semar** (*Nepenthes ampullaria*)

Alur kerja utama di dalam aplikasi berjalan secara utuh dari hulu ke hilir:
```text
Unggah Foto Flora -> Praproses & Klasifikasi CNN -> Draf Narasi LLM Berbasis Katalog
-> Tinjauan & Koreksi Kurator Manusia -> Pinning Metadata + Gambar ke IPFS (CID)
-> Persetujuan Wallet MetaMask -> Validasi Aturan Smart Contract (ERC-1155)
-> Receipt On-Chain, Status Kartu, & Galeri Kepemilikan
```

### B. Kegunaan Aplikasi
1. **Identifikasi Awal & Edukasi Interaktif untuk Siswa**: Pengguna/siswa dapat mengunggah foto flora, melihat prediksi spesies beserta tingkat keyakinannya (*confidence score*), lalu membaca narasi edukasi yang disesuaikan dengan jenjang **SMP** (santai dan komunikatif) atau **SMA** (formal dan saintifik).
2. **Kurasi & Penerbitan Kartu Edukasi Resmi**: Kurator/penerbit dapat meninjau hasil AI, mengoreksi narasi secara manual sebelum dipublikasikan, membekukan metadata ke IPFS, lalu mendaftarkan, menyetujui, dan mencetak (*mint*) kartu edukasi ke blockchain melalui MetaMask.
3. **Verifikasi Keaslian & Kuota Aset Digital**: Siapa pun dapat memeriksa status persetujuan kurator (`isApproved`), versi kartu (`version`, `previousCardId`), kuota pencetakan (`totalIssued / maxSupply`), tautan IPFS (`tokenURI`), serta saldo kepemilikan kartu (`balanceOf`) langsung dari smart contract.

> **Batas Lingkup (Disclaimer)**: Aplikasi ini **bukan** alat identifikasi spesies untuk keputusan berisiko tinggi dan **bukan** penentu tanaman aman dimakan atau berkhasiat obat. Prediksi AI dan transaksi blockchain tidak membuktikan kebenaran seluruh metadata.

### C. Manfaat Aplikasi
- **Bidang Pendidikan & Konservasi**: Memperkenalkan flora langka Kalimantan dengan cara interaktif serta membedakan penyampaian materi untuk tingkat SMP dan SMA.
- **Keandalan Informasi (Anti-Halusinasi AI)**: Narasi AI dikunci pada katalog resmi (`katalog_konservaborneo.json`) dan tetap melewati tinjauan kurator manusia sebelum dibekukan ke IPFS.
- **Transparansi & Integritas Data (Blockchain)**: Smart contract menjamin hanya akun berwenang (`PUBLISHER_ROLE` dan `CURATOR_ROLE`) yang dapat menerbitkan dan menyetujui kartu, URI tidak dapat diubah setelah disetujui, kuota tidak bisa dilanggar, dan koreksi label tidak menimpa histori kartu lama.
- **Pembelajaran Lintas Disiplin**: Mengintegrasikan dua bidang keilmuan (Kecerdasan Buatan dan Teknologi Blockchain) ke dalam satu produk nyata yang dapat diuji dan diaudit.

---

## 2. Teknologi, Bahasa, Model, dan Metode yang Digunakan

### A. Bahasa Pemrograman per Lapisan
| Lapisan | Bahasa Pemrograman | Keterangan |
|---|---|---|
| **Frontend (UI & Web3 Client)** | **JavaScript (ES Modules, JSX)**, **HTML5**, **CSS3** | React components, custom hooks, dan styling antarmuka. |
| **Backend & Pipeline AI** | **Python** (`3.14.7`) | REST API FastAPI, praproses citra, training/evaluasi model, dan service LLM. |
| **Smart Contract** | **Solidity** (`^0.8.24`) | Kontrak pintar `KonservaCard.sol` berstandar ERC-1155 + AccessControl. |
| **Testing, Script Deploy & Packaging** | **JavaScript (Node.js `v24.21.0`)**, **PowerShell** | Unit test Hardhat (Mocha/Chai), skrip deploy, pinning Pinata, dan pengemasan proyek (`package_submission.ps1`). |

### B. Framework, Library, dan Infrastruktur
- **Frontend (`03_Source/frontend/`)**:
  - **React** (`^18.2.0` / `18.3.1`) + **Vite** (`^5.0.0` / `5.4.21`)
  - **Ethers.js** (`^6.9.0` / `6.17.0`) untuk koneksi `BrowserProvider`, penandatanganan transaksi, pembacaan kontrak, dan event listener MetaMask.
- **Backend & AI (`03_Source/backend/`)**:
  - **FastAPI** (`0.165.0`) + **Uvicorn** (`0.54.0`) + `python-multipart` + `python-dotenv`
  - **PyTorch** (`2.15.0`) + **TorchVision** (`0.29.2`)
  - **scikit-learn** (`1.9.0`), **scikit-image** (`0.26.0`), **OpenCV**, **Pillow** (`12.3.0`), **Pandas** (`3.0.5`), **Matplotlib** (`3.11.1`)
  - **Pytest** (`9.0.2`) untuk pengujian otomatis API dan pipeline.
- **Blockchain & Penyimpanan Terdesentralisasi (`03_Source/contracts/`, `03_Source/scripts/`)**:
  - **Hardhat** (`2.29.2` / `^2.19.0`) & `@nomicfoundation/hardhat-toolbox` (Mocha, Chai, `solidity-coverage`)
  - **OpenZeppelin Contracts** (`^5.0.0` / `5.6.1`) — `ERC1155` dan `AccessControl`
  - **Pinata IPFS** — pinning gambar dan metadata JSON dari sisi backend/script (`POST /api/pin` dan `03_Source/scripts/pin-card.js`)
  - **Jaringan**: Hardhat Localhost (`chainId: 31337`) dan Ethereum **Sepolia Testnet** (`chainId: 11155111`, kontrak `0xFa65FD2cFf89bf08A011712b80C362d2f1Da9bc0`).

### C. Model AI yang Dipakai dalam Aplikasi
1. **Model Utama Klasifikasi Citra — MobileNetV2 (Deep Learning CNN)**:
   - Implementasi di `03_Source/backend/training/model_cnn.py`.
   - Menggunakan arsitektur **MobileNetV2** pretrained ImageNet-1K (`MobileNet_V2_Weights.DEFAULT`) dengan *custom classifier head*: `Dropout(p=0.2) -> Linear(1280, 3)`.
   - Checkpoint terbaik (`best_model.pt`) dipilih dari skema **Frozen Backbone** (akurasi validasi `66,67%`, lebih tinggi dari skema *Fine-Tuned* `33,33%`; akurasi test pada *dummy set* `43,33%`).
2. **Model Pembanding (Baseline) — Support Vector Machine (SVM)**:
   - Implementasi di `03_Source/backend/training/model_svm.py`.
   - Pipeline `scikit-learn`: `StandardScaler()` + `SVC(kernel="rbf", C=1.0, probability=True)` (`svm_baseline.joblib`), menghasilkan akurasi test `60,00%` dan macro-F1 `0,589` pada *dummy set* yang sama.
3. **Model Bahasa (LLM) — Multi-Provider Grounded LLM Service**:
   - Implementasi di `03_Source/backend/app/services/llm_service.py`.
   - **`LocalCatalogGroundedAdapter`** (default saat `LLM_PROVIDER=mock` / tanpa API key eksternal): adaptor deterministik yang ter-grounding langsung pada `02_Data_dan_Aset/katalog_konservaborneo.json`.
   - **`OpenAILLMAdapter`** (opsional saat `LLM_PROVIDER=openai` di `.env`): memanggil API OpenAI dengan model default **`gpt-4o-mini`** (`temperature=0.2`).

### D. Metode yang Digunakan
- **Split Dataset Bebas Kebocoran (*Leakage-Free Split*)**: Pembagian data berdasarkan `id_sesi` (`60` train / `15` validation / `30` test); augmentasi hanya dilakukan pada data `train` setelah split.
- **Praproses Citra CNN**: Resize `224x224`, konversi ke RGB & Tensor, dan normalisasi statistik ImageNet (`mean=[0.485, 0.456, 0.406]`, `std=[0.229, 0.224, 0.225]`).
- **Transfer Learning & Uji Ketahanan (*Robustness Testing*)**: Perbandingan *frozen backbone* vs *fine-tuned*, penggunaan *confidence threshold* untuk menandai prediksi ragu (`is_uncertain`), serta pengujian terhadap gambar blur, noise, dan *out-of-distribution* (OOD).
- **Ekstraksi Fitur Klasik (untuk SVM)**: Kombinasi fitur warna **HSV** dan tekstur **GLCM** (*Gray-Level Co-occurrence Matrix* via `graycomatrix` & `graycoprops`, total 76 fitur).
- **Context-Grounding & Guardrail LLM**: System prompt mengunci jawaban pada fakta katalog, menolak pertanyaan terkait khasiat obat/keamanan konsumsi (`MEDICINE_FOOD_KEYWORDS`), menolak topik di luar katalog, menyesuaikan gaya bahasa SMP/SMA, dan membatasi memori percakapan maksimal 6 pesan terakhir.
- **Rekayasa & Keamanan Smart Contract**:
  - **Role-Based Access Control (`AccessControl`)**: pemisahan `DEFAULT_ADMIN_ROLE`, `PUBLISHER_ROLE`, dan `CURATOR_ROLE`.
  - **Pola Checks-Effects-Interactions (CEI)**: `totalIssued` diperbarui sebelum pemanggilan `_mint` untuk mencegah *reentrancy*.
  - **Pembekuan URI (*URI Freezing*)**: `updateCardURI` ditolak (`URIBoundAfterApproval`) setelah kartu disetujui kurator.
  - **Versioning Kartu**: koreksi label membuat `cardId` baru dengan referensi `previousCardId`, bukan menimpa data kartu lama.
  - **Custom Errors**: efisiensi gas dengan 10 custom errors spesifik (misal `CardAlreadyExists`, `CardNotApproved`, `ExceedsMaxSupply`, `URIBoundAfterApproval`).

---

## 3. Pembagian Peran Anggota Kelompok 10

| Anggota | NIM | Peran Utama & Modul Tanggung Jawab |
|---|---|---|
| **Subulus Salam** | `246651014` | **Frontend DApp (`03_Source/frontend/`)**, integrasi API AI + MetaMask/Ethers.js v6, UI halaman Siswa & Kurator, pengujian UI & koordinasi *usability testing* (`AI-15`, `BC-10`), serta penyedia berkas portofolio praktikum & UTS (`04_Portofolio_AI_dan_Blockchain/`). |
| **Yudistira Ramadhan** | `246651025` | **Pipeline AI & Backend (`02_Data_dan_Aset/`, `03_Source/backend/`)**: akuisisi & split dataset bebas leakage (`id_sesi`), penyusunan `katalog_konservaborneo.json`, training & evaluasi MobileNetV2 vs SVM + *robustness test*, implementasi REST API FastAPI, dan pengujian 10 skenario LLM grounded (`AI-01`, `AI-03`, `AI-04`, `AI-07`, `AI-13`, `AI-15`). |
| **Fahrul Maulana** | `24665101` *(tertulis 8 digit di log)* | **Smart Contract, IPFS & Deployment (`03_Source/contracts/`, `03_Source/scripts/`, `05_Test_dan_Deployment/blockchain/`)**: desain & implementasi `KonservaCard.sol` (ERC-1155 + AccessControl), 16 unit test Hardhat & coverage (`100%` statements/lines, `95%` branches), *security review*, skrip pinning Pinata (`pin-card.js`), dan deployment ke Hardhat lokal & Sepolia (`BC-01`, `BC-05`, `BC-07`, `BC-09`, `BC-11`, `BC-13`). |

---

## 4. Penjelasan Mendalam Bidang **Subulus Salam** (`246651014`)

Di proyek KonservaBorneo, **Subulus Salam** adalah **jembatan antara kecerdasan buatan (backend FastAPI), pengguna akhir (Siswa & Kurator), dan blockchain (MetaMask + `KonservaCard.sol`)**, sekaligus penyumbang seluruh artefak portofolio praktikum & UTS yang saat ini tersimpan di repositori.

### A. Rincian Kode Frontend yang Dikerjakan (`03_Source/frontend/src/`)
1. **Struktur Utama & Navigasi (`App.jsx`, `index.css`)**:
   - Mengelola perpindahan tab antara **Halaman Siswa** dan **Halaman Kurator**.
   - Menghubungkan hook `useWallet()` dengan `useContract(wallet.signer, wallet.chainId)` sehingga instance kontrak otomatis diperbarui mengikuti wallet dan jaringan aktif.
   - Menampilkan **Disclaimer Edukasi** permanen di footer serta chip alamat kontrak aktif.
2. **Manajemen Wallet MetaMask (`hooks/useWallet.js`, `components/WalletBar.jsx`)**:
   - Mendeteksi ketersediaan `window.ethereum`, memanggil `eth_requestAccounts` melalui `BrowserProvider` (Ethers.js v6), mengambil `chainId` dan `signer`.
   - Memasang event listener `accountsChanged` (otomatis memperbarui akun atau disconnect jika kosong) dan `chainChanged` (memuat ulang provider/halaman saat pindah jaringan).
   - `WalletBar.jsx` menampilkan alamat singkat (`0x1234...abcd`), nama jaringan (`Hardhat Localhost`, `Sepolia Testnet`, `Ethereum Mainnet`), serta badge role (`Admin`, `Publisher`, `Curator`).
3. **Interaksi Smart Contract (`hooks/useContract.js`, `config/contracts.js`)**:
   - Memilih alamat kontrak berdasarkan `chainId` aktif (`31337` -> `0x5FbDB2315678afecb367f032d93F642f64180aa3`; `11155111` -> `0xFa65FD2cFf89bf08A011712b80C362d2f1Da9bc0`) agar transaksi tidak terkirim ke jaringan yang salah.
   - Mengecek role akun secara paralel menggunakan `Promise.all` (`DEFAULT_ADMIN_ROLE`, `PUBLISHER_ROLE`, `CURATOR_ROLE`).
   - Menyediakan fungsi tulis (`createCard`, `approveCard`, `mintCard`) dan fungsi baca (`getCard`, `getBalance`).
4. **Integrasi API AI (`services/api.js`)**:
   - `classifyFlora(file)` mengirim `FormData` gambar ke `POST /api/classify`.
   - `generateNarrative(label, jenjang)` mengirim JSON `{ label, jenjang }` ke `POST /api/narrative`.
   - `checkHealth()` memanggil `GET /api/health`.
5. **Halaman Siswa (`pages/StudentPage.jsx`) & Pratinjau (`components/CardPreview.jsx`)**:
   - Unggah gambar (JPG/PNG/WebP), pratinjau lokal via `URL.createObjectURL`, pemilihan jenjang **SMP/SMA**, tampilan probabilitas 3 kelas (*top-3 confidence bars*), badge `Teridentifikasi` vs `Tidak Yakin`, narasi grounded beserta sumber rujukan, serta form cek kartu & saldo ERC-1155 berdasarkan `cardId`.
6. **Halaman Kurator (`pages/CuratorPage.jsx`) & Receipt (`components/TxReceipt.jsx`)**:
   - Menampilkan peringatan jika wallet belum terhubung atau tidak memiliki role `Publisher` / `Curator`.
   - Menyediakan stepper 3 tahap: Klasifikasi AI -> Koreksi Narasi -> Penerbitan NFT.
   - Menjalankan pipeline on-chain berurutan (`createCard` -> `approveCard` -> `mintCard`) dan menampilkan `TxReceipt` berisi `txHash` serta `gasUsed` tiap transaksi, serta menerjemahkan beberapa error umum kontrak ke pesan ramah pengguna.

### B. Portofolio Praktikum & UTS (`04_Portofolio_AI_dan_Blockchain/`)
Selain membangun frontend produk, seluruh berkas praktikum dan UTS di folder portofolio saat ini berasal dari Subulus Salam:
- **AI**: `M02` (BFS/DFS & A*), `M05` (K-Means & palet warna — 30 berkas), `M06` (ANN & MLP — 9 berkas), `M08_UTS` (UTS AI — 229 berkas), `M09` (YOLO — 1 berkas), `M10` (Audio MFCC & CNN — 106 berkas), dan `M11` (Neural Style Transfer & SR — 17 berkas).
- **Blockchain**: `M02` (Crypto Lab — 27 berkas), `M03` (Konsensus & Simulator — 33 berkas), `M04` (EVM, Gas & Remix — 11 berkas), `M06` (ERC-20 MediaCoin — 8 berkas), dan `M08_UTS` (Jawaban Teori & Laporan Praktik UTS — 15 berkas).

### C. Pengujian UI, Usability, & Catatan Perbaikan di Bagian Subulus
Subulus Salam bersama Yudistira mengoordinasikan uji usability pada 3 responden (`La ode Bistio Evandry`, `Muhamad Zaky Firdaus`, dan `Hanafi Purnama Yudi`) di [`uji_integrasi.md`](file:///d:/D/Development/Project/PakFarman/05_Test_dan_Deployment/integrasi/uji_integrasi.md). Dari analisis kode saat ini, ada **2 hal teknis** di frontend yang layak disempurnakan:
1. **Penanganan Error Selector `0xe2517d3f` & Word-Break**: Pada uji usability, akun tanpa role memicu `execution reverted (0xe2517d3f)` yang teksnya meluber keluar kotak error. Di `CuratorPage.jsx`, pengecekan error baru mencocokkan teks `"AccessControlUnauthorizedAccount"` (belum mencocokkan hex selector `0xe2517d3f`), dan `.tx-card.error` di `index.css` belum diberi `word-break: break-word` / `overflow-wrap: anywhere`.
2. **Integrasi Pinning IPFS di UI**: Backend sudah menyediakan `POST /api/pin`, tetapi `api.js` belum memanggilnya; di `CuratorPage.jsx`, `tokenURI` masih diisi manual (jika kosong otomatis memakai `ipfs://mock-cid-card-${cid}`).

---

## 5. Bank Pertanyaan & Jawaban Khusus Bidang **Subulus Salam** (18 Pertanyaan)

Berikut 18 pertanyaan teknis (meliputi Frontend React/Vite, Ethers.js v6, MetaMask, integrasi API AI, serta pemahaman lintas mata kuliah AI & Blockchain) beserta jawaban yang akurat sesuai implementasi aktual di proyek:

### Bagian 1: Arsitektur Frontend, React, & Integrasi API AI

**1. Mengapa frontend dipisah menjadi `StudentPage.jsx` dan `CuratorPage.jsx`?**  
**Jawaban:** Karena kedua pengguna memiliki hak akses dan alur kerja yang berbeda. Siswa hanya bersifat *read-only* dan eksploratif (mengunggah foto, melihat klasifikasi CNN + narasi LLM sesuai jenjang SMP/SMA, serta mengecek status/saldo kartu ERC-1155). Kurator/Penerbit memiliki alur transaksional yang sensitif: meninjau dan mengoreksi narasi botani, menentukan `cardId`, `maxSupply`, `tokenURI`, lalu menandatangani transaksi `createCard`, `approveCard`, dan `mintCard` di MetaMask.

**2. Bagaimana alur komunikasi frontend ke backend FastAPI saat pengguna mengunggah foto flora?**  
**Jawaban:** Di `services/api.js`, fungsi `classifyFlora(file)` membungkus berkas gambar ke dalam objek `FormData` dengan key `"file"` lalu mengirim request `POST` ke `${API_BASE}/api/classify` (default `http://localhost:8000`). Jika respons HTTP tidak OK (misal `400` untuk file corrupt/kosong atau `503` jika model belum siap), frontend menangkap `err.detail` dari JSON respons dan menampilkannya pada state `classifyError`.

**3. Bagaimana frontend menentukan bahwa hasil prediksi AI berstatus "Teridentifikasi" atau "Tidak Yakin"?**  
**Jawaban:** Frontend membaca properti boolean `classifyResult.is_uncertain` yang dikembalikan oleh endpoint `/api/classify` (dihitung di backend berdasarkan ambang batas *confidence*). Di `CardPreview.jsx`, jika `is_uncertain` bernilai `true`, UI menampilkan badge peringatan `⚠️ Tidak Yakin` dan memberi warna bar probabilitas sekunder agar pengguna/kurator tidak langsung mempercayai label secara mentah.

**4. Bagaimana mekanisme pemilihan jenjang SMP dan SMA memengaruhi output di frontend?**  
**Jawaban:** State `jenjang` (`"SMP"` atau `"SMA"`) dikirim melalui fungsi `generateNarrative(label, jenjang)` ke endpoint `POST /api/narrative`. Backend kemudian menyesuaikan *system prompt* dan ringkasan katalog yang dipakai LLM. Di UI `CardPreview.jsx`, hasil narasi ditampilkan bersama daftar rujukan (`narrative.sources`) dan catatan batas lingkup (`narrative.disclaimer`).

**5. Apa fungsi `URL.createObjectURL(selected)` di `StudentPage.jsx` dan `CuratorPage.jsx`?**  
**Jawaban:** Untuk membuat URL lokal sementara di memori browser agar foto flora yang baru dipilih pengguna dapat langsung ditampilkan sebagai pratinjau (`<img src={imagePreview} />`) sebelum atau saat proses inferensi berjalan, tanpa harus mengunggah ulang gambar dari server.

**6. Mengapa di `CuratorPage.jsx` kurator tetap diberi kolom edit narasi (`editedNarrative`) padahal LLM sudah menghasilkan draf?**  
**Jawaban:** Sesuai aturan proyek P10, AI hanya berperan sebagai asisten pembuat draf (*drafting*). Keputusan akhir dan verifikasi fakta botani tetap berada di tangan kurator manusia sebelum metadata dibekukan ke IPFS dan disetujui di blockchain.

---

### Bagian 2: Koneksi Wallet MetaMask & Ethers.js v6

**7. Apa perbedaan `BrowserProvider` di Ethers.js v6 yang dipakai pada `useWallet.js` dengan `JsonRpcProvider`?**  
**Jawaban:** `BrowserProvider(window.ethereum)` membungkus objek provider yang disuntikkan oleh ekstensi MetaMask di browser, sehingga frontend bisa meminta izin akun (`eth_requestAccounts`) dan memperoleh `Signer` untuk menandatangani transaksi secara interaktif oleh pengguna. `JsonRpcProvider` biasanya dipakai untuk koneksi node RPC langsung (seperti di skrip backend/Hardhat) tanpa interaksi popup MetaMask.

**8. Bagaimana aplikasi mendeteksi jika pengguna mengganti akun atau berpindah jaringan di MetaMask?**  
**Jawaban:** Di `useWallet.js`, `useEffect` mendaftarkan dua event listener pada `window.ethereum`:
- `accountsChanged`: jika array `accounts` kosong maka memanggil `disconnect()`, jika ada akun baru maka `setAccount(accounts[0])`.
- `chainChanged`: memperbarui `chainId` dan memanggil `window.location.reload()` agar `provider`, `signer`, dan instance kontrak tersinkronisasi ulang dengan jaringan yang baru.

**9. Mengapa `config/contracts.js` memetakan alamat kontrak berdasarkan `chainId`?**  
**Jawaban:** Untuk mencegah kesalahan fatal seperti mengirim transaksi ke alamat kontrak lokal (`31337`) saat MetaMask sedang aktif di Ethereum Sepolia (`11155111`), atau sebaliknya. Jika `getContracts(chainId)` mengembalikan `null` (misal pengguna berada di Mainnet `chainId: 1`), `contractAddress` menjadi `null` dan kontrak tidak diinisialisasi.

**10. Bagaimana frontend mengetahui apakah akun MetaMask yang terhubung adalah Admin, Publisher, atau Curator?**  
**Jawaban:** Di `useContract.js`, setiap kali `signer` atau `contractAddress` berubah, frontend memanggil `DEFAULT_ADMIN_ROLE()`, `PUBLISHER_ROLE()`, dan `CURATOR_ROLE()` dari kontrak, lalu mengecek kepemilikannya terhadap alamat wallet aktif menggunakan `instance.hasRole(role, address)` secara paralel lewat `Promise.all`. Hasilnya disimpan di state `roles` (`{ isAdmin, isPublisher, isCurator }`) untuk ditampilkan di `WalletBar.jsx` dan dipakai sebagai peringatan akses di `CuratorPage.jsx`.

**11. Mengapa `useContract.js` hanya memakai ABI minimal (`KONSERVA_ABI`), bukan file ABI penuh 900+ baris?**  
**Jawaban:** Di Ethers.js v6, `Human-Readable ABI` memungkinkan kita hanya mendeklarasikan signature fungsi dan event yang benar-benar dipanggil oleh UI (`createCard`, `approveCard`, `mintCard`, `getCard`, `balanceOf`, `hasRole`, dan event terkait). Ini membuat kode frontend lebih ringkas, mudah dibaca, dan tidak membebani bundle Vite, selama signature fungsi dan tipenya sama persis dengan kontrak `KonservaCard.sol`.

**12. Bagaimana proses penandatanganan hingga konfirmasi transaksi (`tx.wait()`) ditangani di `useContract.js`?**  
**Jawaban:** Saat memanggil fungsi tulis seperti `contract.createCard(...)`, MetaMask memunculkan popup konfirmasi untuk pengguna. Setelah pengguna menyetujui, fungsi mengembalikan objek `tx` (transaksi masuk mempool). Frontend kemudian memanggil `await tx.wait()` untuk menunggu transaksi masuk ke blok, lalu mengembalikan `{ tx, receipt, gasUsed: receipt.gasUsed.toString() }` ke `TxReceipt.jsx`.

---

### Bagian 3: Error Handling, Keamanan UI, & Pemahaman Lintas Mata Kuliah

**13. Apa yang terjadi di UI jika wallet tanpa `PUBLISHER_ROLE` atau `CURATOR_ROLE` tetap nekat menekan tombol penerbitan di `CuratorPage.jsx`?**  
**Jawaban:** Meskipun UI menampilkan banner peringatan bahwa akun tidak berwenang, validasi keamanan sesungguhnya tetap ditegakkan oleh smart contract. Saat transaksi dikirim, kontrak akan me-revert transaksi dengan custom error `AccessControlUnauthorizedAccount`. Di sisi UI, `CuratorPage.jsx` menangkap error pada blok `catch` dan menampilkannya di `TxReceipt` dengan status `Transaksi Ditolak`. *(Catatan perbaikan dari uji usability: perlu menambahkan pengecekan hex selector `0xe2517d3f` dan CSS `word-break: break-word` agar error mentah RPC tidak meluber dari kotak).*

**14. Mengapa di `CuratorPage.jsx` fungsi `handleFullPipeline` menjalankan `createCard` -> `approveCard` -> `mintCard` dalam tiga transaksi terpisah, bukan satu kali klik langsung mint?**  
**Jawaban:** Karena secara aturan bisnis P10, pembuatan edisi (`createCard` oleh `PUBLISHER_ROLE`), persetujuan & pembekuan URI (`approveCard` oleh `CURATOR_ROLE`), dan pencetakan token (`mintCard` oleh `PUBLISHER_ROLE`) adalah tahap tata kelola yang terpisah. Dalam skenario produksi nyata, Publisher dan Curator bisa merupakan dua wallet/orang yang berbeda.

**15. Apa peran IPFS (`tokenURI`) bagi tampilan galeri/cek kartu di frontend, dan apa risiko jika memakai `ipfs://mock-cid-...`?**  
**Jawaban:** `tokenURI` di smart contract menyimpan pointer permanen ke metadata JSON dan gambar kartu di IPFS agar data berat tidak disimpan langsung di blockchain yang mahal gas-nya. Jika `CuratorPage.jsx` dibiarkan memakai fallback `ipfs://mock-cid-card-${cid}`, maka CID tersebut bukan konten nyata di jaringan IPFS dan tidak dapat diverifikasi oleh publik. Karena itu untuk bukti produksi, `tokenURI` wajib diisi CID asli hasil pinning Pinata.

**16. Mengapa frontend tidak boleh menyimpan Pinata API Secret atau Private Key deployer di file `.env` Vite (`VITE_*`)?**  
**Jawaban:** Karena seluruh variabel lingkungan dengan awalan `VITE_` akan di-bundle ke kode JavaScript sisi klien (*client-side*) dan dapat dilihat siapa saja melalui DevTools browser. Oleh sebab itu, pinning Pinata diletakkan di backend FastAPI (`/api/pin`) atau skrip server (`pin-card.js`), sedangkan penandatanganan transaksi pengguna di frontend dilakukan melalui MetaMask tanpa pernah menyentuh private key di kode.

**17. (Lintas MK — AI) Jika hasil uji model CNN MobileNetV2 di *dummy set* hanya mencapai akurasi test `43,33%` (lebih rendah dari SVM `60,00%`), bagaimana UI frontend menyikapi keterbatasan tersebut?**  
**Jawaban:** Frontend tidak menyembunyikan atau memanipulasi skor keyakinan: `CardPreview.jsx` menampilkan probabilitas semua 3 kelas, menandai status `Tidak Yakin` jika di bawah threshold, menyediakan halaman kurator agar manusia tetap mengoreksi label/narasi sebelum masuk blockchain, serta menampilkan disclaimer tegas di footer bahwa prediksi AI bukan alat identifikasi untuk keputusan berisiko tinggi.

**18. (Lintas MK — Blockchain) Bagaimana cara mengecek dari frontend bahwa kartu versi baru (koreksi label) tidak menimpa kartu lama?**  
**Jawaban:** Pada `StudentPage.jsx` dan `CardPreview.jsx`, pemanggilan `getCard(cardId)` mengembalikan tuple struct `Card` yang memuat field `version` dan `previousCardId`. Kartu perdana memiliki `version = 1` dan `previousCardId = 0`, sedangkan kartu hasil koreksi memiliki `cardId` baru dengan `version` yang bertambah dan `previousCardId` yang menunjuk ke ID kartu lama, sementara data kartu lama tetap utuh di storage kontrak.
