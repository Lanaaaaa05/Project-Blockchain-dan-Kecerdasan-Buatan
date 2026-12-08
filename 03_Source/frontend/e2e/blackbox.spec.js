import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, expect } from "@playwright/test";
import { ethers } from "ethers";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SAMPLE_ULIN = path.resolve(__dirname, "../../../02_Data_dan_Aset/contoh_input_uji/ulin_1.jpg");
const SAMPLE_OOD = path.resolve(__dirname, "../../../02_Data_dan_Aset/contoh_input_uji/ood_rafflesia.jpg");

const MOCK_ACCOUNT = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";
const MOCK_TX_HASH = "0x" + "ab".repeat(32);
const MOCK_BLOCK_HASH = "0x" + "cd".repeat(32);

const KONSERVA_IFACE = new ethers.Interface([
  "function PUBLISHER_ROLE() view returns (bytes32)",
  "function CURATOR_ROLE() view returns (bytes32)",
  "function DEFAULT_ADMIN_ROLE() view returns (bytes32)",
  "function hasRole(bytes32 role, address account) view returns (bool)",
  "function createCard(uint256 cardId, uint256 maxSupply, string uri_, uint256 previousCardId)",
  "function approveCard(uint256 cardId)",
  "function mintCard(address to, uint256 cardId, uint256 amount)",
  "function getCard(uint256 cardId) view returns (tuple(uint256 maxSupply, uint256 totalIssued, string tokenURI, uint256 version, uint256 previousCardId, bool isApproved, bool exists))",
  "function balanceOf(address account, uint256 id) view returns (uint256)",
  "error CardAlreadyExists(uint256 cardId)",
]);

const ROLE_ADMIN = ethers.ZeroHash;
const ROLE_PUBLISHER = ethers.id("PUBLISHER_ROLE");
const ROLE_CURATOR = ethers.id("CURATOR_ROLE");

/**
 * Helper: Pasang mock EIP-1193 provider (MetaMask) di window.ethereum
 * menggunakan ethers.Interface untuk encoding ABI yang akurat.
 */
async function setupMockWallet(page, options = {}) {
  const {
    chainIdHex = "0x7a69", // 31337 Hardhat Localhost
    isPublisher = true,
    isCurator = true,
    isAdmin = false,
    registeredCards = {},
    balances = {},
    revertCreateWith = null,
  } = options;

  const cardsState = { ...registeredCards };
  const balancesState = { ...balances };
  let nonceCounter = 1;
  let blockNumber = 16;

  await page.exposeFunction("__mockRpc", async (method, params = []) => {
    switch (method) {
      case "eth_requestAccounts":
      case "eth_accounts":
        return [MOCK_ACCOUNT];

      case "eth_chainId":
        return chainIdHex;

      case "net_version":
        return String(parseInt(chainIdHex, 16));

      case "eth_blockNumber":
        return "0x" + (blockNumber++).toString(16);

      case "eth_getTransactionCount":
        return "0x" + (nonceCounter++).toString(16);

      case "eth_gasPrice":
      case "eth_maxPriorityFeePerGas":
        return "0x3b9aca00"; // 1 gwei

      case "eth_getBlockByNumber":
        return {
          number: "0x10",
          hash: MOCK_BLOCK_HASH,
          timestamp: "0x6753f000",
          baseFeePerGas: "0x3b9aca00",
          gasLimit: "0x1c9c380",
          transactions: [],
        };

      case "eth_estimateGas": {
        const tx = params[0] || {};
        if (revertCreateWith && tx.data) {
          const decoded = KONSERVA_IFACE.parseTransaction({ data: tx.data });
          if (decoded?.name === "createCard") {
            const cardId = decoded.args[0];
            const revertData = KONSERVA_IFACE.encodeErrorResult(revertCreateWith, [cardId]);
            return {
              __rpcError: {
                code: -32000,
                message: `execution reverted: ${revertCreateWith}`,
                data: revertData,
              },
            };
          }
        }
        return "0x30d40";
      }

      case "eth_sendTransaction": {
        const tx = params[0] || {};
        if (tx.data) {
          const decoded = KONSERVA_IFACE.parseTransaction({ data: tx.data });
          if (decoded?.name === "createCard") {
            if (revertCreateWith) {
              throw new Error(`execution reverted: ${revertCreateWith}`);
            }
            const [cardId, maxSupply, tokenURI, previousCardId] = decoded.args;
            cardsState[Number(cardId)] = {
              maxSupply: BigInt(maxSupply),
              totalIssued: 0n,
              tokenURI,
              version: previousCardId > 0n ? 2n : 1n,
              previousCardId: BigInt(previousCardId),
              isApproved: false,
              exists: true,
            };
          } else if (decoded?.name === "approveCard") {
            const [cardId] = decoded.args;
            if (cardsState[Number(cardId)]) {
              cardsState[Number(cardId)].isApproved = true;
            }
          } else if (decoded?.name === "mintCard") {
            const [to, cardId, amount] = decoded.args;
            const cid = Number(cardId);
            if (cardsState[cid]) {
              cardsState[cid].totalIssued += BigInt(amount);
            }
            const key = `${String(to).toLowerCase()}_${cid}`;
            balancesState[key] = (balancesState[key] || 0n) + BigInt(amount);
          }
        }
        return MOCK_TX_HASH;
      }

      case "eth_getTransactionByHash":
        return {
          hash: MOCK_TX_HASH,
          blockHash: MOCK_BLOCK_HASH,
          blockNumber: "0x10",
          transactionIndex: "0x0",
          from: MOCK_ACCOUNT,
          to: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
          value: "0x0",
          gas: "0x30d40",
          gasPrice: "0x3b9aca00",
          input: "0x",
          nonce: "0x1",
          type: "0x0",
          chainId: chainIdHex,
          v: "0x1b",
          r: "0x" + "11".repeat(32),
          s: "0x" + "22".repeat(32),
        };

      case "eth_getTransactionReceipt":
        return {
          transactionHash: MOCK_TX_HASH,
          blockHash: MOCK_BLOCK_HASH,
          blockNumber: "0x10",
          transactionIndex: "0x0",
          from: MOCK_ACCOUNT,
          to: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
          cumulativeGasUsed: "0x186a0",
          gasUsed: "0x186a0", // 100000
          effectiveGasPrice: "0x3b9aca00",
          status: "0x1",
          logs: [],
        };

      case "eth_call": {
        const callObj = params[0] || {};
        const parsed = KONSERVA_IFACE.parseTransaction({ data: callObj.data });
        if (!parsed) return "0x";

        if (parsed.name === "DEFAULT_ADMIN_ROLE") {
          return KONSERVA_IFACE.encodeFunctionResult("DEFAULT_ADMIN_ROLE", [ROLE_ADMIN]);
        }
        if (parsed.name === "PUBLISHER_ROLE") {
          return KONSERVA_IFACE.encodeFunctionResult("PUBLISHER_ROLE", [ROLE_PUBLISHER]);
        }
        if (parsed.name === "CURATOR_ROLE") {
          return KONSERVA_IFACE.encodeFunctionResult("CURATOR_ROLE", [ROLE_CURATOR]);
        }
        if (parsed.name === "hasRole") {
          const [role] = parsed.args;
          let allowed = false;
          if (role === ROLE_ADMIN) allowed = isAdmin;
          if (role === ROLE_PUBLISHER) allowed = isPublisher;
          if (role === ROLE_CURATOR) allowed = isCurator;
          return KONSERVA_IFACE.encodeFunctionResult("hasRole", [allowed]);
        }
        if (parsed.name === "getCard") {
          const [cardId] = parsed.args;
          const card = cardsState[Number(cardId)];
          if (!card) {
            throw new Error("execution reverted: CardNotFound");
          }
          return KONSERVA_IFACE.encodeFunctionResult("getCard", [
            [
              card.maxSupply,
              card.totalIssued,
              card.tokenURI,
              card.version,
              card.previousCardId,
              card.isApproved,
              card.exists,
            ],
          ]);
        }
        if (parsed.name === "balanceOf") {
          const [account, cardId] = parsed.args;
          const key = `${String(account).toLowerCase()}_${Number(cardId)}`;
          const bal = balancesState[key] || 0n;
          return KONSERVA_IFACE.encodeFunctionResult("balanceOf", [bal]);
        }
        return "0x";
      }

      default:
        return null;
    }
  });

  await page.addInitScript(() => {
    const listeners = {};
    window.ethereum = {
      isMetaMask: true,
      request: async ({ method, params }) => {
        const res = await window.__mockRpc(method, params || []);
        if (res && typeof res === "object" && res.__rpcError) {
          const err = new Error(res.__rpcError.message);
          err.code = res.__rpcError.code;
          err.data = res.__rpcError.data;
          throw err;
        }
        return res;
      },
      on: (event, cb) => {
        if (!listeners[event]) listeners[event] = [];
        listeners[event].push(cb);
      },
      removeListener: (event, cb) => {
        if (!listeners[event]) return;
        listeners[event] = listeners[event].filter((fn) => fn !== cb);
      },
    };
  });
}

/**
 * Helper: Mock endpoint API backend (/api/classify dan /api/narrative)
 */
async function setupMockApi(page, overrides = {}) {
  await page.route("**/api/classify", async (route) => {
    if (overrides.classifyError) {
      await route.fulfill({
        status: overrides.classifyStatus || 400,
        contentType: "application/json",
        body: JSON.stringify({ detail: overrides.classifyError }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(
        overrides.classifyResponse || {
          label: "ulin",
          confidence: 0.942,
          is_uncertain: false,
          model_version: "MobileNetV2-v1",
          inference_ms: 42,
          top3: [
            { label: "ulin", confidence: 0.942 },
            { label: "anggrek_hitam", confidence: 0.041 },
            { label: "kantong_semar", confidence: 0.017 },
          ],
        }
      ),
    });
  });

  await page.route("**/api/narrative", async (route) => {
    const reqBody = route.request().postDataJSON() || {};
    const jenjang = reqBody.jenjang || "SMP";
    const narrativeText =
      jenjang === "SMA"
        ? "Eusideroxylon zwageri (Kayu Ulin) merupakan spesies pohon endemik famili Lauraceae dengan status konservasi Rentan (VU)."
        : "Kayu Ulin adalah pohon khas Kalimantan yang sangat kuat dan tahan lama, sering disebut sebagai kayu besi.";

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        narrative: narrativeText,
        sources: ["Katalog Resmi KonservaBorneo", "IUCN Red List"],
        grounded: true,
        disclaimer: "Narasi ini disusun dari katalog botani terkurasi untuk tujuan edukasi.",
      }),
    });
  });
}

test.describe("KonservaBorneo Web Frontend — Black-Box E2E Tests", () => {
  test("BB-01: Tampilan awal, navigasi antar halaman, dan disclaimer edukasi wajib", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { name: "KonservaBorneo" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Halaman Siswa/i })).toHaveClass(/active/);
    await expect(page.getByRole("heading", { name: "Eksplorasi Flora Kalimantan" })).toBeVisible();

    // Disclaimer batas lingkup wajib tampil di footer
    await expect(page.locator(".disclaimer-card")).toContainText(
      "Bukan alat identifikasi spesies untuk keputusan berisiko tinggi"
    );

    // Navigasi ke Halaman Kurator dan kembali ke Halaman Siswa
    await page.getByRole("button", { name: /Halaman Kurator/i }).click();
    await expect(page.getByRole("heading", { name: "Panel Kurasi & Penerbitan Resmi" })).toBeVisible();

    await page.getByRole("button", { name: /Halaman Siswa/i }).click();
    await expect(page.getByRole("heading", { name: "Eksplorasi Flora Kalimantan" })).toBeVisible();
  });

  test("BB-02: Kondisi tanpa ekstensi MetaMask menampilkan tombol disabled dan pesan panduan", async ({ page }) => {
    await page.goto("/");

    const connectBtn = page.getByRole("button", { name: /Hubungkan MetaMask/i });
    await expect(connectBtn).toBeDisabled();
    await expect(page.getByText("Ekstensi MetaMask belum terdeteksi")).toBeVisible();
    await expect(
      page.getByText(/Silakan hubungkan dompet MetaMask pada bar navigasi atas/i)
    ).toBeVisible();
  });

  test("BB-03: Halaman Siswa — Upload foto flora, inferensi AI, dan pergantian jenjang SMP ke SMA", async ({
    page,
  }) => {
    await setupMockApi(page);
    await page.goto("/");

    const analyzeBtn = page.getByRole("button", { name: /Mulai Identifikasi AI/i });
    await expect(analyzeBtn).toBeDisabled();

    // Upload file foto ulin
    await page.locator("#flora-upload").setInputFiles(SAMPLE_ULIN);
    await expect(page.locator(".file-pill")).toContainText("ulin_1.jpg");
    await expect(analyzeBtn).toBeEnabled();

    await analyzeBtn.click();

    // Verifikasi hasil klasifikasi & narasi SMP
    await expect(page.locator('img[alt="Pratinjau Flora"]')).toBeVisible();
    await expect(page.getByText("✓ Teridentifikasi")).toBeVisible();
    await expect(page.getByText("94.2% Keyakinan")).toBeVisible();
    await expect(page.getByText(/pohon khas Kalimantan yang sangat kuat/i)).toBeVisible();

    // Ganti jenjang ke SMA -> narasi diperbarui
    await page.getByRole("button", { name: /Tingkat SMA/i }).click();
    await expect(page.getByText(/Eusideroxylon zwageri/i)).toBeVisible();
  });

  test("BB-04: Halaman Siswa — Hasil AI dengan confidence rendah/OOD menampilkan badge Tidak Yakin", async ({
    page,
  }) => {
    await setupMockApi(page, {
      classifyResponse: {
        label: "anggrek_hitam",
        confidence: 0.41,
        is_uncertain: true,
        model_version: "MobileNetV2-v1",
        inference_ms: 38,
        top3: [
          { label: "anggrek_hitam", confidence: 0.41 },
          { label: "kantong_semar", confidence: 0.35 },
          { label: "ulin", confidence: 0.24 },
        ],
      },
    });
    await page.goto("/");

    await page.locator("#flora-upload").setInputFiles(SAMPLE_OOD);
    await page.getByRole("button", { name: /Mulai Identifikasi AI/i }).click();

    await expect(page.getByText("⚠️ Tidak Yakin")).toBeVisible();
    await expect(page.getByText("41.0% Keyakinan")).toBeVisible();
  });

  test("BB-05: Halaman Siswa — Error handling saat backend menolak berkas rusak (HTTP 400)", async ({ page }) => {
    await setupMockApi(page, {
      classifyStatus: 400,
      classifyError: "Berkas gambar rusak atau tidak dapat didekode.",
    });
    await page.goto("/");

    await page.locator("#flora-upload").setInputFiles(SAMPLE_ULIN);
    await page.getByRole("button", { name: /Mulai Identifikasi AI/i }).click();

    await expect(page.locator(".alert-banner.warning")).toContainText(
      "Berkas gambar rusak atau tidak dapat didekode."
    );
  });

  test("BB-06: Koneksi wallet pada jaringan tidak didukung (Mainnet) dan fungsi Disconnect", async ({ page }) => {
    await setupMockWallet(page, { chainIdHex: "0x1" }); // Ethereum Mainnet
    await page.goto("/");

    await page.getByRole("button", { name: /Hubungkan MetaMask/i }).click();

    await expect(page.locator(".wallet-address")).toContainText("0xf39F...2266");
    await expect(page.locator(".wallet-network")).toContainText("Ethereum Mainnet");
    await expect(page.getByText(/Jaringan belum didukung/i)).toBeVisible();

    await page.getByRole("button", { name: "Disconnect" }).click();
    await expect(page.getByRole("button", { name: /Hubungkan MetaMask/i })).toBeVisible();
  });

  test("BB-07: Halaman Siswa — Verifikasi kartu on-chain (ditemukan vs tidak ditemukan)", async ({ page }) => {
    await setupMockWallet(page, {
      chainIdHex: "0x7a69", // Hardhat Localhost
      registeredCards: {
        101: {
          maxSupply: 50n,
          totalIssued: 5n,
          tokenURI: "ipfs://bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi",
          version: 1n,
          previousCardId: 0n,
          isApproved: true,
          exists: true,
        },
      },
      balances: {
        [`${MOCK_ACCOUNT.toLowerCase()}_101`]: 2n,
      },
    });
    await page.goto("/");

    await page.getByRole("button", { name: /Hubungkan MetaMask/i }).click();
    await expect(page.locator(".contract-chip")).toContainText("0x5FbDB2315678afecb367f032d93F642f64180aa3");

    // Cek kartu #101 (ada di blockchain)
    const idInput = page.getByPlaceholder(/Masukkan ID Kartu/i);
    await idInput.fill("101");
    await page.getByRole("button", { name: /Periksa di Blockchain/i }).click();

    await expect(page.getByText("✓ Approved On-Chain")).toBeVisible();
    await expect(page.getByText("5 / 50 Kartu Diterbitkan")).toBeVisible();
    await expect(page.getByText("2 Kartu")).toBeVisible();

    // Cek kartu #999 (belum terdaftar)
    await idInput.fill("999");
    await page.getByRole("button", { name: /Periksa di Blockchain/i }).click();

    await expect(page.getByText("Kartu dengan ID #999 belum terdaftar di blockchain.")).toBeVisible();
  });

  test("BB-08: Halaman Kurator — Peringatan tampil jika akun tidak memiliki role Publisher/Curator", async ({
    page,
  }) => {
    await setupMockWallet(page, {
      chainIdHex: "0x7a69",
      isPublisher: false,
      isCurator: false,
      isAdmin: false,
    });
    await page.goto("/");

    await page.getByRole("button", { name: /Hubungkan MetaMask/i }).click();
    await page.getByRole("button", { name: /Halaman Kurator/i }).click();

    await expect(page.getByText(/tidak memiliki role/i)).toBeVisible();
  });

  test("BB-09: Halaman Kurator — Alur penuh AI, koreksi narasi, dan penerbitan NFT (Create -> Approve -> Mint)", async ({
    page,
  }) => {
    await setupMockWallet(page, {
      chainIdHex: "0x7a69",
      isPublisher: true,
      isCurator: true,
    });
    await setupMockApi(page);
    await page.goto("/");

    await page.getByRole("button", { name: /Hubungkan MetaMask/i }).click();
    await page.getByRole("button", { name: /Halaman Kurator/i }).click();

    // Langkah 1: Upload foto & jalankan inferensi
    await page.locator("#curator-upload").setInputFiles(SAMPLE_ULIN);
    await page.getByRole("button", { name: /Jalankan Inferensi AI/i }).click();

    // Langkah 2: Verifikasi textarea narasi & lakukan koreksi kurator
    const textarea = page.locator("textarea.form-textarea");
    await expect(textarea).toBeVisible();
    await textarea.fill("Narasi terkurasi: Kayu Ulin (Eusideroxylon zwageri) merupakan flora khas Kalimantan.");

    // Langkah 3: Isi parameter penerbitan on-chain
    await page.getByPlaceholder("Contoh: 101").fill("101");
    await page.getByPlaceholder("50").fill("50");
    await page.getByPlaceholder("ipfs://bafybei...").fill("ipfs://bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi");
    await page.getByPlaceholder("1", { exact: true }).fill("1");

    await page.getByRole("button", { name: /Eksekusi Otomatis: Create → Approve → Mint/i }).click();

    // Langkah 4: Verifikasi 3 receipt & status akhir kartu (3x tx.wait() perlu waktu polling)
    await expect(page.getByText(/1\. createCard \(Pendaftaran Edisi\)/i)).toBeVisible({ timeout: 20000 });
    await expect(page.getByText(/2\. approveCard \(Persetujuan Kurator & Freeze URI\)/i)).toBeVisible({
      timeout: 20000,
    });
    await expect(page.getByText(/3\. mintCard \(Pencetakan Token Siswa\)/i)).toBeVisible({ timeout: 20000 });
    await expect(page.getByText("🎉 Kartu Resmi Diterbitkan di Blockchain")).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("1 / 50 Kartu")).toBeVisible();
    await expect(page.getByText("1 Kartu")).toBeVisible();
  });

  test("BB-10: Halaman Kurator — Validasi nilai batas input (Card ID = 0) dan revert CardAlreadyExists", async ({
    page,
  }) => {
    await setupMockWallet(page, {
      chainIdHex: "0x7a69",
      isPublisher: true,
      isCurator: true,
      revertCreateWith: "CardAlreadyExists",
    });
    await setupMockApi(page);
    await page.goto("/");

    await page.getByRole("button", { name: /Hubungkan MetaMask/i }).click();
    await page.getByRole("button", { name: /Halaman Kurator/i }).click();

    await page.locator("#curator-upload").setInputFiles(SAMPLE_ULIN);
    await page.getByRole("button", { name: /Jalankan Inferensi AI/i }).click();
    await expect(page.locator("textarea.form-textarea")).toBeVisible();

    // Uji Boundary Value Analysis: Card ID = 0 ditolak di sisi UI
    await page.getByPlaceholder("Contoh: 101").fill("0");
    await page.getByRole("button", { name: /Eksekusi Otomatis: Create → Approve → Mint/i }).click();
    await expect(
      page.getByText("Card ID, Max Supply, dan Mint Amount harus lebih besar dari 0.")
    ).toBeVisible();

    // Uji Revert Smart Contract: Card ID duplikat menampilkan pesan ramah
    await page.getByPlaceholder("Contoh: 101").fill("101");
    await page.getByRole("button", { name: /Eksekusi Otomatis: Create → Approve → Mint/i }).click();
    await expect(
      page.getByText("Card ID sudah digunakan di blockchain. Harap gunakan ID kartu unik lain.")
    ).toBeVisible();
  });
});
