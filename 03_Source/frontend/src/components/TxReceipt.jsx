/**
 * TxReceipt.jsx — Komponen ringkasan receipt transaksi blockchain
 * Menampilkan: hash, gas, block, status dengan style receipt modern
 */

function TxReceipt({ title, receipt, error }) {
  if (error) {
    return (
      <div className="tx-card error">
        <div className="tx-header">
          <span>❌</span> {title || "Transaksi Ditolak"}
        </div>
        <p style={{ fontSize: "0.86rem", lineHeight: 1.5 }}>{error}</p>
      </div>
    );
  }

  if (!receipt) return null;

  const txHash = receipt.tx?.hash || receipt.receipt?.hash || receipt.txHash || "";
  const shortHash = txHash ? `${txHash.slice(0, 12)}...${txHash.slice(-8)}` : "-";

  return (
    <div className="tx-card success">
      <div className="tx-header">
        <span>✅</span> {title || "Transaksi Terkonfirmasi On-Chain"}
      </div>
      <table className="data-table">
        <tbody>
          <tr>
            <td>Tx Hash</td>
            <td>
              <span className="uri-code" title={txHash}>{shortHash}</span>
            </td>
          </tr>
          <tr>
            <td>Gas Terpakai</td>
            <td><strong>{receipt.gasUsed || "-"} Gas</strong></td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export default TxReceipt;
