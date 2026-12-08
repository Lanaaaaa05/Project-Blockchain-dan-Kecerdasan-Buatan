# praktikum5_kmeans_palette.py
# K-Means Color Quantization + Elbow Method untuk 3 gambar.
import cv2
import numpy as np
import matplotlib.pyplot as plt
from sklearn.cluster import KMeans
from pathlib import Path

INPUTS = {
    "poster_game": "gambar_uji/01_poster_game.jpg",
    "pemandangan_alam": "gambar_uji/02_pemandangan_alam.jpg",
    "ui_application": "gambar_uji/03_ui_application.jpg",
}
OUT = Path("hasil")
OUT.mkdir(exist_ok=True)

def rgb_to_hex(rgb):
    return "#{:02X}{:02X}{:02X}".format(*[int(v) for v in rgb])

def analyze_image(name, image_path, k=5):
    image_bgr = cv2.imread(str(image_path))
    if image_bgr is None:
        raise FileNotFoundError(f"Gambar tidak ditemukan: {image_path}")
    image_rgb = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2RGB)
    h, w, c = image_rgb.shape
    pixels = image_rgb.reshape((-1, 3))

    model = KMeans(n_clusters=k, random_state=42, n_init=10)
    labels = model.fit_predict(pixels)
    centers = np.clip(np.rint(model.cluster_centers_), 0, 255).astype(np.uint8)
    counts = np.bincount(labels, minlength=k)
    proportions = counts / counts.sum()
    order = np.argsort(proportions)[::-1]

    quantized = centers[labels].reshape((h, w, c))
    cv2.imwrite(str(OUT / f"{name}_kuantisasi.png"),
                cv2.cvtColor(quantized, cv2.COLOR_RGB2BGR))

    # Perbandingan gambar asli dan hasil kuantisasi
    fig, ax = plt.subplots(1, 2, figsize=(10, 4))
    ax[0].imshow(image_rgb); ax[0].set_title("Gambar Asli"); ax[0].axis("off")
    ax[1].imshow(quantized); ax[1].set_title(f"Kuantisasi k={k}"); ax[1].axis("off")
    fig.tight_layout()
    fig.savefig(OUT / f"{name}_perbandingan.png", dpi=150)
    plt.close(fig)

    # Grafik Elbow: WCSS/Inertia k=1..10
    inertias = []
    for n in range(1, 11):
        km = KMeans(n_clusters=n, random_state=42, n_init=5)
        km.fit(pixels)
        inertias.append(km.inertia_)
    plt.figure(figsize=(7, 4))
    plt.plot(range(1, 11), inertias, marker="o")
    plt.xticks(range(1, 11)); plt.xlabel("Jumlah klaster (k)")
    plt.ylabel("WCSS / Inertia"); plt.title(f"Elbow Method - {name}")
    plt.grid(alpha=0.3); plt.tight_layout()
    plt.savefig(OUT / f"{name}_elbow.png", dpi=150)
    plt.close()

    # Pita palet dan data HEX
    plt.figure(figsize=(9, 2))
    start = 0
    palette_rows = []
    for rank, idx in enumerate(order, start=1):
        pct = proportions[idx]
        color = centers[idx]
        plt.barh([0], [pct], left=start, color=color / 255, height=0.6)
        start += pct
        palette_rows.append(
            (rank, rgb_to_hex(color), color.tolist(), pct * 100)
        )
    plt.xlim(0, 1); plt.axis("off")
    plt.title(f"Palet warna dominan - {name}")
    plt.tight_layout()
    plt.savefig(OUT / f"{name}_palet.png", dpi=150)
    plt.close()
    return pixels.shape, palette_rows

def main():
    lines = ["HASIL EKSTRAKSI PALET WARNA K-MEANS (k=5)", ""]
    for name, path in INPUTS.items():
        shape, palette = analyze_image(name, path, k=5)
        lines.append(f"{name} | Matriks piksel: {shape}")
        for rank, hexc, rgb, pct in palette:
            lines.append(f"{rank}. {hexc} | RGB={rgb} | Proporsi={pct:.2f}%")
        lines.append("")
    Path("palet_terpilih.txt").write_text("\n".join(lines), encoding="utf-8")
    print("Selesai. Periksa folder hasil/ dan palet_terpilih.txt")

if __name__ == "__main__":
    main()
