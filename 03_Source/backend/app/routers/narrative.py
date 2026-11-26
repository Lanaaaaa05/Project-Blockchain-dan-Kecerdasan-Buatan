"""
routers/narrative.py — Endpoint POST /api/narrative dan POST /api/chat.
Menghasilkan narasi edukasi dan interaksi percakapan grounded berbasis katalog_konservaborneo.json.
"""

from typing import List, Optional
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from app.services.llm_service import llm_service

router = APIRouter()


class NarrativeRequest(BaseModel):
    label: str = Field(..., description="Label spesies flora (ulin, anggrek_hitam, kantong_semar)")
    jenjang: str = Field("SMP", description="Tingkat edukasi target: 'SMP' atau 'SMA'")


class ChatMessage(BaseModel):
    role: str = Field(..., description="'user' atau 'assistant'")
    content: str = Field(..., description="Isi pesan")


class ChatRequest(BaseModel):
    message: str = Field(..., description="Pesan pertanyaan dari pengguna")
    history: Optional[List[ChatMessage]] = Field(default=[], description="Riwayat interaksi sebelumnya")
    current_species: Optional[str] = Field(None, description="Spesies flora yang sedang dibahas")
    jenjang: Optional[str] = Field("SMP", description="'SMP' atau 'SMA'")


@router.post("/narrative")
async def generate_narrative(req: NarrativeRequest):
    """
    Menghasilkan draf narasi edukasi berbasis katalog resmi.
    Menolak klaim khasiat obat / keamanan konsumsi.
    """
    clean_label = req.label.strip().lower()
    valid_labels = ["ulin", "anggrek_hitam", "kantong_semar"]

    if clean_label not in valid_labels:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Label '{req.label}' tidak valid. Pilihan: {valid_labels}"
        )

    clean_jenjang = req.jenjang.strip().upper()
    if clean_jenjang not in ["SMP", "SMA"]:
        clean_jenjang = "SMP"

    result = llm_service.generate_narrative(label=clean_label, jenjang=clean_jenjang)
    return result


@router.post("/chat")
async def chat_conversation(req: ChatRequest):
    """
    Percakapan tanya jawab interaktif dengan memori terbatas.
    Hanya menjawab berdasarkan fakta katalog, menolak topik di luar konteks dan klaim obat/makanan.
    """
    clean_message = req.message.strip()
    if not clean_message:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Pesan tidak boleh kosong."
        )

    history_dicts = [{"role": m.role, "content": m.content} for m in req.history] if req.history else []
    result = llm_service.chat_conversation(
        message=clean_message,
        history=history_dicts,
        current_species=req.current_species,
        jenjang=req.jenjang
    )
    return result
