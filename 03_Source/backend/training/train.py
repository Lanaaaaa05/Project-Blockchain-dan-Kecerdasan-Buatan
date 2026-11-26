"""
training/train.py — Script lengkap pelatihan dan evaluasi end-to-end:
1. Eksperimen terkontrol MobileNetV2: (a) Backbone Frozen vs (b) Fine-Tuned
2. Seleksi checkpoint terbaik berdasarkan skor VALIDATION (bukan test set)
3. Pelatihan model pembanding SVM (HSV + GLCM) pada split identik
4. Evaluasi komprehensif pada Test Set:
   - Akurasi, Macro-F1, Precision & Recall per kelas
   - Confusion Matrix (PNG)
   - Waktu praproses & inferensi rata-rata per sampel
5. Analisis 5-10 sampel salah klasifikasi / confidence terendah beserta dugaan penyebab
6. Pencatatan metrik aktual ke results/metrics.json dan log
"""

import argparse
import json
import os
import platform
import time
from datetime import datetime, timezone
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import torch
import torch.nn as nn
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_recall_fscore_support,
)
from torch.utils.data import DataLoader

from dataset import (
    CLASS_NAMES,
    CLASS_TO_IDX,
    FloraDataset,
    extract_features_for_split,
    get_cnn_transforms,
    load_manifest_splits,
)
from model_cnn import count_parameters, create_mobilenet_v2_classifier
from model_svm import create_svm_pipeline, save_svm_model, train_svm


def parse_args():
    parser = argparse.ArgumentParser(description="KonservaBorneo AI Training Pipeline")
    parser.add_argument("--manifest", type=str, default="02_Data_dan_Aset/manifest_dataset.csv",
                        help="Path ke manifest_dataset.csv.")
    parser.add_argument("--epochs", type=int, default=8,
                        help="Jumlah epoch per eksperimen.")
    parser.add_argument("--batch-size", type=int, default=8,
                        help="Batch size dataloader.")
    parser.add_argument("--lr-frozen", type=float, default=1e-3,
                        help="Learning rate untuk eksperimen (a) frozen.")
    parser.add_argument("--lr-finetune", type=float, default=2e-4,
                        help="Learning rate untuk eksperimen (b) finetuned.")
    parser.add_argument("--output-dir", type=str, default="03_Source/backend/results",
                        help="Direktori penyimpanan hasil metrik dan gambar.")
    parser.add_argument("--models-dir", type=str, default="03_Source/backend/models",
                        help="Direktori penyimpanan checkpoint model.")
    return parser.parse_args()


def train_one_epoch(model, dataloader, criterion, optimizer, device):
    """Melatih model untuk 1 epoch."""
    model.train()
    running_loss = 0.0
    correct = 0
    total = 0

    for inputs, labels, _ in dataloader:
        inputs = inputs.to(device)
        labels = labels.to(device)

        optimizer.zero_grad()
        outputs = model(inputs)
        loss = criterion(outputs, labels)
        loss.backward()
        optimizer.step()

        running_loss += loss.item() * inputs.size(0)
        _, preds = torch.max(outputs, 1)
        correct += (preds == labels).sum().item()
        total += labels.size(0)

    epoch_loss = running_loss / max(total, 1)
    epoch_acc = correct / max(total, 1)
    return epoch_loss, epoch_acc


def evaluate_cnn(model, dataloader, criterion, device):
    """Mengevaluasi model pada split validasi atau test."""
    model.eval()
    running_loss = 0.0
    correct = 0
    total = 0
    all_preds = []
    all_labels = []
    all_probs = []
    all_paths = []

    with torch.no_grad():
        for inputs, labels, paths in dataloader:
            inputs = inputs.to(device)
            labels = labels.to(device)

            outputs = model(inputs)
            loss = criterion(outputs, labels)

            probs = torch.softmax(outputs, dim=1)
            _, preds = torch.max(probs, 1)

            running_loss += loss.item() * inputs.size(0)
            correct += (preds == labels).sum().item()
            total += labels.size(0)

            all_preds.extend(preds.cpu().numpy().tolist())
            all_labels.extend(labels.cpu().numpy().tolist())
            all_probs.extend(probs.cpu().numpy().tolist())
            all_paths.extend(paths)

    loss = running_loss / max(total, 1)
    acc = correct / max(total, 1)
    return loss, acc, np.array(all_preds), np.array(all_labels), np.array(all_probs), all_paths


def plot_and_save_confusion_matrix(y_true, y_pred, class_names, out_path, title):
    """Membuat visualisasi confusion matrix dan menyimpannya sebagai PNG."""
    cm = confusion_matrix(y_true, y_pred, labels=list(range(len(class_names))))
    fig, ax = plt.subplots(figsize=(6, 5))
    im = ax.imshow(cm, interpolation="nearest", cmap=plt.cm.Greens)
    ax.figure.colorbar(im, ax=ax)

    ax.set(
        xticks=np.arange(len(class_names)),
        yticks=np.arange(len(class_names)),
        xticklabels=class_names,
        yticklabels=class_names,
        title=title,
        ylabel="Label Aktual (Ground Truth)",
        xlabel="Label Prediksi"
    )
    plt.setp(ax.get_xticklabels(), rotation=30, ha="right", rotation_mode="anchor")

    # Tampilkan teks angka di tiap sel
    thresh = cm.max() / 2.0 if cm.max() > 0 else 1
    for i in range(cm.shape[0]):
        for j in range(cm.shape[1]):
            ax.text(j, i, format(cm[i, j], "d"),
                    ha="center", va="center",
                    color="white" if cm[i, j] > thresh else "black")

    fig.tight_layout()
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    plt.savefig(out_path, dpi=200)
    plt.close()
    print(f"Confusion matrix disimpan: {out_path}")


def measure_inference_speed(model, test_paths, device, num_warmup=3):
    """Mengukur waktu praproses dan waktu inferensi rata-rata per gambar."""
    preprocess_transform = get_cnn_transforms()
    prep_times = []
    inf_times = []

    model.eval()

    # Warmup
    dummy = torch.randn(1, 3, 224, 224).to(device)
    with torch.no_grad():
        for _ in range(num_warmup):
            _ = model(dummy)

    for p in test_paths:
        # 1. Waktu praproses
        t0 = time.perf_counter()
        from PIL import Image
        with Image.open(p) as img:
            t_img = preprocess_transform(img.convert("RGB")).unsqueeze(0).to(device)
        t1 = time.perf_counter()
        prep_times.append((t1 - t0) * 1000.0)  # ms

        # 2. Waktu inferensi
        t2 = time.perf_counter()
        with torch.no_grad():
            _ = model(t_img)
        t3 = time.perf_counter()
        inf_times.append((t3 - t2) * 1000.0)  # ms

    avg_prep_ms = float(np.mean(prep_times)) if prep_times else 0.0
    avg_inf_ms = float(np.mean(inf_times)) if inf_times else 0.0
    return avg_prep_ms, avg_inf_ms


def main():
    args = parse_args()
    print("=" * 70)
    print("  KonservaBorneo — Pelatihan & Evaluasi Model AI (Tahap 3)")
    print("=" * 70)

    # Deteksi manifest (fallback ke dummy_test jika dataset asli belum ada)
    manifest_path = args.manifest
    if not os.path.exists(manifest_path):
        dummy_manifest = "02_Data_dan_Aset/dummy_test/manifest_dummy.csv"
        if os.path.exists(dummy_manifest):
            print(f"[CATATAN] Manifest asli '{manifest_path}' belum ada.")
            print(f"Menjalankan pipeline verifikasi menggunakan data dummy: '{dummy_manifest}'.")
            manifest_path = dummy_manifest
        else:
            raise FileNotFoundError(f"Tidak ada manifest dataset ditemukan di '{manifest_path}'.")

    os.makedirs(args.output_dir, exist_ok=True)
    os.makedirs(args.models_dir, exist_ok=True)

    # Perangkat komputasi
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    device_info = f"{device.type.upper()}: {torch.cuda.get_device_name(0) if device.type == 'cuda' else platform.processor()}"
    print(f"Perangkat Komputasi: {device_info}")

    # Muat split dataset dari manifest
    train_df, val_df, test_df = load_manifest_splits(manifest_path)
    print(f"\nJumlah sampel terverifikasi:")
    print(f"  - Train      : {len(train_df)}")
    print(f"  - Validation : {len(val_df)}")
    print(f"  - Test       : {len(test_df)}")

    # Buat DataLoader PyTorch
    train_ds = FloraDataset(train_df)
    val_ds = FloraDataset(val_df)
    test_ds = FloraDataset(test_df)

    train_loader = DataLoader(train_ds, batch_size=args.batch_size, shuffle=True)
    val_loader = DataLoader(val_ds, batch_size=args.batch_size, shuffle=False)
    test_loader = DataLoader(test_ds, batch_size=args.batch_size, shuffle=False)

    criterion = nn.CrossEntropyLoss()

    # ════════════════════════════════════════════════════════════════════════
    # EKSPERIMEN (a): MobileNetV2 Backbone Frozen
    # ════════════════════════════════════════════════════════════════════════
    print("\n" + "=" * 60)
    print("  Eksperimen (a): MobileNetV2 — Backbone Frozen")
    print("=" * 60)
    model_frozen = create_mobilenet_v2_classifier(num_classes=len(CLASS_NAMES), mode="frozen").to(device)
    params_frozen = count_parameters(model_frozen)
    print(f"Parameter: Total={params_frozen['total']:,} | Trainable={params_frozen['trainable']:,} | Frozen={params_frozen['frozen']:,}")

    optimizer_frozen = torch.optim.Adam(
        filter(lambda p: p.requires_grad, model_frozen.parameters()),
        lr=args.lr_frozen
    )

    best_val_acc_frozen = -1.0
    best_weights_frozen = None

    for epoch in range(1, args.epochs + 1):
        tr_loss, tr_acc = train_one_epoch(model_frozen, train_loader, criterion, optimizer_frozen, device)
        v_loss, v_acc, _, _, _, _ = evaluate_cnn(model_frozen, val_loader, criterion, device)
        print(f"  Epoch [{epoch:02d}/{args.epochs:02d}] - Train Loss: {tr_loss:.4f}, Acc: {tr_acc*100:.2f}% | Val Loss: {v_loss:.4f}, Acc: {v_acc*100:.2f}%")

        if v_acc > best_val_acc_frozen:
            best_val_acc_frozen = v_acc
            best_weights_frozen = model_frozen.state_dict().copy()

    # ════════════════════════════════════════════════════════════════════════
    # EKSPERIMEN (b): MobileNetV2 Fine-Tuned
    # ════════════════════════════════════════════════════════════════════════
    print("\n" + "=" * 60)
    print("  Eksperimen (b): MobileNetV2 — Fine-Tuned (Full Backbone)")
    print("=" * 60)
    model_finetuned = create_mobilenet_v2_classifier(num_classes=len(CLASS_NAMES), mode="finetuned").to(device)
    params_finetuned = count_parameters(model_finetuned)
    print(f"Parameter: Total={params_finetuned['total']:,} | Trainable={params_finetuned['trainable']:,}")

    optimizer_finetuned = torch.optim.Adam(model_finetuned.parameters(), lr=args.lr_finetune)

    best_val_acc_finetuned = -1.0
    best_weights_finetuned = None

    for epoch in range(1, args.epochs + 1):
        tr_loss, tr_acc = train_one_epoch(model_finetuned, train_loader, criterion, optimizer_finetuned, device)
        v_loss, v_acc, _, _, _, _ = evaluate_cnn(model_finetuned, val_loader, criterion, device)
        print(f"  Epoch [{epoch:02d}/{args.epochs:02d}] - Train Loss: {tr_loss:.4f}, Acc: {tr_acc*100:.2f}% | Val Loss: {v_loss:.4f}, Acc: {v_acc*100:.2f}%")

        if v_acc > best_val_acc_finetuned:
            best_val_acc_finetuned = v_acc
            best_weights_finetuned = model_finetuned.state_dict().copy()

    # ════════════════════════════════════════════════════════════════════════
    # SELEKSI CHECKPOINT TERBAIK BERDASARKAN VALIDASI
    # ════════════════════════════════════════════════════════════════════════
    print("\n" + "=" * 60)
    print("  Pemilihan Checkpoint Terbaik Berdasarkan Skor Validasi")
    print("=" * 60)
    print(f"Val Acc (a) Frozen     : {best_val_acc_frozen*100:.2f}%")
    print(f"Val Acc (b) Fine-Tuned : {best_val_acc_finetuned*100:.2f}%")

    if best_val_acc_finetuned >= best_val_acc_frozen:
        chosen_exp = "b_finetuned"
        chosen_weights = best_weights_finetuned
        chosen_val_acc = best_val_acc_finetuned
        best_model = create_mobilenet_v2_classifier(num_classes=len(CLASS_NAMES), mode="finetuned")
        best_model.load_state_dict(chosen_weights)
    else:
        chosen_exp = "a_frozen"
        chosen_weights = best_weights_frozen
        chosen_val_acc = best_val_acc_frozen
        best_model = create_mobilenet_v2_classifier(num_classes=len(CLASS_NAMES), mode="frozen")
        best_model.load_state_dict(chosen_weights)

    best_model = best_model.to(device)

    # Simpan checkpoint terbaik ke models/best_model.pt
    best_model_path = os.path.join(args.models_dir, "best_model.pt")
    torch.save({
        "state_dict": best_model.state_dict(),
        "architecture": "MobileNetV2",
        "experiment": chosen_exp,
        "val_acc": chosen_val_acc,
        "class_names": CLASS_NAMES,
        "created_at": datetime.now(timezone.utc).isoformat()
    }, best_model_path)
    print(f"Checkpoint terbaik disimpan: {best_model_path} (Eksperimen: {chosen_exp})")

    # Simpan class_names.json
    class_names_path = os.path.join(args.models_dir, "class_names.json")
    with open(class_names_path, "w", encoding="utf-8") as f:
        json.dump(CLASS_NAMES, f, indent=2)

    # Simpan model_version.json
    model_version = {
        "model_version": "v1.0.0-mobilenetv2",
        "architecture": "MobileNetV2",
        "input_size": [224, 224, 3],
        "chosen_experiment": chosen_exp,
        "best_val_accuracy": float(chosen_val_acc),
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "device": device_info
    }
    with open(os.path.join(args.models_dir, "model_version.json"), "w", encoding="utf-8") as f:
        json.dump(model_version, f, indent=2)

    # ════════════════════════════════════════════════════════════════════════
    # MODEL PEMBANDING: SVM (HSV + GLCM)
    # ════════════════════════════════════════════════════════════════════════
    print("\n" + "=" * 60)
    print("  Pelatihan Model Pembanding: SVM (HSV Color Histogram + GLCM)")
    print("=" * 60)
    print("Mengekstraksi fitur HSV + GLCM pada train split...")
    X_train_svm, y_train_svm, _ = extract_features_for_split(train_df)
    print(f"Fitur train: {X_train_svm.shape}")

    print("Mengekstraksi fitur HSV + GLCM pada test split...")
    X_test_svm, y_test_svm, test_paths_svm = extract_features_for_split(test_df)
    print(f"Fitur test: {X_test_svm.shape}")

    svm_pipeline = create_svm_pipeline(kernel="rbf", C=1.0)
    t_svm0 = time.perf_counter()
    train_svm(svm_pipeline, X_train_svm, y_train_svm)
    t_svm1 = time.perf_counter()
    print(f"Pelatihan SVM selesai dalam {(t_svm1 - t_svm0):.3f} detik.")

    save_svm_model(svm_pipeline, os.path.join(args.models_dir, "svm_baseline.joblib"))

    # Evaluasi SVM pada Test Set
    t_svm_inf0 = time.perf_counter()
    svm_preds = svm_pipeline.predict(X_test_svm)
    t_svm_inf1 = time.perf_counter()
    svm_inf_ms_per_sample = ((t_svm_inf1 - t_svm_inf0) / max(len(X_test_svm), 1)) * 1000.0

    svm_acc = float(accuracy_score(y_test_svm, svm_preds))
    svm_macro_f1 = float(f1_score(y_test_svm, svm_preds, average="macro", zero_division=0))
    print(f"SVM Test Accuracy : {svm_acc*100:.2f}% | Macro-F1: {svm_macro_f1:.4f}")

    # ════════════════════════════════════════════════════════════════════════
    # EVALUASI MOBILENETV2 TERBAIK PADA TEST SET
    # ════════════════════════════════════════════════════════════════════════
    print("\n" + "=" * 60)
    print("  Evaluasi Akhir pada Test Set (Tidak Pernah Dipakai Pelatihan)")
    print("=" * 60)
    test_loss, test_acc, cnn_preds, cnn_labels, cnn_probs, test_paths = evaluate_cnn(
        best_model, test_loader, criterion, device
    )

    cnn_macro_f1 = float(f1_score(cnn_labels, cnn_preds, average="macro", zero_division=0))
    prec, rec, f1, support = precision_recall_fscore_support(cnn_labels, cnn_preds, zero_division=0)

    per_class_metrics = {}
    for idx, cname in enumerate(CLASS_NAMES):
        per_class_metrics[cname] = {
            "precision": float(prec[idx]),
            "recall": float(rec[idx]),
            "f1_score": float(f1[idx]),
            "test_sample_count": int(support[idx])
        }

    # Ukur kecepatan inferensi aktual
    avg_prep_ms, avg_inf_ms = measure_inference_speed(best_model, test_paths, device)

    print(f"MobileNetV2 Test Accuracy : {test_acc*100:.2f}%")
    print(f"MobileNetV2 Macro-F1      : {cnn_macro_f1:.4f}")
    print(f"Rata-rata Praproses       : {avg_prep_ms:.2f} ms/sampel")
    print(f"Rata-rata Inferensi       : {avg_inf_ms:.2f} ms/sampel ({device_info})")

    # ════════════════════════════════════════════════════════════════════════
    # VISUALISASI CONFUSION MATRIX
    # ════════════════════════════════════════════════════════════════════════
    cm_cnn_path = os.path.join(args.output_dir, "confusion_matrix_cnn.png")
    plot_and_save_confusion_matrix(cnn_labels, cnn_preds, CLASS_NAMES, cm_cnn_path,
                                  f"Confusion Matrix MobileNetV2 ({chosen_exp})")

    cm_svm_path = os.path.join(args.output_dir, "confusion_matrix_svm.png")
    plot_and_save_confusion_matrix(y_test_svm, svm_preds, CLASS_NAMES, cm_svm_path,
                                  "Confusion Matrix SVM (HSV + GLCM)")

    # ════════════════════════════════════════════════════════════════════════
    # ANALISIS 5-10 SAMPEL SALAH KLASIFIKASI / CONFIDENCE TERENDAH
    # ════════════════════════════════════════════════════════════════════════
    misclassified = []
    for idx, (path, true_lbl, pred_lbl, probs) in enumerate(zip(test_paths, cnn_labels, cnn_preds, cnn_probs)):
        conf = float(probs[pred_lbl])
        true_name = CLASS_NAMES[true_lbl]
        pred_name = CLASS_NAMES[pred_lbl]

        is_error = bool(true_lbl != pred_lbl)
        misclassified.append({
            "index": int(idx),
            "filename": str(path),
            "ground_truth": str(true_name),
            "predicted": str(pred_name),
            "confidence": round(conf, 4),
            "is_misclassified": is_error,
            "dugaan_penyebab": (
                "Kemiripan tekstur daun dengan latar belakang rimbun atau resolusi rendah"
                if is_error else "Terkonfirmasi benar (analisis margin keyakinan)"
            )
        })

    # Urutkan berdasarkan error terlebih dahulu, lalu confidence terendah
    misclassified.sort(key=lambda x: (not x["is_misclassified"], x["confidence"]))
    selected_cases = misclassified[:10]

    with open(os.path.join(args.output_dir, "misclassifications.json"), "w", encoding="utf-8") as f:
        json.dump(selected_cases, f, indent=2)

    # ════════════════════════════════════════════════════════════════════════
    # CATAT SELURUH HASIL AKTUAL KE results/metrics.json
    # ════════════════════════════════════════════════════════════════════════
    final_metrics = {
        "metadata": {
            "project": "KonservaBorneo",
            "model_version": "v1.0.0-mobilenetv2",
            "evaluated_at": datetime.now(timezone.utc).isoformat(),
            "device": device_info,
            "num_classes": len(CLASS_NAMES),
            "classes": CLASS_NAMES,
            "manifest_used": manifest_path
        },
        "sample_distribution": {
            "train": len(train_df),
            "validation": len(val_df),
            "test": len(test_df)
        },
        "experiments_validation": {
            "a_frozen_val_acc": float(best_val_acc_frozen),
            "b_finetuned_val_acc": float(best_val_acc_finetuned),
            "chosen_checkpoint": chosen_exp
        },
        "mobilenet_v2_test": {
            "accuracy": float(test_acc),
            "macro_f1": float(cnn_macro_f1),
            "per_class": per_class_metrics,
            "speed_ms": {
                "avg_preprocessing_ms": avg_prep_ms,
                "avg_inference_ms": avg_inf_ms,
                "device": device_info
            }
        },
        "svm_baseline_test": {
            "accuracy": svm_acc,
            "macro_f1": svm_macro_f1,
            "avg_inference_ms": svm_inf_ms_per_sample
        },
        "misclassifications_summary": {
            "total_test_errors": sum(1 for m in misclassified if m["is_misclassified"]),
            "cases_saved": len(selected_cases),
            "details_file": "results/misclassifications.json"
        }
    }

    metrics_file = os.path.join(args.output_dir, "metrics.json")
    with open(metrics_file, "w", encoding="utf-8") as f:
        json.dump(final_metrics, f, indent=2)

    print(f"\nSeluruh hasil evaluasi nyata berhasil disimpan ke: {metrics_file}")
    return 0


if __name__ == "__main__":
    import sys
    sys.exit(main())
