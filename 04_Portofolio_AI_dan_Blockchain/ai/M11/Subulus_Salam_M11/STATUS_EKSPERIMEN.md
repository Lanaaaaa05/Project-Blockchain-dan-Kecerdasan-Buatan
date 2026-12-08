# Status dan batas bukti eksperimen

1. **Baseline bicubic** pada pasangan demo HR-LR sudah dijalankan secara lokal. Angka yang dapat dipakai berada di `output/bicubic_metrics.json` dan dilaporkan sebagai baseline demonstrasi.
2. **NST tiga beta** belum dapat dieksekusi di lingkungan penyusunan karena bobot pra-latih VGG19 tidak tersedia dan akses jaringan untuk mengunduh bobot gagal (DNS). Skrip telah disediakan; tidak ada gambar stylized, kurva loss, maupun waktu NST yang direkayasa.
3. **Real-ESRGAN x4plus** belum dapat dieksekusi karena bobot model dan repositori/lingkungan inferensi tidak tersedia, serta jaringan tidak dapat mengunduh dependensi. Tidak ada angka PSNR atau waktu SR yang direkayasa.
4. **Pipeline NST->SR dan SR->NST** dijelaskan sebagai analisis metodologis, bukan hasil pengukuran. Kedua pipeline harus dijalankan ulang pada satu aset LR untuk mengisi hasil aktual.
5. Citra `hr_demo.png` adalah sampel demonstrasi dari paket scikit-image, bukan foto milik mahasiswa. `style_demo.png` dibuat khusus untuk demo. Ganti keduanya dengan aset milik sendiri/berizin sebelum pengumpulan final.
