# =========================================================
# PRAKTIKUM: MLP DENGAN PYTORCH + EKSPERIMEN HYPERPARAMETER
# Skrip dasar dari modul (praktikum4_pytorch_mlp.py) + tugas mandiri
# Pakai dataset sendiri:  python praktikum_pytorch_mlp.py --csv fitur_minggu3.csv
# (CSV: kolom terakhir = label kelas, kolom lain = fitur numerik)
# =========================================================
import argparse, json
import numpy as np
import torch
import torch.nn as nn
import torch.optim as optim
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

class MultiLayerPerceptron(nn.Module):
    def __init__(self, input_dim, hidden_dim, num_classes):
        super().__init__()
        self.fc1 = nn.Linear(input_dim, hidden_dim)
        self.relu = nn.ReLU()
        self.fc2 = nn.Linear(hidden_dim, num_classes)
    def forward(self, x):
        return self.fc2(self.relu(self.fc1(x)))

def load_data(csv_path, seed=42):
    """Dataset vektor fitur. Tanpa --csv: dataset sintetis 'fitur multimedia'
    (4 fitur, 3 kelas) sebagai pengganti dataset Minggu 3."""
    if csv_path:
        arr = np.genfromtxt(csv_path, delimiter=",", skip_header=1)
        X, y = arr[:, :-1], arr[:, -1].astype(int)
    else:
        rng = np.random.RandomState(seed)
        n = 300
        # 3 kelas, mis. gambar: gelap/kontras-rendah, natural, cerah/tekstur-tinggi
        centers = np.array([[0.30, 0.20, 0.15, 0.25],
                            [0.55, 0.45, 0.40, 0.50],
                            [0.75, 0.70, 0.65, 0.60]])
        X = np.vstack([rng.normal(c, 0.17, size=(n // 3, 4)) for c in centers])
        y = np.repeat(np.arange(3), n // 3)
    X = (X - X.mean(0)) / (X.std(0) + 1e-8)           # standardisasi
    idx = np.random.RandomState(seed).permutation(len(X))
    X, y = X[idx], y[idx]
    k = int(0.8 * len(X))
    t = lambda a, d: torch.tensor(a, dtype=d)
    return (t(X[:k], torch.float32), t(y[:k], torch.long),
            t(X[k:], torch.float32), t(y[k:], torch.long))

def train(hidden_dim, opt_name, Xtr, ytr, Xte, yte, lr=0.01, epochs=100, seed=42, verbose=False):
    torch.manual_seed(seed)
    model = MultiLayerPerceptron(Xtr.shape[1], hidden_dim, int(ytr.max()) + 1)
    criterion = nn.CrossEntropyLoss()
    opt = (optim.SGD if opt_name == "SGD" else optim.Adam)(model.parameters(), lr=lr)
    hist = []
    for ep in range(1, epochs + 1):
        opt.zero_grad()                       # Tahap 1
        out = model(Xtr)                      # Tahap 2
        loss = criterion(out, ytr)            # Tahap 3
        loss.backward()                       # Tahap 4
        opt.step()                            # Tahap 5
        hist.append(loss.item())
        if verbose and ep % 10 == 0:
            print(f"Epoch [{ep:3d}/{epochs}] | Cross-Entropy Loss: {loss.item():.4f}")
    with torch.no_grad():
        tr_acc = (model(Xtr).argmax(1) == ytr).float().mean().item()
        te_acc = (model(Xte).argmax(1) == yte).float().mean().item()
    return hist, tr_acc, te_acc, model

def epochs_to(hist, thr):
    for i, v in enumerate(hist, 1):
        if v <= thr:
            return i
    return None

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--csv", default=None)
    a = ap.parse_args()
    Xtr, ytr, Xte, yte = load_data(a.csv)
    print(f"torch {torch.__version__} | train={tuple(Xtr.shape)} test={tuple(Xte.shape)}")
    results, curves = [], {}
    for opt_name in ["SGD", "Adam"]:
        for h in [16, 32, 64]:
            hist, tra, tea, _ = train(h, opt_name, Xtr, ytr, Xte, yte)
            curves[f"{opt_name}-{h}"] = hist
            results.append(dict(opt=opt_name, hidden=h, loss1=hist[0], loss50=hist[49],
                                loss100=hist[-1], ep_to_07=epochs_to(hist, 0.7),
                                train_acc=tra, test_acc=tea))
            print(f"{opt_name:4s} hidden={h:2d} | loss awal {hist[0]:.4f} -> akhir {hist[-1]:.4f} "
                  f"| acc train {tra*100:5.1f}% test {tea*100:5.1f}%")
    json.dump(dict(results=results, curves=curves), open("hasil.json", "w"))

if __name__ == "__main__":
    main()
