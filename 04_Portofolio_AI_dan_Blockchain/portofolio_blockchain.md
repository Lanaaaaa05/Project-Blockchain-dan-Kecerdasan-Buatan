# Portofolio Teknis Teknologi Blockchain — KonservaBorneo

> **Modul**: Smart Contract ERC-1155, AccessControl, IPFS & DApp Integration  
> **Tema Proyek**: P10 — DApp Kartu Edukasi Flora Kalimantan  
> **Standar Token**: Multi-Token ERC-1155 (OpenZeppelin Contracts v5.6.1)

---

## 1. Arsitektur Smart Contract & Logika Bisnis (KonservaCard.sol)

Kontrak pintar [`KonservaCard.sol`](../03_Source/contracts/contracts/KonservaCard.sol) menggabungkan fleksibilitas token multi-edisi ERC-1155 dengan sistem kontrol akses berbasis peran (*Role-Based Access Control* / RBAC):

### 1.1 Struktur Role (AccessControl)
- `DEFAULT_ADMIN_ROLE`: Mengelola pemberian (*grant*) dan pencabutan (*revoke*) hak akses.
- `PUBLISHER_ROLE`: Berwenang mendaftarkan edisi kartu baru (`createCard`), menentukan kuota maksimal (`maxSupply`), dan mencetak token (`mintCard`).
- `CURATOR_ROLE`: Berwenang meninjau, mengoreksi, dan memberikan persetujuan formal (`approveCard`) terhadap konten metadata kartu flora sebelum diizinkan dicetak.

### 1.2 Aturan Bisnis Inti (Tema P10)
1. **Persetujuan Wajib Sebelum Minting**: Fungsi `mintCard` memeriksa status `card.isApproved`. Jika belum disetujui kurator, transaksi otomatis dibatalkan (*revert* dengan error `CardNotApproved`).
2. **Penegakan Kuota Ketat**: Transaksi ditolak jika `totalIssued + amount > maxSupply` (*revert* dengan error `ExceedsMaxSupply`).
3. **Pembekuan TokenURI (URI Immutability)**: Setelah kurator menyetujui kartu (`approveCard`), `tokenURI` terkunci permanen. Percobaan modifikasi melalui `updateCardURI` otomatis ditolak (*revert* dengan error `URIBoundAfterApproval`).
4. **Manajemen Versi Kartu (Lineage Tracking)**: Koreksi klasifikasi atau narasi oleh kurator tidak menimpa state kartu lama, melainkan membentuk token baru dengan `cardId` baru yang merujuk pada `previousCardId`, dan menaikkan nomor versi (`version = prev.version + 1`).

---

## 2. Praktik Keamanan & Efisiensi Gas

- **Pola Checks-Effects-Interactions (CEI)**: State `totalIssued` dinaikkan terlebih dahulu sebelum eksekusi fungsi transfer internal `_mint` untuk mencegah potensi eksploitasi *reentrancy*.
- **Custom Errors Solidity (Solidity ^0.8.24)**: Menggantikan string `require(...)` dengan custom errors (`error CardAlreadyExists(...)`, `error InvalidMaxSupply()`, dll) untuk menghemat konsumsi gas saat terjadi revert transaksi.
- **Isolasi Rahasia IPFS**: Backend kurator melakukan pinning ke Pinata menggunakan private secret yang tersimpan aman di `.env`. Kunci privat tidak pernah terekspos ke sisi klien frontend.

---

## 3. Hasil Pengujian Unit & Cakupan Kode (Code Coverage)

Pengujian komprehensif 16 skenario menggunakan Hardhat, Mocha, Chai, dan `solidity-coverage`:

```
-------------------|----------|----------|----------|----------|----------------|
File               |  % Stmts | % Branch |  % Funcs |  % Lines |Uncovered Lines |
-------------------|----------|----------|----------|----------|----------------|
 contracts\        |      100 |       95 |      100 |      100 |                |
  KonservaCard.sol |      100 |       95 |      100 |      100 |                |
-------------------|----------|----------|----------|----------|----------------|
All files          |      100 |       95 |      100 |      100 |                |
-------------------|----------|----------|----------|----------|----------------|
```

- **Ringkasan**: 16/16 Unit Tests LULUS (100% Statements, 95% Branch Coverage).
- **Laporan Lengkap**: Tersimpan pada [`03_Source/contracts/coverage.json`](../03_Source/contracts/coverage.json) dan [`05_Test_dan_Deployment/blockchain/security_review.md`](../05_Test_dan_Deployment/blockchain/security_review.md).

---

## 4. Bukti Deployment Multi-Jaringan Aktual

### 4.1 Deployment Lokal (Hardhat Node)
- **Chain ID**: `31337` (Localhost)
- **Alamat Kontrak**: `0x5FbDB2315678afecb367f032d93F642f64180aa3`
- **Gas Used**: `1,885,952`
- **Log Bukti**: [`03_Source/contracts/deployments/hardhat.json`](../03_Source/contracts/deployments/hardhat.json)

### 4.2 Deployment Testnet Publik (Ethereum Sepolia)
- **Chain ID**: `11155111` (Sepolia)
- **Alamat Kontrak**: [`0xFa65FD2cFf89bf08A011712b80C362d2f1Da9bc0`](https://sepolia.etherscan.io/address/0xFa65FD2cFf89bf08A011712b80C362d2f1Da9bc0)
- **Transaction Hash**: [`0xdb54ea85d32bfa5de4ca369620f4174af7fb605d7c8d82cf53b3d2f4aed35901`](https://sepolia.etherscan.io/tx/0xdb54ea85d32bfa5de4ca369620f4174af7fb605d7c8d82cf53b3d2f4aed35901)
- **Block Number**: `12188134`
- **Gas Used**: `13,027,254`
- **Log Bukti**: [`03_Source/contracts/deployments/sepolia.json`](../03_Source/contracts/deployments/sepolia.json)

---

## 5. Ringkasan Integrasi Frontend (Ethers.js v6)
Frontend terintegrasi reaktif mendeteksi jaringan MetaMask secara dinamis:
- Otomatis mencocokkan alamat kontrak dari chainId aktif (Hardhat 31337 vs Sepolia 11155111).
- Otomatis memeriksa role akun (`hasRole`) untuk menampilkan kontrol kurasi dan tombol minting.
- Menampilkan receipt transaksi live: hash, status on-chain, dan gas yang terpakai.
