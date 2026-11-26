# Deklarasi Penggunaan Bantuan Kecerdasan Buatan (AI)

> **Mata Kuliah**: Kecerdasan Buatan & Teknologi Blockchain  
> **Tema Proyek**: P10 — DApp Kartu Edukasi Flora Kalimantan (KonservaBorneo)  
> **Kelompok**: 10 | D4 Teknik Informatika Multimedia, Politeknik Negeri Samarinda  

Sesuai dengan etika akademik dan ketentuan penugasan proyek terpadu, kelompok kami secara transparan menyatakan penggunaan asisten kecerdasan buatan (Antigravity Assistant / LLM) dalam proses pengerjaan proyek ini sebagai berikut:

---

## 1. Tabel Transparansi Penggunaan AI

| Bagian Proyek | Alat AI yang Digunakan | Bentuk Bantuan yang Diterima | Cara Verifikasi Mandiri oleh Mahasiswa |
|---|---|---|---|
| **Penyusunan Kode Boilerplate Smart Contract** | Google Antigravity Agent | Pembuatan template sintaks dasar ERC-1155 OpenZeppelin v5 dan struktur custom error. | Menguji 16 skenario logika bisnis via Hardhat test, menghitung cakupan branch coverage (95%), serta memverifikasi eksekusi revert di terminal. |
| **Pipeline Training CNN (MobileNetV2)** | Google Antigravity Agent | Bantuan pembuatan script PyTorch data augmentation, loop training, dan fungsi confusion matrix. | Menjalankan proses training aktual dari dataset riil, memverifikasi tidak ada kebocoran data (leakage), dan mengonfirmasi bobot `best_model.pt`. |
| **Integrasi Prompt LLM Grounded** | Google Antigravity Agent | Perancangan prompt anti-halusinasi dengan batasan fakta katalog JSON dan sistem penolakan obat/makanan. | Menjalankan 10 skenario pengujian aktual di `llm_scenarios.py`, memeriksa output JSON, dan memastikan tidak ada klaim khasiat liar. |
| **Pembuatan Hook Frontend (Ethers.js v6)** | Google Antigravity Agent | Sintaks wrapper untuk `BrowserProvider` dan pendeteksi event perubahan akun/chain MetaMask. | Menghubungkan ekstensi MetaMask di browser lokal, melakukan sign transaksi aktual, dan memverifikasi receipt di Sepolia Etherscan. |
| **Penyusunan Skrip Otomasi Pengujian** | Google Antigravity Agent | Penulisan skrip otomasi pengujian API FastAPI TestClient dan demo flow interaksi blockchain. | Menjalankan perintah terminal secara langsung dan memastikan seluruh pengujian berakhir dengan exit code 0. |

---

## 2. Pernyataan Integritas & Pemahaman Mandiri

1. Seluruh konsep bisnis inti (peran Publisher, Kurator, pembekuan tokenURI setelah kurasi, penegakan kuota, dan mekanisme versi kartu `previousCardId`) dipahami secara menyeluruh oleh seluruh anggota kelompok.
2. Seluruh metrik akurasi, gas used, transaction hash, dan alamat kontrak yang dilaporkan bersumber dari **eksekusi aktual di komputer lokal dan blockchain publik Sepolia**, bukan angka fabrikasi.
3. Kami siap mempertanggungjawabkan dan mendemonstrasikan secara langsung setiap baris kode dan komponen sistem di hadapan dosen penguji pada saat presentasi akhir.
