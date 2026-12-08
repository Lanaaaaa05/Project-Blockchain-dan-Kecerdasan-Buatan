# Log Uji Integrasi Lintas Sistem & Usability Testing — KonservaBorneo

Dokumen ini memuat catatan pengujian integrasi lintas modul (AI, Backend, Blockchain, IPFS, Frontend) dan lembar pengujian usability testing bersama pengguna nyata.

---

## 1. Tabel Log Uji Integrasi (6 Skenario Wajib)

Pengujian mencakup seluruh batas sistem untuk memastikan keandalan DApp KonservaBorneo:

| ID | Prasyarat | Skenario & Expected | Actual | Lulus/Gagal | Path Bukti | Tanggal | Penguji |
|---|---|---|---|---|---|---|---|
| **INT-01** | Backend aktif, model AI termuat, wallet terhubung jaringan lokal/Sepolia. | **Alur Sukses Penuh**: Upload foto ulin -> AI klasifikasi -> narasi LLM muncul -> kurator approve & pin IPFS -> mint kartu NFT berhasil tercatat on-chain. | Transaksi terkonfirmasi, token berhasil di-mint ke alamat penerima, status on-chain `isApproved=true`. | **Lulus** | [`05_Test_dan_Deployment/integrasi/demo-flow-output.json`](demo-flow-output.json) | 2026-11-22 | Tim Pengembang |
| **INT-02** | Endpoint `/api/classify` aktif. | **Upload Berkas Rusak/Kosong**: Pengguna mengunggah file kosong (0 bytes), file non-gambar (PDF), atau gambar corrupt. Backend mengembalikan HTTP 400 Bad Request dengan pesan jelas tanpa membuat server crash. | HTTP 400 dikembalikan dengan pesan penolakan yang sesuai (0 bytes, format tidak didukung, dekode gagal). | **Lulus** | [`05_Test_dan_Deployment/integrasi/integration_api_results.json`](integration_api_results.json) | 2026-11-22 | Tim Pengembang |
| **INT-03** | Server FastAPI berjalan. | **Backend/Model AI Mati**: Pengecekan kesiapan via `/api/health`. Jika model belum siap, sistem memberi respons status degraded / 503 dengan peringatan ramah bagi antarmuka pengguna. | Endpoint merespons status kesiapan komponen AI dan LLM secara akurat. | **Lulus** | [`05_Test_dan_Deployment/integrasi/integration_api_results.json`](integration_api_results.json) | 2026-11-22 | Tim Pengembang |
| **INT-04** | Kartu versi 1 sudah terdaftar di blockchain. | **Kurator Koreksi Prediksi AI**: Kurator mengoreksi label klasifikasi dan menerbitkan kartu edisi baru. Kontrak menghasilkan `cardId` baru dengan `previousCardId` merujuk kartu lama dan nomor versi bertambah. | Versi baru berhasil dibuat dengan `previousCardId` valid dan versi naik tanpa menimpa kartu lama. | **Lulus** | [`03_Source/contracts/test/KonservaCard.test.js`](../../03_Source/contracts/test/KonservaCard.test.js#L95) | 2026-11-22 | Tim Pengembang |
| **INT-05** | Wallet tanpa PUBLISHER_ROLE atau CURATOR_ROLE terhubung. | **Transaksi Ditolak / Akses Ilegal**: Akun tanpa wewenang mencoba `createCard`, `approveCard`, atau `mintCard`. Smart contract me-revert transaksi dengan error AccessControl. | Transaksi revert dengan custom error `AccessControlUnauthorizedAccount`. | **Lulus** | [`03_Source/contracts/test/KonservaCard.test.js`](../../03_Source/contracts/test/KonservaCard.test.js#L54) | 2026-11-22 | Tim Pengembang |
| **INT-06** | Kartu telah berstatus approved oleh kurator. | **Pembekuan URI & Integritas IPFS**: Percobaan mengubah tokenURI kartu setelah disetujui kurator wajib ditolak oleh smart contract untuk menjamin keaslian data. | Transaksi updateCardURI revert dengan custom error `URIBoundAfterApproval`. | **Lulus** | [`03_Source/contracts/test/KonservaCard.test.js`](../../03_Source/contracts/test/KonservaCard.test.js#L140) | 2026-11-22 | Tim Pengembang |

---

## 2. Template Usability Testing (Uji Pengguna Nyata)

Skenario evaluasi pengalaman pengguna (*usability test*) melibatkan **3 responden pengguna** yang menguji **3 tugas inti aplikasi**:
1. **Tugas 1 (Proses Input & AI)**: Memilih jenjang, mengunggah foto flora Kalimantan, memeriksa hasil deteksi CNN dan narasi LLM.
2. **Tugas 2 (Publikasi Kurator)**: Menghubungkan dompet MetaMask latihan, meninjau narasi, dan menyetujui penerbitan kartu on-chain.
3. **Tugas 3 (Verifikasi Aset)**: Memeriksa kartu yang berhasil dicetak di blockchain, saldo kepemilikan, dan tautan metadata IPFS.

> *Catatan: Hasil uji usability diisi berdasarkan sesi pengujian langsung menggunakan Hardhat Localhost & Sepolia pada 2026-12-07.*

### Matriks Pengujian Pengguna

| Responden | Tugas | Parameter Keberhasilan (Selesai/Gagal) | Waktu Pengerjaan (detik) | Kendala / Hambatan yang Dialami | Perbaikan yang Disarankan |
|---|---|---|---|---|---|
| **La ode Bistio Evandry** *(Responden 1)* | Tugas 1: Input & AI | [x] Selesai &nbsp; [ ] Gagal | 3 detik | Tidak ada yang membingungkan | Tampilan sudah jelas |
| **La ode Bistio Evandry** *(Responden 1)* | Tugas 2: Publikasi Wallet | [x] Selesai &nbsp; [ ] Gagal | 90 detik | Wallet tanpa role mencoba `createCard` di Sepolia dan muncul pesan error mentah `execution reverted (0xe2517d3f)` yang teksnya meluber keluar kotak | Decode error `AccessControlUnauthorizedAccount` menjadi pesan ramah dan tambahkan `word-break` pada kotak error |
| **La ode Bistio Evandry** *(Responden 1)* | Tugas 3: Verifikasi Aset | [x] Selesai &nbsp; [ ] Gagal | 30 detik | Tidak ada | Status approval, kuota `1/50`, versi, dan saldo `1 Kartu` terbaca jelas |
| **Muhamad Zaky Firdaus** *(Responden 2)* | Tugas 1: Input & AI | [x] Selesai &nbsp; [ ] Gagal | 3 detik | Tidak ada yang membingungkan | Tampilan sudah jelas |
| **Muhamad Zaky Firdaus** *(Responden 2)* | Tugas 2: Publikasi Wallet | [x] Selesai &nbsp; [ ] Gagal | 90 detik | Wallet tanpa role mencoba `createCard` di Sepolia dan muncul pesan error mentah `execution reverted (0xe2517d3f)` yang teksnya meluber keluar kotak | Decode error `AccessControlUnauthorizedAccount` menjadi pesan ramah dan tambahkan `word-break` pada kotak error |
| **Muhamad Zaky Firdaus** *(Responden 2)* | Tugas 3: Verifikasi Aset | [x] Selesai &nbsp; [ ] Gagal | 30 detik | Tidak ada | Status approval, kuota `1/50`, versi, dan saldo `1 Kartu` terbaca jelas |
| **Hanafi Purnama Yudi** *(Responden 3)* | Tugas 1: Input & AI | [x] Selesai &nbsp; [ ] Gagal | 3 detik | Tidak ada yang membingungkan | Tampilan sudah jelas |
| **Hanafi Purnama Yudi** *(Responden 3)* | Tugas 2: Publikasi Wallet | [x] Selesai &nbsp; [ ] Gagal | 90 detik | Wallet tanpa role mencoba `createCard` di Sepolia dan muncul pesan error mentah `execution reverted (0xe2517d3f)` yang teksnya meluber keluar kotak | Decode error `AccessControlUnauthorizedAccount` menjadi pesan ramah dan tambahkan `word-break` pada kotak error |
| **Hanafi Purnama Yudi** *(Responden 3)* | Tugas 3: Verifikasi Aset | [x] Selesai &nbsp; [ ] Gagal | 30 detik | Tidak ada | Status approval, kuota `1/50`, versi, dan saldo `1 Kartu` terbaca jelas |

---

## 3. Skrip Otomasi Pengujian

Untuk menjalankan ulang pengujian otomasi integrasi API:
```bash
python 05_Test_dan_Deployment/integrasi/test_integration_api.py
```
Hasil eksekusi disimpan secara terstruktur di:
- [`05_Test_dan_Deployment/integrasi/integration_api_results.json`](integration_api_results.json)
