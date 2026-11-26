const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("KonservaCard (ERC-1155 + AccessControl) — Unit Tests", function () {
  let KonservaCard;
  let konservaCard;
  let admin, publisher, curator, student1, student2, unauthorizedUser;

  const CARD_ULIN_V1 = 101;
  const CARD_ULIN_V2 = 102;
  const MAX_SUPPLY = 50;
  const TOKEN_URI_V1 = "ipfs://bafybeidummyulinv1metadata";
  const TOKEN_URI_V2 = "ipfs://bafybeidummyulinv2metadata";

  beforeEach(async function () {
    [admin, publisher, curator, student1, student2, unauthorizedUser] = await ethers.getSigners();

    const KonservaCardFactory = await ethers.getContractFactory("KonservaCard");
    konservaCard = await KonservaCardFactory.deploy(admin.address);
    await konservaCard.waitForDeployment();

    // Berikan role spesifik kepada akun pengujian
    const PUBLISHER_ROLE = await konservaCard.PUBLISHER_ROLE();
    const CURATOR_ROLE = await konservaCard.CURATOR_ROLE();

    await konservaCard.connect(admin).grantRole(PUBLISHER_ROLE, publisher.address);
    await konservaCard.connect(admin).grantRole(CURATOR_ROLE, curator.address);
  });

  // --------------------------------------------------------------------------
  // TEST 1: Deployment & Role Initialization
  // --------------------------------------------------------------------------
  it("1. Harus menginisialisasi role admin, publisher, dan curator secara tepat", async function () {
    const DEFAULT_ADMIN_ROLE = await konservaCard.DEFAULT_ADMIN_ROLE();
    const PUBLISHER_ROLE = await konservaCard.PUBLISHER_ROLE();
    const CURATOR_ROLE = await konservaCard.CURATOR_ROLE();

    expect(await konservaCard.hasRole(DEFAULT_ADMIN_ROLE, admin.address)).to.be.true;
    expect(await konservaCard.hasRole(PUBLISHER_ROLE, publisher.address)).to.be.true;
    expect(await konservaCard.hasRole(CURATOR_ROLE, curator.address)).to.be.true;
    expect(await konservaCard.hasRole(PUBLISHER_ROLE, unauthorizedUser.address)).to.be.false;
  });

  // --------------------------------------------------------------------------
  // TEST 2: Penerbitan Sah (createCard oleh publisher)
  // --------------------------------------------------------------------------
  it("2. Penerbitan sah: Publisher berhasil mendaftarkan kartu perdana (version=1, isApproved=false)", async function () {
    await expect(
      konservaCard.connect(publisher).createCard(CARD_ULIN_V1, MAX_SUPPLY, TOKEN_URI_V1, 0)
    )
      .to.emit(konservaCard, "CardCreated")
      .withArgs(CARD_ULIN_V1, MAX_SUPPLY, TOKEN_URI_V1, 1, 0, publisher.address);

    const card = await konservaCard.getCard(CARD_ULIN_V1);
    expect(card.maxSupply).to.equal(MAX_SUPPLY);
    expect(card.totalIssued).to.equal(0);
    expect(card.tokenURI).to.equal(TOKEN_URI_V1);
    expect(card.version).to.equal(1);
    expect(card.previousCardId).to.equal(0);
    expect(card.isApproved).to.be.false;
    expect(card.exists).to.be.true;
  });

  // --------------------------------------------------------------------------
  // TEST 3: create/approve/mint oleh role tidak sah
  // --------------------------------------------------------------------------
  it("3. Akses ditolak: Akun tanpa role ditolak saat mencoba createCard, approveCard, atau mintCard", async function () {
    // Non-publisher mencoba createCard
    await expect(
      konservaCard.connect(unauthorizedUser).createCard(CARD_ULIN_V1, MAX_SUPPLY, TOKEN_URI_V1, 0)
    ).to.be.revertedWithCustomError(konservaCard, "AccessControlUnauthorizedAccount");

    // Publisher mendaftarkan kartu
    await konservaCard.connect(publisher).createCard(CARD_ULIN_V1, MAX_SUPPLY, TOKEN_URI_V1, 0);

    // Non-curator mencoba approveCard
    await expect(
      konservaCard.connect(unauthorizedUser).approveCard(CARD_ULIN_V1)
    ).to.be.revertedWithCustomError(konservaCard, "AccessControlUnauthorizedAccount");

    // Kurator menyetujui
    await konservaCard.connect(curator).approveCard(CARD_ULIN_V1);

    // Non-publisher mencoba mintCard
    await expect(
      konservaCard.connect(unauthorizedUser).mintCard(student1.address, CARD_ULIN_V1, 1)
    ).to.be.revertedWithCustomError(konservaCard, "AccessControlUnauthorizedAccount");
  });

  // --------------------------------------------------------------------------
  // TEST 4: cardId duplikat
  // --------------------------------------------------------------------------
  it("4. Integritas ID: Pembuatan kartu dengan cardId duplikat harus di-revert", async function () {
    await konservaCard.connect(publisher).createCard(CARD_ULIN_V1, MAX_SUPPLY, TOKEN_URI_V1, 0);

    await expect(
      konservaCard.connect(publisher).createCard(CARD_ULIN_V1, 100, "ipfs://newuri", 0)
    ).to.be.revertedWithCustomError(konservaCard, "CardAlreadyExists").withArgs(CARD_ULIN_V1);
  });

  // --------------------------------------------------------------------------
  // TEST 5: Kuota nol (maxSupply == 0)
  // --------------------------------------------------------------------------
  it("5. Validasi kuota: Pendaftaran kartu dengan maxSupply == 0 harus di-revert", async function () {
    await expect(
      konservaCard.connect(publisher).createCard(CARD_ULIN_V1, 0, TOKEN_URI_V1, 0)
    ).to.be.revertedWithCustomError(konservaCard, "InvalidMaxSupply");
  });

  // --------------------------------------------------------------------------
  // TEST 6: Versi baru merujuk kartu lama
  // --------------------------------------------------------------------------
  it("6. Manajemen versi: Versi baru berhasil merujuk previousCardId dan menaikkan nomor versi", async function () {
    // Buat kartu v1
    await konservaCard.connect(publisher).createCard(CARD_ULIN_V1, MAX_SUPPLY, TOKEN_URI_V1, 0);

    // Revert jika previousCardId tidak ada
    await expect(
      konservaCard.connect(publisher).createCard(CARD_ULIN_V2, MAX_SUPPLY, TOKEN_URI_V2, 9999)
    ).to.be.revertedWithCustomError(konservaCard, "InvalidPreviousCard").withArgs(9999);

    // Buat kartu v2 yang merujuk kartu v1
    await expect(
      konservaCard.connect(publisher).createCard(CARD_ULIN_V2, MAX_SUPPLY, TOKEN_URI_V2, CARD_ULIN_V1)
    )
      .to.emit(konservaCard, "CardCreated")
      .withArgs(CARD_ULIN_V2, MAX_SUPPLY, TOKEN_URI_V2, 2, CARD_ULIN_V1, publisher.address);

    const cardV2 = await konservaCard.getCard(CARD_ULIN_V2);
    expect(cardV2.version).to.equal(2);
    expect(cardV2.previousCardId).to.equal(CARD_ULIN_V1);
  });

  // --------------------------------------------------------------------------
  // TEST 7: Persetujuan kartu oleh kurator
  // --------------------------------------------------------------------------
  it("7. Kurasi: Kurator dapat menyetujui kartu yang valid, revert jika duplikat atau kartu tidak ada", async function () {
    await konservaCard.connect(publisher).createCard(CARD_ULIN_V1, MAX_SUPPLY, TOKEN_URI_V1, 0);

    // Revert approve pada kartu yang tidak terdaftar
    await expect(
      konservaCard.connect(curator).approveCard(999)
    ).to.be.revertedWithCustomError(konservaCard, "CardNotFound").withArgs(999);

    // Approve sah
    await expect(konservaCard.connect(curator).approveCard(CARD_ULIN_V1))
      .to.emit(konservaCard, "CardApproved")
      .withArgs(CARD_ULIN_V1, curator.address);

    const card = await konservaCard.getCard(CARD_ULIN_V1);
    expect(card.isApproved).to.be.true;

    // Revert jika di-approve kembali
    await expect(
      konservaCard.connect(curator).approveCard(CARD_ULIN_V1)
    ).to.be.revertedWithCustomError(konservaCard, "CardAlreadyApproved").withArgs(CARD_ULIN_V1);
  });

  // --------------------------------------------------------------------------
  // TEST 8: Pembekuan URI setelah approved
  // --------------------------------------------------------------------------
  it("8. Pembekuan URI: URI bisa diubah sebelum approval, tetapi beku permanen setelah approved", async function () {
    await konservaCard.connect(publisher).createCard(CARD_ULIN_V1, MAX_SUPPLY, TOKEN_URI_V1, 0);

    // Ubah URI sebelum approved (diizinkan)
    const UPDATED_URI = "ipfs://bafybeidummycorrecteduri";
    await expect(konservaCard.connect(publisher).updateCardURI(CARD_ULIN_V1, UPDATED_URI))
      .to.emit(konservaCard, "CardURIUpdated")
      .withArgs(CARD_ULIN_V1, UPDATED_URI, publisher.address);

    expect(await konservaCard.uri(CARD_ULIN_V1)).to.equal(UPDATED_URI);

    // Kurator menyetujui
    await konservaCard.connect(curator).approveCard(CARD_ULIN_V1);

    // Revert pengubahan URI setelah approved
    await expect(
      konservaCard.connect(publisher).updateCardURI(CARD_ULIN_V1, "ipfs://malicious_change")
    ).to.be.revertedWithCustomError(konservaCard, "URIBoundAfterApproval").withArgs(CARD_ULIN_V1);
  });

  // --------------------------------------------------------------------------
  // TEST 9: Mint tanpa approval kurator
  // --------------------------------------------------------------------------
  it("9. Aturan bisnis: Pencetakan (mint) ditolak jika kartu belum disetujui kurator", async function () {
    await konservaCard.connect(publisher).createCard(CARD_ULIN_V1, MAX_SUPPLY, TOKEN_URI_V1, 0);

    await expect(
      konservaCard.connect(publisher).mintCard(student1.address, CARD_ULIN_V1, 1)
    ).to.be.revertedWithCustomError(konservaCard, "CardNotApproved").withArgs(CARD_ULIN_V1);
  });

  // --------------------------------------------------------------------------
  // TEST 10: Mint ke alamat nol atau amount nol
  // --------------------------------------------------------------------------
  it("10. Validasi input: Revert saat to == address(0) atau amount == 0", async function () {
    await konservaCard.connect(publisher).createCard(CARD_ULIN_V1, MAX_SUPPLY, TOKEN_URI_V1, 0);
    await konservaCard.connect(curator).approveCard(CARD_ULIN_V1);

    // to == address(0)
    await expect(
      konservaCard.connect(publisher).mintCard(ethers.ZeroAddress, CARD_ULIN_V1, 1)
    ).to.be.revertedWithCustomError(konservaCard, "InvalidRecipient");

    // amount == 0
    await expect(
      konservaCard.connect(publisher).mintCard(student1.address, CARD_ULIN_V1, 0)
    ).to.be.revertedWithCustomError(konservaCard, "InvalidAmount");
  });

  // --------------------------------------------------------------------------
  // TEST 11: Mint sah, balanceOf, dan event
  // --------------------------------------------------------------------------
  it("11. Pencetakan sah: Publisher berhasil mencetak token ke siswa dan mengupdate totalIssued", async function () {
    await konservaCard.connect(publisher).createCard(CARD_ULIN_V1, MAX_SUPPLY, TOKEN_URI_V1, 0);
    await konservaCard.connect(curator).approveCard(CARD_ULIN_V1);

    const mintAmount = 5;
    await expect(konservaCard.connect(publisher).mintCard(student1.address, CARD_ULIN_V1, mintAmount))
      .to.emit(konservaCard, "CardMinted")
      .withArgs(student1.address, CARD_ULIN_V1, mintAmount, mintAmount, publisher.address);

    expect(await konservaCard.balanceOf(student1.address, CARD_ULIN_V1)).to.equal(mintAmount);

    const card = await konservaCard.getCard(CARD_ULIN_V1);
    expect(card.totalIssued).to.equal(mintAmount);
  });

  // --------------------------------------------------------------------------
  // TEST 12: Mint melebihi kuota (maxSupply)
  // --------------------------------------------------------------------------
  it("12. Penegakan kuota: Pencetakan yang melebihi maxSupply harus ditolak", async function () {
    await konservaCard.connect(publisher).createCard(CARD_ULIN_V1, MAX_SUPPLY, TOKEN_URI_V1, 0);
    await konservaCard.connect(curator).approveCard(CARD_ULIN_V1);

    // Cetak 45 unit (sisa 5)
    await konservaCard.connect(publisher).mintCard(student1.address, CARD_ULIN_V1, 45);

    // Coba cetak 6 unit (melebihi sisa 5)
    await expect(
      konservaCard.connect(publisher).mintCard(student2.address, CARD_ULIN_V1, 6)
    ).to.be.revertedWithCustomError(konservaCard, "ExceedsMaxSupply").withArgs(6, 5);

    // Cetak sisa 5 unit persis (harus berhasil)
    await expect(
      konservaCard.connect(publisher).mintCard(student2.address, CARD_ULIN_V1, 5)
    ).to.not.be.reverted;

    const card = await konservaCard.getCard(CARD_ULIN_V1);
    expect(card.totalIssued).to.equal(MAX_SUPPLY);
  });

  // --------------------------------------------------------------------------
  // TEST 13: Revert tidak mengubah state
  // --------------------------------------------------------------------------
  it("13. Atomisitas state: Transaksi yang revert tidak boleh mengubah totalIssued maupun balance", async function () {
    await konservaCard.connect(publisher).createCard(CARD_ULIN_V1, MAX_SUPPLY, TOKEN_URI_V1, 0);
    await konservaCard.connect(curator).approveCard(CARD_ULIN_V1);

    await konservaCard.connect(publisher).mintCard(student1.address, CARD_ULIN_V1, 10);
    const balanceBefore = await konservaCard.balanceOf(student2.address, CARD_ULIN_V1);
    const totalIssuedBefore = (await konservaCard.getCard(CARD_ULIN_V1)).totalIssued;

    // Transaksi gagal (melebihi kuota)
    await expect(
      konservaCard.connect(publisher).mintCard(student2.address, CARD_ULIN_V1, 500)
    ).to.be.revertedWithCustomError(konservaCard, "ExceedsMaxSupply");

    // State tidak berubah
    expect(await konservaCard.balanceOf(student2.address, CARD_ULIN_V1)).to.equal(balanceBefore);
    expect((await konservaCard.getCard(CARD_ULIN_V1)).totalIssued).to.equal(totalIssuedBefore);
  });

  // --------------------------------------------------------------------------
  // TEST 14: Validasi URI token
  // --------------------------------------------------------------------------
  it("14. Pembacaan URI: uri() mengembalikan tokenURI yang sesuai atau revert jika tidak ada", async function () {
    await konservaCard.connect(publisher).createCard(CARD_ULIN_V1, MAX_SUPPLY, TOKEN_URI_V1, 0);

    expect(await konservaCard.uri(CARD_ULIN_V1)).to.equal(TOKEN_URI_V1);

    await expect(konservaCard.uri(9999)).to.be.revertedWithCustomError(konservaCard, "CardNotFound").withArgs(9999);
    await expect(konservaCard.getCard(9999)).to.be.revertedWithCustomError(konservaCard, "CardNotFound").withArgs(9999);
  });

  // --------------------------------------------------------------------------
  // TEST 15: Transfer standar ERC-1155 (sah vs unauthorized)
  // --------------------------------------------------------------------------
  it("15. Transfer ERC-1155: Pemilik token dapat mentransfer, transfer tanpa saldo/izin ditolak", async function () {
    await konservaCard.connect(publisher).createCard(CARD_ULIN_V1, MAX_SUPPLY, TOKEN_URI_V1, 0);
    await konservaCard.connect(curator).approveCard(CARD_ULIN_V1);
    await konservaCard.connect(publisher).mintCard(student1.address, CARD_ULIN_V1, 5);

    // Transfer sah dari student1 ke student2
    await expect(
      konservaCard.connect(student1).safeTransferFrom(student1.address, student2.address, CARD_ULIN_V1, 2, "0x")
    ).to.not.be.reverted;

    expect(await konservaCard.balanceOf(student1.address, CARD_ULIN_V1)).to.equal(3);
    expect(await konservaCard.balanceOf(student2.address, CARD_ULIN_V1)).to.equal(2);

    // Transfer tanpa izin oleh unauthorizedUser dari akun student1
    await expect(
      konservaCard.connect(unauthorizedUser).safeTransferFrom(student1.address, unauthorizedUser.address, CARD_ULIN_V1, 1, "0x")
    ).to.be.revertedWithCustomError(konservaCard, "ERC1155MissingApprovalForAll");
  });

  // --------------------------------------------------------------------------
  // TEST 16: Edge Cases & Interface Support (Penutup Coverage)
  // --------------------------------------------------------------------------
  it("16. Edge Cases: Revert CardNotFound pada mintCard & updateCardURI, serta verifikasi supportsInterface", async function () {
    // mintCard pada kartu non-existent
    await expect(
      konservaCard.connect(publisher).mintCard(student1.address, 8888, 1)
    ).to.be.revertedWithCustomError(konservaCard, "CardNotFound").withArgs(8888);

    // updateCardURI pada kartu non-existent
    await expect(
      konservaCard.connect(publisher).updateCardURI(8888, "ipfs://newuri")
    ).to.be.revertedWithCustomError(konservaCard, "CardNotFound").withArgs(8888);

    // supportsInterface ERC1155 (0xd9b67a26) dan AccessControl (0x7965db0b)
    expect(await konservaCard.supportsInterface("0xd9b67a26")).to.be.true;
    expect(await konservaCard.supportsInterface("0x7965db0b")).to.be.true;
  });
});
