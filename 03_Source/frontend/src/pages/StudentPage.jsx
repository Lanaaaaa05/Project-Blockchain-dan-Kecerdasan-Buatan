/**
 * StudentPage.jsx — Halaman Siswa
 *
 * Fitur:
 * 1. Upload foto flora → panggil /api/classify → tampilkan label + confidence
 * 2. Pilih jenjang (SMP/SMA) → panggil /api/narrative → tampilkan narasi edukasi
 * 3. Lihat koleksi kartu NFT dari wallet MetaMask yang terhubung
 */
import { useState } from "react";
import { classifyFlora, generateNarrative } from "../services/api";
import CardPreview from "../components/CardPreview";

function StudentPage({ account, contractHook }) {
  // State untuk upload & klasifikasi
  const [file, setFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [classifyResult, setClassifyResult] = useState(null);
  const [classifyLoading, setClassifyLoading] = useState(false);
  const [classifyError, setClassifyError] = useState(null);

  // State untuk narasi
  const [jenjang, setJenjang] = useState("SMP");
  const [narrative, setNarrative] = useState(null);
  const [narrativeLoading, setNarrativeLoading] = useState(false);

  // State untuk cek kartu on-chain
  const [checkCardId, setCheckCardId] = useState("");
  const [cardData, setCardData] = useState(null);
  const [cardBalance, setCardBalance] = useState(null);
  const [cardLoading, setCardLoading] = useState(false);
  const [cardError, setCardError] = useState(null);

  // Handler: pilih file gambar
  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      setFile(selected);
      setImagePreview(URL.createObjectURL(selected));
      setClassifyResult(null);
      setNarrative(null);
      setClassifyError(null);
    }
  };

  // Handler: kirim foto ke API /classify
  const handleClassify = async () => {
    if (!file) return;
    setClassifyLoading(true);
    setClassifyError(null);
    setClassifyResult(null);
    setNarrative(null);
    try {
      const result = await classifyFlora(file);
      setClassifyResult(result);

      // Otomatis minta narasi setelah klasifikasi berhasil
      setNarrativeLoading(true);
      try {
        const nar = await generateNarrative(result.label, jenjang);
        setNarrative(nar);
      } catch (narErr) {
        console.warn("Narasi tidak tersedia:", narErr.message);
      } finally {
        setNarrativeLoading(false);
      }
    } catch (err) {
      setClassifyError(err.message);
    } finally {
      setClassifyLoading(false);
    }
  };

  // Handler: ganti jenjang & refresh narasi
  const handleJenjangChange = async (newJenjang) => {
    setJenjang(newJenjang);
    if (classifyResult) {
      setNarrativeLoading(true);
      try {
        const nar = await generateNarrative(classifyResult.label, newJenjang);
        setNarrative(nar);
      } catch (err) {
        console.warn("Narasi gagal:", err.message);
      } finally {
        setNarrativeLoading(false);
      }
    }
  };

  // Handler: cek kartu on-chain
  const handleCheckCard = async () => {
    if (!checkCardId || !contractHook) return;
    setCardLoading(true);
    setCardError(null);
    setCardData(null);
    setCardBalance(null);
    try {
      const data = await contractHook.getCard(Number(checkCardId));
      if (!data) {
        setCardError(`Kartu dengan ID #${checkCardId} belum terdaftar di blockchain.`);
      } else {
        setCardData(data);
        if (account) {
          const bal = await contractHook.getBalance(account, Number(checkCardId));
          setCardBalance(bal);
        }
      }
    } catch (err) {
      setCardError(err.message);
    } finally {
      setCardLoading(false);
    }
  };

  return (
    <div className="page student-page">
      <div className="page-header">
        <h2>Eksplorasi Flora Kalimantan</h2>
        <p className="page-desc">Unggah foto tanaman untuk diidentifikasi oleh model AI dan pelajari narasi botani berjenjang.</p>
      </div>

      {/* === BAGIAN 1: Upload & Identifikasi AI === */}
      <section className="section">
        <div className="section-title">
          <span>📸</span> 1. Unggah Foto Spesies Flora
        </div>
        <p className="section-desc">
          Sistem mendukung 3 flora endemik Kalimantan: <strong>Kayu Ulin</strong>, <strong>Anggrek Hitam</strong>, dan <strong>Kantong Semar</strong>.
        </p>

        {/* Modern Upload Zone */}
        <label htmlFor="flora-upload" className={`upload-zone ${file ? "has-file" : ""}`}>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            id="flora-upload"
            style={{ display: "none" }}
          />
          <span className="upload-icon">{file ? "🌿" : "📷"}</span>
          <span className="upload-prompt">
            {file ? "Klik untuk mengganti foto pilihan" : "Pilih atau seret foto tanaman ke sini"}
          </span>
          <span className="upload-sub">Mendukung format JPG, PNG, atau WebP (Maks. 10MB)</span>
          {file && (
            <div className="file-pill">
              <span>📄 {file.name}</span>
            </div>
          )}
        </label>

        {/* Pilihan Jenjang Edukasi */}
        <div className="control-row">
          <span className="control-label">Target Jenjang Narasi:</span>
          <div className="segmented-group">
            <button
              type="button"
              className={`segmented-btn ${jenjang === "SMP" ? "active" : ""}`}
              onClick={() => handleJenjangChange("SMP")}
            >
              Tingkat SMP (Edukatif)
            </button>
            <button
              type="button"
              className={`segmented-btn ${jenjang === "SMA" ? "active" : ""}`}
              onClick={() => handleJenjangChange("SMA")}
            >
              Tingkat SMA (Botani Formal)
            </button>
          </div>
        </div>

        <button
          className="btn btn-primary btn-block"
          onClick={handleClassify}
          disabled={!file || classifyLoading}
        >
          {classifyLoading ? "⏳ Sedang Menganalisis Gambar (MobileNetV2)..." : "🔍 Mulai Identifikasi AI & Hasilkan Narasi"}
        </button>

        {classifyError && (
          <div className="alert-banner warning" style={{ marginTop: "1rem" }}>
            <span>⚠️</span>
            <span>{classifyError}</span>
          </div>
        )}
        {narrativeLoading && (
          <div className="alert-banner info" style={{ marginTop: "1rem" }}>
            <span>📖</span>
            <span>Menghasilkan narasi edukasi berbasis katalog fakta resmi...</span>
          </div>
        )}
      </section>

      {/* === BAGIAN 2: Hasil Klasifikasi & Narasi === */}
      {(classifyResult || narrative) && (
        <section className="section">
          <div className="section-title">
            <span>✨</span> 2. Hasil Identifikasi & Pembelajaran
          </div>
          <CardPreview
            imageUrl={imagePreview}
            classifyResult={classifyResult}
            narrative={narrative}
          />
        </section>
      )}

      {/* === BAGIAN 3: Cek Kartu On-Chain === */}
      <section className="section">
        <div className="section-title">
          <span>⛓️</span> 3. Verifikasi Kartu Edukasi di Blockchain
        </div>
        <p className="section-desc">
          Periksa keaslian metadata kartu edukasi dan jumlah kepemilikan token NFT di dompet MetaMask Anda.
        </p>

        {!account ? (
          <div className="alert-banner info">
            <span>🦊</span>
            <span>Silakan hubungkan dompet MetaMask pada bar navigasi atas untuk memeriksa saldo dan status on-chain.</span>
          </div>
        ) : !contractHook?.contractAddress ? (
          <div className="alert-banner warning">
            <span>⚠️</span>
            <span>Jaringan belum didukung. Gunakan <strong>Hardhat Localhost (31337)</strong> atau <strong>Sepolia Testnet (11155111)</strong>.</span>
          </div>
        ) : (
          <div>
            <div className="input-group" style={{ marginBottom: "1rem" }}>
              <input
                type="number"
                className="form-input"
                placeholder="Masukkan ID Kartu (contoh: 101)"
                value={checkCardId}
                onChange={(e) => setCheckCardId(e.target.value)}
                min="1"
              />
              <button
                className="btn btn-secondary"
                onClick={handleCheckCard}
                disabled={!checkCardId || cardLoading}
              >
                {cardLoading ? "⏳ Memeriksa..." : "Periksa di Blockchain"}
              </button>
            </div>

            {cardError && (
              <div className="alert-banner warning">
                <span>⚠️</span>
                <span>{cardError}</span>
              </div>
            )}

            {cardData && (
              <CardPreview cardData={cardData} balance={cardBalance} />
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export default StudentPage;
