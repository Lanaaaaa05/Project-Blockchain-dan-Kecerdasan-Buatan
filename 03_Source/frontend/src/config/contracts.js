/**
 * Konfigurasi alamat kontrak per chainId.
 * Frontend memilih alamat berdasarkan chainId aktif di MetaMask.
 * JANGAN gunakan alamat jaringan lain — cegah transaksi ke kontrak salah.
 */
const CONTRACT_ADDRESSES = {
  // Hardhat localhost (chainId 31337)
  31337: {
    KonservaCard: "0x5FbDB2315678afecb367f032d93F642f64180aa3", // Alamat deploy lokal
  },
  // Sepolia testnet (chainId 11155111)
  11155111: {
    KonservaCard: "0xFa65FD2cFf89bf08A011712b80C362d2f1Da9bc0", // Alamat deploy Sepolia
  },
};

/**
 * Mendapatkan alamat kontrak berdasarkan chainId.
 * @param {number} chainId - Chain ID dari MetaMask.
 * @returns {object|null} Objek alamat kontrak, atau null jika jaringan tidak didukung.
 */
export function getContracts(chainId) {
  return CONTRACT_ADDRESSES[chainId] || null;
}

export default CONTRACT_ADDRESSES;
