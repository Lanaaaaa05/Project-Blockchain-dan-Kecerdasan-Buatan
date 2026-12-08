"""Ekstraksi fitur audio (numpy/scipy) mengikuti konfigurasi Modul Minggu 10:
sr=16000, durasi 1 detik, n_fft=512, hop=160, Hann, center=False, 64 mel,
power=2.0, dB relatif maksimum (top_db=80), MFCC 20 koefisien (DCT tipe 2, ortho).
Membuat tone, chirp, burst sintetis (seed 42) lalu menyimpan gambar & ringkasan ukuran."""
import json, numpy as np, matplotlib
from pathlib import Path
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from scipy.fft import dct
from scipy.signal import get_window

SR, N, NFFT, HOP, NMELS, NMFCC, TOPDB = 16000, 16000, 512, 160, 64, 20, 80.0
rng = np.random.default_rng(42)
t = np.arange(N) / SR

def env(x, ramp=0.03):
    k = int(ramp * SR); w = np.ones(len(x)); w[:k] = np.linspace(0, 1, k); w[-k:] = np.linspace(1, 0, k); return x * w

def make_tone():
    f = rng.uniform(300, 2500); return env(0.6 * np.sin(2*np.pi*f*t + rng.uniform(0, 6.28)) + 0.005*rng.standard_normal(N))
def make_chirp():
    f0, f1 = rng.uniform(200, 600), rng.uniform(2000, 3500)
    ph = 2*np.pi*(f0*t + 0.5*(f1-f0)*t**2); return env(0.3*np.sin(ph) + 0.005*rng.standard_normal(N))
def make_burst():
    c, w = rng.uniform(0.55, 0.75), rng.uniform(0.06, 0.12)
    return 0.4*np.exp(-0.5*((t-c)/w)**2)*rng.standard_normal(N)*0.5 + 0.002*rng.standard_normal(N)

def hz_to_mel(f): return 2595*np.log10(1+f/700)
def mel_to_hz(m): return 700*(10**(m/2595)-1)
def mel_fb(sr=SR, n_fft=NFFT, n_mels=NMELS, fmin=0, fmax=8000):
    pts = mel_to_hz(np.linspace(hz_to_mel(fmin), hz_to_mel(fmax), n_mels+2))
    bins = np.fft.rfftfreq(n_fft, 1/sr); fb = np.zeros((n_mels, len(bins)))
    for i in range(n_mels):
        l, c, r = pts[i:i+3]
        up = (bins-l)/(c-l); dn = (r-bins)/(r-c); fb[i] = np.maximum(0, np.minimum(up, dn))
    return fb * (2.0/(pts[2:n_mels+2]-pts[:n_mels]))[:, None]   # normalisasi Slaney

def stft_power(y):
    w = get_window("hann", NFFT, fftbins=True); nf = 1 + (len(y)-NFFT)//HOP
    fr = np.stack([y[i*HOP:i*HOP+NFFT]*w for i in range(nf)], 1)
    return np.abs(np.fft.rfft(fr, axis=0))**2

def logmel(y):
    m = mel_fb() @ stft_power(y)
    return np.maximum(10*np.log10(np.maximum(m, 1e-10)) - 10*np.log10(max(m.max(), 1e-10)), -TOPDB)
def mfcc(lm): return dct(lm, axis=0, type=2, norm="ortho")[:NMFCC]
def rms(y): return float(np.sqrt(np.mean(y**2)))

sig = {"tone": make_tone(), "chirp": make_chirp(), "burst": make_burst()}
info = {}
for k, y in sig.items():
    lm = logmel(y); mf = mfcc(lm)
    info[k] = dict(samples=len(y), rms=round(rms(y), 4), peak=round(float(np.abs(y).max()), 4),
                   logmel_shape=list(lm.shape), mfcc_shape=list(mf.shape), n_frames_rumus=1+(N-NFFT)//HOP)
json.dump(info, open("Hasil_ekstraksi_fitur.json", "w"), indent=2)
print(json.dumps(info, indent=2))

col = {"tone": "#1f5f99", "chirp": "#0b8585", "burst": "#d9822b"}
Path("gambar").mkdir(parents=True, exist_ok=True)
fig, ax = plt.subplots(3, 1, figsize=(8, 4.6), sharex=True)
for a, (k, y) in zip(ax, sig.items()):
    a.plot(t, y, color=col[k], lw=0.5); a.set_ylabel(k); a.set_ylim(-0.8, 0.8)
ax[-1].set_xlabel("Waktu (detik)"); ax[0].set_title("Waveform sintetis (mono, 16 kHz, 1 detik)")
plt.tight_layout(); plt.savefig("gambar/waveform.png", dpi=160); plt.close()

fig, ax = plt.subplots(1, 3, figsize=(10, 3.4), sharey=True)
fc = (np.arange(97)*HOP + NFFT/2)/SR
for a, (k, y) in zip(ax, sig.items()):
    im = a.imshow(logmel(y), origin="lower", aspect="auto", cmap="magma", vmin=-80, vmax=0,
                  extent=[fc[0], fc[-1], 0, 63]); a.set_title(k); a.set_xlabel("Pusat frame (detik)")
ax[0].set_ylabel("Indeks pita mel"); fig.colorbar(im, ax=ax, label="dB relatif puncak klip", shrink=0.9)
plt.savefig("gambar/logmel.png", dpi=160, bbox_inches="tight"); plt.close()

lm = logmel(sig["chirp"]); mf = mfcc(lm)
fig, ax = plt.subplots(1, 2, figsize=(10, 3.4))
i1 = ax[0].imshow(lm, origin="lower", aspect="auto", cmap="magma", vmin=-80, vmax=0)
ax[0].set_title("Log-mel 64 x 97"); ax[0].set_xlabel("Indeks frame"); ax[0].set_ylabel("Indeks pita mel"); fig.colorbar(i1, ax=ax[0], label="dB")
i2 = ax[1].imshow(mf, origin="lower", aspect="auto", cmap="coolwarm")
ax[1].set_title("MFCC 20 x 97"); ax[1].set_xlabel("Indeks frame"); ax[1].set_ylabel("Indeks koefisien"); fig.colorbar(i2, ax=ax[1], label="Nilai koefisien")
plt.tight_layout(); plt.savefig("gambar/logmel_vs_mfcc.png", dpi=160); plt.close()
