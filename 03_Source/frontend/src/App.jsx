import { useState } from "react";
import StudentPage from "./pages/StudentPage";
import CuratorPage from "./pages/CuratorPage";
import WalletBar from "./components/WalletBar";
import { useWallet } from "./hooks/useWallet";
import { useContract } from "./hooks/useContract";

/**
 * App.jsx — Komponen utama KonservaBorneo DApp
 * Mengelola: navigasi halaman, koneksi wallet, instance kontrak
 */
function App() {
  const [page, setPage] = useState("student");

  // Hook koneksi wallet MetaMask
  const wallet = useWallet();

  // Hook interaksi smart contract (otomatis mengikuti wallet)
  const contractHook = useContract(wallet.signer, wallet.chainId);

  return (
    <div className="app">
      <header>
        <div className="brand-badge">
          <span></span> Konservasi Flora Kalimantan • AI & Blockchain
        </div>
        <h1>KonservaBorneo</h1>
        <p>Kartu Edukasi Digital Flora Langka Berbasis Deep Learning & Smart Contract</p>

        {/* Bar koneksi wallet */}
        <WalletBar
          account={wallet.account}
          chainId={wallet.chainId}
          roles={contractHook.roles}
          connecting={wallet.connecting}
          error={wallet.error}
          hasMetaMask={wallet.hasMetaMask}
          onConnect={wallet.connect}
          onDisconnect={wallet.disconnect}
        />

        {/* Navigasi segmented switcher */}
        <nav>
          <button
            onClick={() => setPage("student")}
            className={page === "student" ? "active" : ""}
          >
            🎓 Halaman Siswa
          </button>
          <button
            onClick={() => setPage("curator")}
            className={page === "curator" ? "active" : ""}
          >
            🔬 Halaman Kurator
          </button>
        </nav>
      </header>

      <main>
        {page === "student" ? (
          <StudentPage
            account={wallet.account}
            contractHook={contractHook}
          />
        ) : (
          <CuratorPage
            account={wallet.account}
            chainId={wallet.chainId}
            roles={contractHook.roles}
            contractHook={contractHook}
          />
        )}
      </main>

      <footer>
        <div className="disclaimer-card">
          ⚠️ <strong>Disclaimer Edukasi:</strong> Bukan alat identifikasi spesies untuk keputusan berisiko tinggi. Bukan penentu tanaman aman dimakan atau berkhasiat obat. Prediksi AI dan transaksi blockchain tidak membuktikan kebenaran seluruh metadata.
        </div>
        {contractHook.contractAddress && (
          <div className="contract-chip">
            <span>Kontrak Pintar Aktif:</span>
            <code>{contractHook.contractAddress}</code>
          </div>
        )}
      </footer>
    </div>
  );
}

export default App;
