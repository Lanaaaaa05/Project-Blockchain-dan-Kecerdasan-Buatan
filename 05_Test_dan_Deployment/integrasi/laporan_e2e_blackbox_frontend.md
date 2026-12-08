# Laporan Pengujian End-to-End (E2E) Black-Box Frontend — KonservaBorneo

Dokumen ini berisi hasil pengujian *End-to-End* (E2E) menggunakan metode **Black-Box Testing** terhadap antarmuka web (*frontend*) **KonservaBorneo** (`03_Source/frontend`). Pengujian dilakukan murni dari perspektif pengguna akhir melalui peramban web tanpa mengakses *state* internal komponen React.

---

## 1. Informasi Lingkungan & Metodologi Uji

| Parameter | Detail |
|---|---|
| **Tanggal Eksekusi** | 2026-12-07 (`2026-12-07T06:17:15.521Z`) |
| **Aplikasi Target** | KonservaBorneo Frontend (React + Vite + Ethers.js v6) |
| **URL Server Uji** | `http://127.0.0.1:5173/` |
| **Peramban & Engine** | Microsoft Edge (Headless, `1280x800`) via `@playwright/test` |
| **Teknik Black-Box** | *Equivalence Partitioning*, *Boundary Value Analysis*, *State Transition*, *Access Control*, *Error Guessing* |
| **Isolasi Batas Sistem** | Endpoint API (`/api/classify`, `/api/narrative`) di-stub pada batas jaringan peramban (`page.route`); provider MetaMask EIP-1193 (`window.ethereum`) disimulasikan dengan encoding ABI aktual melalui `ethers.Interface`. |
| **Berkas Skrip Uji** | [`03_Source/frontend/e2e/blackbox.spec.js`](../../03_Source/frontend/e2e/blackbox.spec.js) |
| **Konfigurasi Runner** | [`03_Source/frontend/playwright.config.js`](../../03_Source/frontend/playwright.config.js) |
| **Log JSON Aktual** | [`05_Test_dan_Deployment/integrasi/e2e_blackbox_results.json`](e2e_blackbox_results.json) |

---

## 2. Ringkasan Eksekusi

- **Total Skenario Diuji:** 10
- **Lulus (*Passed*):** 10 (100%)
- **Gagal (*Failed*):** 0
- **Dilewati (*Skipped*):** 0
- **Flaky:** 0
- **Total Durasi Eksekusi:** 17.6 detik (`17575.39 ms`)

---

## 3. Matriks Kasus Uji Black-Box (10 Skenario)

| ID | Halaman / Fitur | Teknik Black-Box | Skenario & Input Uji | Hasil yang Diharapkan (*Expected*) | Hasil Aktual (*Actual*) | Durasi | Status |
|---|---|---|---|---|---|---|---|
| **BB-01** | Navigasi & Footer | *Smoke / UI Boundary* | Buka `/`, periksa halaman default, disclaimer footer, pindah ke Halaman Kurator lalu kembali ke Halaman Siswa. | Judul `KonservaBorneo` tampil, tab `Halaman Siswa` aktif, teks disclaimer edukasi wajib terlihat, navigasi 2 halaman berfungsi. | Seluruh elemen & navigasi tampil sesuai harapan. | 1.2s | **LULUS** |
| **BB-02** | WalletBar (Tanpa Ekstensi) | *Error Guessing* | Buka aplikasi tanpa `window.ethereum` terpasang di peramban. | Tombol `Hubungkan MetaMask` berstatus `disabled`, muncul teks `Ekstensi MetaMask belum terdeteksi` & panduan koneksi. | Tombol nonaktif dan seluruh pesan panduan tampil. | 2.1s | **LULUS** |
| **BB-03** | Halaman Siswa (AI & LLM) | *Equivalence Partitioning* (Valid Input) | Unggah `ulin_1.jpg`, klik identifikasi AI, lalu ubah jenjang dari `SMP` ke `SMA`. | Tombol analisis aktif setelah file dipilih; tampil badge `✓ Teridentifikasi`, keyakinan `94.2%`, narasi SMP, lalu berubah ke narasi SMA (`Eusideroxylon zwageri`). | Pratinjau gambar, skor keyakinan, dan pergantian narasi SMP/SMA tampil tepat. | 1.4s | **LULUS** |
| **BB-04** | Halaman Siswa (OOD / Ragu) | *Equivalence Partitioning* (Low Confidence) | Unggah `ood_rafflesia.jpg` dengan respons AI `is_uncertain: true`, `confidence: 0.41`. | Antarmuka menampilkan badge peringatan `⚠️ Tidak Yakin` dan skor `41.0% Keyakinan`. | Badge `⚠️ Tidak Yakin` dan persentase `41.0% Keyakinan` tampil sesuai. | 1.2s | **LULUS** |
| **BB-05** | Halaman Siswa (Error Upload) | *Error Guessing* (HTTP 400) | Kirim gambar saat `/api/classify` mengembalikan HTTP 400 (`Berkas gambar rusak atau tidak dapat didekode.`). | Banner peringatan menampilkan pesan error dari server dengan jelas tanpa membuat UI *crash*. | Banner peringatan tampil dengan teks error yang sesuai. | 1.1s | **LULUS** |
| **BB-06** | WalletBar & Jaringan | *State Transition* | Hubungkan wallet pada `chainId 0x1` (Ethereum Mainnet), periksa peringatan jaringan, lalu klik `Disconnect`. | Alamat singkat & `Ethereum Mainnet` tampil, muncul peringatan `Jaringan belum didukung`, dan `Disconnect` mereset status wallet. | Transisi state connect -> network warning -> disconnect berjalan normal. | 984ms | **LULUS** |
| **BB-07** | Halaman Siswa (Cek On-Chain) | *Boundary Value* (ID Ada vs Tidak Ada) | Hubungkan wallet Hardhat (`31337`), periksa Card ID `101` (terdaftar) dan Card ID `999` (tidak terdaftar). | ID `101` menampilkan `✓ Approved On-Chain`, kuota `5 / 50 Kartu Diterbitkan`, saldo `2 Kartu`; ID `999` menampilkan pesan belum terdaftar. | Kedua kasus ID terdaftar dan tidak terdaftar tampil akurat. | 1.3s | **LULUS** |
| **BB-08** | Halaman Kurator (Role) | *Access Control* | Hubungkan wallet tanpa `PUBLISHER_ROLE` / `CURATOR_ROLE` pada jaringan `31337` lalu buka Halaman Kurator. | Banner peringatan muncul menyatakan akun tidak memiliki role Publisher atau Curator. | Peringatan kurangnya wewenang role tampil di panel kurator. | 902ms | **LULUS** |
| **BB-09** | Halaman Kurator (Alur Penuh) | *End-to-End Positive Flow* | Hubungkan wallet berwenang, unggah `ulin_1.jpg`, jalankan AI, sunting narasi kurator, isi form (`101`, `50`, URI IPFS, `1`), eksekusi pipeline. | Tiga `TxReceipt` tampil (`createCard`, `approveCard`, `mintCard`) dan ringkasan `🎉 Kartu Resmi Diterbitkan di Blockchain` (`1 / 50 Kartu`, `1 Kartu`). | Seluruh tahapan Create -> Approve -> Mint selesai dan receipt tampil lengkap. | 1.5s | **LULUS** |
| **BB-10** | Halaman Kurator (Batas & Revert) | *Boundary Value Analysis* & *Contract Revert* | Masukkan `Card ID = 0` lalu klik eksekusi; selanjutnya masukkan `Card ID = 101` saat kontrak me-revert `CardAlreadyExists`. | `Card ID = 0` ditolak validasi UI (`harus lebih besar dari 0`); revert `CardAlreadyExists` menampilkan pesan ramah tanpa error mentah. | Validasi batas `0` dan pesan ramah `Card ID sudah digunakan di blockchain...` tampil. | 1.6s | **LULUS** |

---

## 4. Temuan Defect & Perbaikan Selama Pengujian

Pada eksekusi awal pengujian black-box (**BB-10**), ditemukan satu *defect* nyata pada integrasi error *smart contract* di frontend:

1. **Gejala (*Defect*):** Saat *smart contract* me-revert transaksi `createCard` dengan *custom error* `CardAlreadyExists(uint256)` (`0xf4e0eb14`), antarmuka menampilkan pesan mentah `execution reverted (unknown custom error)` alih-alih pesan ramah yang sudah disiapkan di `CuratorPage.jsx`.
2. **Akar Masalah:** Daftar ABI minimal `KONSERVA_ABI` pada [`03_Source/frontend/src/hooks/useContract.js`](../../03_Source/frontend/src/hooks/useContract.js) belum menyertakan deklarasi *custom error* Solidity, sehingga `ethers` v6 tidak dapat men-decode nama error secara otomatis.
3. **Perbaikan:**
   - Menambahkan deklarasi *custom error* (`CardAlreadyExists`, `CardNotFound`, `ExceedsMaxSupply`, `AccessControlUnauthorizedAccount`, dll.) ke `KONSERVA_ABI` dan menambahkan helper `parseError(err)` pada [`useContract.js`](../../03_Source/frontend/src/hooks/useContract.js).
   - Memadukan hasil `contractHook.parseError(err)` ke penanganan error pada [`CuratorPage.jsx`](../../03_Source/frontend/src/pages/CuratorPage.jsx).
4. **Verifikasi Ulang:** Setelah perbaikan, seluruh 10 skenario uji (BB-01 s.d. BB-10) dijalankan ulang dan **10/10 lulus**.

---

## 5. Cara Menjalankan Ulang Pengujian

Dari direktori root proyek, jalankan perintah berikut (Microsoft Edge harus terpasang di Windows):

```bash
npm --prefix "03_Source/frontend" run test:e2e
```

Hasil eksekusi terstruktur otomatis diperbarui pada [`05_Test_dan_Deployment/integrasi/e2e_blackbox_results.json`](e2e_blackbox_results.json).
