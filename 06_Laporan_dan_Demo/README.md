# 06 — Laporan dan Demo

Folder ini dipersiapkan untuk berkas pengumpulan akhir proyek terpadu KonservaBorneo:

## Struktur Berkas:
1. **Laporan Akhir**: `Laporan_Akhir_KonservaBorneo_Kelompok10.pdf` (format akademik mencakup bab Pendahuluan, Landasan Teori AI & Blockchain, Perancangan Sistem, Implementasi, Hasil Pengujian & Evaluasi, dan Penutup).
2. **Slide Presentasi**: `Slide_Presentasi_KonservaBorneo.pptx` (ringkasan alur produk, arsitektur transfer learning MobileNetV2, smart contract ERC-1155, dan live demo).
3. **Panduan Demo & Bank Tanya Jawab**: [`Panduan_Demo_dan_Tanya_Jawab.md`](Panduan_Demo_dan_Tanya_Jawab.md) — langkah persiapan & skenario demo 15 menit beserta 24 pertanyaan yang sering ditanyakan dosen dan cara menjawabnya.
4. **Video Demo Produk**: **Sudah selesai dibuat** oleh tim kelompok (durasi 5-7 menit) — tautan YouTube / Google Drive (`BELUM_DIISI_LINK`) mendemonstrasikan:
   - Alur pengguna Siswa: Upload foto flora -> Inferensi CNN -> Tampilan narasi grounded LLM -> Eksplorasi kartu.
   - Alur Kurator: Upload foto -> Review koreksi label & narasi -> Pinning IPFS -> Transaksi create, approve, dan mint via MetaMask -> Cek bukti on-chain di Sepolia Etherscan.
   - Pengujian penolakan blockchain: Demo revert saat akun tanpa role mencoba melakukan minting.
5. **Screenshot**: Tangkapan layar bukti antarmuka lokal tersedia di [`screenshots/`](screenshots/):
   - [`01_halaman_siswa.png`](screenshots/01_halaman_siswa.png) — Halaman Siswa / Edukasi
   - [`02_siswa_hasil_ai.png`](screenshots/02_siswa_hasil_ai.png) — Hasil inferensi CNN MobileNetV2 & threshold keyakinan
   - [`03_halaman_kurator.png`](screenshots/03_halaman_kurator.png) — Halaman Kurator & panel koneksi MetaMask
   - [`04_sepolia_etherscan.png`](screenshots/04_sepolia_etherscan.png) — Halaman kontrak Sepolia Etherscan
   - [`05_hasil_ai_anggrek_hitam2_tidak_yakin.png`](screenshots/05_hasil_ai_anggrek_hitam2_tidak_yakin.png) — Output aktual model yang menyatakan tidak yakin
   - [`06_hasil_ai_foto_di_luar_kelas.png`](screenshots/06_hasil_ai_foto_di_luar_kelas.png) — Output untuk foto yang bukan salah satu kelas target
   - [`07_kurator_akun_tidak_berwenang.png`](screenshots/07_kurator_akun_tidak_berwenang.png) — Peringatan UI bahwa wallet tidak memiliki role
   - [`08_hasil_ai_ulin_tidak_yakin.png`](screenshots/08_hasil_ai_ulin_tidak_yakin.png) — Output aktual model yang menyatakan tidak yakin
   - [`09_hasil_ai_anggrek_hitam_tidak_yakin.png`](screenshots/09_hasil_ai_anggrek_hitam_tidak_yakin.png) — Output aktual model yang menyatakan tidak yakin
   - Screenshot MetaMask untuk pemeriksaan lokal disimpan di [`screenshots/non_bukti/`](screenshots/non_bukti/), bukan sebagai bukti transaksi.
   - **Jangan gunakan** [`wallet_mainnet_jangan_dijadikan_bukti.png`](screenshots/non_bukti/wallet_mainnet_jangan_dijadikan_bukti.png) sebagai bukti jaringan demo atau [`status_kartu_mock_cid_jangan_dijadikan_bukti.png`](screenshots/non_bukti/status_kartu_mock_cid_jangan_dijadikan_bukti.png) sebagai bukti IPFS/on-chain. Gambar tersebut menunjukkan kondisi Mainnet dan URI mock.
   - *Catatan*: Halaman kontrak Sepolia tersedia pada [Etherscan](https://sepolia.etherscan.io/address/0xFa65FD2cFf89bf08A011712b80C362d2f1Da9bc0). Popup dan receipt MetaMask interaktif hanya boleh didokumentasikan jika transaksi nyata dilakukan oleh wallet berwenang.
