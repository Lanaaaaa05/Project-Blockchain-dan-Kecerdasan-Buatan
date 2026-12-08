"""RGB MSE and PSNR evaluator; refuses mismatched image dimensions."""
import argparse, json
from pathlib import Path
import numpy as np
from PIL import Image


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--hr', required=True)
    p.add_argument('--result', required=True)
    p.add_argument('--out', required=True)
    a = p.parse_args()
    hr = np.asarray(Image.open(a.hr).convert('RGB'), dtype=np.float64)
    sr = np.asarray(Image.open(a.result).convert('RGB'), dtype=np.float64)
    if hr.shape != sr.shape:
        raise SystemExit(f'Dimensi tidak sama: HR={hr.shape}, result={sr.shape}')
    mse = float(np.mean((hr - sr) ** 2))
    psnr = float('inf') if mse == 0 else float(10 * np.log10((255.0 ** 2) / mse))
    result = {'mse_rgb_0_255': mse, 'psnr_rgb_db': psnr,
              'width': int(hr.shape[1]), 'height': int(hr.shape[0]),
              'channels': 3, 'border_crop': 0}
    Path(a.out).parent.mkdir(parents=True, exist_ok=True)
    Path(a.out).write_text(json.dumps(result, indent=2), encoding='utf-8')
    print(json.dumps(result, indent=2))

if __name__ == '__main__':
    main()
