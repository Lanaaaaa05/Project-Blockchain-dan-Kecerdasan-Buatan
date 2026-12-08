import json, time, joblib, numpy as np, pandas as pd, matplotlib
matplotlib.use("Agg"); import matplotlib.pyplot as plt
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.neighbors import KNeighborsClassifier
from sklearn.metrics import f1_score, accuracy_score, confusion_matrix, classification_report
from prototype_core import *
SEED=42; LABELS=["lingkaran","segitiga","persegi"]
df=pd.read_csv("manifest.csv")
audit=audit_manifest(df); json.dump(audit,open("output/audit.json","w"),indent=2)
rows,rej=[],[]
for _,r in df.iterrows():
    try: rows.append((r,extract_features(load_rgb(r.path))))
    except ValueError as e: rej.append({"image_id":r.image_id,"split":r.split,"label":r.label,"alasan":str(e)})
pd.DataFrame(rej).to_csv("output/ditolak.csv",index=False)
meta=pd.DataFrame([r for r,_ in rows]).reset_index(drop=True); X=np.vstack([f for _,f in rows])
y=meta.label.map({l:i for i,l in enumerate(LABELS)}).values
idx={s:np.where(meta.split==s)[0] for s in ["train","val","test"]}
feat=pd.DataFrame(X,columns=FEATURE_NAMES); feat["label"]=meta.label; feat["split"]=meta.split
feat.groupby(["split","label"])[FEATURE_NAMES].mean().round(3).to_csv("output/feature_means.csv")
cand,val=[],{}
for k in [1,3,5,7]:
    p=Pipeline([("scale",StandardScaler()),("knn",KNeighborsClassifier(n_neighbors=k))]).fit(X[idx["train"]],y[idx["train"]])
    cand.append((k,p)); val[k]=f1_score(y[idx["val"]],p.predict(X[idx["val"]]),average="macro")
vdf=pd.DataFrame({"k":list(val),"val_macro_f1":list(val.values())}); vdf.to_csv("output/validation.csv",index=False)
best_k=int(vdf.sort_values(["val_macro_f1","k"],ascending=[False,True]).iloc[0].k)
model=dict(cand)[best_k]
joblib.dump({"pipeline":model,"feature_names":FEATURE_NAMES,"labels":LABELS,"image_size":[64,64],"foreground_threshold":20,"seed":SEED,"selected_k":best_k},"output/prototip_knn.joblib")
# test sekali
yp=model.predict(X[idx["test"]]); yt=y[idx["test"]]
cm=confusion_matrix(yt,yp,labels=[0,1,2]); acc=accuracy_score(yt,yp); mf1=f1_score(yt,yp,average="macro")
rep=classification_report(yt,yp,target_names=LABELS,output_dict=True,zero_division=0)
# val juga
yv=model.predict(X[idx["val"]]); cmv=confusion_matrix(y[idx["val"]],yv,labels=[0,1,2])
# reload
ck=joblib.load("output/prototip_knn.joblib"); same=np.array_equal(ck["pipeline"].predict(X[idx["test"]]),yp)
pa=model.predict_proba(X[idx["test"]]); pb=ck["pipeline"].predict_proba(X[idx["test"]]); same_p=bool(np.allclose(pa,pb))
# timing
t=time.perf_counter()
for _ in range(200): model.predict(X[idx["test"]][:1]); model.predict_proba(X[idx["test"]][:1])
ms=(time.perf_counter()-t)/200*1000
# kondisi gagal
fail={}
try: extract_features(np.full((64,64,3),255,np.float32)); fail["putih_kosong"]="tidak ditolak"
except ValueError as e: fail["putih_kosong"]="ditolak: "+str(e)
yy,xx=np.mgrid[:64,:64]; two=np.full((64,64,3),255,np.float32)
two[(yy-18)**2+(xx-18)**2<80]=30; two[40:58,36:58]=30
fvec=extract_features(two); pr=model.predict([fvec])[0]; fail["dua_bentuk"]=f"prediksi '{LABELS[pr]}' (seharusnya di luar cakupan)"
dark=np.full((64,64,3),40,np.float32); 
try: extract_features(dark); fail["latar_gelap"]="foreground penuh, prediksi "+LABELS[model.predict([extract_features(dark)])[0]]
except ValueError as e: fail["latar_gelap"]=str(e)
rng=np.random.default_rng(SEED); noisy=np.clip(255-rng.normal(0,40,(64,64,3))**2/20,0,255).astype(np.float32)
try: fv=extract_features(noisy); fail["latar_bertekstur"]="prediksi "+LABELS[model.predict([fv])[0]]
except ValueError as e: fail["latar_bertekstur"]=str(e)
errs=[]
for i,(a,b) in enumerate(zip(yt,yp)):
    if a!=b: errs.append({"image_id":meta.loc[idx["test"][i],"image_id"],"aktual":LABELS[a],"prediksi":LABELS[b]})
log=[]
nb=model.named_steps["knn"]; 
for i in range(len(yt)):
    d,n=nb.kneighbors(model.named_steps["scale"].transform(X[idx["test"][i]][None]))
    votes=np.bincount(y[idx["train"]][n[0]],minlength=3)/len(n[0])
    log.append({"input_id":meta.loc[idx["test"][i],"image_id"],"aktual":LABELS[yt[i]],"prediksi":LABELS[yp[i]],"vote_lingkaran":votes[0],"vote_segitiga":votes[1],"vote_persegi":votes[2]})
pd.DataFrame(log).to_csv("output/demo_log.csv",index=False)
res={"best_k":best_k,"val":val,"test_acc":acc,"test_macro_f1":mf1,"cm_test":cm.tolist(),"cm_val":cmv.tolist(),"report":rep,
 "reload_pred_same":bool(same),"reload_proba_same":same_p,"model_predict_ms":ms,"fail":fail,"errors":errs,
 "n":{s:len(v) for s,v in idx.items()},"rejected":rej,"val_acc":float(accuracy_score(y[idx["val"]],yv))}
json.dump(res,open("output/results.json","w"),indent=2,default=float)
# gambar
fig,ax=plt.subplots(figsize=(4.2,4)); ax.imshow(cm,cmap="Blues")
for i in range(3):
    for j in range(3): ax.text(j,i,cm[i,j],ha="center",va="center",color="white" if cm[i,j]>cm.max()/2 else "black",fontsize=13)
ax.set_xticks(range(3));ax.set_xticklabels(LABELS);ax.set_yticks(range(3));ax.set_yticklabels(LABELS)
ax.set_xlabel("Prediksi");ax.set_ylabel("Aktual");ax.set_title(f"Confusion matrix test (K={best_k})");plt.tight_layout();plt.savefig("output/cm_test.png",dpi=200);plt.close()
fig,axs=plt.subplots(3,6,figsize=(8,4.4))
for i,l in enumerate(LABELS):
    sub=meta[(meta.split=="train")&(meta.label==l)].head(6)
    for j,(_,r) in enumerate(sub.iterrows()):
        axs[i,j].imshow(Image.open(r.path)); axs[i,j].axis("off")
    axs[i,0].set_title(l,fontsize=9,loc="left")
plt.tight_layout();plt.savefig("output/contoh.png",dpi=170);plt.close()
fig,ax=plt.subplots(figsize=(5,3.6))
for l,c in zip(LABELS,["tab:red","tab:green","tab:blue"]):
    s=feat[(feat.label==l)]; ax.scatter(s.hull_bbox_fill,s.hull_circularity,label=l,c=c,s=18,alpha=.7)
ax.set_xlabel("hull_bbox_fill");ax.set_ylabel("hull_circularity");ax.legend();ax.set_title("Sebaran dua fitur utama");plt.tight_layout();plt.savefig("output/fitur.png",dpi=200)
print(json.dumps({k:res[k] for k in ["best_k","val","val_acc","test_acc","test_macro_f1","cm_test","reload_pred_same","reload_proba_same","model_predict_ms","fail","errors","n"]},indent=1,default=float))
print(len(rej))
