# Log Kontribusi Anggota Kelompok 10 (Kelas TIM5A) — KonservaBorneo

> **Aturan**: Setiap anggota wajib mencatat kontribusi nyata baik di modul **Kecerdasan Buatan (AI)** maupun **Teknologi Blockchain** untuk penilaian terpadu. Jam aktual dan review silang dicatat secara jujur sesuai pekerjaan nyata.

---

## 1. Identitas Anggota Kelompok

| No | Nama Lengkap | NIM | Kelas | Peran Utama |
|---|---|---|---|---|
| 1 | Subulus Salam | 246651014 | TIM5A | Frontend DApp (React + Vite, MetaMask, Ethers.js v6) & Pengujian UI |
| 2 | Yudistira Ramadhan | 246651025 | TIM5A | Pipeline AI (Dataset bebas leakage, MobileNetV2, SVM, FastAPI, Grounded LLM) |
| 3 | Fahrul Maulana | 24665101 | TIM5A | Smart Contract (ERC-1155, 16 Unit Test, Coverage, Pinning IPFS, Deployment) |

---

## 2. Log Kontribusi Individual

| Tanggal | Nama Anggota | Modul (AI / Blockchain) | Rincian Pekerjaan Teknis | Artefak / Commit Terkait | Jam Aktual | Review Silang Oleh | Tindak Lanjut / Status |
|---|---|---|---|---|---|---|---|
| 2026-11-20 | Yudistira Ramadhan | AI | Akuisisi dataset uji awal, script validasi & split bebas leakage (`id_sesi`), serta penyusunan katalog fakta flora Kalimantan. | `02_Data_dan_Aset/katalog_konservaborneo.json` | 4.5 | Subulus Salam | Selesai & divalidasi |
| 2026-11-20 | Fahrul Maulana | Blockchain | Perancangan arsitektur smart contract ERC-1155 (`KonservaCard.sol`) & skema `AccessControl` 3 peran + aturan kuota, pembekuan URI, dan versi. | `03_Source/contracts/contracts/KonservaCard.sol` | 5.0 | Yudistira Ramadhan | Selesai & divalidasi |
| 2026-11-21 | Yudistira Ramadhan | AI | Pelatihan transfer learning MobileNetV2 vs baseline SVM, evaluasi metrik aktual, & uji ketahanan blur/noise/OOD. | `03_Source/backend/results/metrics.json` | 6.0 | Fahrul Maulana | Metrik aktual tercatat |
| 2026-11-21 | Fahrul Maulana | Blockchain | Implementasi 16 unit test Hardhat, custom error, dan pengukuran coverage (`100%` statements, `95%` branch). | `03_Source/contracts/test/KonservaCard.test.js` | 6.5 | Subulus Salam | 16/16 test lulus |
| 2026-11-22 | Yudistira Ramadhan | AI + Backend | Integrasi endpoint FastAPI (`/api/classify`, `/api/narrative`, `/api/health`) dan evaluasi 10 skenario grounding LLM. | `03_Source/backend/app/main.py` | 5.0 | Fahrul Maulana | 10/10 skenario lulus |
| 2026-11-22 | Fahrul Maulana | Blockchain | Skrip pinning IPFS Pinata, deployment lokal (Hardhat) & Sepolia (`0xFa65...9bc0`), serta verifikasi alur demo. | `05_Test_dan_Deployment/blockchain/deployment_sepolia.json` | 5.5 | Yudistira Ramadhan | Terverifikasi di Sepolia |
| 2026-11-22 | Subulus Salam | Frontend + Integrasi AI/BC | Pembangunan antarmuka React + Vite (`StudentPage`, `CuratorPage`, `TxReceipt`), custom hooks Ethers.js v6, koneksi MetaMask, dan disclaimer UI. | `03_Source/frontend/src/` | 7.0 | Yudistira Ramadhan & Fahrul Maulana | Build sukses & terhubung |
| 2026-12-04 | Subulus Salam, Yudistira Ramadhan, Fahrul Maulana | Dokumentasi & Presentasi | Penyusunan Laporan Akhir, Slide Presentasi (10 halaman), dan pengorganisasian berkas paket pengumpulan. | `06_Laporan_dan_Demo/` | 6.0 | Kelompok 10 | Laporan PDF, Slide, & Usability Test selesai (menunggu tautan video demo) |

---

## 3. Catatan Kontribusi Lintas Mata Kuliah (Tanya Jawab Individu)

Sesuai rubrik penilaian individu pada modul (Bagian 10 & 13), setiap anggota memahami komponen AI **dan** Blockchain:
- **Subulus Salam (246651014)**: Menjelaskan integrasi frontend dengan API inferensi AI (`/api/classify`, `/api/narrative`) serta koneksi wallet MetaMask, pergantian jaringan/akun, pembacaan `balanceOf`/URI, dan receipt transaksi ERC-1155.
- **Yudistira Ramadhan (246651025)**: Menjelaskan split bebas leakage (`id_sesi`), fungsi loss & transfer learning MobileNetV2 vs SVM, batasan prediksi/OOD, *context-grounding* LLM, serta cara backend berinteraksi dengan metadata IPFS.
- **Fahrul Maulana (24665101)**: Menjelaskan kontrol akses (`PUBLISHER_ROLE`, `CURATOR_ROLE`), penegakan kuota & pembekuan URI di `KonservaCard.sol`, pola CEI, 16 unit test/coverage, pinning IPFS, serta bukti deployment Sepolia.
