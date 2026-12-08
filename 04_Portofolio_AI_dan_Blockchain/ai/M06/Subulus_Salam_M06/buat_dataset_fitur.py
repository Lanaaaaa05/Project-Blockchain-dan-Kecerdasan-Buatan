"""Membuat dataset vektor fitur multimedia (stand-in hasil praktikum Minggu 3).
GANTI berkas keluaran dengan CSV fitur asli Minggu 3 Anda bila ada
(4 kolom fitur numerik + 1 kolom terakhir berisi label kelas 0/1/2)."""
import numpy as np, pandas as pd
rng = np.random.default_rng(42)
n = 100  # per kelas
# fitur: kecerahan_rata2, kontras, kepadatan_tepi, colorfulness
pusat = {0: [0.55, 0.30, 0.20, 0.45],   # citra alam
         1: [0.45, 0.20, 0.10, 0.35],   # potret
         2: [0.60, 0.40, 0.35, 0.65]}   # ilustrasi/grafis
sd = 0.11
rows = []
for k, mu in pusat.items():
    x = rng.normal(mu, sd, size=(n, 4))
    rows.append(np.c_[x, np.full(n, k)])
d = np.vstack(rows)
df = pd.DataFrame(d, columns=["kecerahan","kontras","kepadatan_tepi","colorfulness","label"])
df["label"] = df["label"].astype(int)
df = df.sample(frac=1, random_state=42).reset_index(drop=True)
df.to_csv("fitur_multimedia_minggu3.csv", index=False)
print(df.shape); print(df.label.value_counts().sort_index())
