# 05 — Test dan Deployment

Folder ini berisi rekaman pengujian, hasil cakupan (coverage), log deployment, dan receipt eksekusi transaksi on-chain untuk KonservaBorneo.

## Struktur & Artefak

### 1. `blockchain/`
- `deployment_hardhat.json`: Log deployment lokal kontrak `KonservaCard`.
- `deployment_sepolia.json`: Bukti deployment publik testnet Sepolia (Alamat Kontrak: `0xFa65FD2cFf89bf08A011712b80C362d2f1Da9bc0`, Block: 12188134).
- `security_review.md`: Tinjauan keamanan kode Solidity, kontrol akses AccessControl, penegakan kuota, dan mitigasi reentrancy (CEI pattern).
- `coverage.json`: Laporan cakupan pengujian unit test OpenZeppelin/Hardhat (100% Statements, 95% Branch Coverage).

### 2. `integrasi/`
- `demo-flow-output.json`: Bukti transaksi riil alur end-to-end (createCard -> approveCard -> mintCard -> verifikasi saldo dan state on-chain).
- Log uji integrasi 6 skenario dan template usability testing (untuk tahap integrasi frontend & DApp).
