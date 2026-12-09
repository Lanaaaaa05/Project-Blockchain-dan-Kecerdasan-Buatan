# KonservaBorneo — DApp Kartu Edukasi Flora Kalimantan

> Proyek Terpadu AI & Blockchain | Kelompok 10 | Politeknik Negeri Samarinda
> D4 Teknik Informatika Multimedia | MK: Kecerdasan Buatan + Teknologi Blockchain

## Deskripsi Singkat

Aplikasi web terdesentralisasi (DApp) untuk edukasi flora endemik Kalimantan
melalui kartu edukasi digital berbasis NFT (ERC-1155). Alur:

1. Upload foto flora → klasifikasi AI (CNN MobileNetV2)
2. Narasi edukasi otomatis (LLM berbasis katalog)
3. Kurasi dan koreksi oleh kurator manusia
4. Pin metadata & gambar ke IPFS (Pinata)
5. Mint kartu NFT ke blockchain (ERC-1155 via MetaMask)

Tiga spesies: **Ulin**, **Anggrek Hitam**, **Kantong Semar**.

## Tangkapan Layar Aplikasi

### 1. Halaman utama siswa

<img src="06_Laporan_dan_Demo/screenshots/01_halaman_siswa.png" alt="Halaman utama siswa KonservaBorneo dengan unggah gambar dan pilihan jenjang narasi" width="640">

Halaman masuk siswa menyediakan unggah gambar, pilihan jenjang SMP/SMA, dan informasi verifikasi kartu melalui wallet. Tidak ada wallet yang terhubung pada tangkapan ini.

### 2. Fitur inti: hasil AI tidak yakin

<img src="06_Laporan_dan_Demo/screenshots/AI.png" alt="Hasil CNN pada foto pohon dengan status tidak yakin dan skor tiga kelas" width="640">

Foto contoh menghasilkan status **tidak yakin / di luar kelas**, dengan skor tertinggi 37,4%. Antarmuka menampilkan skor untuk Ulin, Kantong Semar, dan Anggrek Hitam. Hasil ini memerlukan pemeriksaan kurator sebelum dijadikan materi kartu edukasi; label spesies belum terkonfirmasi.

### 3. Transaksi smart contract dan status kartu

<img src="06_Laporan_dan_Demo/screenshots/smartChain.png" alt="Tampilan transaksi createCard, approveCard, mintCard, dan status kartu setelah penerbitan" width="640">

Tampilan memperlihatkan ringkasan transaksi `createCard`, `approveCard`, dan `mintCard`, beserta hash transaksi dan gas yang ditampilkan aplikasi. Status kartu menunjukkan persetujuan kurator, edisi pertama, jumlah terbit 5 dari kuota 50, dan saldo penerima 5 kartu. Keberhasilan transaksi tidak membuktikan kebenaran biologis metadata.

**Izin penggunaan:** foto pada screenshot AI adalah karya sendiri milik anggota tim yang mengonfirmasi kepemilikannya dan mengizinkan publikasinya dalam percakapan proyek. Ketiga screenshot ini diizinkan untuk ditampilkan pada README dan katalog publik AI dan Blockchain. Rincian dicatat di [register izin](06_Laporan_dan_Demo/artikel_jictra/Register_Izin.csv).

## Prasyarat

| Tool | Versi Minimum |
|------|---------------|
| Node.js | >= 18 |
| Python | >= 3.10 |
| npm | >= 9 |
| MetaMask | Extension browser |
| Git | >= 2.x |

## Urutan Menjalankan

### 1. Jalankan Node Lokal (Hardhat)

```bash
cd 03_Source/contracts
npm install
npx hardhat node
```

### 2. Deploy Kontrak (terminal terpisah)

```bash
cd 03_Source/contracts
npx hardhat run scripts/deploy.js --network localhost
# Salin alamat kontrak ke 03_Source/frontend/src/config/contracts.js
```

### 3. Konfigurasi & Jalankan Backend AI

```bash
cd 03_Source/backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Linux/Mac:
# source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 4. Jalankan Frontend

```bash
cd 03_Source/frontend
npm install
npm run dev
# Buka http://localhost:5173
```

## Struktur Proyek

```
PakFarman/
├── 01_Proposal_dan_Matriks/    # Proposal & matriks bukti penilaian
├── 02_Data_dan_Aset/           # Dataset flora, manifest, katalog fakta
├── 03_Source/
│   ├── backend/                # FastAPI, CNN, LLM
│   ├── contracts/              # Hardhat, Solidity (ERC-1155)
│   ├── frontend/               # React + Vite + Ethers.js
│   └── scripts/                # Script utilitas (pin IPFS, deploy, demo)
├── 04_Portofolio_AI_dan_Blockchain/
├── 05_Test_dan_Deployment/     # Uji, coverage, deployment log
├── 06_Laporan_dan_Demo/        # Laporan akhir & video demo
├── 07_Kontribusi/              # Log kontribusi & deklarasi AI
├── AGENTS.md                   # Konteks proyek untuk AI assistant
├── Indeks_Bukti.md             # Indeks semua bukti/artefak
└── README.md                   # File ini
```

## Versi Library (diisi setelah instalasi)

| Library | Versi |
|---------|-------|
| Node.js | v24.21.0 |
| Python | 3.14.7 |
| Hardhat | 2.29.2 |
| OpenZeppelin Contracts | 5.6.1 |
| PyTorch / Torch | 2.15.0 |
| scikit-learn | 1.9.0 |
| FastAPI | 0.165.0 |
| Uvicorn | 0.54.0 |
| React | 18.3.1 |
| Vite | 5.4.21 |
| Ethers.js | 6.17.0 |

## Catatan Penting

- Gunakan akun Hardhat default untuk pengembangan lokal, **BUKAN private key asli**.
- Semua secret disimpan di `.env` (tidak di-commit). Lihat `.env.example` di tiap modul.
- **Pemisahan Mode Lokal & Sepolia**: Frontend ([`contracts.js`](03_Source/frontend/src/config/contracts.js)) memisahkan alamat kontrak berdasarkan `chainId` MetaMask (`31337` untuk Hardhat localhost `0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512`, dan `11155111` untuk Sepolia `0xFa65FD2cFf89bf08A011712b80C362d2f1Da9bc0`) agar UI tidak mengirim transaksi ke jaringan yang salah.
- Untuk Sepolia: jalankan script deploy dengan `--network sepolia` setelah mengisi `SEPOLIA_RPC_URL` dan `DEPLOYER_PRIVATE_KEY` di `.env`.

## Verifikasi Muat Model & Pengujian (2026-12-06)

- **Uji Muat Model & 1 Inferensi** (`python verify_model.py --image ..\..\02_Data_dan_Aset\dummy_test\raw\ulin\sesi01_sample_01.jpg`): Model `v1.0.0-mobilenetv2` termuat dan menjalankan inferensi dalam `28.56 ms` (output aktual: `tidak yakin / di luar kelas`, confidence `43.48%`).
- **Dataset & Katalog** (`pytest 02_Data_dan_Aset/tests/test_tahap2.py -v`): `2 passed`.
- **Model & Backend API** (`pytest tests/test_tahap3.py tests/test_tahap4.py -v`): `3 passed` + `7 passed`.
- **Smart Contract** (`npx hardhat test`): `16 passing`.
- **Frontend Build** (`npm run build`): `vite build` sukses (`dist/`).

## Disclaimer

⚠️ **Bukan** alat identifikasi spesies untuk keputusan berisiko.
**Bukan** penentu tanaman aman dimakan atau berkhasiat obat.
Prediksi AI dan transaksi blockchain tidak membuktikan kebenaran seluruh metadata.
