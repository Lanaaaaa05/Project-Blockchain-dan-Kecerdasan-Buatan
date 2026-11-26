"""
training/model_svm.py — Model pembanding Support Vector Machine (SVM) dengan fitur HSV + GLCM.
Menggunakan pipeline scikit-learn (StandardScaler + SVC) pada split dataset yang identik.
"""

from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
import joblib


def create_svm_pipeline(kernel="rbf", C=1.0, probability=True, random_state=42):
    """
    Membangun pipeline klasifikasi SVM:
    1. StandardScaler: Normalisasi z-score untuk setiap dimensi fitur HSV & GLCM
    2. SVC: Support Vector Classifier dengan kernel RBF dan probabilitas terkalibrasi
    """
    pipeline = Pipeline([
        ("scaler", StandardScaler()),
        ("svm", SVC(kernel=kernel, C=C, probability=probability, random_state=random_state))
    ])
    return pipeline


def train_svm(pipeline, X_train, y_train):
    """Melatih pipeline SVM pada data train."""
    pipeline.fit(X_train, y_train)
    return pipeline


def save_svm_model(pipeline, save_path):
    """Menyimpan model SVM yang telah dilatih menggunakan joblib."""
    joblib.dump(pipeline, save_path)


def load_svm_model(load_path):
    """Memuat model SVM dari berkas penyimpanan."""
    return joblib.load(load_path)
