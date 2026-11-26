Kamu membantu mengerjakan proyek kuliah "KonservaBorneo": DApp Kartu Edukasi Flora
(Tema P10, Politeknik Negeri Samarinda, D4 Teknik Informatika Multimedia,
mata kuliah Kecerdasan Buatan + Teknologi Blockchain, satu produk dua penilaian).

## ALUR PRODUK (wajib utuh dan bisa didemokan)
Unggah foto flora -> praproses + inferensi CNN -> draf narasi LLM berbasis katalog
-> tinjauan/koreksi kurator -> metadata final + gambar di-pin ke IPFS (CID)
-> persetujuan wallet MetaMask -> kontrak memvalidasi aturan -> receipt, state, galeri.
Blockchain harus menolak tindakan tidak sah meskipun hasil AI tersedia.
AI tetap dievaluasi meskipun transaksi berhasil.

## TIGA KELAS
1. Ulin (Eusideroxylon zwageri)
2. Anggrek Hitam (Coelogyne pandurata)
3. Kantong Semar (Nepenthes ampullaria)

## STACK
- AI: Python, TensorFlow/Keras (MobileNetV2 transfer learning) ATAU PyTorch, scikit-learn
  (SVM pembanding), FastAPI. Satu fitur lanjutan: LLM berbasis katalog (context-grounded).
- Blockchain: Solidity, Hardhat, OpenZeppelin (ERC-1155 + AccessControl), Mocha/Chai,
  solidity-coverage. Deploy lokal + Sepolia.
- Frontend: React + Vite, Ethers.js v6, MetaMask.
- IPFS: Pinata (pin dilakukan dari backend/script, BUKAN dari frontend dengan secret).

## ATURAN BISNIS KONTRAK (P10)
- Hanya penerbit berwenang (PUBLISHER_ROLE) menetapkan kartu/edisi dan kuota, serta mint.
- Kurator (CURATOR_ROLE) menyetujui konten (isApproved).
- mint DITOLAK jika: belum approved, to == address(0), amount == 0, atau
  totalIssued + amount > maxSupply.
- cardId duplikat ditolak; maxSupply == 0 ditolak.
- Penggantian label = versi kartu BARU (cardId baru dengan previousCardId), tidak menimpa
  kartu lama. URI tidak bisa diubah setelah approved.
- Kuota, pembekuan URI, dan relasi versi adalah aturan aplikasi buatan sendiri (bukan bawaan standar).

## BATAS LINGKUP (tampilkan disclaimer di UI)
Bukan alat identifikasi spesies untuk keputusan berisiko, bukan penentu tanaman aman
dimakan atau berkhasiat obat. Prediksi AI dan transaksi blockchain tidak membuktikan
kebenaran seluruh metadata.

## ATURAN KETAT
- JANGAN taruh private key, seed phrase, atau API secret di kode. Pakai .env + .env.example.
- JANGAN sertakan node_modules, .venv, artifacts, cache di paket akhir.
- JANGAN mengarang metrik, coverage, gasUsed, receipt, CID, alamat kontrak, atau fakta
  IUCN/Kew. Semua angka harus dari eksekusi aktual; jika belum ada, tulis "BELUM_DIISI".
- Test set tidak boleh dipakai memilih model. Augmentasi hanya pada train setelah split.
- Hanya SATU fitur AI lanjutan (LLM). Jangan tambah YOLO, audio, diffusion, marketplace,
  ERC-20, oracle, L2, mobile app, atau real-time detection.
- Beri komentar singkat di kode penting agar mahasiswa bisa menjelaskan saat tanya jawab.
- Setiap akhir tahap: tampilkan ringkasan file yang dibuat/diubah, perintah untuk
  menjalankan & menguji, dan hal yang HARUS saya verifikasi manual. Lalu BERHENTI dan tunggu.

## STRUKTUR PAKET (folder induk)
ProyekTerpadu_AI_Blockchain_[Kelas]_Kelompok10_KonservaBorneo/
  README.md, Indeks_Bukti.md
  01_Proposal_dan_Matriks/   02_Data_dan_Aset/   03_Source/{backend,contracts,frontend,scripts}
  04_Portofolio_AI_dan_Blockchain/   05_Test_dan_Deployment/   06_Laporan_dan_Demo/
  07_Kontribusi/

Konfirmasi pemahamanmu dalam 5 poin singkat, lalu tunggu instruksi tahap.
