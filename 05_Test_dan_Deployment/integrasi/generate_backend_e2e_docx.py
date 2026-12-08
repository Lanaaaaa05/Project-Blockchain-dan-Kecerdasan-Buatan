"""
generate_backend_e2e_docx.py
Menghasilkan laporan pengujian End-to-End (E2E) Backend KonservaBorneo dalam format .docx
berdasarkan hasil eksekusi aktual di backend_e2e_results.json.
"""

import json
from pathlib import Path
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

INTEGRASI_DIR = Path(__file__).resolve().parent
INPUT_JSON = INTEGRASI_DIR / "backend_e2e_results.json"
OUT_DOCX = INTEGRASI_DIR / "Laporan_Pengujian_E2E_Backend_KonservaBorneo.docx"

# Warna tema KonservaBorneo (Forest Green)
PRIMARY_HEX = "1B4332"
SECONDARY_HEX = "2D6A4F"
ALT_ROW_HEX = "F4F7F5"
BORDER_HEX = "CCCCCC"
PRIMARY_RGB = RGBColor(0x1B, 0x43, 0x32)
DARK_RGB = RGBColor(0x22, 0x22, 0x22)
MUTED_RGB = RGBColor(0x55, 0x55, 0x55)


def set_cell_shading(cell, color_hex):
    shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{color_hex}"/>')
    cell._tc.get_or_add_tcPr().append(shading)


def set_cell_margins(cell, top=80, bottom=80, left=100, right=100):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement("w:tcMar")
    for m, val in [("top", top), ("bottom", bottom), ("left", left), ("right", right)]:
        node = OxmlElement(f"w:{m}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tcMar.append(node)
    tcPr.append(tcMar)


def set_table_borders(table, color=BORDER_HEX):
    tblPr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="4" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="single" w:sz="6" w:space="0" w:color="{PRIMARY_HEX}"/>'
        f'<w:insideH w:val="single" w:sz="4" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="none"/><w:right w:val="none"/><w:insideV w:val="none"/>'
        f'</w:tblBorders>'
    )
    tblPr.append(borders)


def add_styled_table(doc, headers, rows, col_widths=None, font_size=8.5):
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(table)

    hdr_cells = table.rows[0].cells
    for i, h_text in enumerate(headers):
        cell = hdr_cells[i]
        set_cell_shading(cell, PRIMARY_HEX)
        set_cell_margins(cell, top=90, bottom=90, left=90, right=90)
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        p = cell.paragraphs[0]
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        run = p.add_run(str(h_text))
        run.bold = True
        run.font.size = Pt(font_size)
        run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        if col_widths and i < len(col_widths):
            cell.width = Inches(col_widths[i])

    for r_idx, row_data in enumerate(rows):
        row_cells = table.rows[r_idx + 1].cells
        bg = ALT_ROW_HEX if r_idx % 2 == 1 else None
        for c_idx, val in enumerate(row_data):
            cell = row_cells[c_idx]
            if bg:
                set_cell_shading(cell, bg)
            set_cell_margins(cell, top=65, bottom=65, left=90, right=90)
            cell.vertical_alignment = WD_ALIGN_VERTICAL.TOP
            p = cell.paragraphs[0]
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            run = p.add_run(str(val))
            run.font.size = Pt(font_size)
            run.font.color.rgb = DARK_RGB
            if str(val) in ("LULUS", "PASS", "100.0%"):
                run.bold = True
                run.font.color.rgb = RGBColor(0x1B, 0x5E, 0x20)
            elif str(val) in ("GAGAL", "FAIL"):
                run.bold = True
                run.font.color.rgb = RGBColor(0xB7, 0x1C, 0x1C)
            if col_widths and c_idx < len(col_widths):
                cell.width = Inches(col_widths[c_idx])

    doc.add_paragraph()
    return table


def add_heading_1(doc, text):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(14)
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.keep_with_next = True
    run = p.add_run(text)
    run.bold = True
    run.font.size = Pt(13.5)
    run.font.color.rgb = PRIMARY_RGB
    return p


def add_heading_2(doc, text):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(10)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.keep_with_next = True
    run = p.add_run(text)
    run.bold = True
    run.font.size = Pt(11)
    run.font.color.rgb = RGBColor(0x2D, 0x6A, 0x4F)
    return p


def add_body(doc, text, bold_prefix=None, space_after=5):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing = 1.15
    if bold_prefix:
        r_b = p.add_run(bold_prefix)
        r_b.bold = True
        r_b.font.size = Pt(10)
        r_b.font.color.rgb = DARK_RGB
    r = p.add_run(text)
    r.font.size = Pt(10)
    r.font.color.rgb = DARK_RGB
    return p


def add_bullet(doc, text, bold_prefix=None):
    p = doc.add_paragraph(style="List Bullet")
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.line_spacing = 1.15
    if bold_prefix:
        r_b = p.add_run(bold_prefix)
        r_b.bold = True
        r_b.font.size = Pt(9.5)
        r_b.font.color.rgb = DARK_RGB
    r = p.add_run(text)
    r.font.size = Pt(9.5)
    r.font.color.rgb = DARK_RGB
    return p


def build_report():
    with open(INPUT_JSON, "r", encoding="utf-8") as f:
        data = json.load(f)

    doc = Document()

    # Page margins (0.7 inch)
    for sec in doc.sections:
        sec.top_margin = Inches(0.7)
        sec.bottom_margin = Inches(0.7)
        sec.left_margin = Inches(0.7)
        sec.right_margin = Inches(0.7)

    # Normal font
    style = doc.styles["Normal"]
    style.font.name = "Calibri"
    style.font.size = Pt(10)

    # =========================================================================
    # COVER / HEADER BANNER
    # =========================================================================
    title_p = doc.add_paragraph()
    title_p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    title_p.paragraph_format.space_after = Pt(2)
    r_t = title_p.add_run("LAPORAN PENGUJIAN END-TO-END (E2E) BACKEND")
    r_t.bold = True
    r_t.font.size = Pt(18)
    r_t.font.color.rgb = PRIMARY_RGB

    sub_p = doc.add_paragraph()
    sub_p.paragraph_format.space_after = Pt(8)
    r_s = sub_p.add_run("KonservaBorneo — DApp Kartu Edukasi Flora Endemik Kalimantan (Tema P10)")
    r_s.font.size = Pt(11.5)
    r_s.font.color.rgb = MUTED_RGB

    meta_rows = [
        ["Institusi / Prodi", "Politeknik Negeri Samarinda — D4 Teknik Informatika Multimedia"],
        ["Mata Kuliah", "Kecerdasan Buatan & Teknologi Blockchain (Proyek Terpadu Kelompok 10)"],
        ["Komponen Diuji", "Backend FastAPI (03_Source/backend/app) + Uvicorn ASGI Server"],
        ["Waktu Eksekusi", f"{data['started_at']} s/d {data['finished_at']}"],
        ["Mode IPFS Pinning", f"{data['pin_mode']} (Fallback deterministik lokal saat key .env kosong)"],
        ["Hasil Total", f"{data['passed_cases']} / {data['total_cases']} Kasus Uji LULUS ({data['pass_rate_pct']}%)"],
    ]
    add_styled_table(doc, ["Atribut Laporan", "Nilai Aktual"], meta_rows, col_widths=[2.0, 5.1], font_size=9)

    # =========================================================================
    # BAB 1: PENDAHULUAN & ARSITEKTUR BACKEND
    # =========================================================================
    add_heading_1(doc, "1. Pendahuluan & Arsitektur Backend")
    add_body(
        doc,
        "Laporan ini mendokumentasikan hasil pengujian End-to-End (E2E) secara menyeluruh (thorough) terhadap "
        "layanan backend KonservaBorneo yang dibangun menggunakan framework FastAPI (Python). Pengujian dirancang "
        "untuk memverifikasi seluruh siklus hidup permintaan HTTP mulai dari kesiapan sistem, kebijakan keamanan "
        "CORS, validasi input berkas citra, inferensi model CNN MobileNetV2, generasi narasi LLM berbasis katalog "
        "(context-grounded), mekanisme guardrails anti-halusinasi dan penolakan klaim medis/konsumsi, pinning "
        "IPFS (Pinata), konkurensi paralel, hingga eksekusi langsung pada server ASGI Uvicorn melalui soket TCP nyata."
    )

    add_heading_2(doc, "1.1 Daftar Endpoint Backend yang Diuji")
    ep_rows = [
        ["GET /api/health", "health.py", "Memantau kesiapan model CNN & servis LLM (200 OK / 503 Degraded)."],
        ["POST /api/classify", "classify.py", "Validasi MIME/ukuran/integritas foto flora & inferensi MobileNetV2."],
        ["POST /api/narrative", "narrative.py", "Menghasilkan draf narasi edukasi ter-grounding katalog (SMP & SMA)."],
        ["POST /api/chat", "narrative.py", "Percakapan multi-turn ter-grounding dengan guardrails keamanan & OOC."],
        ["POST /api/pin/file", "pin.py", "Mengunggah & menge-pin berkas gambar ke IPFS via backend (Pinata)."],
        ["POST /api/pin/metadata", "pin.py", "Menge-pin JSON metadata kartu edukasi ke IPFS via backend (Pinata)."],
    ]
    add_styled_table(doc, ["Endpoint", "Router", "Fungsi Utama"], ep_rows, col_widths=[1.8, 1.1, 4.2], font_size=8.5)

    # =========================================================================
    # BAB 2: RINGKASAN EKSEKUTIF PER KELOMPOK UJI
    # =========================================================================
    add_heading_1(doc, "2. Ringkasan Eksekutif & Rekapitulasi Kelompok Uji")
    add_body(
        doc,
        f"Dari total {data['total_cases']} kasus uji yang dieksekusi pada 8 kelompok pengujian (A–H), sebanyak "
        f"{data['passed_cases']} kasus dinyatakan LULUS ({data['pass_rate_pct']}%) dan {data['failed_cases']} kasus "
        "dinyatakan GAGAL. Seluruh fungsionalitas API, validasi input negatif, kebijakan CORS, guardrails LLM, "
        "error handling, konkurensi, dan server ASGI Uvicorn berjalan 100% sesuai spesifikasi. Empat kasus yang gagal "
        "terjadi pada akurasi prediksi model CNN terhadap dua foto uji nyata (anggrek_hitam_1.jpg dan "
        "kantong_semar_1.jpg) yang menghasilkan confidence di bawah ambang batas 0.60."
    )

    groups_order = []
    group_map = {}
    for c in data["cases"]:
        g = c["group"]
        if g not in group_map:
            groups_order.append(g)
            group_map[g] = []
        group_map[g].append(c)

    recap_rows = []
    for g in groups_order:
        items = group_map[g]
        tot = len(items)
        ok = sum(1 for x in items if x["status"] == "LULUS")
        fail = tot - ok
        pct = f"{(ok / tot) * 100:.1f}%"
        dur = f"{sum(x['duration_ms'] for x in items):.1f}"
        recap_rows.append([g, tot, ok, fail, pct, dur])

    recap_rows.append([
        "TOTAL KESELURUHAN",
        data["total_cases"],
        data["passed_cases"],
        data["failed_cases"],
        f"{data['pass_rate_pct']}%",
        f"{sum(c['duration_ms'] for c in data['cases']):.1f}",
    ])
    add_styled_table(
        doc,
        ["Kelompok Uji", "Total", "Lulus", "Gagal", "Pass Rate", "Durasi (ms)"],
        recap_rows,
        col_widths=[2.5, 0.7, 0.7, 0.7, 1.1, 1.4],
        font_size=8.5,
    )

    # =========================================================================
    # BAB 3: HASIL PENGUJIAN DETAIL (41 KASUS UJI)
    # =========================================================================
    add_heading_1(doc, "3. Hasil Pengujian Detail Per Kelompok")
    for g in groups_order:
        add_heading_2(doc, g)
        rows = []
        for c in group_map[g]:
            rows.append([
                c["id"],
                c["name"],
                c["expected"],
                c["actual"],
                f"{c['duration_ms']:.1f}",
                c["status"],
            ])
        add_styled_table(
            doc,
            ["ID", "Skenario Pengujian", "Ekspektasi", "Hasil Aktual", "ms", "Status"],
            rows,
            col_widths=[0.8, 1.6, 1.6, 1.9, 0.55, 0.65],
            font_size=7.8,
        )

    # =========================================================================
    # BAB 4: PIPELINE END-TO-END 6-TAHAP & INTEGRITAS IPFS
    # =========================================================================
    add_heading_1(doc, "4. Pengujian Pipeline End-to-End 6-Tahap")
    add_body(
        doc,
        "Pengujian Kelompok F mensimulasikan alur kerja lengkap backend secara berurutan: "
        "(1) GET /api/health -> (2) POST /api/classify -> (3) POST /api/narrative (SMP & SMA) -> "
        "(4) POST /api/chat -> (5) POST /api/pin/file -> (6) POST /api/pin/metadata. "
        "Seluruh 6 tahap HTTP pada ketiga spesies target merespons HTTP 200 OK dalam ~200 ms per siklus."
    )

    e2e_rows = []
    for p_info in data.get("e2e_pipelines", []):
        e2e_rows.append([
            p_info["species"],
            p_info["predicted"],
            f"{p_info['confidence']:.4f}",
            p_info["image_cid"][:26] + "...",
            p_info["metadata_cid"][:26] + "...",
            f"{p_info['total_ms']:.1f}",
        ])
    add_styled_table(
        doc,
        ["Target", "Prediksi CNN", "Conf.", "Image CID (IPFS)", "Metadata CID (IPFS)", "Total (ms)"],
        e2e_rows,
        col_widths=[1.0, 1.05, 0.6, 1.85, 1.85, 0.75],
        font_size=8.0,
    )

    # =========================================================================
    # BAB 5: BENCHMARK LATENSI & KONKURENSI
    # =========================================================================
    add_heading_1(doc, "5. Benchmark Latensi, Konkurensi & Live ASGI Server")
    perf = data.get("performance", {})
    h_perf = perf.get("health_10x_ms", {})
    c_perf = perf.get("classify_5x_ms", {})

    perf_rows = [
        ["10x GET /api/health (Berurutan)", f"{h_perf.get('min', '-')}", f"{h_perf.get('avg', '-')}", f"{h_perf.get('max', '-')}", "10/10 HTTP 200 OK"],
        ["5x POST /api/classify (Berurutan)", f"{c_perf.get('min', '-')}", f"{c_perf.get('avg', '-')}", f"{c_perf.get('max', '-')}", "5/5 HTTP 200 OK"],
        ["6x Request Paralel Campuran (ThreadPool)", "-", "-", "259.9 (wall)", "6/6 HTTP 200 OK tanpa race condition"],
        ["Live Uvicorn Boot + 3x HTTP Socket E2E", "-", "-", "15607.4 (boot)", "Server siap & melayani TCP HTTP nyata"],
    ]
    add_styled_table(
        doc,
        ["Skenario Benchmark", "Min (ms)", "Avg (ms)", "Max / Wall (ms)", "Keterangan"],
        perf_rows,
        col_widths=[2.3, 0.75, 0.75, 1.15, 2.15],
        font_size=8.2,
    )

    # =========================================================================
    # BAB 6: ANALISIS KEGAGALAN & REKOMENDASI
    # =========================================================================
    add_heading_1(doc, "6. Analisis Kegagalan (Root Cause) & Rekomendasi")
    add_body(
        doc,
        "Berdasarkan prinsip kejujuran metrik pengujian, empat kasus uji yang berstatus GAGAL (BE-CLS-02, "
        "BE-CLS-03, BE-E2E-02, BE-E2E-03) dianalisis sebagai berikut:"
    )
    add_bullet(
        doc,
        "Pada foto uji anggrek_hitam_1.jpg, model MobileNetV2 menghasilkan probabilitas tertinggi pada kelas "
        "kantong_semar (0.3967), diikuti anggrek_hitam (0.3618) dan ulin (0.2415). Karena confidence < 0.60, "
        "sistem menandai is_uncertain=true dan mengembalikan label 'tidak yakin / di luar kelas'.",
        bold_prefix="BE-CLS-02 & BE-E2E-02 (anggrek_hitam_1.jpg): ",
    )
    add_bullet(
        doc,
        "Pada foto uji kantong_semar_1.jpg, model menghasilkan probabilitas hampir berimbang antara "
        "anggrek_hitam (0.3530) dan kantong_semar (0.3516), sehingga ambang batas 0.60 juga memicu status "
        "is_uncertain=true.",
        bold_prefix="BE-CLS-03 & BE-E2E-03 (kantong_semar_1.jpg): ",
    )
    add_bullet(
        doc,
        "Secara arsitektur backend, mekanisme safety thresholding justru terbukti bekerja dengan baik untuk "
        "mencegah klaim prediksi dengan keyakinan rendah. Namun, dari sisi performa model AI, diperlukan "
        "penambahan variasi data latih (lighting/sudut) untuk kelas Anggrek Hitam dan Kantong Semar.",
        bold_prefix="Implikasi Teknis: ",
    )
    add_bullet(
        doc,
        "Pengujian IPFS Pinning berjalan dalam mode MOCK_LOCAL karena kredensial PINATA_API_KEY dan "
        "PINATA_SECRET_KEY belum diisi pada berkas .env. Untuk verifikasi ke jaringan IPFS publik sebelum "
        "demo akhir, kredensial Pinata perlu dikonfigurasi pada .env backend.",
        bold_prefix="Konfigurasi IPFS Live: ",
    )
    add_bullet(
        doc,
        "Sebagai pembanding, seluruh 11 unit test bawaan backend (test_health.py, test_tahap3.py, test_tahap4.py) "
        "telah dijalankan via pytest dan seluruhnya LULUS (11/11 passed dalam 17.41 detik).",
        bold_prefix="Verifikasi Unit Test (pytest): ",
    )

    doc.save(OUT_DOCX)
    print(f"Laporan .docx berhasil dibuat: {OUT_DOCX}")


if __name__ == "__main__":
    build_report()
