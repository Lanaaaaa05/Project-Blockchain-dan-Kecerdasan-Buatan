"""Neural Style Transfer matching Modul Minggu 11.
Requires Python 3.10+, torch and torchvision with compatible versions.
"""
import argparse
import csv
import hashlib
import json
import platform
import time
from pathlib import Path

import torch
import torch.nn.functional as F
import torchvision
from PIL import Image, ImageOps
from torchvision.models import VGG19_Weights, vgg19
from torchvision.transforms.functional import to_pil_image, to_tensor


def gram(x: torch.Tensor) -> torch.Tensor:
    b, c, h, w = x.shape
    a = x.reshape(b, c, h * w)
    return torch.bmm(a, a.transpose(1, 2)) / (c * h * w)


def load_image(path: str, size: tuple[int, int], device: torch.device) -> torch.Tensor:
    with Image.open(path) as im:
        im = ImageOps.exif_transpose(im).convert("RGB")
        im = im.resize(size, Image.Resampling.LANCZOS)
        return to_tensor(im).unsqueeze(0).to(device)


def extract_features(net, x, mean, std):
    x = (x - mean) / std
    out = {}
    for i, layer in enumerate(net):
        x = layer(x)
        if i in {1, 6, 11, 20, 22, 29}:
            out[i] = x
        if i == 29:
            break
    return out


def sync(device):
    if device.type == "cuda":
        torch.cuda.synchronize(device)


def main():
    p = argparse.ArgumentParser(description="Optimisation-based Neural Style Transfer")
    p.add_argument("--content", required=True)
    p.add_argument("--style", required=True)
    p.add_argument("--out", required=True)
    p.add_argument("--size", type=int, default=256)
    p.add_argument("--steps", type=int, default=200)
    p.add_argument("--style-weight", type=float, default=1_000_000)
    p.add_argument("--seed", type=int, default=42)
    args = p.parse_args()
    if args.size < 32 or args.steps < 1 or args.style_weight <= 0:
        p.error("size >= 32, steps >= 1, style-weight > 0")

    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    torch.manual_seed(args.seed)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

    with Image.open(args.content) as im:
        original = ImageOps.exif_transpose(im)
        w, h = original.size
    size = (max(32, round(w * args.size / max(w, h))),
            max(32, round(h * args.size / max(w, h))))
    content = load_image(args.content, size, device)
    style = load_image(args.style, size, device)

    # The first run downloads ImageNet weights when they are not cached.
    net = vgg19(weights=VGG19_Weights.IMAGENET1K_V1).features.to(device).eval()
    for layer in net:
        if isinstance(layer, torch.nn.ReLU):
            layer.inplace = False
    for parameter in net.parameters():
        parameter.requires_grad_(False)

    mean = torch.tensor([.485, .456, .406], device=device).view(1, 3, 1, 1)
    std = torch.tensor([.229, .224, .225], device=device).view(1, 3, 1, 1)
    style_layers = [1, 6, 11, 20, 29]

    sync(device)
    start = time.perf_counter()
    with torch.no_grad():
        target_c = extract_features(net, content, mean, std)[22].detach()
        sf = extract_features(net, style, mean, std)
        target_s = {k: gram(sf[k]).detach() for k in style_layers}

    x = content.clone().requires_grad_(True)
    optimizer = torch.optim.Adam([x], lr=.03)
    rows = []
    for step in range(1, args.steps + 1):
        optimizer.zero_grad(set_to_none=True)
        xf = extract_features(net, x, mean, std)
        loss_content = F.mse_loss(xf[22], target_c)
        loss_style = sum(F.mse_loss(gram(xf[k]), target_s[k]) for k in style_layers) / len(style_layers)
        loss_tv = ((x[:, :, 1:, :] - x[:, :, :-1, :]).abs().mean()
                   + (x[:, :, :, 1:] - x[:, :, :, :-1]).abs().mean())
        loss_total = loss_content + args.style_weight * loss_style + 1e-4 * loss_tv
        loss_total.backward()
        optimizer.step()
        with torch.no_grad():
            x.clamp_(0, 1)
        rows.append([step, loss_content.item(), loss_style.item(), loss_tv.item(), loss_total.item()])

    sync(device)
    seconds = time.perf_counter() - start
    to_pil_image(x.detach().cpu().squeeze(0)).save(out / "stylized.png")
    with (out / "loss.csv").open("w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["step", "content", "style", "tv", "total"])
        writer.writerows(rows)

    config = vars(args) | {
        "device": str(device), "width": size[0], "height": size[1],
        "seconds_processing": seconds, "torch": torch.__version__,
        "torchvision": torchvision.__version__, "python": platform.python_version(),
        "content_weight": 1, "tv_weight": 1e-4, "lr": .03,
        "timing": "target features and optimization; excludes model load and saving",
    }
    for key in ["content", "style"]:
        config[key + "_sha256"] = hashlib.sha256(Path(getattr(args, key)).read_bytes()).hexdigest()
    (out / "config.json").write_text(json.dumps(config, indent=2), encoding="utf-8")
    print(json.dumps(config, indent=2))


if __name__ == "__main__":
    main()
