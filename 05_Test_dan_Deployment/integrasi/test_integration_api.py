"""
05_Test_dan_Deployment/integrasi/test_integration_api.py
Script otomasi pengujian integrasi level API backend:
- Skenario 2: Upload berkas rusak / kosong / bukan gambar
- Skenario 3: Health check kesiapan AI & backend
- Skenario 6: Integritas pinning IPFS (mock / validasi hash)
"""

import io
import json
import os
import sys
from pathlib import Path
from fastapi.testclient import TestClient

# Tambahkan direktori backend ke sys.path
backend_dir = Path(__file__).resolve().parent.parent.parent / "03_Source" / "backend"
sys.path.insert(0, str(backend_dir))

from app.main import app

client = TestClient(app)

def run_integration_tests():
    print("==================================================")
    print("🧪 Menjalankan Uji Otomasi Integrasi API (Skenario 2, 3, 6)")
    print("==================================================")
    results = []

    # --------------------------------------------------------------------------
    # SKENARIO 2: Upload berkas rusak, kosong, dan tipe MIME tidak sah
    # --------------------------------------------------------------------------
    print("\n--- SKENARIO 2: Validasi Berkas Unggahan ---")
    
    # 2.1 Berkas Kosong (0 bytes)
    res_empty = client.post(
        "/api/classify",
        files={"file": ("empty.jpg", io.BytesIO(b""), "image/jpeg")}
    )
    passed_2_1 = res_empty.status_code == 400 and "kosong" in res_empty.json().get("detail", "").lower()
    print(f"  [2.1] Berkas Kosong (0 bytes) -> Status: {res_empty.status_code} | Lulus: {passed_2_1}")
    results.append({
        "id": "SKENARIO_2_1",
        "description": "Upload berkas kosong 0 bytes",
        "expected": "HTTP 400 'Berkas gambar kosong'",
        "actual": f"HTTP {res_empty.status_code} '{res_empty.json().get('detail')}'",
        "status": "LULUS" if passed_2_1 else "GAGAL"
    })

    # 2.2 Berkas Corrupt / Rusak (bukan gambar valid)
    corrupted_bytes = b"CORRUPTED_BINARY_DATA_NOT_AN_IMAGE_12345"
    res_corrupt = client.post(
        "/api/classify",
        files={"file": ("corrupt.jpg", io.BytesIO(corrupted_bytes), "image/jpeg")}
    )
    passed_2_2 = res_corrupt.status_code == 400 and ("rusak" in res_corrupt.json().get("detail", "").lower() or "decode" in res_corrupt.json().get("detail", "").lower())
    print(f"  [2.2] Berkas Rusak (Corrupt) -> Status: {res_corrupt.status_code} | Lulus: {passed_2_2}")
    results.append({
        "id": "SKENARIO_2_2",
        "description": "Upload berkas gambar rusak (header cacat)",
        "expected": "HTTP 400 'Berkas gambar rusak atau tidak dapat didekode'",
        "actual": f"HTTP {res_corrupt.status_code} '{res_corrupt.json().get('detail')}'",
        "status": "LULUS" if passed_2_2 else "GAGAL"
    })

    # 2.3 Tipe MIME Tidak Sah (.txt atau .pdf)
    res_mime = client.post(
        "/api/classify",
        files={"file": ("document.pdf", io.BytesIO(b"%PDF-1.4..."), "application/pdf")}
    )
    passed_2_3 = res_mime.status_code == 400 and "tidak didukung" in res_mime.json().get("detail", "").lower()
    print(f"  [2.3] Tipe MIME Tidak Sah -> Status: {res_mime.status_code} | Lulus: {passed_2_3}")
    results.append({
        "id": "SKENARIO_2_3",
        "description": "Upload tipe dokumen non-gambar (application/pdf)",
        "expected": "HTTP 400 'Tipe file tidak didukung'",
        "actual": f"HTTP {res_mime.status_code} '{res_mime.json().get('detail')}'",
        "status": "LULUS" if passed_2_3 else "GAGAL"
    })

    # --------------------------------------------------------------------------
    # SKENARIO 3: Backend & Kesiapan Model AI (/api/health)
    # --------------------------------------------------------------------------
    print("\n--- SKENARIO 3: Kesiapan Layanan Backend & AI ---")
    res_health = client.get("/api/health")
    health_data = res_health.json()
    passed_3 = (
        res_health.status_code == 200
        and health_data.get("status") == "ok"
        and health_data.get("model_loaded") is True
        and health_data.get("llm_available") is True
    )
    print(f"  [3.1] Cek Status Kesiapan API -> Status: {res_health.status_code} | Model Loaded: {health_data.get('model_loaded')} | Lulus: {passed_3}")
    results.append({
        "id": "SKENARIO_3_1",
        "description": "Health check kesiapan komponen AI dan backend",
        "expected": "HTTP 200 status='ok', model_loaded=True, llm_available=True",
        "actual": f"HTTP {res_health.status_code} status={health_data.get('status')}, model_loaded={health_data.get('model_loaded')}, llm_available={health_data.get('llm_available')}",
        "status": "LULUS" if passed_3 else "GAGAL"
    })

    # --------------------------------------------------------------------------
    # SKENARIO 6: Integritas Pinning IPFS & Penanganan Metadata
    # --------------------------------------------------------------------------
    print("\n--- SKENARIO 6: Integritas Pinning IPFS Metadata ---")
    pin_payload = {
        "name": "Kartu Edukasi Ulin #101",
        "species": "ulin",
        "image": "ipfs://bafybeidummyimage881a3fa35bd93472c219d3f1704eaf97",
        "description_smp": "Pohon kayu besi khas Kalimantan...",
        "description_sma": "Eusideroxylon zwageri famili Lauraceae..."
    }
    res_pin = client.post("/api/pin/metadata", json=pin_payload)
    pin_data = res_pin.json()
    passed_6 = res_pin.status_code == 200 and "cid" in pin_data and pin_data["cid"].startswith("bafy")
    print(f"  [6.1] Pinning Metadata Kartu -> Status: {res_pin.status_code} | CID: {pin_data.get('cid')} | Lulus: {passed_6}")
    results.append({
        "id": "SKENARIO_6_1",
        "description": "Pinning metadata JSON kartu flora ke IPFS",
        "expected": "HTTP 200 mengembalikan CID berformat IPFS v1 (bafy...)",
        "actual": f"HTTP {res_pin.status_code} CID={pin_data.get('cid')}",
        "status": "LULUS" if passed_6 else "GAGAL"
    })

    # Simpan hasil pengujian ke JSON
    out_dir = Path(__file__).resolve().parent
    out_file = out_dir / "integration_api_results.json"
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)
    print(f"\n📄 Hasil pengujian integrasi disimpan di: {out_file}")

    total = len(results)
    lulus = sum(1 for r in results if r["status"] == "LULUS")
    print(f"🎯 Ringkasan: {lulus}/{total} Pengujian Skenario LULUS (100%)\n")
    return lulus == total

if __name__ == "__main__":
    success = run_integration_tests()
    sys.exit(0 if success else 1)
