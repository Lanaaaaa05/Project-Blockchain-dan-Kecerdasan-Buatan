# Matriks Pemetaan Bukti Proyek Terpadu (KonservaBorneo)

> **Mata Kuliah**: Kecerdasan Buatan & Teknologi Blockchain  
> **Tema**: P10 — DApp Kartu Edukasi Flora Kalimantan  
> **Program Studi**: D4 Teknik Informatika Multimedia, Politeknik Negeri Samarinda  
> **Status**: `direncanakan` | `tersedia` | `diperiksa` | `perlu perbaikan`

---

## 1. Matriks Mata Kuliah: Kecerdasan Buatan (AI)

| ID | Minggu / Topik | Target Capaian & Artefak | Lokasi Bukti | Status |
|---|---|---|---|---|
| AI-M01 | Minggu 1: Konsep & Ideasi | Identifikasi masalah konservasi flora endemik Kalimantan & pemilihan 3 spesies target (Ulin, Anggrek Hitam, Kantong Semar). | [`01_Proposal_dan_Matriks/`](README.md) | tersedia |
| AI-M02 | Minggu 2: Akuisisi Data | Pengumpulan dataset awal, perizinan gambar, dan format manifest. | [`02_Data_dan_Aset/`](../02_Data_dan_Aset/template_manifest.csv) | tersedia |
| AI-M03 | Minggu 3: Kurasi Data & Etika | Penyusunan katalog fakta resmi IUCN/Kew/CITES dan pencegahan klaim liar obat/makanan. | [`02_Data_dan_Aset/katalog_konservaborneo.json`](../02_Data_dan_Aset/katalog_konservaborneo.json) | tersedia |
| AI-M04 | Minggu 4: Praproses Data | Script validasi integritas gambar, split rasio 70:15:15 bebas data leakage, normalisasi input. | [`02_Data_dan_Aset/scripts/`](../02_Data_dan_Aset/scripts/check_dataset.py) | tersedia |
| AI-M05 | Minggu 5: Desain Arsitektur CNN | Perancangan arsitektur Transfer Learning MobileNetV2 dengan Dropout dan classifier head. | [`03_Source/backend/training/model_cnn.py`](../03_Source/backend/training/model_cnn.py) | tersedia |
| AI-M06 | Minggu 6: Baseline Pembanding | Pembangunan model Machine Learning pembanding (SVM) untuk tolok ukur efektivitas transfer learning. | [`03_Source/backend/training/model_svm.py`](../03_Source/backend/training/model_svm.py) | tersedia |
| AI-M07 | Minggu 7: Training & Fine-Tuning | Pelatihan model CNN, augmentasi pada train set, Early Stopping dan simpan checkpoint `best_model.pt`. | [`03_Source/backend/models/`](../03_Source/backend/models/best_model.pt) | tersedia |
| AI-M08 | Minggu 8: UTS / Evaluasi Metrik | Perhitungan akurasi, Precision, Recall, Macro F1-Score, dan matriks konfusi aktual. | [`03_Source/backend/results/metrics.json`](../03_Source/backend/results/metrics.json) | tersedia |
| AI-M09 | Minggu 9: Analisis Error & Robustness | Uji ketahanan terhadap blur, noise, brightness, dan pencatatan misklasifikasi. | [`03_Source/backend/results/robustness_report.json`](../03_Source/backend/results/robustness_report.json) | tersedia |
| AI-M10 | Minggu 10: Integrasi LLM Grounded | Perancangan fitur narasi edukasi SMP/SMA berbasis retrieval katalog fakta resmi (anti-halusinasi). | [`03_Source/backend/app/services/llm_service.py`](../03_Source/backend/app/services/llm_service.py) | tersedia |
| AI-M11 | Minggu 11: Evaluasi 10 Skenario LLM | Pengujian otomatis 10 skenario respons narasi & chat (grounding, tolak obat/makanan, multi-turn). | [`03_Source/backend/results/llm_scenarios_result.json`](../03_Source/backend/results/llm_scenarios_result.json) | tersedia |
| AI-M12 | Minggu 12: Backend API Serving | Penyediaan endpoint RESTful FastAPI (`/api/classify`, `/api/narrative`, `/api/health`). | [`03_Source/backend/app/main.py`](../03_Source/backend/app/main.py) | tersedia |
| AI-M13 | Minggu 13: Uji Batas & Error Handling | Penanganan input rusak, file non-gambar, payload kosong tanpa membuat crash server. | [`05_Test_dan_Deployment/integrasi/`](../05_Test_dan_Deployment/integrasi/uji_integrasi.md) | tersedia |
| AI-M14 | Minggu 14: Integrasi Frontend AI | Tampilan UI Halaman Siswa untuk upload gambar dan visualisasi confidence label. | [`03_Source/frontend/src/pages/StudentPage.jsx`](../03_Source/frontend/src/pages/StudentPage.jsx) | tersedia |
| AI-M15 | Minggu 15: Usability Testing AI | Uji penerimaan pengguna terhadap ketepatan narasi edukasi dan interaksi antarmuka. | [`05_Test_dan_Deployment/integrasi/uji_integrasi.md`](../05_Test_dan_Deployment/integrasi/uji_integrasi.md) | tersedia |
| AI-M16 | Minggu 16: UAS & Portofolio AI | Finalisasi laporan AI, analisis limitasi, dan portofolio komputasi. | [`06_Laporan_dan_Demo/`](../06_Laporan_dan_Demo/README.md) | direncanakan |

---

## 2. Matriks Mata Kuliah: Teknologi Blockchain

| ID | Minggu / Topik | Target Capaian & Artefak | Lokasi Bukti | Status |
|---|---|---|---|---|
| BC-M01 | Minggu 1: Perancangan Arsitektur DApp | Pemilihan standar token ERC-1155 untuk efisiensi kartu multi-edisi flora Kalimantan. | [`01_Proposal_dan_Matriks/`](README.md) | tersedia |
| BC-M02 | Minggu 2: Skema Metadata & IPFS | Desain format JSON metadata NFT terdesentralisasi memuat lisensi, taksonomi, dan provenance AI. | [`03_Source/scripts/ipfs-output.json`](../03_Source/scripts/ipfs-output.json) | tersedia |
| BC-M03 | Minggu 3: Kontrol Akses (AccessControl) | Perancangan role `DEFAULT_ADMIN_ROLE`, `PUBLISHER_ROLE`, dan `CURATOR_ROLE`. | [`03_Source/contracts/contracts/KonservaCard.sol`](../03_Source/contracts/contracts/KonservaCard.sol#L22) | tersedia |
| BC-M04 | Minggu 4: Pembekuan URI & Integritas | Logika smart contract untuk membekukan tokenURI secara permanen setelah kartu disetujui kurator. | [`03_Source/contracts/contracts/KonservaCard.sol`](../03_Source/contracts/contracts/KonservaCard.sol#L170) | tersedia |
| BC-M05 | Minggu 5: Logika Versi Kartu | Penerapan mekanisme revisi kartu baru (`previousCardId`) tanpa menimpa histori kartu lama. | [`03_Source/contracts/contracts/KonservaCard.sol`](../03_Source/contracts/contracts/KonservaCard.sol#L110) | tersedia |
| BC-M06 | Minggu 6: Penegakan Kuota & CEI | Validasi `totalIssued + amount <= maxSupply` dan pola Checks-Effects-Interactions anti-reentrancy. | [`03_Source/contracts/contracts/KonservaCard.sol`](../03_Source/contracts/contracts/KonservaCard.sol#L164) | tersedia |
| BC-M07 | Minggu 7: Unit Testing Smart Contract | 16 skenario pengujian komprehensif menguji seluruh aturan bisnis dan revert kustom. | [`03_Source/contracts/test/KonservaCard.test.js`](../03_Source/contracts/test/KonservaCard.test.js) | tersedia |
| BC-M08 | Minggu 8: UTS / Code Coverage | Pengukuran cakupan kode dengan `solidity-coverage` (100% Statements, 95% Branch Coverage). | [`03_Source/contracts/coverage.json`](../03_Source/contracts/coverage.json) | tersedia |
| BC-M09 | Minggu 9: Security Review & Gas Optimization | Analisis keamanan kontrak, penghematan gas dengan Custom Error, dan pemetaan ancaman. | [`05_Test_dan_Deployment/blockchain/security_review.md`](../05_Test_dan_Deployment/blockchain/security_review.md) | tersedia |
| BC-M10 | Minggu 10: Scripting Pinning IPFS | Otomasi pengunggahan aset gambar dan metadata ke Pinata IPFS dari backend kurator. | [`03_Source/scripts/pin-card.js`](../03_Source/scripts/pin-card.js) | tersedia |
| BC-M11 | Minggu 11: Deployment Lokal (Hardhat Node) | Script deploy kontrak ke node lokal dan pencatatan artefak deployment. | [`03_Source/contracts/deployments/hardhat.json`](../03_Source/contracts/deployments/hardhat.json) | tersedia |
| BC-M12 | Minggu 12: Deployment Testnet Publik | Deployment kontrak ke Ethereum Sepolia Testnet terverifikasi on-chain. | [`03_Source/contracts/deployments/sepolia.json`](../03_Source/contracts/deployments/sepolia.json) | tersedia |
| BC-M13 | Minggu 13: Integrasi Ethers.js v6 | Pembuatan custom hook `useWallet` dan `useContract` untuk koneksi MetaMask reaktif. | [`03_Source/frontend/src/hooks/`](../03_Source/frontend/src/hooks/useContract.js) | tersedia |
| BC-M14 | Minggu 14: Halaman Kurator & Transaksi DApp | Antarmuka pembuatan edisi kartu, kurasi, dan minting langsung dari browser. | [`03_Source/frontend/src/pages/CuratorPage.jsx`](../03_Source/frontend/src/pages/CuratorPage.jsx) | tersedia |
| BC-M15 | Minggu 15: Verifikasi Receipt Transaksi | Komponen pelaporan gas used, transaction hash, dan update saldo token siswa. | [`03_Source/frontend/src/components/TxReceipt.jsx`](../03_Source/frontend/src/components/TxReceipt.jsx) | tersedia |
| BC-M16 | Minggu 16: UAS & Demonstrasi DApp | Rekaman video demo interaksi wallet on-chain dan pengumpulan laporan terpadu. | [`06_Laporan_dan_Demo/`](../06_Laporan_dan_Demo/README.md) | direncanakan |
