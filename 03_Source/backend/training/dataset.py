"""
training/dataset.py — Modul pemuatan data, praproses, dan ekstraksi fitur untuk CNN & SVM.
Konsisten menggunakan split yang ditentukan pada manifest_dataset.csv.
"""

import os
import cv2
import numpy as np
import pandas as pd
import torch
from torch.utils.data import Dataset
from torchvision import transforms
from PIL import Image
from skimage.feature import graycomatrix, graycoprops

# Daftar kelas terurut (index 0, 1, 2)
CLASS_NAMES = ["ulin", "anggrek_hitam", "kantong_semar"]
CLASS_TO_IDX = {name: idx for idx, name in enumerate(CLASS_NAMES)}

# Normalisasi standar ImageNet untuk MobileNetV2
IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]


def get_cnn_transforms():
    """
    Transformasi praproses konsisten:
    - Resize ke 224x224
    - Konversi ke Tensor
    - Normalisasi sesuai statistik ImageNet
    Catatan: Augmentasi sudah dilakukan secara eksplisit pada data train di Tahap 2,
    sehingga praproses di sini fokus pada normalisasi deterministik dan stabil.
    """
    return transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD)
    ])


class FloraDataset(Dataset):
    """Dataset PyTorch yang membaca path dari manifest_dataset.csv."""

    def __init__(self, df, transform=None):
        self.df = df.reset_index(drop=True)
        self.transform = transform or get_cnn_transforms()

    def __len__(self):
        return len(self.df)

    def __getitem__(self, idx):
        row = self.df.iloc[idx]
        img_path = row["filename"]
        label_name = row["label"]
        label_idx = CLASS_TO_IDX[label_name]

        # Buka gambar dan ubah ke RGB
        with Image.open(img_path) as img:
            img = img.convert("RGB")
            if self.transform:
                img_tensor = self.transform(img)

        return img_tensor, label_idx, img_path


def load_manifest_splits(manifest_path):
    """
    Membaca manifest CSV dan membagi dataframe menjadi train, val, dan test.
    Memvalidasi ketersediaan file pada disk.
    """
    if not os.path.exists(manifest_path):
        raise FileNotFoundError(f"Manifest CSV tidak ditemukan di: {manifest_path}")

    df = pd.read_csv(manifest_path)
    required_cols = ["filename", "label", "split"]
    for c in required_cols:
        if c not in df.columns:
            raise ValueError(f"Kolom wajib '{c}' tidak ada dalam manifest!")

    # Filter kelas yang valid
    df = df[df["label"].isin(CLASS_NAMES)].copy()

    # Periksa keberadaan file
    missing = [f for f in df["filename"] if not os.path.exists(f)]
    if missing:
        print(f"[PERINGATAN] Ada {len(missing)} file di manifest yang tidak ditemukan pada disk!")
        df = df[df["filename"].apply(os.path.exists)].copy()

    train_df = df[df["split"] == "train"].reset_index(drop=True)
    val_df = df[df["split"] == "val"].reset_index(drop=True)
    test_df = df[df["split"] == "test"].reset_index(drop=True)

    return train_df, val_df, test_df


def extract_svm_features_from_image(image_path):
    """
    Mengekstraksi vektor fitur gabungan untuk model pembanding SVM:
    1. Histogram Warna HSV (32 bin H, 16 bin S, 16 bin V = 64 fitur, dinormalisasi)
    2. Fitur Tekstur GLCM (Gray-Level Co-occurrence Matrix):
       contrast, dissimilarity, homogeneity, energy, correlation, ASM
       pada 4 sudut (0, 45, 90, 135 derajat) = 24 fitur
    Total dimensi fitur: 88 dimensi per gambar.
    """
    img_bgr = cv2.imread(image_path)
    if img_bgr is None:
        raise ValueError(f"Tidak dapat membaca gambar untuk fitur SVM: {image_path}")

    # Resize konsisten ke 224x224
    img_bgr = cv2.resize(img_bgr, (224, 224))

    # --- 1. Histogram Warna HSV ---
    img_hsv = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2HSV)
    h_hist = cv2.calcHist([img_hsv], [0], None, [32], [0, 180])
    s_hist = cv2.calcHist([img_hsv], [1], None, [16], [0, 256])
    v_hist = cv2.calcHist([img_hsv], [2], None, [16], [0, 256])

    # Normalisasi L1 histogram
    h_hist = (h_hist / (h_hist.sum() + 1e-7)).flatten()
    s_hist = (s_hist / (s_hist.sum() + 1e-7)).flatten()
    v_hist = (v_hist / (v_hist.sum() + 1e-7)).flatten()
    color_features = np.concatenate([h_hist, s_hist, v_hist])

    # --- 2. Fitur Tekstur GLCM ---
    img_gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    # Kuantisasi grayscale ke 32 level untuk efisiensi GLCM
    img_gray_quant = (img_gray // 8).astype(np.uint8)

    distances = [1, 2]
    angles = [0, np.pi / 4, np.pi / 2, 3 * np.pi / 4]
    glcm = graycomatrix(img_gray_quant, distances=distances, angles=angles, levels=32, symmetric=True, normed=True)

    props = ["contrast", "dissimilarity", "homogeneity", "energy", "correlation", "ASM"]
    glcm_features = []
    for prop in props:
        vals = graycoprops(glcm, prop).flatten()
        glcm_features.append(np.mean(vals))
        glcm_features.append(np.std(vals))

    glcm_features = np.array(glcm_features, dtype=np.float32)

    # Gabungkan seluruh fitur
    feature_vector = np.concatenate([color_features, glcm_features])
    return feature_vector


def extract_features_for_split(df):
    """Mengekstrak fitur SVM untuk seluruh sampel dalam dataframe split."""
    X = []
    y = []
    paths = []
    for _, row in df.iterrows():
        feat = extract_svm_features_from_image(row["filename"])
        label_idx = CLASS_TO_IDX[row["label"]]
        X.append(feat)
        y.append(label_idx)
        paths.append(row["filename"])
    return np.array(X, dtype=np.float32), np.array(y, dtype=np.int64), paths
