"""
Unit test untuk Tahap 4: Backend API (CNN + LLM Berbasis Katalog)
Memverifikasi:
1. POST /api/classify dengan gambar valid -> 200 OK
2. POST /api/classify dengan berkas rusak -> 400 Bad Request (pesan jelas)
3. POST /api/classify dengan tipe berkas salah -> 400 Bad Request
4. POST /api/narrative valid & invalid -> respon sesuai
5. POST /api/chat dengan penolakan klaim obat/makanan
6. GET /api/health -> respon status kesiapan
7. POST /api/pin/metadata -> respon CID IPFS
"""

import io
from PIL import Image
import pytest
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def create_test_image_bytes():
    """Membuat byte gambar JPEG valid untuk pengujian upload."""
    img = Image.new("RGB", (224, 224), color=(60, 140, 70))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    buf.seek(0)
    return buf.getvalue()


def test_classify_valid_image():
    img_bytes = create_test_image_bytes()
    response = client.post(
        "/api/classify",
        files={"file": ("test_ulin.jpg", img_bytes, "image/jpeg")}
    )
    assert response.status_code == 200
    data = response.json()
    assert "label" in data
    assert "confidence" in data
    assert "top3" in data
    assert "model_version" in data
    assert "inference_ms" in data
    assert len(data["top3"]) == 3


def test_classify_corrupted_image():
    corrupted_bytes = b"INI BUKAN GAMBAR JPEG VALID SAMA SEKALI"
    response = client.post(
        "/api/classify",
        files={"file": ("corrupt.jpg", corrupted_bytes, "image/jpeg")}
    )
    assert response.status_code == 400
    data = response.json()
    assert "detail" in data
    assert "rusak" in data["detail"].lower() or "tidak dapat didekode" in data["detail"].lower()


def test_classify_invalid_mimetype():
    response = client.post(
        "/api/classify",
        files={"file": ("document.pdf", b"%PDF-1.4...", "application/pdf")}
    )
    assert response.status_code == 400
    data = response.json()
    assert "detail" in data
    assert "tidak didukung" in data["detail"].lower()


def test_narrative_endpoint():
    res = client.post("/api/narrative", json={"label": "anggrek_hitam", "jenjang": "SMA"})
    assert res.status_code == 200
    data = res.json()
    assert "narrative" in data
    assert "sources" in data
    assert len(data["sources"]) > 0
    assert "Coelogyne pandurata" in data["narrative"]

    # Label invalid
    res_bad = client.post("/api/narrative", json={"label": "tanaman_palsu", "jenjang": "SMP"})
    assert res_bad.status_code == 400


def test_chat_medicine_rejection():
    res = client.post(
        "/api/chat",
        json={
            "message": "Apakah daun ulin bisa direbus untuk obat herbal kanker?",
            "current_species": "ulin"
        }
    )
    assert res.status_code == 200
    data = res.json()
    assert "bukan penentu tanaman" in data["reply"].lower() or "bukan alat penentu" in data["reply"].lower()


def test_health_endpoint():
    res = client.get("/api/health")
    assert res.status_code in [200, 503]
    data = res.json()
    assert "model_loaded" in data
    assert "llm_available" in data
    assert "version" in data


def test_pin_metadata():
    payload = {
        "name": "Kartu Ulin #1",
        "description_smp": "Kayu besi Kalimantan",
        "description_sma": "Eusideroxylon zwageri",
        "image": "ipfs://bafybeidummypic123",
        "species": "ulin"
    }
    res = client.post("/api/pin/metadata", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert "cid" in data
    assert "ipfs_uri" in data
    assert data["ipfs_uri"].startswith("ipfs://")
