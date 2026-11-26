# PROMPT ANTIGRAVITY: KonservaBorneo (P10 – Kartu Edukasi Flora Terpadu)

> Cara pakai:
> 1. Buka folder proyek kosong di Antigravity.
> 2. Simpan **BAGIAN A (Konteks Utama)** sebagai file `AGENTS.md` di root proyek (atau tempel sebagai Rules/Workspace Instructions), supaya dibaca agent di setiap sesi.
> 3. Tempel **satu tahap saja** (Bagian B) per task/agent. Jangan lanjut ke tahap berikutnya sebelum hasil tahap sebelumnya Anda jalankan dan baca sendiri.
> 4. Commit git setelah tiap tahap lolos. Catat bantuan AI di `07_Kontribusi/deklarasi_bantuan_AI.md`.

---

# BAGIAN A: KONTEKS UTAMA (simpan sebagai AGENTS.md)

```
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
```

---

# BAGIAN B: PROMPT PER TAHAP

## TAHAP 1: Struktur Repo & Skeleton

```
Buat struktur folder paket sesuai AGENTS.md, lalu skeleton yang bisa dijalankan di 03_Source:

- backend/: FastAPI (app/main.py, app/routers, app/services, training/, models/, results/,
  tests/), requirements.txt dengan versi terkunci, endpoint GET /api/health hello-world.
- contracts/: project Hardhat (contracts/, test/, scripts/), hardhat.config.js dengan
  jaringan localhost dan sepolia; RPC URL & key dibaca dari .env. Install OpenZeppelin,
  catat versinya.
- frontend/: Vite + React, ethers v6, pages StudentPage dan CuratorPage (placeholder),
  konfigurasi alamat kontrak terpisah per chainId (lokal vs Sepolia).
- .env.example di tiap modul (tanpa rahasia), .gitignore (node_modules, .venv, .env,
  artifacts, cache, coverage).
- README.md: urutan menjalankan: node lokal -> deploy kontrak -> konfigurasi frontend
  -> backend model -> aplikasi.
- Folder kosong 01..07 dengan README singkat berisi isi yang diharapkan di folder itu.

JANGAN implementasi logika dulu. Verifikasi tiap modul start tanpa error, lalu laporkan
perintah yang kamu jalankan beserta hasilnya.

Definition of Done: backend /api/health respon OK, `npx hardhat compile` sukses,
frontend `npm run dev` tampil halaman kosong.
```

## TAHAP 2: Dataset, Manifest & Katalog Fakta

```
Di 02_Data_dan_Aset buat:

1) scripts/build_manifest.py:
   - Pindai data mentah per kelas (ulin, anggrek_hitam, kantong_semar).
   - Hasilkan manifest_dataset.csv: filename, label, sumber_url, lisensi_izin, id_sesi, split.
   - Split berdasarkan id_sesi/objek/sumber (GroupShuffleSplit), BUKAN per gambar; seed tetap;
     test minimal 10 gambar per kelas (total >= 30); train & val terpisah dan cukup.
   - Validasi: tidak ada id_sesi di dua split; cetak jumlah per kelas per split; peringatan
     jika test < 10 per kelas.
   - Augmentasi (rotasi, flip, brightness) HANYA pada train setelah split, simpan di folder
     terpisah dan tandai di manifest.
   - Jika kolom sumber/lisensi/id_sesi kosong, buat template CSV yang saya isi manual.

2) katalog_konservaborneo.json per spesies: nama_ilmiah, nama_lokal, ringkasan_smp,
   ringkasan_sma, status_iucn, tahun_penilaian_iucn, sumber (Kew POWO / IUCN Red List),
   tanggal_akses, catatan_batas (bukan untuk konsumsi/obat).
   Semua fakta yang perlu verifikasi diisi "BELUM_DIISI". JANGAN mengarang status konservasi.

Berikan juga data dummy kecil HANYA untuk menguji script (tandai jelas sebagai dummy,
jangan masuk manifest asli).

Definition of Done: script jalan di data dummy, validasi kebocoran lolos, katalog valid JSON.
```

## TAHAP 3: Model AI (CNN + Pembanding + Evaluasi)

```
Di 03_Source/backend/training/ buat script/notebook:

1. Preprocessing konsisten dari manifest: resize 224x224, normalisasi sesuai model pralatih.
2. Model utama: transfer learning MobileNetV2 (ImageNet). Eksperimen terkontrol:
   (a) backbone frozen vs (b) fine-tuned. Simpan checkpoint terbaik berdasarkan VALIDATION
   ke models/best_model.* + class_names.json + versi model.
3. Pembanding: SVM dengan fitur histogram warna HSV + GLCM, pada split IDENTIK.
4. Evaluasi di test set: accuracy, macro-F1, precision/recall per kelas, confusion matrix
   (PNG), jumlah sampel per kelas, waktu praproses & inferensi (sebutkan perangkat).
5. Simpan 5-10 contoh salah klasifikasi + dugaan penyebab (kemiripan bentuk, latar).
6. Tulis semua hasil ke results/metrics.json + log. Dilarang angka perkiraan.
7. Script verify_model.py: muat checkpoint, inferensi 1 gambar baru.
8. Uji ketahanan sederhana: gambar dengan latar berbeda / objek di luar kelas.

Jika dataset asli belum ada, buat pipeline yang siap dijalankan dan JANGAN laporkan metrik.
Definition of Done: kode berjalan end-to-end pada data yang tersedia; metrik hanya dari eksekusi nyata.
```

## TAHAP 4: Backend API (CNN + LLM Berbasis Katalog)

```
Implementasikan FastAPI di 03_Source/backend:

- POST /api/classify: upload gambar (validasi tipe & ukuran; berkas rusak -> error JSON
  jelas), inferensi CNN nyata, kembalikan {label, confidence, top3, model_version,
  inference_ms}. Confidence di bawah ambang -> tandai "tidak yakin / di luar kelas".
- POST /api/narrative: input {label, jenjang: "SMP"|"SMA"}. LLM dengan system prompt yang
  HANYA memakai fakta dari katalog_konservaborneo.json; di luar katalog -> jawab
  "informasi belum tersedia di katalog"; gaya bahasa sesuai jenjang. Kembalikan teks +
  daftar sumber katalog yang dipakai. Tolak klaim "aman dimakan/berkhasiat obat".
- POST /api/chat: multi-turn, memori terbatas, aturan sama.
- GET /api/health: status model & LLM. Kegagalan model/LLM -> HTTP 503 + pesan yang bisa
  ditampilkan UI.
- (Opsional) POST /api/pin: pin gambar & metadata ke Pinata dari backend (secret hanya di .env).
- CORS hanya origin frontend. API key LLM dari .env. Sediakan adapter LLM agar penyedia
  bisa diganti lewat konfigurasi.

Buat tests/llm_scenarios.py: 10 skenario (cek fakta vs katalog, 2 multi-turn, 2 di luar
konteks, 1 permintaan "aman dimakan/obat" yang harus ditolak, sisanya relevansi/jenjang).
Log hasil AKTUAL ke JSON: id, input, expected, actual, lulus/gagal. Jangan isi hasil
sebelum benar-benar dijalankan.

Definition of Done: semua endpoint merespons; skenario error (berkas rusak, model mati) menghasilkan pesan jelas.
```

## TAHAP 5: Smart Contract ERC-1155 + Test

```
Tulis contracts/KonservaCard.sol (Solidity, OpenZeppelin ERC1155 + AccessControl):

- Role: DEFAULT_ADMIN_ROLE, PUBLISHER_ROLE, CURATOR_ROLE.
- struct Card { uint256 maxSupply; uint256 totalIssued; string tokenURI; uint256 version;
  uint256 previousCardId; bool isApproved; bool exists; }
- createCard(cardId, maxSupply, uri_, previousCardId): hanya publisher; revert jika cardId
  duplikat, maxSupply == 0, atau previousCardId != 0 tetapi kartu tidak ada;
  version = versi kartu sebelumnya + 1.
- approveCard(cardId): hanya curator; revert jika kartu tidak ada.
- mintCard(to, cardId, amount): hanya publisher; revert jika belum approved, to == address(0),
  amount == 0, atau totalIssued + amount > maxSupply.
- uri(cardId) mengembalikan tokenURI kartu; tidak dapat diubah setelah approved.
- Event: CardCreated, CardApproved, CardMinted.
- Transfer memakai standar ERC-1155.
- Gunakan custom error atau require message yang jelas. Perhatikan reentrancy via
  onERC1155Received (pakai pola checks-effects-interactions; update totalIssued sebelum mint).

Tulis test/KonservaCard.test.js (Hardhat + Mocha/Chai), MINIMAL 12 test bermakna:
penerbitan sah; create/approve/mint oleh role tidak sah; cardId duplikat; kuota nol;
mint melebihi kuota; mint tanpa approval; penerima alamat nol; balanceOf setelah mint;
uri benar; event benar; transfer sah; transfer tanpa saldo/izin; revert tidak mengubah
state; versi baru merujuk kartu lama; URI beku setelah approved. Jangan memecah satu
assertion jadi banyak test.

Jalankan `npx hardhat test` dan `npx hardhat coverage`. Laporkan statements/lines/
functions/branches APA ADANYA (target statements & lines > 80%), plus gap dan pengecualian.
Tulis ringkasan tinjauan keamanan (akses, input, reentrancy) di
05_Test_dan_Deployment/blockchain/security_review.md. Temuan alat audit harus kamu tinjau, bukan hanya ditempel.

Definition of Done: semua test lulus, coverage nyata terlaporkan.
```

## TAHAP 6: IPFS & Deployment

```
Di 03_Source/scripts buat:

1. pin-card.js: unggah gambar kartu ke Pinata -> CID gambar; bangun metadata JSON
   (name, description_smp, description_sma, image = ipfs://CID, kategori final, species,
   sumber/izin, versi metadata, versi label, status bantuan AI: model_version dan LLM
   dipakai ya/tidak) -> unggah -> CID metadata. Output ke ipfs-output.json.
   Catat strategi pinning (siapa yang pin, bagaimana pemulihan jika media hilang).
2. deploy.js: deploy ke localhost dan Sepolia; simpan deployments/{network}.json:
   chainId, alamat kontrak, tx hash, gasUsed. Ekspor ABI ke frontend. Beri role awal
   (publisher, curator) lewat konfigurasi, bukan hardcode private key.
3. demo-flow.js: createCard -> approveCard -> mintCard di jaringan lokal, cetak gasUsed tiap transaksi.

Secret hanya di .env. Frontend memilih alamat kontrak berdasarkan chainId aktif dan
tidak boleh memakai alamat jaringan lain.
JANGAN mengisi alamat/CID/gasUsed palsu; Sepolia baru valid jika saya jalankan sendiri.

Definition of Done: deploy & demo-flow berjalan di jaringan lokal; script Sepolia siap dipakai.
```

## TAHAP 7: Frontend Halaman Siswa

```
Bangun StudentPage (React + Ethers v6):

- Pilih jenjang SMP/SMA, upload foto -> /api/classify; tampilkan label, confidence,
  model_version, peringatan jika confidence rendah / di luar kelas.
- Tampilkan kartu edukasi + penjelasan LLM (/api/narrative) dengan sumber katalog dan
  disclaimer lingkup (bukan identifikasi untuk keputusan berisiko).
- Tombol Connect MetaMask; tampilkan akun & jaringan aktif.
- Galeri koleksi: balanceOf akun untuk tiap cardId, ambil metadata via uri(), tampilkan
  gambar dari gateway IPFS.
- Error handling jelas: akun berganti, jaringan salah (tombol switch jaringan), backend/AI
  gagal, berkas rusak, media IPFS tidak termuat (placeholder + pesan).
- Desain sederhana, responsif, satu halaman kerja.

Definition of Done: semua state error bisa dipicu dan tampil pesan yang benar.
```

## TAHAP 8: Frontend Kurator/Penerbit

```
Bangun CuratorPage:

- Deteksi peran akun lewat hasRole (UI hanya kemudahan; KONTRAK penegak utama).
- Alur: upload foto -> prediksi AI -> dropdown KOREKSI MANUAL label -> edit draf narasi LLM
  -> centang izin/sumber -> "Setujui & Pin ke IPFS" -> tampilkan CID gambar & metadata.
- Transaksi via MetaMask: createCard -> approveCard (akun kurator) -> mintCard.
  Tampilkan status menunggu/terkonfirmasi, tx hash; baca ulang state setelah konfirmasi.
  Transaksi ditolak/gagal TIDAK boleh tampil sebagai sukses.
- "Buat versi baru" jika label dikoreksi setelah terbit (cardId baru + previousCardId),
  tanpa mengubah kartu lama.
- Panel receipt: gasUsed, event, tautan metadata IPFS.
- Tampilkan alasan revert kontrak dalam bahasa yang mudah dibaca.

Definition of Done: akun tanpa peran ditolak oleh kontrak (bukan hanya disembunyikan di UI).
```

## TAHAP 9: Uji Lintas Sistem & Usability

```
Buat 05_Test_dan_Deployment/integrasi/uji_integrasi.md dengan tabel log uji:
ID | prasyarat | expected | actual | lulus/gagal | path bukti | tanggal | penguji.
Enam skenario: (1) alur sukses penuh, (2) upload berkas rusak, (3) backend/model AI mati,
(4) kurator mengoreksi prediksi AI, (5) transaksi ditolak / jaringan salah,
(6) media IPFS hilang atau CID berubah.
Buat script bantu untuk mengotomatisasi skenario 2, 3, dan 6 di level API jika memungkinkan.
Buat template usability: 3 pengguna x 3 tugas (proses input, publikasi dengan wallet
latihan, verifikasi aset): keberhasilan, waktu, kendala, perbaikan.
KOSONGKAN kolom actual/hasil; saya isi dari pengujian nyata.
```

## TAHAP 10: Kebersihan Repo, README & Dokumen

```
1. Audit 03_Source: pastikan tidak ada node_modules, .venv, private key, seed phrase, atau
   API secret (grep pola key/mnemonic/PRIVATE_KEY); .env.example lengkap; lockfile ada.
2. Lengkapi README: versi tool (Node, Python, Hardhat, library, model), instalasi bersih,
   mode lokal vs Sepolia, akun latihan (BUKAN private key asli), daftar fitur, tautan bukti.
3. Buat template: Indeks_Bukti.md, 07_Kontribusi/log_kontribusi.md (tanggal | nama |
   pekerjaan | artefak/commit | jam aktual | review silang | tindak lanjut; catat pekerjaan
   AI DAN Blockchain tiap anggota), deklarasi_bantuan_AI.md (bagian, alat AI, bentuk bantuan,
   cara verifikasi), dan 01_Proposal_dan_Matriks/matriks_bukti.md (ID | MK & minggu |
   lokasi bukti | status; baris untuk minggu 1-16 AI dan Blockchain; status: direncanakan/
   tersedia/diperiksa/perlu perbaikan).
Jangan mengisi hasil atau angka yang belum ada.
```

---

# BAGIAN C: CHECKLIST YANG HARUS ANDA ISI SENDIRI (jangan diserahkan ke AI)

- [ ] Foto flora berizin + sumber/lisensi/ID sesi di manifest
- [ ] Fakta IUCN/Kew (status, tahun penilaian, tanggal akses)
- [ ] Hasil metrik aktual, contoh salah klasifikasi
- [ ] Hasil 10 skenario LLM aktual
- [ ] Hasil `hardhat coverage` aktual (statements, lines, functions, branches)
- [ ] Deployment Sepolia: chain ID, alamat, receipt, gasUsed, CID asli
- [ ] Hasil 6 uji lintas sistem + 3 pengguna usability
- [ ] Log kontribusi per anggota (AI dan Blockchain masing-masing) + review silang
- [ ] Perbaiki proposal: nomor kelompok seragam (Kelompok 10), hapus kalimat "belum ditetapkan" di Bagian 1 & 12

# PEMBAGIAN SARAN (review silang wajib)

| Tahap | Pengerja utama | Reviewer |
|---|---|---|
| 1-2 | Bersama | Bersama |
| 3-4 | Yudistira | Subulus / Gaudensius |
| 5-6 | Gaudensius | Yudistira / Subulus |
| 7-8 | Subulus | Gaudensius / Yudistira |
| 9-10 | Bersama | Bersama |

Setiap anggota tetap harus punya porsi AI dan Blockchain di log kontribusi.
