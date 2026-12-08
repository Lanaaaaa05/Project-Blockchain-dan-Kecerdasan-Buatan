README — Praktikum Teknologi Blockchain (PTIM035P) Minggu 3
Simulator Blockchain Proof of Work (Node.js)

ISI FOLDER
  Laporan_Minggu03_NIM_Nama.pdf   laporan (dibuat dari .docx lewat Word: Save As -> PDF)
  kode/        source dan package.json
  hasil/       demo.json, benchmark.json, log test, dan keluaran skrip eksperimen
  bukti/       diagram dan grafik yang dihasilkan dari hasil eksekusi
  README.txt   berkas ini

LINGKUNGAN
  Node.js >= 22 (laporan ini dijalankan dengan Node v22.23.5; modul menyebut 24.x),
  modul ESM, hanya node:crypto. Tidak perlu npm install, wallet, dana, RPC, atau jaringan.

CARA MENJALANKAN (di dalam folder kode/)
  node --version
  npm test                 23 pengujian: 21 pengujian dasar + 2 pengujian tambahan (Tugas 7)
  npm run demo             menulis ../hasil/demo.json
  npm run benchmark        menulis ../hasil/benchmark.json
  npm run tugas2           manipulasi memo/header/body   -> ../hasil/eksperimen-body.json
  npm run tugas3           20 variasi header per d       -> ../hasil/benchmark-variasi.json
  npm run tugas4           konflik TX01/TX02             -> ../hasil/eksperimen-konflik.json
  npm run tugas5           fork, tie, reorg, saldo       -> ../hasil/eksperimen-fork.json

BERKAS KODE
  blockchain.js                 hash, Merkle, mining, validasi, state akun, fork choice
  dataset.json                  TX01 (A->B 70, nonce 0) dan TX02 (A->C 70, nonce 0)
  blockchain.test.js            21 pengujian dasar
  blockchain.extra.test.js      2 pengujian tambahan: transfer valid setelah TX01, transfer melebihi saldo
  demo.js, benchmark.js         skenario demo dan benchmark d=1,2,3
  eksperimen-body.js, benchmark-variasi.js, eksperimen-konflik.js, eksperimen-fork.js   skrip Tugas 2-5

CATATAN
  - Paket pendamping modul tidak tersedia; simulator direkonstruksi dari spesifikasi modul.
    Genesis d=2 (nonce 23, hash 009ed6a1...) dan 5 attempts pertama benchmark per d identik
    dengan modul. Nonce A1/B1 berbeda dari modul karena isi dataset.json referensi tidak diketahui.
  - elapsedMs bergantung perangkat; attempts untuk header yang sama bersifat deterministik.
  - Simulator tidak memiliki signature, P2P, mempool, PoS, PoA, reward, fee, maupun retarget.
