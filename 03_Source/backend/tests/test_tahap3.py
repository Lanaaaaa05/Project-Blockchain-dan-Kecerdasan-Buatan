"""
Unit test untuk Tahap 3: Model AI (CNN + Pembanding + Evaluasi)
Memverifikasi:
1. Checkpoint model dan class_names.json tersimpan dengan valid
2. FloraClassifier dapat dimuat dan melakukan inferensi
3. File hasil metrik, confusion matrix, dan misclassifications ada dan valid
4. Ambang batas ketidakpastian berfungsi (marking 'tidak yakin / di luar kelas')
"""

import json
import os
import pytest
from pathlib import Path
from PIL import Image

from verify_model import FloraClassifier


def test_model_artifacts_exist():
    base_dir = Path(__file__).resolve().parent.parent
    checkpoint = base_dir / "models" / "best_model.pt"
    class_names_file = base_dir / "models" / "class_names.json"
    metrics_file = base_dir / "results" / "metrics.json"
    cm_cnn = base_dir / "results" / "confusion_matrix_cnn.png"
    cm_svm = base_dir / "results" / "confusion_matrix_svm.png"
    misclass_file = base_dir / "results" / "misclassifications.json"

    assert checkpoint.is_file(), "File checkpoint best_model.pt belum terbentuk!"
    assert class_names_file.is_file(), "File class_names.json belum terbentuk!"
    assert metrics_file.is_file(), "File results/metrics.json belum terbentuk!"
    assert cm_cnn.is_file(), "File confusion_matrix_cnn.png belum terbentuk!"
    assert cm_svm.is_file(), "File confusion_matrix_svm.png belum terbentuk!"
    assert misclass_file.is_file(), "File misclassifications.json belum terbentuk!"

    with open(class_names_file, "r", encoding="utf-8") as f:
        classes = json.load(f)
    assert classes == ["ulin", "anggrek_hitam", "kantong_semar"]


def test_classifier_inference_and_threshold():
    classifier = FloraClassifier()
    assert classifier.model is not None

    # Buat gambar sintetis kecil untuk pengujian inferensi
    dummy_img = Image.new("RGB", (224, 224), color=(50, 120, 60))
    res = classifier.predict(dummy_img, confidence_threshold=0.99)

    assert "predicted_label" in res
    assert "confidence" in res
    assert "top3" in res
    assert len(res["top3"]) == 3
    assert res["is_uncertain"] is True, "Dengan ambang 0.99, gambar dummy acak harus ditandai tidak yakin!"
    assert res["predicted_label"] == "tidak yakin / di luar kelas"


def test_metrics_json_structure():
    base_dir = Path(__file__).resolve().parent.parent
    metrics_file = base_dir / "results" / "metrics.json"
    with open(metrics_file, "r", encoding="utf-8") as f:
        m = json.load(f)

    assert "metadata" in m
    assert "mobilenet_v2_test" in m
    assert "svm_baseline_test" in m
    assert "speed_ms" in m["mobilenet_v2_test"]
    assert m["mobilenet_v2_test"]["accuracy"] >= 0.0
    assert m["svm_baseline_test"]["accuracy"] >= 0.0
