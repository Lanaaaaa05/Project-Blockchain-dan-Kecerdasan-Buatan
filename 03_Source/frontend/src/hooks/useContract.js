/**
 * useContract.js — Custom Hook untuk interaksi dengan smart contract KonservaCard
 * Membutuhkan signer dari useWallet dan alamat kontrak dari config/contracts.js
 */
import { useState, useEffect, useMemo } from "react";
import { Contract } from "ethers";
import { getContracts } from "../config/contracts";

// ABI minimal — hanya fungsi yang dipakai frontend
// (ABI lengkap ada di deployments/*.json, tapi ini cukup untuk interaksi DApp)
const KONSERVA_ABI = [
  // Role constants
  "function PUBLISHER_ROLE() view returns (bytes32)",
  "function CURATOR_ROLE() view returns (bytes32)",
  "function DEFAULT_ADMIN_ROLE() view returns (bytes32)",

  // Role checks
  "function hasRole(bytes32 role, address account) view returns (bool)",

  // Card management
  "function createCard(uint256 cardId, uint256 maxSupply, string uri_, uint256 previousCardId)",
  "function approveCard(uint256 cardId)",
  "function mintCard(address to, uint256 cardId, uint256 amount)",
  "function updateCardURI(uint256 cardId, string newURI)",

  // Read functions
  "function getCard(uint256 cardId) view returns (tuple(uint256 maxSupply, uint256 totalIssued, string tokenURI, uint256 version, uint256 previousCardId, bool isApproved, bool exists))",
  "function uri(uint256 cardId) view returns (string)",
  "function balanceOf(address account, uint256 id) view returns (uint256)",

  // Events
  "event CardCreated(uint256 indexed cardId, uint256 maxSupply, string tokenURI, uint256 version, uint256 previousCardId, address indexed publisher)",
  "event CardApproved(uint256 indexed cardId, address indexed curator)",
  "event CardMinted(address indexed to, uint256 indexed cardId, uint256 amount, uint256 totalIssued, address indexed publisher)",

  // Custom Errors (untuk decoding revert yang ramah di frontend)
  "error CardAlreadyExists(uint256 cardId)",
  "error CardNotFound(uint256 cardId)",
  "error InvalidMaxSupply()",
  "error InvalidPreviousCard(uint256 previousCardId)",
  "error CardNotApproved(uint256 cardId)",
  "error CardAlreadyApproved(uint256 cardId)",
  "error InvalidRecipient()",
  "error InvalidAmount()",
  "error ExceedsMaxSupply(uint256 requested, uint256 available)",
  "error URIBoundAfterApproval(uint256 cardId)",
  "error AccessControlUnauthorizedAccount(address account, bytes32 neededRole)",
];

export function useContract(signer, chainId) {
  const [contract, setContract] = useState(null);
  const [roles, setRoles] = useState({ isAdmin: false, isPublisher: false, isCurator: false });
  const [loading, setLoading] = useState(false);

  // Dapatkan alamat kontrak berdasarkan chainId aktif di MetaMask
  const contractAddress = useMemo(() => {
    const contracts = getContracts(chainId);
    return contracts?.KonservaCard || null;
  }, [chainId]);

  // Inisialisasi instance kontrak saat signer atau alamat berubah
  useEffect(() => {
    if (!signer || !contractAddress) {
      setContract(null);
      setRoles({ isAdmin: false, isPublisher: false, isCurator: false });
      return;
    }

    const instance = new Contract(contractAddress, KONSERVA_ABI, signer);
    setContract(instance);

    // Periksa role akun yang terhubung
    (async () => {
      try {
        const address = await signer.getAddress();
        const [adminRole, pubRole, curRole] = await Promise.all([
          instance.DEFAULT_ADMIN_ROLE(),
          instance.PUBLISHER_ROLE(),
          instance.CURATOR_ROLE(),
        ]);
        const [isAdmin, isPublisher, isCurator] = await Promise.all([
          instance.hasRole(adminRole, address),
          instance.hasRole(pubRole, address),
          instance.hasRole(curRole, address),
        ]);
        setRoles({ isAdmin, isPublisher, isCurator });
      } catch (err) {
        console.warn("Gagal cek role:", err.message);
        setRoles({ isAdmin: false, isPublisher: false, isCurator: false });
      }
    })();
  }, [signer, contractAddress]);

  // Fungsi wrapper: createCard
  async function createCard(cardId, maxSupply, tokenURI, previousCardId = 0) {
    if (!contract) throw new Error("Kontrak belum terhubung");
    setLoading(true);
    try {
      const tx = await contract.createCard(cardId, maxSupply, tokenURI, previousCardId);
      const receipt = await tx.wait();
      return { tx, receipt, gasUsed: receipt.gasUsed.toString() };
    } finally {
      setLoading(false);
    }
  }

  // Fungsi wrapper: approveCard
  async function approveCard(cardId) {
    if (!contract) throw new Error("Kontrak belum terhubung");
    setLoading(true);
    try {
      const tx = await contract.approveCard(cardId);
      const receipt = await tx.wait();
      return { tx, receipt, gasUsed: receipt.gasUsed.toString() };
    } finally {
      setLoading(false);
    }
  }

  // Fungsi wrapper: mintCard
  async function mintCard(to, cardId, amount) {
    if (!contract) throw new Error("Kontrak belum terhubung");
    setLoading(true);
    try {
      const tx = await contract.mintCard(to, cardId, amount);
      const receipt = await tx.wait();
      return { tx, receipt, gasUsed: receipt.gasUsed.toString() };
    } finally {
      setLoading(false);
    }
  }

  // Fungsi wrapper: getCard (read-only)
  async function getCard(cardId) {
    if (!contract) throw new Error("Kontrak belum terhubung");
    try {
      const card = await contract.getCard(cardId);
      return {
        maxSupply: card.maxSupply.toString(),
        totalIssued: card.totalIssued.toString(),
        tokenURI: card.tokenURI,
        version: card.version.toString(),
        previousCardId: card.previousCardId.toString(),
        isApproved: card.isApproved,
        exists: card.exists,
      };
    } catch (err) {
      // CardNotFound revert
      return null;
    }
  }

  // Fungsi wrapper: balanceOf (read-only)
  async function getBalance(account, cardId) {
    if (!contract) throw new Error("Kontrak belum terhubung");
    const bal = await contract.balanceOf(account, cardId);
    return bal.toString();
  }

  // Decode custom error ABI dari data revert (ethers v6)
  function parseError(err) {
    if (contract && err?.data) {
      try {
        const decoded = contract.interface.parseError(err.data);
        if (decoded?.name) return decoded.name;
      } catch {
        // Abaikan jika data bukan custom error kontrak ini
      }
    }
    return err?.revert?.name || "";
  }

  return {
    contract,
    contractAddress,
    roles,
    loading,
    createCard,
    approveCard,
    mintCard,
    getCard,
    getBalance,
    parseError,
  };
}
