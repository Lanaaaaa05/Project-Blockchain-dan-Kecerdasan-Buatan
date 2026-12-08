import argparse, joblib, numpy as np
from prototype_core import load_rgb, extract_features
ap=argparse.ArgumentParser(); ap.add_argument("--image",required=True); a=ap.parse_args()
ck=joblib.load("output/prototip_knn.joblib"); m=ck["pipeline"]
x=extract_features(load_rgb(a.image),ck["foreground_threshold"])
pred=m.predict([x])[0]; votes=m.predict_proba([x])[0]
print("fitur:",dict(zip(ck["feature_names"],x.round(3))))
print("prediksi:",ck["labels"][pred]); print("vote tetangga (bukan probabilitas terkalibrasi):",dict(zip(ck["labels"],votes.round(2))))
