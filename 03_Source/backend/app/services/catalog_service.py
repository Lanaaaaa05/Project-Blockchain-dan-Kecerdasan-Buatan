"""
services/catalog_service.py — Modul pembaca dan penyedia fakta resmi dari katalog_konservaborneo.json.
Menjadi satu-satunya sumber kebenaran (grounding) untuk LLM narasi dan chat edukasi.
"""

import json
import os
from pathlib import Path

# Cari direktori root proyek (folder yang memuat '02_Data_dan_Aset')
def _find_catalog_path():
    current = Path(__file__).resolve().parent
    for _ in range(6):
        cand = current / "02_Data_dan_Aset" / "katalog_konservaborneo.json"
        if cand.is_file():
            return cand
        current = current.parent
    return Path("02_Data_dan_Aset/katalog_konservaborneo.json")


DEFAULT_CATALOG_PATH = _find_catalog_path()


class CatalogService:
    def __init__(self, catalog_path=None):
        self.catalog_path = Path(catalog_path) if catalog_path else DEFAULT_CATALOG_PATH
        self.catalog_data = {}
        self.load_catalog()

    def load_catalog(self):
        """Memuat katalog fakta dari JSON."""
        if not self.catalog_path.exists():
            raise FileNotFoundError(f"File katalog fakta tidak ditemukan di: {self.catalog_path}")
        with open(self.catalog_path, "r", encoding="utf-8") as f:
            self.catalog_data = json.load(f)

    def get_species_data(self, label):
        """Mengambil data katalog untuk label tertentu (ulin, anggrek_hitam, kantong_semar)."""
        key = label.lower().strip().replace(" ", "_")
        return self.catalog_data.get(key)

    def get_grounding_context(self, label=None):
        """
        Menyusun teks konteks resmi katalog untuk disuntikkan ke system prompt LLM.
        Jika label ditentukan, hanya menyertakan data spesies tersebut.
        Jika tidak, menyertakan ringkasan seluruh katalog.
        """
        if label:
            sp = self.get_species_data(label)
            if not sp:
                return f"Spesies '{label}' tidak terdaftar dalam katalog resmi KonservaBorneo."
            ctx = (
                f"FAKTA RESMI SPESIES ({label.upper()}):\n"
                f"- Nama Ilmiah: {sp.get('nama_ilmiah')}\n"
                f"- Nama Lokal: {sp.get('nama_lokal')}\n"
                f"- Ringkasan SMP: {sp.get('ringkasan_smp')}\n"
                f"- Ringkasan SMA: {sp.get('ringkasan_sma')}\n"
                f"- Status Konservasi IUCN: {sp.get('status_iucn')}\n"
                f"- Tahun Penilaian IUCN: {sp.get('tahun_penilaian_iucn')}\n"
                f"- Sumber Rujukan: {sp.get('sumber')}\n"
                f"- Batasan Penting: {sp.get('catatan_batas')}\n"
            )
            return ctx

        # Seluruh katalog
        lines = ["KATALOG RESMI FLORA KONSERVABORNEO:"]
        for sp_key, sp in self.catalog_data.items():
            lines.append(f"\n[{sp_key.upper()}]")
            lines.append(f"Nama Ilmiah: {sp.get('nama_ilmiah')}")
            lines.append(f"Nama Lokal: {sp.get('nama_lokal')}")
            lines.append(f"Ringkasan SMP: {sp.get('ringkasan_smp')}")
            lines.append(f"Ringkasan SMA: {sp.get('ringkasan_sma')}")
            lines.append(f"Status IUCN: {sp.get('status_iucn')}")
            lines.append(f"Batasan: {sp.get('catatan_batas')}")
        return "\n".join(lines)


# Singleton instance
catalog_service = CatalogService()
