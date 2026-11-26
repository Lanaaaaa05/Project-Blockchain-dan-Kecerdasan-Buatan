/**
 * CardPreview.jsx — Komponen preview kartu edukasi flora
 * Menampilkan: gambar, hasil klasifikasi AI (visual meter), narasi LLM, dan status blockchain
 */

function CardPreview({ imageUrl, classifyResult, narrative, cardData, balance }) {
  return (
    <div className="card-preview">
      <div className={imageUrl ? "preview-split" : "preview-grid"}>
        {/* Gambar Flora */}
        {imageUrl && (
          <div className="card-media-wrapper">
            <img src={imageUrl} alt="Pratinjau Flora" />
          </div>
        )}

        <div className="preview-content" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {/* Hasil Klasifikasi AI */}
          {classifyResult && (
            <div className="result-card">
              <div className="result-card-header">
                <span className="result-card-title">
                  🔬 Prediksi Deep Learning (CNN)
                </span>
                {classifyResult.is_uncertain ? (
                  <span className="badge badge-warning">
                    ⚠️ Tidak Yakin
                  </span>
                ) : (
                  <span className="badge badge-success">
                    ✓ Teridentifikasi
                  </span>
                )}
              </div>

              <div style={{ display: "flex", alignItems: "baseline", gap: "0.5rem", marginBottom: "0.5rem" }}>
                <span style={{ fontSize: "1.25rem", fontWeight: "800", color: "var(--slate-900)" }}>
                  {classifyResult.label}
                </span>
                <span style={{ fontSize: "0.9rem", color: "var(--slate-500)", fontWeight: "600" }}>
                  ({(classifyResult.confidence * 100).toFixed(1)}% Keyakinan)
                </span>
              </div>

              {/* Visual Probability Distribution */}
              {classifyResult.top3 && (
                <div className="prob-list">
                  {classifyResult.top3.map((item, i) => (
                    <div key={i} className="prob-row">
                      <div className="prob-info">
                        <span style={{ textTransform: "capitalize" }}>{item.label.replace("_", " ")}</span>
                        <span>{(item.confidence * 100).toFixed(1)}%</span>
                      </div>
                      <div className="prob-track">
                        <div
                          className={`prob-fill ${i === 0 && !classifyResult.is_uncertain ? "primary" : "secondary"}`}
                          style={{ width: `${Math.min(100, Math.max(2, item.confidence * 100))}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="meta-row">
                Arsitektur: <strong>{classifyResult.model_version}</strong> • Waktu Inferensi: <strong>{classifyResult.inference_ms} ms</strong>
              </div>
            </div>
          )}

          {/* Narasi Edukasi Berbasis Katalog */}
          {narrative && (
            <div className="result-card">
              <div className="result-card-header">
                <span className="result-card-title">
                  📖 Narasi Edukasi Botani (Grounded LLM)
                </span>
                <span className="badge badge-neutral">Katalog Resmi</span>
              </div>

              <div className="narrative-box">
                <p className="narrative-text">{narrative.narrative}</p>
                {narrative.sources && narrative.sources.length > 0 && (
                  <div style={{ marginTop: "0.75rem" }}>
                    <span style={{ fontSize: "0.75rem", color: "var(--slate-400)", fontWeight: "600", marginRight: "0.4rem" }}>
                      Rujukan:
                    </span>
                    {narrative.sources.map((src, idx) => (
                      <span key={idx} className="source-tag">{src}</span>
                    ))}
                  </div>
                )}
              </div>

              {narrative.disclaimer && (
                <div style={{ fontSize: "0.76rem", color: "var(--slate-400)", fontStyle: "italic", marginTop: "0.6rem" }}>
                  ⚠️ {narrative.disclaimer}
                </div>
              )}
            </div>
          )}

          {/* Data On-Chain Smart Contract */}
          {cardData && (
            <div className="result-card">
              <div className="result-card-header">
                <span className="result-card-title">
                  ⛓️ Status Aset Blockchain (ERC-1155)
                </span>
                <span className={`badge ${cardData.isApproved ? "badge-success" : "badge-warning"}`}>
                  {cardData.isApproved ? "✓ Approved On-Chain" : "⏳ Menunggu Kurasi"}
                </span>
              </div>

              <table className="data-table">
                <tbody>
                  <tr>
                    <td>Kuota Pencetakan</td>
                    <td>{cardData.totalIssued} / {cardData.maxSupply} Kartu Diterbitkan</td>
                  </tr>
                  <tr>
                    <td>Versi Edisi</td>
                    <td>Versi {cardData.version} {cardData.previousCardId !== "0" && `(Revisi dari #${cardData.previousCardId})`}</td>
                  </tr>
                  <tr>
                    <td>Token URI (IPFS)</td>
                    <td><span className="uri-code">{cardData.tokenURI}</span></td>
                  </tr>
                  {balance !== undefined && balance !== null && (
                    <tr>
                      <td>Koleksi di Dompet</td>
                      <td><span style={{ color: "var(--emerald-700)", fontWeight: "800" }}>{balance} Kartu</span></td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default CardPreview;
