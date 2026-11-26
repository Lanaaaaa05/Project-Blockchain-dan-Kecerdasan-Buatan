/**
 * WalletBar.jsx — Komponen bar koneksi wallet MetaMask
 * Menampilkan: tombol connect, alamat akun, jaringan aktif, role pengguna
 */

const NETWORK_NAMES = {
  1: "Ethereum Mainnet",
  31337: "Hardhat Localhost",
  11155111: "Sepolia Testnet",
};

function WalletBar({ account, chainId, roles, connecting, error, hasMetaMask, onConnect, onDisconnect }) {
  const shortAddr = account ? `${account.slice(0, 6)}...${account.slice(-4)}` : "";
  const networkName = NETWORK_NAMES[chainId] || (chainId ? `Chain ID: ${chainId}` : "Jaringan Tidak Dikenal");

  const activeRoles = [];
  if (roles.isAdmin) activeRoles.push("Admin");
  if (roles.isPublisher) activeRoles.push("Publisher");
  if (roles.isCurator) activeRoles.push("Curator");

  return (
    <div className="wallet-bar">
      {!account ? (
        <div className="wallet-connect">
          <button
            onClick={onConnect}
            disabled={connecting || !hasMetaMask}
            className="btn btn-connect"
          >
            {connecting ? "Menghubungkan..." : "🦊 Hubungkan MetaMask"}
          </button>
          {!hasMetaMask && (
            <span className="wallet-hint">Ekstensi MetaMask belum terdeteksi</span>
          )}
        </div>
      ) : (
        <div className="wallet-info">
          <span className="wallet-address" title={account}>
            🦊 {shortAddr}
          </span>
          <span className="wallet-network">
            {networkName}
          </span>
          {activeRoles.length > 0 && (
            <span className="wallet-roles">
              {activeRoles.join(" • ")}
            </span>
          )}
          <button onClick={onDisconnect} className="btn-disconnect" title="Putuskan koneksi">
            Disconnect
          </button>
        </div>
      )}
      {error && <div className="wallet-error">⚠️ {error}</div>}
    </div>
  );
}

export default WalletBar;
