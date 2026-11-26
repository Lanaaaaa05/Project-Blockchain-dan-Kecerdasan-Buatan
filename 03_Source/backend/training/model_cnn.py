"""
training/model_cnn.py — Arsitektur transfer learning MobileNetV2 untuk klasifikasi flora.
Mendukung dua skema eksperimen terkontrol:
(a) Backbone Frozen: seluruh bobot backbone dibekukan, hanya kepala klasifikasi yang dilatih.
(b) Fine-Tuned: bobot backbone dibuka untuk penyesuaian lanjutan dengan learning rate teratur.
"""

import torch
import torch.nn as nn
from torchvision.models import mobilenet_v2, MobileNet_V2_Weights


def create_mobilenet_v2_classifier(num_classes=3, mode="frozen", pretrained=True):
    """
    Membangun model MobileNetV2:
    - Pretrained: ImageNet-1K V1 weights
    - Custom Head: Dropout(0.2) -> Linear(1280, num_classes)
    - mode="frozen": Membekukan seluruh fitur backbone (feature extractor)
    - mode="finetuned": Mengizinkan seluruh layer untuk dioptimasi
    """
    if pretrained:
        weights = MobileNet_V2_Weights.DEFAULT
    else:
        weights = None

    model = mobilenet_v2(weights=weights)

    # Ganti kepala klasifikasi (classifier)
    in_features = model.classifier[1].in_features  # 1280
    model.classifier = nn.Sequential(
        nn.Dropout(p=0.2),
        nn.Linear(in_features, num_classes)
    )

    if mode == "frozen":
        # Bekukan seluruh layer fitur backbone
        for param in model.features.parameters():
            param.requires_grad = False
        # Pastikan classifier tetap dapat dilatih
        for param in model.classifier.parameters():
            param.requires_grad = True
    elif mode == "finetuned":
        # Buka seluruh parameter untuk adaptasi transfer learning penuh
        for param in model.parameters():
            param.requires_grad = True
    else:
        raise ValueError(f"Mode tidak dikenal: {mode}. Pilihan yang valid: 'frozen', 'finetuned'.")

    return model


def count_parameters(model):
    """Menghitung total parameter dan parameter yang dapat dilatih (trainable)."""
    total = sum(p.numel() for p in model.parameters())
    trainable = sum(p.numel() for p in model.parameters() if p.requires_grad)
    frozen = total - trainable
    return {"total": total, "trainable": trainable, "frozen": frozen}
