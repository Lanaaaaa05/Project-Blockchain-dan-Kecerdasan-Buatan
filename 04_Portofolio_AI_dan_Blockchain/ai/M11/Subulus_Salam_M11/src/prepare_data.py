"""Create a reproducible 4x synthetic HR-LR pair from the bundled demo image."""
from pathlib import Path
from PIL import Image
import json, statistics, time
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data'
OUT = ROOT / 'output'
DATA.mkdir(exist_ok=True); OUT.mkdir(exist_ok=True)
hr_path = DATA / 'hr_demo.png'
if not hr_path.exists():
    raise SystemExit('data/hr_demo.png tidak ditemukan')
hr = Image.open(hr_path).convert('RGB')
w, h = hr.size
lr_size = (w // 4, h // 4)
lr = hr.resize(lr_size, Image.Resampling.BICUBIC)
lr_path = DATA / 'lr_demo.png'
lr.save(lr_path)

# Bicubic reconstruction: median of 3 measured resize operations.
times=[]
for _ in range(3):
    t0=time.perf_counter()
    bic = lr.resize((w,h), Image.Resampling.BICUBIC)
    times.append(time.perf_counter()-t0)
bic_path=OUT/'bicubic_demo.png'; bic.save(bic_path)
a=np.asarray(hr,dtype=np.float64); b=np.asarray(bic,dtype=np.float64)
mse=float(np.mean((a-b)**2)); psnr=float('inf') if mse==0 else float(10*np.log10(255**2/mse))
metrics={
  'method':'Pillow bicubic downsample x4 then bicubic upsample x4',
  'hr_file':'data/hr_demo.png','lr_file':'data/lr_demo.png','result_file':'output/bicubic_demo.png',
  'width_hr':w,'height_hr':h,'width_lr':lr_size[0],'height_lr':lr_size[1],
  'mse_rgb_0_255':mse,'psnr_rgb_db':psnr,
  'resize_time_seconds_each':times,
  'resize_time_median_seconds':statistics.median(times),
  'time_scope':'3 Pillow bicubic LR-to-HR resize calls only; excludes file IO and LR generation',
  'note':'This is a locally measured demo baseline, not the module companion asset baseline.'
}
(OUT/'bicubic_metrics.json').write_text(json.dumps(metrics,indent=2),encoding='utf-8')
print(json.dumps(metrics,indent=2))
