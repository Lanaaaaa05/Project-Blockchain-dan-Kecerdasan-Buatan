"""
routers/pin.py — Endpoint POST /api/pin untuk pinning berkas dan metadata ke IPFS via Pinata.
Secret API key disimpan di backend (.env), tidak terekspos ke frontend.
"""

from typing import Optional
from fastapi import APIRouter, File, HTTPException, UploadFile, status
from pydantic import BaseModel
from app.services.pinata_service import pinata_service

router = APIRouter()


class PinJSONRequest(BaseModel):
    name: str
    description_smp: str
    description_sma: str
    image: str
    species: str
    category: Optional[str] = "Flora Kalimantan"
    license: Optional[str] = "BELUM_DIISI"
    source_url: Optional[str] = "BELUM_DIISI"
    ai_assistance: Optional[dict] = None


@router.post("/pin/file")
async def pin_file(file: UploadFile = File(...)):
    """Mengunggah dan menge-pin berkas gambar ke IPFS via Pinata."""
    try:
        contents = await file.read()
        res = pinata_service.pin_file_to_ipfs(contents, file.filename)
        return res
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Gagal melakukan pinning berkas ke IPFS: {e}"
        )


@router.post("/pin/metadata")
async def pin_metadata(metadata: PinJSONRequest):
    """Mengunggah dan menge-pin JSON metadata kartu edukasi ke IPFS."""
    try:
        res = pinata_service.pin_json_to_ipfs(metadata.model_dump())
        return res
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Gagal melakukan pinning metadata ke IPFS: {e}"
        )
