// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title KonservaCard
 * @notice Kontrak pintar ERC-1155 untuk Kartu Edukasi Digital Flora KonservaBorneo (P10).
 * @dev Menggabungkan standar multi-token ERC-1155 dan kontrol akses berbasis peran (AccessControl).
 *
 * Aturan Bisnis Inti (Tema P10):
 * 1. Role PUBLISHER_ROLE: menetapkan edisi kartu baru, kuota maksimal (maxSupply), dan mencetak (mint).
 * 2. Role CURATOR_ROLE: meninjau dan menyetujui konten kartu (isApproved) sebelum kartu bisa dicetak.
 * 3. Pembekuan URI: tokenURI tidak dapat diubah setelah kurator memberikan persetujuan (approved).
 * 4. Versi Kartu: koreksi label menghasilkan kartu baru (cardId baru dengan previousCardId), tidak menimpa kartu lama.
 * 5. Kuota ketat: pencetakan (mint) ditolak jika totalIssued + amount > maxSupply atau belum approved.
 * 6. Checks-Effects-Interactions: totalIssued diperbarui sebelum eksekusi _mint untuk mencegah reentrancy.
 */
contract KonservaCard is ERC1155, AccessControl {

    // === ROLE IDENTIFIERS ===
    bytes32 public constant PUBLISHER_ROLE = keccak256("PUBLISHER_ROLE");
    bytes32 public constant CURATOR_ROLE = keccak256("CURATOR_ROLE");

    // === STRUKTUR DATA KARTU ===
    struct Card {
        uint256 maxSupply;       // Kuota maksimum pencetakan kartu ini
        uint256 totalIssued;     // Jumlah unit yang telah berhasil dicetak
        string tokenURI;         // Tautan metadata IPFS (ipfs://CID)
        uint256 version;         // Nomor versi (1 untuk kartu perdana, bertambah jika ada koreksi)
        uint256 previousCardId;  // ID kartu versi sebelumnya (0 jika kartu perdana)
        bool isApproved;         // Status persetujuan oleh kurator
        bool exists;             // Penanda apakah kartu sudah dibuat
    }

    // Pemetaan cardId => Card
    mapping(uint256 => Card) private _cards;

    // === EVENTS ===
    event CardCreated(
        uint256 indexed cardId,
        uint256 maxSupply,
        string tokenURI,
        uint256 version,
        uint256 previousCardId,
        address indexed publisher
    );

    event CardApproved(
        uint256 indexed cardId,
        address indexed curator
    );

    event CardMinted(
        address indexed to,
        uint256 indexed cardId,
        uint256 amount,
        uint256 totalIssued,
        address indexed publisher
    );

    event CardURIUpdated(
        uint256 indexed cardId,
        string newURI,
        address indexed publisher
    );

    // === CUSTOM ERRORS (Efisiensi Gas & Pesan Jelas) ===
    error CardAlreadyExists(uint256 cardId);
    error CardNotFound(uint256 cardId);
    error InvalidMaxSupply();
    error InvalidPreviousCard(uint256 previousCardId);
    error CardNotApproved(uint256 cardId);
    error CardAlreadyApproved(uint256 cardId);
    error InvalidRecipient();
    error InvalidAmount();
    error ExceedsMaxSupply(uint256 requested, uint256 available);
    error URIBoundAfterApproval(uint256 cardId);

    /**
     * @notice Konstruktor memberikan DEFAULT_ADMIN_ROLE, PUBLISHER_ROLE, dan CURATOR_ROLE awal kepada deployer.
     * @param admin Alamat admin awal kontrak.
     */
    constructor(address admin) ERC1155("") {
        if (admin == address(0)) revert InvalidRecipient();

        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(PUBLISHER_ROLE, admin);
        _grantRole(CURATOR_ROLE, admin);
    }

    /**
     * @notice Membuat kartu edukasi baru. Hanya dapat dipanggil oleh akun dengan PUBLISHER_ROLE.
     * @param cardId ID unik kartu yang akan didaftarkan.
     * @param maxSupply Kuota maksimum kartu yang boleh dicetak (harus > 0).
     * @param uri_ Tautan metadata IPFS kartu (misal: ipfs://bafybeicid...).
     * @param previousCardId ID kartu sebelumnya jika ini adalah versi revisi (0 jika kartu perdana).
     */
    function createCard(
        uint256 cardId,
        uint256 maxSupply,
        string calldata uri_,
        uint256 previousCardId
    ) external onlyRole(PUBLISHER_ROLE) {
        // Validasi: cardId tidak boleh duplikat
        if (_cards[cardId].exists) {
            revert CardAlreadyExists(cardId);
        }

        // Validasi: kuota tidak boleh 0
        if (maxSupply == 0) {
            revert InvalidMaxSupply();
        }

        // Validasi dan penentuan versi
        uint256 ver = 1;
        if (previousCardId != 0) {
            if (!_cards[previousCardId].exists) {
                revert InvalidPreviousCard(previousCardId);
            }
            ver = _cards[previousCardId].version + 1;
        }

        // Simpan data kartu ke state
        _cards[cardId] = Card({
            maxSupply: maxSupply,
            totalIssued: 0,
            tokenURI: uri_,
            version: ver,
            previousCardId: previousCardId,
            isApproved: false,
            exists: true
        });

        emit CardCreated(cardId, maxSupply, uri_, ver, previousCardId, msg.sender);
    }

    /**
     * @notice Menyetujui konten kartu edukasi. Hanya dapat dipanggil oleh akun dengan CURATOR_ROLE.
     * @dev Setelah fungsi ini dieksekusi, tokenURI kartu membeku (tidak bisa diubah lagi).
     * @param cardId ID kartu yang akan disetujui.
     */
    function approveCard(uint256 cardId) external onlyRole(CURATOR_ROLE) {
        Card storage card = _cards[cardId];
        if (!card.exists) {
            revert CardNotFound(cardId);
        }
        if (card.isApproved) {
            revert CardAlreadyApproved(cardId);
        }

        card.isApproved = true;
        emit CardApproved(cardId, msg.sender);
    }

    /**
     * @notice Mencetak (mint) kartu edukasi ke alamat penerima (siswa/kolektor).
     * @dev Menerapkan pola Checks-Effects-Interactions: totalIssued dinaikkan SEBELUM eksekusi _mint.
     * @param to Alamat penerima token (tidak boleh address(0)).
     * @param cardId ID kartu yang akan dicetak (wajib sudah di-approve kurator).
     * @param amount Jumlah unit kartu yang dicetak (harus > 0 dan tidak melebihi sisa kuota).
     */
    function mintCard(
        address to,
        uint256 cardId,
        uint256 amount
    ) external onlyRole(PUBLISHER_ROLE) {
        // 1. CHECKS
        if (to == address(0)) {
            revert InvalidRecipient();
        }
        if (amount == 0) {
            revert InvalidAmount();
        }

        Card storage card = _cards[cardId];
        if (!card.exists) {
            revert CardNotFound(cardId);
        }
        if (!card.isApproved) {
            revert CardNotApproved(cardId);
        }

        uint256 available = card.maxSupply - card.totalIssued;
        if (amount > available) {
            revert ExceedsMaxSupply(amount, available);
        }

        // 2. EFFECTS (Update state sebelum interaksi eksternal untuk cegah reentrancy)
        card.totalIssued += amount;

        // 3. INTERACTIONS (Panggilan eksternal ke ERC1155 receiver via _mint)
        _mint(to, cardId, amount, "");

        emit CardMinted(to, cardId, amount, card.totalIssued, msg.sender);
    }

    /**
     * @notice Memperbarui tokenURI kartu SEBELUM kartu disetujui oleh kurator.
     * @dev Begitu isApproved == true, perubahan URI ditolak secara permanen.
     */
    function updateCardURI(
        uint256 cardId,
        string calldata newURI
    ) external onlyRole(PUBLISHER_ROLE) {
        Card storage card = _cards[cardId];
        if (!card.exists) {
            revert CardNotFound(cardId);
        }
        if (card.isApproved) {
            revert URIBoundAfterApproval(cardId);
        }

        card.tokenURI = newURI;
        emit CardURIUpdated(cardId, newURI, msg.sender);
    }

    /**
     * @notice Mengembalikan URI metadata untuk kartu tertentu.
     * @param cardId ID kartu yang diminta.
     */
    function uri(uint256 cardId) public view override returns (string memory) {
        Card storage card = _cards[cardId];
        if (!card.exists) {
            revert CardNotFound(cardId);
        }
        return card.tokenURI;
    }

    /**
     * @notice Mengambil data lengkap struktur Card untuk pembacaan state dari UI/script.
     */
    function getCard(uint256 cardId) external view returns (Card memory) {
        Card storage card = _cards[cardId];
        if (!card.exists) {
            revert CardNotFound(cardId);
        }
        return card;
    }

    /**
     * @notice Dukungan antarmuka ERC165 untuk ERC1155 dan AccessControl.
     */
    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC1155, AccessControl)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
