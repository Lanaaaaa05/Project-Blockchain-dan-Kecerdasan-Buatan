"""
KonservaBorneo Backend — FastAPI Application.
Menyediakan endpoint RESTful:
- POST /api/classify : Klasifikasi foto flora CNN MobileNetV2
- POST /api/narrative: Draf narasi LLM berbasis katalog resmi
- POST /api/chat     : Tanya jawab percakapan multi-turn ter-grounding
- POST /api/pin      : Pinning gambar dan metadata ke IPFS (Pinata)
- GET  /api/health   : Cek status kesiapan CNN model dan LLM
"""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.routers import classify, health, narrative, pin

# Inisialisasi aplikasi FastAPI
app = FastAPI(
    title="KonservaBorneo API",
    description="Backend API untuk DApp Kartu Edukasi Flora Kalimantan (AI + Blockchain P10)",
    version="0.2.0",
)

# CORS — hanya izinkan origin frontend Vite dev (port 5173)
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Daftarkan router dengan prefix /api
app.include_router(health.router, prefix="/api", tags=["System"])
app.include_router(classify.router, prefix="/api", tags=["AI Classification"])
app.include_router(narrative.router, prefix="/api", tags=["AI Narrative & Chat"])
app.include_router(pin.router, prefix="/api", tags=["IPFS Pinning"])


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Fallback handler untuk memastikan seluruh error mengembalikan JSON yang jelas."""
    return JSONResponse(
        status_code=500,
        content={"detail": f"Terjadi kesalahan internal pada server: {str(exc)}"}
    )
