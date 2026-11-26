# Scripts — Utilitas Proyek KonservaBorneo

Folder ini berisi skrip utilitas otomasi untuk Tahap 6 (IPFS & Deployment):

| Script | Tahap | Deskripsi | Status |
|--------|-------|-----------|--------|
| `pin-card.js` | 6 | Pin gambar & metadata kartu ke IPFS (Pinata / fallback mock deterministik) | ✅ Selesai |
| `deploy.js` | 6 | Deploy kontrak `KonservaCard.sol` ke localhost / Sepolia | ✅ Selesai |
| `demo-flow.js` | 6 | Demo alur lengkap: createCard → approveCard → mintCard → verifikasi state | ✅ Selesai |

---

## 1. Pin Card ke IPFS (`pin-card.js`)
Mempersiapkan metadata kartu edukasi dan mengunggah gambar serta metadata ke IPFS via Pinata SDK/API (atau deterministik mock hash jika credentials belum diset di `.env`).

```bash
# Contoh eksekusi:
node 03_Source/scripts/pin-card.js --image 02_Data_dan_Aset/dummy_test/raw/ulin/sesi01_sample_01.jpg --species ulin --card-id 101
```
Hasil disimpan di: `03_Source/scripts/ipfs-output.json`.

---

## 2. Deploy Kontrak Pintar (`deploy.js`)
Menyebarkan smart contract `KonservaCard` (ERC-1155) ke jaringan lokal atau testnet Sepolia, menginisialisasi role admin/publisher/curator, serta mencatat address dan ABI ke file JSON.

```bash
# Dari folder 03_Source/contracts:
npx hardhat run scripts/deploy.js --network localhost

# Atau untuk Sepolia (membutuhkan SEPOLIA_RPC_URL dan DEPLOYER_PRIVATE_KEY di .env):
npx hardhat run scripts/deploy.js --network sepolia
```
Metadata output disimpan di:
- `03_Source/contracts/deployments/<network>.json`
- `05_Test_dan_Deployment/blockchain/deployment_<network>.json`

---

## 3. End-to-End Demo Flow (`demo-flow.js`)
Menjalankan simulasi transaksi lengkap di blockchain:
1. Publisher mendaftarkan kartu baru (`createCard`)
2. Kurator meninjau dan menyetujui (`approveCard`)
3. Publisher mencetak kartu ke siswa (`mintCard`)
4. Verifikasi state on-chain (`getCard`, `balanceOf`, status pembekuan URI)

```bash
# Dari folder 03_Source/contracts:
npx hardhat run scripts/demo-flow.js --network localhost

# Dengan parameter kustom:
npx hardhat run scripts/demo-flow.js --network localhost --card-id 101 --max-supply 50 --amount 5
```
Receipt dan log eksekusi disimpan di:
- `03_Source/scripts/demo-flow-output.json`
- `05_Test_dan_Deployment/integrasi/demo-flow-output.json`
