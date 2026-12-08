# =========================================================
# PROGRAM STUDI D4 TEKNIK INFORMATIKA MULTIMEDIA
# MINGGU 6: MEMBANGUN NEURAL NETWORK (MLP) DENGAN PYTORCH
# Skrip praktikum + muat dataset fitur Minggu 3 (CSV)
# =========================================================
import argparse, os
import numpy as np
import torch
import torch.nn as nn
import torch.optim as optim
import matplotlib.pyplot as plt

torch.manual_seed(42)


class MultiLayerPerceptron(nn.Module):
    def __init__(self, input_dim, hidden_dim, num_classes):
        super(MultiLayerPerceptron, self).__init__()
        self.fc1 = nn.Linear(input_dim, hidden_dim)   # Input -> Hidden
        self.relu = nn.ReLU()                          # Aktivasi non-linier
        self.fc2 = nn.Linear(hidden_dim, num_classes)  # Hidden -> Output

    def forward(self, x):
        out = self.fc1(x)
        out = self.relu(out)
        out = self.fc2(out)
        return out


def muat_dataset(path):
    """Baca CSV: kolom terakhir = label, kolom lain = fitur. Fitur distandarisasi."""
    data = np.genfromtxt(path, delimiter=",", skip_header=1)
    X, y = data[:, :-1], data[:, -1].astype(int)
    X = (X - X.mean(axis=0)) / X.std(axis=0)
    return torch.tensor(X, dtype=torch.float32), torch.tensor(y, dtype=torch.long)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--csv", default="fitur_multimedia_minggu3.csv",
                    help="CSV fitur Minggu 3; jika tidak ada dipakai dummy dataset")
    ap.add_argument("--hidden", type=int, default=16)
    ap.add_argument("--optimizer", choices=["adam", "sgd"], default="adam")
    ap.add_argument("--lr", type=float, default=0.01)
    ap.add_argument("--epochs", type=int, default=100)
    args = ap.parse_args()

    num_classes = 3
    if os.path.exists(args.csv):
        X, y = muat_dataset(args.csv)
        print(f"[INFO] Dataset dimuat dari {args.csv}: X={tuple(X.shape)}")
    else:
        X, y = torch.randn(100, 4), torch.randint(0, num_classes, (100,))
        print("[INFO] CSV tidak ditemukan, memakai dummy dataset (100 x 4)")
    input_dim = X.shape[1]

    model = MultiLayerPerceptron(input_dim, args.hidden, num_classes)
    criterion = nn.CrossEntropyLoss()
    opt_cls = optim.Adam if args.optimizer == "adam" else optim.SGD
    optimizer = opt_cls(model.parameters(), lr=args.lr)

    print("=== STRUKTUR ARSITEKTUR MODEL PYTORCH ===")
    print(model)
    print("\n=== MEMULAI TRAINING LOOP ===")
    loss_history = []
    for epoch in range(1, args.epochs + 1):
        optimizer.zero_grad()              # Tahap 1: reset gradien
        outputs = model(X)                 # Tahap 2: forward pass
        loss = criterion(outputs, y)       # Tahap 3: hitung loss
        loss.backward()                    # Tahap 4: backward (autograd)
        optimizer.step()                   # Tahap 5: update bobot
        loss_history.append(loss.item())
        if epoch % 10 == 0:
            print(f"Epoch [{epoch:3d}/{args.epochs}] | Cross-Entropy Loss: {loss.item():.4f}")

    acc = (model(X).argmax(1) == y).float().mean().item()
    print(f"\nAkurasi training akhir: {acc*100:.2f}%")

    plt.figure(figsize=(8, 4.5))
    plt.plot(range(1, args.epochs + 1), loss_history, color="#2563eb", linewidth=2,
             label=f"{args.optimizer.upper()} | hidden={args.hidden}")
    plt.title("PyTorch Training Loss Curve (Minggu 6)", fontsize=12, fontweight="bold")
    plt.xlabel("Epoch"); plt.ylabel("Cross-Entropy Loss")
    plt.grid(True, linestyle="--", alpha=0.6); plt.legend(); plt.tight_layout()
    plt.savefig("pytorch_loss_curve.png", dpi=300)
    print("[BERHASIL] Grafik disimpan sebagai 'pytorch_loss_curve.png'")
    plt.show()


if __name__ == "__main__":
    main()
