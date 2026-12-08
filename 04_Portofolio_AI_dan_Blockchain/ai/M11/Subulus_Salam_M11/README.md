# Praktikum Minggu 11 - Neural Style Transfer dan Super Resolution

Paket ini berisi laporan dan skrip reproduksi. Baca `STATUS_EKSPERIMEN.md` sebelum memakai angka/gambar.

## Isi
- `src/nst.py`: implementasi optimasi pixel NST berbasis VGG19 sesuai parameter modul.
- `src/prepare_data.py`: membentuk pasangan LR/HR 4x dan mengukur baseline bicubic pada aset demo.
- `src/evaluate.py`: menghitung MSE dan PSNR RGB tanpa crop, menolak dimensi berbeda.
- `data/hr_demo.png`: citra contoh lokal dari dataset `skimage.data.astronaut` (demonstrasi, bukan foto pribadi mahasiswa).
- `data/style_demo.png`: referensi gaya abstrak yang dibuat khusus untuk paket ini.
- `output/`: baseline bicubic dan metrik hasil yang sudah benar-benar dihitung.

## Menjalankan NST
Disarankan gunakan lingkungan terisolasi Python 3.10 dan pasangan versi pada modul:

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install numpy==1.26.4 pillow==9.5.0
pip install torch==2.1.2 torchvision==0.16.2
```

Salin atau pindahkan folder `src` ke root kerja, kemudian jalankan tiga perintah berikut:

```powershell
python src/nst.py --content data/hr_demo.png --style data/style_demo.png --out output/nst_low --size 256 --steps 200 --style-weight 100000
python src/nst.py --content data/hr_demo.png --style data/style_demo.png --out output/nst_mid --size 256 --steps 200 --style-weight 1000000
python src/nst.py --content data/hr_demo.png --style data/style_demo.png --out output/nst_high --size 256 --steps 200 --style-weight 10000000
```

Bobot VGG19 ImageNet diunduh otomatis pada eksekusi pertama; komputer perlu internet saat pertama kali menjalankan. Hasil setiap run berupa `stylized.png`, `loss.csv`, dan `config.json`.

## Menjalankan baseline HR-LR
```powershell
python src/prepare_data.py
```

Untuk data sendiri, siapkan HR dan LR sejajar dengan skala 4x. Evaluasi hasil:
```powershell
python src/evaluate.py --hr data/hr.png --result output/sr/lr_out.png --out output/metrics.json
```

## Real-ESRGAN
Instalasi dan inferensi mengikuti repositori resmi Real-ESRGAN yang dirujuk modul. Contoh inferensi dari modul:
```powershell
python Real-ESRGAN/inference_realesrgan.py -n RealESRGAN_x4plus -i data/lr_demo.png -o output/sr -s 4 --fp32 --tile 128 --ext png
```

Jangan menyebut Real-ESRGAN telah diuji sebelum file hasil inference benar-benar dibuat. Waktu inferensi penuh sebaiknya diukur terpisah melalui tiga run setelah satu warm-up, dan dipisahkan dari run pertama yang mengunduh bobot.
