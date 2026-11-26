#!/usr/bin/env node
/**
 * scripts/pin-card.js — Pinning gambar kartu dan metadata JSON ke IPFS via Pinata.
 *
 * Alur:
 * 1. Baca gambar flora dari disk -> Pin ke Pinata (pinFileToIPFS) -> CID Gambar
 * 2. Susun metadata JSON terstandarisasi (name, deskripsi SMP/SMA, image=ipfs://CID,
 *    spesies, lisensi/sumber, versi label, status bantuan AI)
 * 3. Pin metadata JSON ke Pinata (pinJSONToIPFS) -> CID Metadata
 * 4. Simpan hasil eksekusi ke 03_Source/scripts/ipfs-output.json
 *
 * Keamanan:
 * - Secret Pinata hanya dibaca dari .env (JANGAN taruh secret di kode/frontend).
 * - Menyertakan dokumentasi strategi pinning dan pemulihan jika media hilang.
 */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

// Parser sederhana .env mandiri (Zero-Dependency)
function loadEnvFile(envPath) {
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const idx = trimmed.indexOf("=");
      if (idx !== -1) {
        const key = trimmed.slice(0, idx).trim();
        const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
        if (!process.env[key]) process.env[key] = val;
      }
    }
  }
}

loadEnvFile(path.resolve(__dirname, "../contracts/.env"));
loadEnvFile(path.resolve(__dirname, "../backend/.env"));

// Konfigurasi Kredensial Pinata dari .env
const PINATA_API_KEY = process.env.PINATA_API_KEY || "";
const PINATA_SECRET_KEY = process.env.PINATA_SECRET_KEY || "";
const PINATA_JWT = process.env.PINATA_JWT || "";

// Path Katalog Fakta
const CATALOG_PATH = path.resolve(__dirname, "../../02_Data_dan_Aset/katalog_konservaborneo.json");
const OUTPUT_FILE = path.resolve(__dirname, "ipfs-output.json");

function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    image: null,
    species: "ulin",
    cardId: 101,
    name: null,
  };

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--image" && args[i + 1]) options.image = args[++i];
    else if (args[i] === "--species" && args[i + 1]) options.species = args[++i];
    else if (args[i] === "--card-id" && args[i + 1]) options.cardId = parseInt(args[++i], 10);
    else if (args[i] === "--name" && args[i + 1]) options.name = args[++i];
  }
  return options;
}

function loadCatalogSpecies(speciesKey) {
  if (fs.existsSync(CATALOG_PATH)) {
    try {
      const data = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"));
      return data[speciesKey] || null;
    } catch (e) {
      console.warn("Gagal membaca katalog:", e.message);
    }
  }
  return null;
}

async function pinFileToPinata(filePath, fileName) {
  const fileBuffer = fs.readFileSync(filePath);

  // Jika kredensial Pinata tersedia, lakukan request HTTP ke API Pinata
  if ((PINATA_API_KEY && PINATA_SECRET_KEY) || PINATA_JWT) {
    console.log(`Mengunggah berkas '${fileName}' ke Pinata IPFS...`);
    const formData = new FormData();
    const blob = new Blob([fileBuffer]);
    formData.append("file", blob, fileName);

    const headers = {};
    if (PINATA_JWT) {
      headers["Authorization"] = `Bearer ${PINATA_JWT}`;
    } else {
      headers["pinata_api_key"] = PINATA_API_KEY;
      headers["pinata_secret_api_key"] = PINATA_SECRET_KEY;
    }

    const res = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
      method: "POST",
      headers: headers,
      body: formData,
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gagal pin file ke Pinata (HTTP ${res.status}): ${errText}`);
    }

    const data = await res.json();
    return {
      cid: data.IpfsHash,
      isMock: false,
    };
  }

  // Fallback deterministik jika API key belum diisi pengguna
  console.log("ℹ️  PINATA_API_KEY belum diatur di .env. Menggunakan CID simulasi deterministik (Mock).");
  const hash = crypto.createHash("sha256").update(fileBuffer).digest("hex").slice(0, 32);
  return {
    cid: `bafybeidummyimage${hash}`,
    isMock: true,
  };
}

async function pinJSONToPinata(jsonData, name) {
  const jsonString = JSON.stringify(jsonData);

  if ((PINATA_API_KEY && PINATA_SECRET_KEY) || PINATA_JWT) {
    console.log(`Mengunggah metadata JSON '${name}' ke Pinata IPFS...`);
    const headers = {
      "Content-Type": "application/json",
    };
    if (PINATA_JWT) {
      headers["Authorization"] = `Bearer ${PINATA_JWT}`;
    } else {
      headers["pinata_api_key"] = PINATA_API_KEY;
      headers["pinata_secret_api_key"] = PINATA_SECRET_KEY;
    }

    const res = await fetch("https://api.pinata.cloud/pinning/pinJSONToIPFS", {
      method: "POST",
      headers: headers,
      body: JSON.stringify({
        pinataMetadata: { name: name },
        pinataContent: jsonData,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gagal pin JSON ke Pinata (HTTP ${res.status}): ${errText}`);
    }

    const data = await res.json();
    return {
      cid: data.IpfsHash,
      isMock: false,
    };
  }

  // Fallback deterministik jika API key belum diisi
  const hash = crypto.createHash("sha256").update(jsonString).digest("hex").slice(0, 32);
  return {
    cid: `bafybeidummymetadata${hash}`,
    isMock: true,
  };
}

async function main() {
  const opts = parseArgs();
  console.log("=".repeat(65));
  console.log("  KonservaBorneo — Pinning Kartu Edukasi Flora ke IPFS (Tahap 6)");
  console.log("=".repeat(65));

  // Tentukan path gambar
  let imagePath = opts.image;
  if (!imagePath) {
    // Cari sampel gambar yang tersedia di dummy_test atau raw
    const dummyPath = path.resolve(__dirname, `../../02_Data_dan_Aset/dummy_test/raw/${opts.species}`);
    if (fs.existsSync(dummyPath)) {
      const files = fs.readdirSync(dummyPath).filter((f) => f.endsWith(".jpg") || f.endsWith(".png"));
      if (files.length > 0) imagePath = path.join(dummyPath, files[0]);
    }
  }

  if (!imagePath || !fs.existsSync(imagePath)) {
    throw new Error(`Gambar flora tidak ditemukan: ${imagePath || "(path kosong)"}`);
  }

  console.log(`1. Membaca gambar dari : ${imagePath}`);
  const imageName = path.basename(imagePath);

  // 1. Unggah gambar ke IPFS
  const imagePinRes = await pinFileToPinata(imagePath, imageName);
  const imageCid = imagePinRes.cid;
  const imageIpfsUri = `ipfs://${imageCid}`;
  console.log(`   -> CID Gambar: ${imageCid} (${imagePinRes.isMock ? "MOCK" : "PINATA LIVE"})`);

  // 2. Ambil data katalog resmi untuk grounding metadata
  const catalogData = loadCatalogSpecies(opts.species) || {};
  const cardName = opts.name || `Kartu Edukasi ${catalogData.nama_lokal || opts.species} #${opts.cardId}`;

  // 3. Bangun Metadata JSON resmi kartu KonservaBorneo
  const metadata = {
    name: cardName,
    description_smp: catalogData.ringkasan_smp || "Ringkasan edukasi SMP belum tersedia di katalog.",
    description_sma: catalogData.ringkasan_sma || "Ringkasan edukasi SMA belum tersedia di katalog.",
    image: imageIpfsUri,
    category: "Flora Kalimantan",
    species: opts.species,
    scientific_name: catalogData.nama_ilmiah || "BELUM_DIISI",
    iucn_status: catalogData.status_iucn || "BELUM_DIISI",
    source_license: {
      source: catalogData.sumber || "BELUM_DIISI",
      license: "Creative Commons / Edukasi Akademik",
      access_date: catalogData.tanggal_akses || "BELUM_DIISI",
    },
    metadata_version: 1,
    label_version: 1,
    ai_assistance: {
      cnn_model_version: "v1.0.0-mobilenetv2",
      llm_grounded_used: true,
      classification_label: opts.species,
    },
    disclaimer: "Bukan alat identifikasi spesies untuk keputusan berisiko. Bukan penentu tanaman aman dimakan atau berkhasiat obat.",
    created_at: new Date().toISOString(),
  };

  // 4. Unggah metadata JSON ke IPFS
  const metadataPinRes = await pinJSONToPinata(metadata, `metadata_card_${opts.cardId}.json`);
  const metadataCid = metadataPinRes.cid;
  const metadataIpfsUri = `ipfs://${metadataCid}`;
  console.log(`2. Metadata JSON disusun dan di-pin ke IPFS:`);
  console.log(`   -> CID Metadata: ${metadataCid} (${metadataPinRes.isMock ? "MOCK" : "PINATA LIVE"})`);

  // 5. Susun laporan output & dokumentasi strategi pinning
  const outputReport = {
    cardId: opts.cardId,
    species: opts.species,
    image: {
      filename: imageName,
      local_path: imagePath,
      cid: imageCid,
      ipfs_uri: imageIpfsUri,
      gateway_url: `https://gateway.pinata.cloud/ipfs/${imageCid}`,
      is_mock: imagePinRes.isMock,
    },
    metadata: {
      cid: metadataCid,
      token_uri: metadataIpfsUri,
      gateway_url: `https://gateway.pinata.cloud/ipfs/${metadataCid}`,
      is_mock: metadataPinRes.isMock,
      content: metadata,
    },
    pinning_strategy: {
      pinning_executor: "Backend & Script Kurator (Private Secret)",
      secret_isolation: "API Secret Pinata hanya disimpan di file .env backend/script, TIDAK PERNAH terekspos ke frontend atau smart contract.",
      disaster_recovery: "File gambar asli tersimpan secara terdistribusi di repositori lokal ('02_Data_dan_Aset/raw/'). Jika node publik IPFS mengalami garbage collection, kurator berwenang dapat melakukan re-pinning gambar identik ke jaringan IPFS, menghasilkan hash CID yang persis sama tanpa mengubah tokenURI di blockchain.",
      provenance_tracking: "Metadata memuat riwayat versi (metadata_version, label_version) dan status bantuan AI (cnn_model_version, llm_grounded_used).",
    },
    executed_at: new Date().toISOString(),
  };

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(outputReport, null, 2), "utf8");
  console.log(`3. Hasil pinning berhasil disimpan ke: ${OUTPUT_FILE}`);
  console.log("=".repeat(65));
  return outputReport;
}

if (require.main === module) {
  main().catch((err) => {
    console.error("❌ Terjadi kesalahan pada pin-card.js:", err.message);
    process.exit(1);
  });
}

module.exports = { main, pinFileToPinata, pinJSONToPinata };
