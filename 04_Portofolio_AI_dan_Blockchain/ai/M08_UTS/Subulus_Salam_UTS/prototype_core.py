import numpy as np, hashlib
from PIL import Image
import pandas as pd
FEATURE_NAMES_BASELINE=["area_ratio","bbox_fill","bbox_aspect","perimeter_norm"]
FEATURE_NAMES=["hull_bbox_fill","hull_aspect","hull_circularity"]
def load_rgb(path): return np.asarray(Image.open(path).convert("RGB"),dtype=np.float32)
def foreground_mask(arr,thr=220): return arr.mean(axis=2)<thr
def extract_features_baseline(arr,thr=220):
    m=foreground_mask(arr,thr); area=int(m.sum())
    if area==0: raise ValueError("Foreground kosong: asumsi segmentasi dilanggar")
    ys,xs=np.where(m); h=ys.max()-ys.min()+1; w=xs.max()-xs.min()+1
    p=np.pad(m,1); per=0
    for dy,dx in [(-1,0),(1,0),(0,-1),(0,1)]:
        sh=p[1+dy:1+dy+m.shape[0],1+dx:1+dx+m.shape[1]]
        per+=int((m&~sh).sum())
    return np.array([area/m.size, area/(w*h), w/h, per/np.sqrt(area)],dtype=np.float64)
def audit_manifest(df,root="."):
    import os
    probs=[]
    if df.image_id.duplicated().any(): probs.append("ID ganda")
    g=df.groupby("group_id").split.nunique()
    if (g>1).any(): probs.append(f"group lintas split: {list(g[g>1].index)}")
    if not set(df.split)<= {"train","val","test"}: probs.append("nama split tidak sah")
    hashes={}
    for _,r in df.iterrows():
        pth=os.path.join(root,r.path)
        try: a=np.asarray(Image.open(pth).convert("RGB"))
        except Exception as e: probs.append(f"gagal buka {r.path}"); continue
        hsh=hashlib.sha256(a.tobytes()+str(a.shape).encode()).hexdigest()
        hashes.setdefault(hsh,set()).add(r.split)
    dup=[h for h,s in hashes.items() if len(s)>1]
    if dup: probs.append(f"{len(dup)} duplikat piksel lintas split")
    cov=df.groupby("split").label.nunique().to_dict()
    if len(set(cov.values()))>1: probs.append(f"class coverage berbeda: {cov}")
    return {"passed":not probs,"problems":probs,"n":len(df),"class_coverage":cov}

from scipy import ndimage as ndi
from skimage.morphology import convex_hull_image
from skimage.measure import perimeter as _per
def extract_features(arr,t=20,dil=2):
    """Fitur final: convex hull dari piksel non-putih (255-min(RGB)>t) pada komponen terbesar."""
    d=255-arr.min(axis=2); m=d>t
    if m.sum()<10: raise ValueError("Foreground kosong: asumsi segmentasi dilanggar")
    lab,n=ndi.label(ndi.binary_dilation(m,iterations=dil),structure=np.ones((3,3)))
    sizes=ndi.sum(m,lab,range(1,n+1)); m=m&(lab==1+int(np.argmax(sizes)))
    if m.sum()<10: raise ValueError("Foreground kosong: asumsi segmentasi dilanggar")
    hull=convex_hull_image(m); A=hull.sum(); ys,xs=np.where(hull)
    h=ys.max()-ys.min()+1; w=xs.max()-xs.min()+1; P=_per(hull)
    return np.array([A/(w*h), w/h, 4*np.pi*A/P**2],dtype=np.float64)
