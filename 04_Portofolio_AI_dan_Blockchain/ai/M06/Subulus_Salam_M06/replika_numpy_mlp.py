"""Replika NumPy dari MLP PyTorch (Linear-ReLU-Linear, CrossEntropy, SGD/Adam).
Dipakai untuk menghasilkan angka eksperimen ketika PyTorch tidak tersedia.
Inisialisasi = default nn.Linear PyTorch: U(-1/sqrt(fan_in), 1/sqrt(fan_in))."""
import json, numpy as np, pandas as pd

def softmax(z):
    z = z - z.max(1, keepdims=True); e = np.exp(z); return e / e.sum(1, keepdims=True)

class MLP:
    def __init__(s, d, h, c, rng):
        b1, b2 = 1/np.sqrt(d), 1/np.sqrt(h)
        s.p = dict(W1=rng.uniform(-b1,b1,(d,h)), b1=rng.uniform(-b1,b1,h),
                   W2=rng.uniform(-b2,b2,(h,c)), b2=rng.uniform(-b2,b2,c))
    def forward(s, X):
        s.X=X; s.z1=X@s.p["W1"]+s.p["b1"]; s.a1=np.maximum(0,s.z1)
        return s.a1@s.p["W2"]+s.p["b2"]
    def loss_grad(s, X, y):
        lo = s.forward(X); P = softmax(lo); n=len(y)
        loss = -np.log(P[np.arange(n), y] + 1e-12).mean()
        dz2 = P.copy(); dz2[np.arange(n), y] -= 1; dz2 /= n          # dL/dz2
        g = dict(W2=s.a1.T@dz2, b2=dz2.sum(0))
        da1 = dz2@s.p["W2"].T; dz1 = da1*(s.z1>0)                     # chain rule + ReLU'
        g["W1"]=s.X.T@dz1; g["b1"]=dz1.sum(0)
        return loss, g
    def predict(s, X): return s.forward(X).argmax(1)

class Opt:
    def __init__(s, name, lr, params):
        s.name, s.lr, s.t = name, lr, 0
        s.m = {k: np.zeros_like(v) for k,v in params.items()}
        s.v = {k: np.zeros_like(v) for k,v in params.items()}
    def step(s, params, g):
        s.t += 1
        for k in params:
            if s.name == "SGD": params[k] -= s.lr*g[k]
            else:
                s.m[k]=0.9*s.m[k]+0.1*g[k]; s.v[k]=0.999*s.v[k]+0.001*g[k]**2
                mh=s.m[k]/(1-0.9**s.t); vh=s.v[k]/(1-0.999**s.t)
                params[k] -= s.lr*mh/(np.sqrt(vh)+1e-8)

def train(X, y, h, opt_name, seed, epochs=100, lr=0.01, Xte=None, yte=None):
    rng = np.random.default_rng(seed); m = MLP(X.shape[1], h, 3, rng)
    o = Opt(opt_name, lr, m.p); hist=[]
    for _ in range(epochs):
        l, g = m.loss_grad(X, y); o.step(m.p, g); hist.append(l)
    res = dict(hist=hist, acc_tr=float((m.predict(X)==y).mean()))
    if Xte is not None: res["acc_te"]=float((m.predict(Xte)==yte).mean())
    return res

if __name__ == "__main__":
    df = pd.read_csv("fitur_multimedia_minggu3.csv")
    X = df.iloc[:,:-1].values; y = df.iloc[:,-1].values.astype(int)
    X = (X-X.mean(0))/X.std(0)
    perm = np.random.default_rng(42).permutation(len(X)); ntr=int(.8*len(X))
    tr, te = perm[:ntr], perm[ntr:]
    out = {"grid":{}, "baseline":{}}
    # --- baseline: skrip asli modul (dummy randn 100x4, label acak, h=16, Adam)
    r = np.random.default_rng(42)
    Xd = r.standard_normal((100,4)); yd = r.integers(0,3,100)
    b = train(Xd, yd, 16, "Adam", 42)
    out["baseline"] = b
    # --- grid pada dataset fitur
    for o in ["SGD","Adam"]:
        for h in [16,32,64]:
            runs=[train(X[tr],y[tr],h,o,s,Xte=X[te],yte=y[te]) for s in [42,43,44,45,46]]
            H=np.array([r_["hist"] for r_ in runs])
            out["grid"][f"{o}_h{h}"]=dict(loss_mean=H.mean(0).tolist(), loss_std_final=float(H[:,-1].std()),
                acc_train=float(np.mean([r_["acc_tr"] for r_ in runs])),
                acc_test=float(np.mean([r_["acc_te"] for r_ in runs])),
                acc_test_std=float(np.std([r_["acc_te"] for r_ in runs])),
                ep_to_07=int(next((i+1 for i,v in enumerate(H.mean(0)) if v<0.7), -1)))
            print(o,h,"final=%.4f acc_te=%.3f"%(H.mean(0)[-1], out["grid"][f"{o}_h{h}"]["acc_test"]))
    json.dump(out, open("hasil_eksperimen.json","w"))
