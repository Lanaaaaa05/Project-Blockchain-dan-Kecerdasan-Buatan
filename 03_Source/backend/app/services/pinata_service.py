"""
services/pinata_service.py — Service pinning berkas dan metadata ke IPFS melalui Pinata.
Semua secret/API key dibaca dari .env (JANGAN simpan rahasia di frontend/kode).
"""

import os
import requests
from dotenv import load_dotenv

load_dotenv()


class PinataService:
    def __init__(self):
        self.api_key = os.getenv("PINATA_API_KEY", "").strip()
        self.secret_key = os.getenv("PINATA_SECRET_KEY", "").strip()
        self.base_url = "https://api.pinata.cloud"

    def is_configured(self):
        return bool(self.api_key and self.secret_key)

    def pin_file_to_ipfs(self, file_bytes: bytes, filename: str) -> dict:
        """Mengunggah berkas biner ke IPFS via Pinata."""
        if not self.is_configured():
            # Fallback mock jika API key belum diisi pengguna
            import hashlib
            mock_hash = hashlib.sha256(file_bytes).hexdigest()[:32]
            cid = f"bafybeidummyfile{mock_hash}"
            return {
                "cid": cid,
                "ipfs_uri": f"ipfs://{cid}",
                "gateway_url": f"https://gateway.pinata.cloud/ipfs/{cid}",
                "is_mock": True,
                "message": "Pinata API key belum diisi di .env; menghasilkan CID mock untuk pengujian."
            }

        url = f"{self.base_url}/pinning/pinFileToIPFS"
        headers = {
            "pinata_api_key": self.api_key,
            "pinata_secret_api_key": self.secret_key,
        }
        files = {"file": (filename, file_bytes)}
        res = requests.post(url, files=files, headers=headers, timeout=30)
        res.raise_for_status()
        data = res.json()
        cid = data["IpfsHash"]
        return {
            "cid": cid,
            "ipfs_uri": f"ipfs://{cid}",
            "gateway_url": f"https://gateway.pinata.cloud/ipfs/{cid}",
            "is_mock": False
        }

    def pin_json_to_ipfs(self, json_data: dict) -> dict:
        """Mengunggah objek JSON metadata ke IPFS via Pinata."""
        if not self.is_configured():
            import hashlib, json
            mock_hash = hashlib.sha256(json.dumps(json_data).encode()).hexdigest()[:32]
            cid = f"bafybeidummymeta{mock_hash}"
            return {
                "cid": cid,
                "ipfs_uri": f"ipfs://{cid}",
                "gateway_url": f"https://gateway.pinata.cloud/ipfs/{cid}",
                "is_mock": True,
                "message": "Pinata API key belum diisi di .env; menghasilkan CID mock untuk pengujian."
            }

        url = f"{self.base_url}/pinning/pinJSONToIPFS"
        headers = {
            "Content-Type": "application/json",
            "pinata_api_key": self.api_key,
            "pinata_secret_api_key": self.secret_key,
        }
        res = requests.post(url, json=json_data, headers=headers, timeout=30)
        res.raise_for_status()
        data = res.json()
        cid = data["IpfsHash"]
        return {
            "cid": cid,
            "ipfs_uri": f"ipfs://{cid}",
            "gateway_url": f"https://gateway.pinata.cloud/ipfs/{cid}",
            "is_mock": False
        }


# Singleton instance
pinata_service = PinataService()
