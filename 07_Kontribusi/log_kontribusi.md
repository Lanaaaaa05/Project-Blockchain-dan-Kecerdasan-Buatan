# Log Kontribusi Anggota Kelompok 10 — KonservaBorneo

> **Aturan**: Setiap anggota wajib mencatat kontribusi nyata baik di modul **Kecerdasan Buatan (AI)** maupun **Teknologi Blockchain** untuk penilaian terpadu.

---

## 1. Log Kontribusi Individual

| Tanggal | Nama Anggota | Modul (AI / Blockchain) | Rincian Pekerjaan Teknis | Artefak / Commit Terkait | Jam Aktual (Jam) | Review Silang Oleh | Tindak Lanjut / Status |
|---|---|---|---|---|---|---|---|
| 2026-11-20 | [Nama Mahasiswa 1] | AI | Akuisisi dataset 3 kelas flora & penyusunan katalog fakta resmi IUCN. | `02_Data_dan_Aset/katalog_konservaborneo.json` | 4.5 | [Nama Mahasiswa 2] | Selesai & divalidasi |
| 2026-11-20 | [Nama Mahasiswa 2] | Blockchain | Perancangan arsitektur smart contract ERC-1155 & skema AccessControl 3 roles. | `03_Source/contracts/contracts/KonservaCard.sol` | 5.0 | [Nama Mahasiswa 1] | Selesai & divalidasi |
| 2026-11-21 | [Nama Mahasiswa 1] | AI | Pelatihan transfer learning MobileNetV2, evaluasi metrik & uji ketahanan blur/noise. | `03_Source/backend/results/metrics.json` | 6.0 | [Nama Mahasiswa 2] | F1-Score aktual tercapai |
| 2026-11-21 | [Nama Mahasiswa 2] | Blockchain | Implementasi 16 unit test Hardhat, custom error, dan pengujian coverage 95% branch. | `03_Source/contracts/test/KonservaCard.test.js` | 6.5 | [Nama Mahasiswa 1] | 100% statements lulus |
| 2026-11-22 | [Nama Mahasiswa 1] | AI + Backend | Integrasi endpoint FastAPI `/api/classify`, `/api/narrative`, dan evaluasi 10 skenario LLM. | `03_Source/backend/app/main.py` | 5.0 | [Nama Mahasiswa 2] | Lulus 10/10 skenario |
| 2026-11-22 | [Nama Mahasiswa 2] | Blockchain | Skrip deployment otomatis lokal & Sepolia, verifikasi on-chain Etherscan, demo-flow. | `03_Source/contracts/deployments/sepolia.json` | 5.5 | [Nama Mahasiswa 1] | Terverifikasi di Sepolia |
| 2026-11-22 | [Nama Mahasiswa 1 & 2] | Frontend | Pembangunan antarmuka DApp React+Vite, custom hooks Ethers.js v6, halaman siswa & kurator. | `03_Source/frontend/src/` | 7.0 | Dosen / Asisten | Siap didemokan |

---

## 2. Ringkasan Pembagian Peran

- **Anggota 1**: Fokus utama pada Pipeline AI (Data manifest, Training CNN MobileNetV2, Grounded LLM Catalog, API Serving) + Pengujian Interaksi Frontend Siswa.
- **Anggota 2**: Fokus utama pada Smart Contract Blockchain (Solidity ERC-1155, AccessControl, Hardhat Testing, Deployment Sepolia, IPFS Pinning) + Pengujian Transaksi Frontend Kurator.
