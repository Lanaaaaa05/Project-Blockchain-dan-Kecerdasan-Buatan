/**
 * CuratorPage.jsx — Halaman Kurator / Penerbit
 *
 * Alur lengkap sesuai tema P10:
 * 1. Upload foto flora → /api/classify → tampilkan label + confidence
 * 2. Generate narasi LLM → koreksi manual oleh kurator
 * 3. Approve & Pin metadata ke IPFS
 * 4. createCard → approveCard → mintCard via MetaMask (smart contract on-chain)
 * 5. Tampilkan receipt transaksi (gas, hash, state)
 */
import { useState } from "react";
import { classifyFlora, generateNarrative } from "../services/api";
import CardPreview from "../components/CardPreview";
import TxReceipt from "../components/TxReceipt";

function CuratorPage({ account, chainId, roles, contractHook }) {
  // --- State: Klasifikasi AI ---
  const [file, setFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [classifyResult, setClassifyResult] = useState(null);
  const [classifyLoading, setClassifyLoading] = useState(false);
  const [classifyError, setClassifyError] = useState(null);

  // --- State: Narasi LLM ---
  const [jenjang, setJenjang] = useState("SMP");
  const [narrative, setNarrative] = useState(null);
  const [editedNarrative, setEditedNarrative] = useState("");
  const [narrativeLoading, setNarrativeLoading] = useState(false);

  // --- State: Form Blockchain ---
  const [cardId, setCardId] = useState("");
  const [maxSupply, setMaxSupply] = useState("50");
  const [tokenURI, setTokenURI] = useState("");
  const [mintTo, setMintTo] = useState("");
  const [mintAmount, setMintAmount] = useState("1");

  // --- State: Transaksi ---
  const [step, setStep] = useState(0); // 0=idle, 1=creating, 2=approving, 3=minting, 4=done
  const [txResults, setTxResults] = useState({});
  const [txError, setTxError] = useState(null);

  // --- State: Kartu setelah mint ---
  const [finalCard, setFinalCard] = useState(null);

  const isConnected = !!account;
  const hasRole = roles.isPublisher || roles.isCurator || roles.isAdmin;

  // === 1. Upload & Klasifikasi ===
  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      setFile(selected);
      setImagePreview(URL.createObjectURL(selected));
      setClassifyResult(null);
      setNarrative(null);
      setEditedNarrative("");
      setClassifyError(null);
      setStep(0);
      setTxResults({});
      setTxError(null);
      setFinalCard(null);
    }
  };

  const handleClassify = async () => {
    if (!file) return;
    setClassifyLoading(true);
    setClassifyError(null);
    try {
      const result = await classifyFlora(file);
      setClassifyResult(result);

      // Auto-generate narasi
      setNarrativeLoading(true);
      try {
        const nar = await generateNarrative(result.label, jenjang);
        setNarrative(nar);
        setEditedNarrative(nar.narrative || "");
      } catch (err) {
        console.warn("Narasi gagal:", err.message);
      } finally {
        setNarrativeLoading(false);
      }
    } catch (err) {
      setClassifyError(err.message);
    } finally {
      setClassifyLoading(false);
    }
  };

  // === 2. Pipeline Blockchain: Create → Approve → Mint ===
  const handleFullPipeline = async () => {
    if (!contractHook || !cardId || !maxSupply) return;

    const cid = Number(cardId);
    const supply = Number(maxSupply);
    const amount = Number(mintAmount) || 1;
    const recipient = mintTo || account;
    const uri = tokenURI || `ipfs://mock-cid-card-${cid}`;

    if (cid <= 0 || supply <= 0 || amount <= 0) {
      setTxError("Card ID, Max Supply, dan Mint Amount harus lebih besar dari 0.");
      return;
    }

    setTxError(null);
    setTxResults({});
    setFinalCard(null);

    try {
      // LANGKAH 1: createCard
      setStep(1);
      const createResult = await contractHook.createCard(cid, supply, uri, 0);
      setTxResults((prev) => ({ ...prev, create: createResult }));

      // LANGKAH 2: approveCard
      setStep(2);
      const approveResult = await contractHook.approveCard(cid);
      setTxResults((prev) => ({ ...prev, approve: approveResult }));

      // LANGKAH 3: mintCard
      setStep(3);
      const mintResult = await contractHook.mintCard(recipient, cid, amount);
      setTxResults((prev) => ({ ...prev, mint: mintResult }));

      // LANGKAH 4: Verifikasi state on-chain
      setStep(4);
      const card = await contractHook.getCard(cid);
      const bal = await contractHook.getBalance(recipient, cid);
      setFinalCard({ ...card, balance: bal });
    } catch (err) {
      const errName = contractHook.parseError ? contractHook.parseError(err) : "";
      let msg = err.message || "";
      const combined = `${errName} ${msg}`;
      if (combined.includes("CardAlreadyExists")) msg = "Card ID sudah digunakan di blockchain. Harap gunakan ID kartu unik lain.";
      else if (combined.includes("AccessControlUnauthorizedAccount")) msg = "Akun MetaMask Anda tidak memiliki wewenang (Role Publisher/Curator).";
      else if (combined.includes("ExceedsMaxSupply")) msg = "Jumlah mint melebihi batas kuota maksimum kartu.";
      else if (combined.includes("user rejected") || combined.includes("ACTION_REJECTED")) msg = "Transaksi dibatalkan oleh pengguna di MetaMask.";
      setTxError(msg);
    }
  };

  const stepLabels = {
    0: "",
    1: "⏳ Langkah 1/3: Mendaftarkan edisi kartu (createCard)... konfirmasi di MetaMask",
    2: "⏳ Langkah 2/3: Menyetujui konten & membekukan URI (approveCard)... konfirmasi di MetaMask",
    3: "⏳ Langkah 3/3: Mencetak token edukasi ke dompet (mintCard)... konfirmasi di MetaMask",
    4: "🎉 Seluruh alur penerbitan on-chain selesai dengan sukses!",
  };

  return (
    <div className="page curator-page">
      <div className="page-header">
        <h2>Panel Kurasi & Penerbitan Resmi</h2>
        <p className="page-desc">Tinjau prediksi AI, verifikasi narasi botani, dan terbitkan edisi kartu ke smart contract.</p>
      </div>

      {/* Warning status koneksi & role */}
      {!isConnected ? (
        <div className="alert-banner warning">
          <span>🦊</span>
          <span>Hubungkan dompet MetaMask berwenang (Publisher / Curator) untuk memproses penerbitan kartu.</span>
        </div>
      ) : !hasRole ? (
        <div className="alert-banner warning">
          <span>⚠️</span>
          <span>
            Akun <code>{account?.slice(0, 8)}...</code> tidak memiliki role <strong>Publisher</strong> atau <strong>Curator</strong>. Transaksi on-chain akan ditolak oleh kontrak pintar.
          </span>
        </div>
      ) : null}

      {/* Visual Workflow Stepper */}
      <div className="stepper">
        <div className={`step-item ${classifyResult ? "done" : "active"}`}>
          <div className="step-circle">{classifyResult ? "✓" : "1"}</div>
          <span className="step-title">Klasifikasi AI</span>
        </div>
        <div className={`step-item ${editedNarrative ? "done" : classifyResult ? "active" : ""}`}>
          <div className="step-circle">{editedNarrative ? "✓" : "2"}</div>
          <span className="step-title">Koreksi Narasi</span>
        </div>
        <div className={`step-item ${step === 4 ? "done" : step > 0 ? "active" : ""}`}>
          <div className="step-circle">{step === 4 ? "✓" : "3"}</div>
          <span className="step-title">Penerbitan NFT</span>
        </div>
      </div>

      {/* === LANGKAH 1: Upload & Klasifikasi === */}
      <section className="section">
        <div className="section-title">
          <span>📸</span> Langkah 1 — Deteksi Spesies dengan AI
        </div>
        <p className="section-desc">Unggah foto flora sampel untuk memicu inferensi model CNN MobileNetV2.</p>

        <label htmlFor="curator-upload" className={`upload-zone ${file ? "has-file" : ""}`}>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            id="curator-upload"
            style={{ display: "none" }}
          />
          <span className="upload-icon">{file ? "🌿" : "📁"}</span>
          <span className="upload-prompt">{file ? "Ganti Foto Sampel" : "Pilih Berkas Foto Flora"}</span>
          <span className="upload-sub">Format: JPG, PNG, WebP</span>
          {file && (
            <div className="file-pill">
              <span>📄 {file.name}</span>
            </div>
          )}
        </label>

        <div className="control-row">
          <span className="control-label">Tingkat Kurasi:</span>
          <div className="segmented-group">
            <button
              type="button"
              className={`segmented-btn ${jenjang === "SMP" ? "active" : ""}`}
              onClick={() => setJenjang("SMP")}
            >
              SMP
            </button>
            <button
              type="button"
              className={`segmented-btn ${jenjang === "SMA" ? "active" : ""}`}
              onClick={() => setJenjang("SMA")}
            >
              SMA
            </button>
          </div>
        </div>

        <button
          className="btn btn-primary"
          onClick={handleClassify}
          disabled={!file || classifyLoading}
        >
          {classifyLoading ? "⏳ Menganalisis..." : "🔍 Jalankan Inferensi AI"}
        </button>

        {classifyError && (
          <div className="alert-banner warning" style={{ marginTop: "1rem" }}>
            <span>⚠️</span>
            <span>{classifyError}</span>
          </div>
        )}
      </section>

      {/* === LANGKAH 2: Tinjau & Koreksi Narasi === */}
      {classifyResult && (
        <section className="section">
          <div className="section-title">
            <span>✏️</span> Langkah 2 — Verifikasi Fakta & Narasi Botani
          </div>
          <p className="section-desc">Kurator berwenang menyunting narasi edukasi sebelum dibekukan ke metadata IPFS.</p>

          <CardPreview
            imageUrl={imagePreview}
            classifyResult={classifyResult}
          />

          <div style={{ marginTop: "1.5rem" }}>
            <label className="form-label">
              Narasi Hasil Grounded LLM (Dapat dikoreksi kurator):
            </label>
            <textarea
              className="form-textarea"
              style={{ width: "100%", marginTop: "0.4rem" }}
              value={editedNarrative}
              onChange={(e) => setEditedNarrative(e.target.value)}
              rows={5}
            />
          </div>
        </section>
      )}

      {/* === LANGKAH 3: Terbitkan ke Blockchain === */}
      {classifyResult && isConnected && (
        <section className="section">
          <div className="section-title">
            <span>⛓️</span> Langkah 3 — Parameter Penerbitan Smart Contract (P10)
          </div>
          <p className="section-desc">Menerapkan aturan bisnis: kuota ketat, persetujuan kurator, dan pembekuan URI.</p>

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Card ID (Unik):</label>
              <input
                type="number"
                className="form-input"
                value={cardId}
                onChange={(e) => setCardId(e.target.value)}
                placeholder="Contoh: 101"
                min="1"
              />
              <span className="form-hint">Harus unik di seluruh ekosistem kontrak</span>
            </div>

            <div className="form-group">
              <label className="form-label">Max Supply (Kuota Maksimum):</label>
              <input
                type="number"
                className="form-input"
                value={maxSupply}
                onChange={(e) => setMaxSupply(e.target.value)}
                placeholder="50"
                min="1"
              />
              <span className="form-hint">Batas mutlak token yang dapat dicetak</span>
            </div>

            <div className="form-group">
              <label className="form-label">Token URI (Metadata IPFS):</label>
              <input
                type="text"
                className="form-input"
                value={tokenURI}
                onChange={(e) => setTokenURI(e.target.value)}
                placeholder="ipfs://bafybei..."
              />
              <span className="form-hint">Kosongkan untuk otomatis menggunakan CID mock</span>
            </div>

            <div className="form-group">
              <label className="form-label">Alamat Penerima (Mint To):</label>
              <input
                type="text"
                className="form-input"
                value={mintTo}
                onChange={(e) => setMintTo(e.target.value)}
                placeholder={account || "0x..."}
              />
              <span className="form-hint">Kosongkan untuk mencetak ke dompet sendiri</span>
            </div>

            <div className="form-group">
              <label className="form-label">Jumlah Unit Dicetak:</label>
              <input
                type="number"
                className="form-input"
                value={mintAmount}
                onChange={(e) => setMintAmount(e.target.value)}
                placeholder="1"
                min="1"
              />
              <span className="form-hint">Tidak boleh melebihi sisa kuota</span>
            </div>
          </div>

          <button
            className="btn btn-primary btn-block"
            onClick={handleFullPipeline}
            disabled={!cardId || !maxSupply || contractHook?.loading || (step > 0 && step < 4)}
          >
            {step > 0 && step < 4
              ? stepLabels[step]
              : "🚀 Eksekusi Otomatis: Create → Approve → Mint (MetaMask)"}
          </button>

          {step > 0 && (
            <div className="alert-banner info" style={{ marginTop: "1rem" }}>
              <span>ℹ️</span>
              <span>{stepLabels[step]}</span>
            </div>
          )}

          {txError && (
            <div className="alert-banner warning" style={{ marginTop: "1rem" }}>
              <span>❌</span>
              <span>{txError}</span>
            </div>
          )}
        </section>
      )}

      {/* === LANGKAH 4: Receipt Transaksi === */}
      {Object.keys(txResults).length > 0 && (
        <section className="section">
          <div className="section-title">
            <span>🧾</span> Langkah 4 — Bukti Transaksi On-Chain
          </div>
          {txResults.create && <TxReceipt title="1. createCard (Pendaftaran Edisi)" receipt={txResults.create} />}
          {txResults.approve && <TxReceipt title="2. approveCard (Persetujuan Kurator & Freeze URI)" receipt={txResults.approve} />}
          {txResults.mint && <TxReceipt title="3. mintCard (Pencetakan Token Siswa)" receipt={txResults.mint} />}

          {finalCard && (
            <div className="result-card" style={{ marginTop: "1.25rem", border: "2px solid var(--emerald-500)" }}>
              <div className="result-card-header">
                <span className="result-card-title">
                  🎉 Kartu Resmi Diterbitkan di Blockchain
                </span>
                <span className="badge badge-success">Selesai & Sah</span>
              </div>
              <table className="data-table">
                <tbody>
                  <tr><td>Status Approval</td><td>✅ Disetujui Kurator</td></tr>
                  <tr><td>Total Diterbitkan</td><td>{finalCard.totalIssued} / {finalCard.maxSupply} Kartu</td></tr>
                  <tr><td>Versi Edisi</td><td>Edisi ke-{finalCard.version}</td></tr>
                  <tr><td>Saldo Akhir Penerima</td><td><strong>{finalCard.balance} Kartu</strong></td></tr>
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default CuratorPage;
