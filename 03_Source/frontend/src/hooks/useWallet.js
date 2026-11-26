/**
 * useWallet.js — Custom Hook untuk koneksi MetaMask (ethers v6)
 * Menangani: connect, disconnect, deteksi chainId, event listener
 */
import { useState, useEffect, useCallback } from "react";
import { BrowserProvider } from "ethers";

export function useWallet() {
  const [account, setAccount] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [error, setError] = useState(null);
  const [connecting, setConnecting] = useState(false);

  // Periksa apakah MetaMask tersedia di browser
  const hasMetaMask = typeof window !== "undefined" && !!window.ethereum;

  // Fungsi utama: hubungkan wallet MetaMask
  const connect = useCallback(async () => {
    if (!hasMetaMask) {
      setError("MetaMask belum terinstal. Silakan instal ekstensi MetaMask di browser.");
      return;
    }
    setConnecting(true);
    setError(null);
    try {
      const browserProvider = new BrowserProvider(window.ethereum);
      const accounts = await browserProvider.send("eth_requestAccounts", []);
      const network = await browserProvider.getNetwork();
      const walletSigner = await browserProvider.getSigner();

      setProvider(browserProvider);
      setSigner(walletSigner);
      setAccount(accounts[0]);
      setChainId(Number(network.chainId));
    } catch (err) {
      if (err.code === 4001) {
        setError("Koneksi ditolak oleh pengguna.");
      } else {
        setError(`Gagal terhubung ke MetaMask: ${err.message}`);
      }
    } finally {
      setConnecting(false);
    }
  }, [hasMetaMask]);

  // Fungsi disconnect (reset state)
  const disconnect = useCallback(() => {
    setAccount(null);
    setChainId(null);
    setProvider(null);
    setSigner(null);
    setError(null);
  }, []);

  // Listener: tangkap perubahan akun dan jaringan secara live
  useEffect(() => {
    if (!hasMetaMask) return;

    const handleAccountsChanged = (accounts) => {
      if (accounts.length === 0) {
        disconnect();
      } else {
        setAccount(accounts[0]);
      }
    };

    const handleChainChanged = (newChainId) => {
      setChainId(Number(newChainId));
      // Reload provider dan signer saat jaringan berubah
      window.location.reload();
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, [hasMetaMask, disconnect]);

  return {
    account,
    chainId,
    provider,
    signer,
    error,
    connecting,
    hasMetaMask,
    connect,
    disconnect,
  };
}
