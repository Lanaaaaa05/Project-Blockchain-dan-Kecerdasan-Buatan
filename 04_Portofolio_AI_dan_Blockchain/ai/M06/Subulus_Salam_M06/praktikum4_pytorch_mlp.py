import torch
import torch.nn as nn
import torch.optim as optim
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

torch.manual_seed(42)

class MultiLayerPerceptron(nn.Module):
    def __init__(self, input_dim, hidden_dim, num_classes):
        super(MultiLayerPerceptron, self).__init__()
        self.fc1 = nn.Linear(input_dim, hidden_dim)
        self.relu = nn.ReLU()
        self.fc2 = nn.Linear(hidden_dim, num_classes)
    def forward(self, x):
        out = self.fc1(x)
        out = self.relu(out)
        out = self.fc2(out)
        return out

def main():
    input_dim = 4
    hidden_dim = 16
    num_classes = 3
    learning_rate = 0.01
    epochs = 100

    model = MultiLayerPerceptron(input_dim, hidden_dim, num_classes)
    criterion = nn.CrossEntropyLoss()
    optimizer = optim.Adam(model.parameters(), lr=learning_rate)

    print("=== STRUKTUR ARSITEKTUR MODEL PYTORCH ===")
    print(model)

    X_dummy = torch.randn(100, input_dim)
    y_dummy = torch.randint(0, num_classes, (100,))

    loss_history = []
    print("\n=== MEMULAI TRAINING LOOP ===")
    for epoch in range(1, epochs + 1):
        optimizer.zero_grad()
        outputs = model(X_dummy)
        loss = criterion(outputs, y_dummy)
        loss.backward()
        optimizer.step()
        loss_history.append(loss.item())
        if epoch % 10 == 0:
            print(f"Epoch [{epoch:3d}/{epochs}] | Cross-Entropy Loss: {loss.item():.4f}")

    plt.figure(figsize=(8, 4.5))
    plt.plot(range(1, epochs + 1), loss_history, color='#2563eb', linewidth=2, label='Training Loss')
    plt.title("PyTorch Training Loss Curve (Minggu 4)", fontsize=12, fontweight='bold')
    plt.xlabel("Epoch"); plt.ylabel("Cross-Entropy Loss")
    plt.grid(True, linestyle='--', alpha=0.6); plt.legend(); plt.tight_layout()
    plt.savefig("pytorch_loss_curve.png", dpi=300)
    print("\n[BERHASIL] Grafik loss curve disimpan sebagai 'pytorch_loss_curve.png'")

if __name__ == "__main__":
    main()
