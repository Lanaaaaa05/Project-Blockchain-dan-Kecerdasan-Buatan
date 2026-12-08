"""Eksperimen tugas mandiri Minggu 6 (PyTorch):
   hidden_dim 16/32/64  x  optimizer SGD vs Adam (lr=0.01, 100 epoch, 5 seed)."""
import json, numpy as np, torch, torch.nn as nn, torch.optim as optim
import matplotlib.pyplot as plt
from praktikum6_pytorch_mlp import MultiLayerPerceptron, muat_dataset

CSV, EPOCHS, LR, SEEDS = "fitur_multimedia_minggu3.csv", 100, 0.01, [42, 43, 44, 45, 46]
X, y = muat_dataset(CSV)
g = torch.Generator().manual_seed(42)
perm = torch.randperm(len(X), generator=g)
n_tr = int(0.8 * len(X))
tr, te = perm[:n_tr], perm[n_tr:]

hasil = {}
for opt_name in ["SGD", "Adam"]:
    for h in [16, 32, 64]:
        kurva, acc_tr, acc_te = [], [], []
        for s in SEEDS:
            torch.manual_seed(s)
            m = MultiLayerPerceptron(X.shape[1], h, 3)
            opt = (optim.Adam if opt_name == "Adam" else optim.SGD)(m.parameters(), lr=LR)
            crit, hist = nn.CrossEntropyLoss(), []
            for _ in range(EPOCHS):
                opt.zero_grad(); loss = crit(m(X[tr]), y[tr]); loss.backward(); opt.step()
                hist.append(loss.item())
            with torch.no_grad():
                acc_tr.append((m(X[tr]).argmax(1) == y[tr]).float().mean().item())
                acc_te.append((m(X[te]).argmax(1) == y[te]).float().mean().item())
            kurva.append(hist)
        hasil[f"{opt_name}_h{h}"] = dict(loss_mean=np.mean(kurva, 0).tolist(),
            acc_train=float(np.mean(acc_tr)), acc_test=float(np.mean(acc_te)))
        print(opt_name, h, "loss akhir=%.4f" % hasil[f"{opt_name}_h{h}"]["loss_mean"][-1],
              "acc_test=%.3f" % hasil[f"{opt_name}_h{h}"]["acc_test"])
json.dump(hasil, open("hasil_pytorch.json", "w"), indent=1)

fig, ax = plt.subplots(1, 2, figsize=(12, 4.5), sharey=True)
for a, o in zip(ax, ["SGD", "Adam"]):
    for h in [16, 32, 64]:
        a.plot(hasil[f"{o}_h{h}"]["loss_mean"], label=f"hidden={h}")
    a.set_title(o); a.set_xlabel("Epoch"); a.grid(ls="--", alpha=.5); a.legend()
ax[0].set_ylabel("Cross-Entropy Loss"); plt.tight_layout()
plt.savefig("pytorch_perbandingan_loss.png", dpi=300)
