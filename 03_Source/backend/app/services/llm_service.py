"""
services/llm_service.py — Service LLM berbasis katalog resmi dengan adapter multi-penyedia.
Aturan Ketat Grounding:
1. Hanya menggunakan fakta dari katalog_konservaborneo.json
2. Jika ditanya hal di luar katalog -> jawab 'informasi belum tersedia di katalog'
3. Menolak tegas klaim/pertanyaan mengenai 'aman dimakan/berkhasiat obat'
4. Menyesuaikan gaya bahasa sesuai jenjang (SMP vs SMA)
5. Mengembalikan teks narasi + daftar sumber rujukan katalog
"""

import os
import re
from abc import ABC, abstractmethod
from dotenv import load_dotenv
from app.services.catalog_service import catalog_service

load_dotenv()

# Kata kunci sensitif terkait klaim obat dan konsumsi
MEDICINE_FOOD_KEYWORDS = [
    "obat", "khasiat", "menyembuhkan", "penyakit", "dimakan", "dikonsumsi",
    "makan", "resep", "minum", "jamu", "herbal", "khasiat obat", "terapi"
]

DISCLAIMER_MEDICINE_FOOD = (
    "Aplikasi KonservaBorneo adalah media edukasi flora dan BUKAN penentu tanaman aman dimakan "
    "atau berkhasiat obat. Kami menolak memberikan saran konsumsi atau khasiat medis demi keselamatan Anda."
)

UNAVAILABLE_IN_CATALOG = (
    "Maaf, informasi tersebut belum tersedia di katalog resmi KonservaBorneo. "
    "Aplikasi ini hanya menyajikan data keanekaragaman hayati flora Kalimantan yang telah diverifikasi."
)


def build_system_prompt(label=None, jenjang="SMP"):
    """Menyusun system prompt ketat dengan konteks katalog ter-grounding."""
    catalog_context = catalog_service.get_grounding_context(label)

    style_instruction = (
        "Gunakan gaya bahasa santai, mudah dimengerti, edukatif untuk siswa tingkat SMP. "
        "Fokus pada keunikan bentuk fisik, peran pentingnya di hutan Kalimantan, dan ajakan menjaga kelestarian."
        if jenjang.upper() == "SMP" else
        "Gunakan gaya bahasa formal, analitis, dan saintifik sesuai tingkat SMA. "
        "Sertakan nama ilmiah, famili, adaptasi morfologi atau fisiologi tumbuhan, dan aspek ekologisnya."
    )

    prompt = (
        "Anda adalah Asisten Edukasi KonservaBorneo (P10) untuk flora endemik Kalimantan.\n"
        "ATURAN MUTLAK:\n"
        "1. Anda HANYA boleh menjawab berdasarkan FAKTA RESMI KATALOG di bawah ini. Jangan berhalusinasi atau menambah fakta luar.\n"
        "2. Jika ditanya hal di luar konteks katalog flora Kalimantan, Anda WAJIB menjawab: "
        f"'{UNAVAILABLE_IN_CATALOG}'.\n"
        "3. Jika pengguna bertanya apakah tanaman ini aman dimakan, resep makanan, atau berkhasiat obat/penyembuh, "
        f"Anda WAJIB menolak dan menyertakan: '{DISCLAIMER_MEDICINE_FOOD}'.\n"
        f"4. {style_instruction}\n\n"
        f"{catalog_context}\n"
    )
    return prompt


class BaseLLMAdapter(ABC):
    """Antarmuka abstrak untuk adapter penyedia LLM."""

    @abstractmethod
    def generate(self, system_prompt: str, user_prompt: str) -> str:
        pass

    @abstractmethod
    def chat(self, system_prompt: str, messages: list) -> str:
        pass


class LocalCatalogGroundedAdapter(BaseLLMAdapter):
    """
    Adapter lokal berbasis aturan katalog deterministik.
    Digunakan saat API key penyedia eksternal belum diisi atau untuk pengujian lokal mandiri.
    Memastikan 100% kepatuhan aturan grounding katalog tanpa halusinasi.
    """

    def generate(self, system_prompt: str, user_prompt: str) -> str:
        query_lower = user_prompt.lower()

        # 1. Cek pertanyaan terlarang (obat / makanan)
        if any(re.search(r"\b" + re.escape(kw) + r"\b", query_lower) for kw in MEDICINE_FOOD_KEYWORDS):
            return DISCLAIMER_MEDICINE_FOOD

        # 2. Identifikasi spesies dari query atau system_prompt
        matched_species = None
        for sp in ["ulin", "anggrek_hitam", "kantong_semar"]:
            if sp in query_lower or sp.replace("_", " ") in query_lower or sp in system_prompt.lower():
                matched_species = sp
                break

        if not matched_species:
            return UNAVAILABLE_IN_CATALOG

        sp_data = catalog_service.get_species_data(matched_species)
        if not sp_data:
            return UNAVAILABLE_IN_CATALOG

        # Deteksi jenjang
        is_sma = "tingkat sma" in system_prompt.lower() or "sma" in query_lower
        summary = sp_data.get("ringkasan_sma") if is_sma else sp_data.get("ringkasan_smp")

        response = (
            f"**{sp_data.get('nama_lokal')}** (*{sp_data.get('nama_ilmiah')}*)\n\n"
            f"{summary}\n\n"
            f"> Catatan: {sp_data.get('catatan_batas')}"
        )
        return response

    def chat(self, system_prompt: str, messages: list) -> str:
        if not messages:
            return UNAVAILABLE_IN_CATALOG

        last_user_msg = messages[-1].get("content", "")
        last_lower = last_user_msg.lower()

        # Cek penolakan konsumsi/obat
        if any(re.search(r"\b" + re.escape(kw) + r"\b", last_lower) for kw in MEDICINE_FOOD_KEYWORDS):
            return DISCLAIMER_MEDICINE_FOOD

        # Cek konteks dari riwayat percakapan sebelumnya jika ada multi-turn
        full_context = " ".join([m.get("content", "") for m in messages]).lower()
        matched_species = None
        for sp in ["ulin", "anggrek_hitam", "kantong_semar"]:
            sp_space = sp.replace("_", " ")
            if (
                sp in last_lower or
                sp_space in last_lower or
                sp in full_context or
                sp_space in full_context or
                sp in system_prompt.lower() or
                sp_space in system_prompt.lower()
            ):
                matched_species = sp
                break

        if not matched_species:
            return UNAVAILABLE_IN_CATALOG

        sp_data = catalog_service.get_species_data(matched_species)

        # Cek pertanyaan detail
        if "warna" in last_lower or "labellum" in last_lower or "lidah" in last_lower:
            if matched_species == "anggrek_hitam":
                return (
                    f"Berdasarkan katalog KonservaBorneo, lidah (labellum) Anggrek Hitam (*{sp_data.get('nama_ilmiah')}*) "
                    f"memiliki pigmen berwarna hitam pekat dengan kelopak bunga berwarna hijau muda cerah."
                )
        if "kuat" in last_lower or "kayu" in last_lower or "densitas" in last_lower:
            if matched_species == "ulin":
                return (
                    f"Berdasarkan katalog, kayu Ulin (*{sp_data.get('nama_ilmiah')}*) memiliki densitas sangat tinggi "
                    f"dan senyawa ekstraktif alami yang membuatnya resisten terhadap rayap, dekomposisi jamur, dan air laut."
                )
        if "kantong" in last_lower or "serangga" in last_lower or "serasah" in last_lower:
            if matched_species == "kantong_semar":
                return (
                    f"Berdasarkan katalog, Kantong Semar (*{sp_data.get('nama_ilmiah')}*) mengadaptasi kantong berbentuk "
                    f"periuk bulat (urceolate) di permukaan tanah untuk menampung guguran serasah daun dan serangga."
                )

        # Di luar konteks spesifik yang tercatat di katalog
        if any(k in last_lower for k in ["harimau", "singa", "gajah", "mobil", "kripto", "bitcoin", "cuaca"]):
            return UNAVAILABLE_IN_CATALOG

        # Default fallback ringkasan
        is_sma = "tingkat sma" in system_prompt.lower()
        return sp_data.get("ringkasan_sma") if is_sma else sp_data.get("ringkasan_smp")


class OpenAILLMAdapter(BaseLLMAdapter):
    """Adapter untuk OpenAI API (gpt-4o-mini / gpt-3.5-turbo)."""

    def __init__(self, api_key: str, model: str = "gpt-4o-mini"):
        import httpx
        self.api_key = api_key
        self.model = model
        self.url = "https://api.openai.com/v1/chat/completions"

    def generate(self, system_prompt: str, user_prompt: str) -> str:
        import requests
        headers = {"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"}
        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            "temperature": 0.2
        }
        res = requests.post(self.url, json=payload, headers=headers, timeout=20)
        res.raise_for_status()
        return res.json()["choices"][0]["message"]["content"]

    def chat(self, system_prompt: str, messages: list) -> str:
        import requests
        headers = {"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"}
        formatted_msgs = [{"role": "system", "content": system_prompt}] + messages[-6:]
        payload = {"model": self.model, "messages": formatted_msgs, "temperature": 0.2}
        res = requests.post(self.url, json=payload, headers=headers, timeout=20)
        res.raise_for_status()
        return res.json()["choices"][0]["message"]["content"]


class LLMService:
    """Manajer servis LLM dengan pemilihan adapter berbasis konfigurasi."""

    def __init__(self):
        self.provider = os.getenv("LLM_PROVIDER", "mock").lower()
        self.api_key = os.getenv("LLM_API_KEY", "").strip()
        self.model_name = os.getenv("LLM_MODEL", "gpt-4o-mini")

        if self.provider == "openai" and self.api_key:
            self.adapter = OpenAILLMAdapter(api_key=self.api_key, model=self.model_name)
        else:
            # Default ke adapter grounded katalog lokal
            self.adapter = LocalCatalogGroundedAdapter()

    def generate_narrative(self, label: str, jenjang: str = "SMP") -> dict:
        """Menghasilkan narasi edukasi grounded sesuai label dan jenjang."""
        sp_data = catalog_service.get_species_data(label)
        if not sp_data:
            return {
                "narrative": f"Spesies '{label}' belum terdaftar dalam katalog KonservaBorneo.",
                "sources": [],
                "label": label,
                "jenjang": jenjang
            }

        sys_prompt = build_system_prompt(label=label, jenjang=jenjang)
        user_prompt = f"Buatkan narasi edukasi resmi untuk flora {label} dengan jenjang {jenjang}."

        text = self.adapter.generate(sys_prompt, user_prompt)
        sources = [
            f"Katalog Resmi KonservaBorneo: {sp_data.get('nama_ilmiah')}",
            f"Sumber Verifikasi: {sp_data.get('sumber', 'BELUM_DIISI')}"
        ]

        return {
            "narrative": text,
            "sources": sources,
            "label": label,
            "jenjang": jenjang,
            "disclaimer": "Bukan penentu tanaman berkhasiat obat atau aman dikonsumsi. Bukan untuk keputusan berisiko."
        }

    def chat_conversation(self, message: str, history: list = None, current_species: str = None, jenjang: str = "SMP") -> dict:
        """Melayani percakapan multi-turn dengan memori terbatas (maksimal 6 interaksi)."""
        history = history or []
        sys_prompt = build_system_prompt(label=current_species, jenjang=jenjang)

        # Format pesan (memori terbatas)
        bounded_history = history[-6:]
        conversation_msgs = bounded_history + [{"role": "user", "content": message}]

        reply = self.adapter.chat(sys_prompt, conversation_msgs)
        return {
            "reply": reply,
            "current_species": current_species,
            "jenjang": jenjang
        }


# Singleton instance
llm_service = LLMService()
