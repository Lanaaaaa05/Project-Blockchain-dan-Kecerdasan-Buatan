# Tinjauan Keamanan Smart Contract (Security Review)

> **Proyek**: KonservaBorneo (Tema P10 - DApp Kartu Edukasi Flora)  
> **Kontrak**: `KonservaCard.sol` (ERC-1155 + AccessControl)  
> **Compiler Target**: Solidity 0.8.24 (EVM target: `cancun`, optimizer: 200 runs)  
> **Pustaka Standar**: OpenZeppelin Contracts v5.6.1  
> **Tanggal Tinjauan**: 21 November 2026  

---

## 1. Ringkasan Eksekutif

Kontrak pintar `KonservaCard.sol` mengimplementasikan standar multi-token ERC-1155 dengan kontrol akses berbasis peran (RBAC) dan aturan bisnis aplikasi kustom untuk penerbitan kartu edukasi digital flora Kalimantan. Seluruh pengujian unit (16 pengujian) berhasil dilewati dengan cakupan kode (*coverage*) aktual:

| Metrik Coverage | Nilai Aktual | Target Minimum | Status |
|---|---|---|---|
| **Statements** | **100.00%** | > 80% | Memenuhi (Target Terlampaui) |
| **Branches** | **95.00%** | > 80% | Memenuhi (Target Terlampaui) |
| **Functions** | **100.00%** | > 80% | Memenuhi (Target Terlampaui) |
| **Lines** | **100.00%** | > 80% | Memenuhi (Target Terlampaui) |

---

## 2. Analisis Keamanan Per Dimensi

### A. Kontrol Akses (Access Control & Separation of Powers)
- **Desain Peran**:
  - `DEFAULT_ADMIN_ROLE`: Mengelola pemberian (*grant*) dan pencabutan (*revoke*) hak akses antar akun.
  - `PUBLISHER_ROLE`: Berwenang mendaftarkan kartu/edisi baru (`createCard`), memperbarui URI sebelum kurasi, dan mencetak token (`mintCard`).
  - `CURATOR_ROLE`: Berwenang secara independen meninjau dan menyetujui konten kartu (`approveCard`).
- **Prinsip Dual-Control (Pemisahan Kekuasaan)**:
  - Akun penerbit (`PUBLISHER_ROLE`) **dilarang keras** mencetak token tanpa persetujuan eksplisit dari akun kurator (`CURATOR_ROLE`).
  - Hal ini menjamin bahwa prediksi AI atau draft narasi metadata tidak dapat langsung menjadi aset blockchain sebelum ditinjau oleh manusia berwenang.
- **Hasil Verifikasi**:
  - Seluruh pemanggilan fungsi administratif dilindungi modifier `onlyRole`.
  - Panggilan dari akun tanpa izin diuji dan terbukti di-revert dengan `AccessControlUnauthorizedAccount`.

### B. Validasi Input & Integritas State
- **Pencegahan Alamat Nol & Nilai Irasional**:
  - `to == address(0)` ditolak dengan error `InvalidRecipient()`.
  - `amount == 0` ditolak dengan error `InvalidAmount()`.
  - `maxSupply == 0` ditolak dengan error `InvalidMaxSupply()`.
- **Integritas Identitas Kartu (`cardId`)**:
  - Pendaftaran kartu dengan `cardId` duplikat di-revert dengan error `CardAlreadyExists(cardId)`.
  - Pembuatan versi baru (`version > 1`) memverifikasi keberadaan `previousCardId`. Jika ID kartu sebelumnya fiktif, transaksi di-revert dengan `InvalidPreviousCard(previousCardId)`.
- **Penegakan Kuota Maksimal (`maxSupply`)**:
  - Kuota kartu diverifikasi secara ketat sebelum pencetakan: jika `totalIssued + amount > maxSupply`, transaksi di-revert dengan `ExceedsMaxSupply(requested, available)`.

### C. Pencegahan Reentrancy (Reentrancy Protection)
- **Vektor Potensial**:
  - Pada standar ERC-1155, pemanggilan internal `_mint` memicu fungsi hook `onERC1155Received` pada kontrak penerima. Jika kontrak penerima jahat melakukan *callback* kembali ke `mintCard`, ada potensi eksploitasi kuota jika state diperbarui belakangan.
- **Mitigasi Diterapkan**:
  - Kontrak secara ketat menerapkan pola **Checks-Effects-Interactions (CEI)**:
    ```solidity
    // 1. CHECKS
    if (!card.isApproved) revert CardNotApproved(cardId);
    if (amount > available) revert ExceedsMaxSupply(amount, available);

    // 2. EFFECTS (State diperbarui sebelum panggilan eksternal)
    card.totalIssued += amount;

    // 3. INTERACTIONS (Eksekusi panggilan eksternal)
    _mint(to, cardId, amount, "");
    ```
  - State `totalIssued` telah diperbarui terlebih dahulu, sehingga jika terjadi reentrancy, kuota sisa telah berkurang dan panggilan berikutnya akan otomatis di-revert oleh pengecekan `ExceedsMaxSupply`.

### D. Immutability & Pembekuan Metadata (Anti-Rugpull)
- **Pembekuan URI (`URIBoundAfterApproval`)**:
  - Pengubahan `tokenURI` hanya diizinkan selama tahap draf (`isApproved == false`).
  - Begitu kurator menjalankan `approveCard`, status `isApproved` menjadi `true`, dan seluruh upaya `updateCardURI` di masa depan di-revert permanen dengan `URIBoundAfterApproval(cardId)`.
- **Koreksi Berbasis Versi Baru**:
  - Jika terjadi kesalahan taksonomi flora di masa depan, sistem tidak menimpa (*overwrite*) data lama. Kurator dan penerbit wajib membuat kartu versi baru (`cardId` baru) dengan field `previousCardId` yang merujuk pada kartu lama. Ini menjaga *provenance* (riwayat silsilah data) yang transparan di blockchain.

---

## 3. Analisis Gap & Pengecualian Coverage (Branch Analysis)

- **Total Percabangan**: 40 cabang logis.
- **Cabang Teruji**: 38 cabang (95.00%).
- **Gap yang Dikecualikan**:
  1. `if (admin == address(0)) revert InvalidRecipient();` pada `constructor`: Dalam pengujian unit lokal, deployer selalu menggunakan alamat sah Hardhat (`admin.address`). Cabang jika `admin == address(0)` adalah pengaman defensif tambahan saat deployment produksi.

---

## 4. Kesimpulan Kesiapan

Kontrak `KonservaCard.sol` telah memenuhi seluruh aturan bisnis Tema P10 KonservaBorneo, tahan terhadap serangan reentrancy dan manipulasi role, serta siap untuk dideploy ke jaringan pengujian lokal dan Sepolia testnet pada Tahap 6.
