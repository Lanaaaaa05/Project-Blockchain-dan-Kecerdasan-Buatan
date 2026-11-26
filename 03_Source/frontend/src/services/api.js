/**
 * api.js — Helper fetch untuk memanggil endpoint backend FastAPI
 */

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

/**
 * POST /api/classify — Upload foto flora untuk klasifikasi CNN
 * @param {File} file - Objek File gambar dari input
 * @returns {object} { label, confidence, top3, is_uncertain, model_version, inference_ms }
 */
export async function classifyFlora(file) {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_BASE}/api/classify`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Gagal mengklasifikasi gambar.");
  }
  return res.json();
}

/**
 * POST /api/narrative — Minta draf narasi edukasi berbasis katalog
 * @param {string} label - Label spesies (ulin, anggrek_hitam, kantong_semar)
 * @param {string} jenjang - Jenjang edukasi (SMP atau SMA)
 * @returns {object} { narrative, sources, grounded, disclaimer }
 */
export async function generateNarrative(label, jenjang = "SMP") {
  const res = await fetch(`${API_BASE}/api/narrative`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ label, jenjang }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Gagal menghasilkan narasi.");
  }
  return res.json();
}

/**
 * POST /api/health — Cek kesiapan backend (model AI dan LLM)
 * @returns {object} { status, cnn_ready, llm_ready }
 */
export async function checkHealth() {
  const res = await fetch(`${API_BASE}/api/health`);
  if (!res.ok) {
    throw new Error("Backend tidak tersedia.");
  }
  return res.json();
}
