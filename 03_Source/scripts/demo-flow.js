// 03_Source/scripts/demo-flow.js
// End-to-End Demo Flow: createCard -> approveCard -> mintCard -> verifikasi state
// Kompatibel dengan ethers v6 dan Hardhat 2.19+

const fs = require("fs");
const path = require("path");

let hre;
try {
  hre = require("hardhat");
} catch (e) {
  try {
    hre = require(path.resolve(__dirname, "../contracts/node_modules/hardhat"));
  } catch (err) {
    try {
      hre = require(path.resolve(__dirname, "../../03_Source/contracts/node_modules/hardhat"));
    } catch (err2) {
      throw e;
    }
  }
}

/**
 * Minimal CLI parser
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith("--")) {
      const key = args[i].slice(2);
      const val = args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : true;
      options[key] = val;
      if (val !== true) i++;
    }
  }
  return options;
}

async function main() {
  const opts = parseArgs();
  const networkName = opts.network || hre.network.name;

  console.log(`\n=============================================================`);
  console.log(`🌿 KONSERVABORNEO — End-to-End Demo Flow (${networkName})`);
  console.log(`=============================================================`);

  const signers = await hre.ethers.getSigners();
  if (signers.length === 0) {
    throw new Error("Tidak ada akun signer yang tersedia.");
  }

  // Gunakan akun default untuk simulasi multi-aktor
  const admin = signers[0];
  const publisher = signers.length > 1 ? signers[1] : signers[0];
  const curator = signers.length > 2 ? signers[2] : signers[0];
  const recipient = opts.to || (signers.length > 3 ? signers[3].address : signers[0].address);

  // Cari file deployment
  const deployPath = path.resolve(__dirname, `../contracts/deployments/${networkName}.json`);
  let contractAddress = null;
  let contractAbi = null;

  if (fs.existsSync(deployPath)) {
    const deployData = JSON.parse(fs.readFileSync(deployPath, "utf-8"));
    contractAddress = deployData.address;
    contractAbi = deployData.abi;
  }

  // Cek apakah kontrak benar-benar ada di network saat ini (misal di in-memory hardhat network)
  let code = "0x";
  if (contractAddress) {
    try {
      code = await hre.ethers.provider.getCode(contractAddress);
    } catch (_) {
      code = "0x";
    }
  }

  if (!contractAddress || code === "0x") {
    console.log(`ℹ️ Kontrak belum aktif di node '${networkName}', melakukan deployment baru...`);
    const deployModule = require("./deploy.js");
    const deployed = await deployModule();
    contractAddress = deployed.address;
    contractAbi = deployed.abi;
  } else {
    console.log(`📌 Memuat kontrak yang sudah ter-deploy di: ${contractAddress}`);
  }

  const contract = new hre.ethers.Contract(contractAddress, contractAbi, admin);

  // Pastikan publisher & curator memiliki role jika berbeda dari admin
  const PUBLISHER_ROLE = await contract.PUBLISHER_ROLE();
  const CURATOR_ROLE = await contract.CURATOR_ROLE();

  if (!(await contract.hasRole(PUBLISHER_ROLE, publisher.address))) {
    console.log(`🔑 Memberikan PUBLISHER_ROLE kepada: ${publisher.address}`);
    const tx = await contract.connect(admin).grantRole(PUBLISHER_ROLE, publisher.address);
    await tx.wait();
  }
  if (!(await contract.hasRole(CURATOR_ROLE, curator.address))) {
    console.log(`🔑 Memberikan CURATOR_ROLE kepada: ${curator.address}`);
    const tx = await contract.connect(admin).grantRole(CURATOR_ROLE, curator.address);
    await tx.wait();
  }

  // Ambil tokenURI dari ipfs-output.json jika ada, atau fallback
  let defaultUri = "ipfs://bafybeidummymetadata4a289c562aeeb77b962b504e8b28e783";
  const ipfsReportPath = path.resolve(__dirname, "ipfs-output.json");
  if (fs.existsSync(ipfsReportPath)) {
    try {
      const ipfsData = JSON.parse(fs.readFileSync(ipfsReportPath, "utf-8"));
      if (ipfsData.metadata && ipfsData.metadata.token_uri) {
        defaultUri = ipfsData.metadata.token_uri;
      }
    } catch (_) {}
  }

  const cardId = BigInt(opts["card-id"] || 101);
  const maxSupply = BigInt(opts["max-supply"] || 50);
  const tokenURI = opts.uri || defaultUri;
  const previousCardId = BigInt(opts["prev-id"] || 0);
  const mintAmount = BigInt(opts.amount || 5);

  console.log(`\n📋 Parameter Uji Kartu:`);
  console.log(`   Card ID      : ${cardId}`);
  console.log(`   Max Supply   : ${maxSupply}`);
  console.log(`   Token URI    : ${tokenURI}`);
  console.log(`   Publisher    : ${publisher.address}`);
  console.log(`   Curator      : ${curator.address}`);
  console.log(`   Recipient    : ${recipient}`);
  console.log(`   Mint Amount  : ${mintAmount}`);

  const txLogs = {};

  // -------------------------------------------------------------
  // LANGKAH 1: Publisher mendaftarkan kartu edukasi (createCard)
  // -------------------------------------------------------------
  console.log(`\n1️⃣ [PUBLISHER] Mendaftarkan kartu edukasi baru (cardId=${cardId})...`);
  let cardExists = false;
  try {
    const cardBefore = await contract.getCard(cardId);
    cardExists = cardBefore.exists;
  } catch (_) {
    cardExists = false;
  }

  if (!cardExists) {
    const txCreate = await contract.connect(publisher).createCard(cardId, maxSupply, tokenURI, previousCardId);
    const receiptCreate = await txCreate.wait();
    txLogs.createCard = {
      txHash: txCreate.hash,
      gasUsed: receiptCreate.gasUsed.toString(),
      blockNumber: receiptCreate.blockNumber,
    };
    console.log(`   ✅ createCard berhasil! (Gas: ${receiptCreate.gasUsed.toString()})`);
  } else {
    console.log(`   ℹ️ cardId ${cardId} sudah terdaftar sebelumnya.`);
  }

  // -------------------------------------------------------------
  // LANGKAH 2: Kurator meninjau & menyetujui kartu (approveCard)
  // -------------------------------------------------------------
  console.log(`\n2️⃣ [CURATOR] Memvalidasi dan menyetujui konten kartu...`);
  const cardState = await contract.getCard(cardId);
  if (!cardState.isApproved) {
    const txApprove = await contract.connect(curator).approveCard(cardId);
    const receiptApprove = await txApprove.wait();
    txLogs.approveCard = {
      txHash: txApprove.hash,
      gasUsed: receiptApprove.gasUsed.toString(),
      blockNumber: receiptApprove.blockNumber,
    };
    console.log(`   ✅ approveCard berhasil disetujui kurator! (Gas: ${receiptApprove.gasUsed.toString()})`);
  } else {
    console.log(`   ℹ️ Kartu ${cardId} sudah disetujui sebelumnya.`);
  }

  // -------------------------------------------------------------
  // LANGKAH 3: Publisher mencetak kartu (mintCard) ke siswa
  // -------------------------------------------------------------
  console.log(`\n3️⃣ [PUBLISHER] Mencetak kartu sebanyak ${mintAmount} unit ke: ${recipient}...`);
  const initialBalance = await contract.balanceOf(recipient, cardId);
  const txMint = await contract.connect(publisher).mintCard(recipient, cardId, mintAmount);
  const receiptMint = await txMint.wait();
  txLogs.mintCard = {
    txHash: txMint.hash,
    gasUsed: receiptMint.gasUsed.toString(),
    blockNumber: receiptMint.blockNumber,
  };
  console.log(`   ✅ mintCard berhasil dicetak! (Gas: ${receiptMint.gasUsed.toString()})`);

  // -------------------------------------------------------------
  // LANGKAH 4: Verifikasi State & Integritas Aturan Kontrak
  // -------------------------------------------------------------
  console.log(`\n4️⃣ Verifikasi State & Integritas Blockchain:`);
  const cardAfter = await contract.getCard(cardId);
  const finalBalance = await contract.balanceOf(recipient, cardId);

  console.log(`   • Status Approval : ${cardAfter.isApproved} (Wajib: true)`);
  console.log(`   • Total Diterbitkan: ${cardAfter.totalIssued.toString()} / ${cardAfter.maxSupply.toString()}`);
  console.log(`   • Saldo Penerima   : ${finalBalance.toString()}`);
  console.log(`   • Versi Kartu      : ${cardAfter.version.toString()}`);
  console.log(`   • Token URI Aktif  : ${cardAfter.tokenURI}`);

  if (!cardAfter.isApproved) {
    throw new Error("Verifikasi GAGAL: Kartu belum disetujui.");
  }
  if (finalBalance - initialBalance !== mintAmount) {
    throw new Error(`Verifikasi GAGAL: Selisih saldo (${finalBalance - initialBalance}) != mintAmount (${mintAmount}).`);
  }

  // Simpan hasil demo ke JSON
  const demoReport = {
    title: "KonservaBorneo — End-to-End Demo Flow Receipt",
    timestamp: new Date().toISOString(),
    network: networkName,
    contractAddress: contractAddress,
    actors: {
      admin: admin.address,
      publisher: publisher.address,
      curator: curator.address,
      recipient: recipient,
    },
    cardData: {
      cardId: cardId.toString(),
      maxSupply: maxSupply.toString(),
      tokenURI: tokenURI,
      version: cardAfter.version.toString(),
      isApproved: cardAfter.isApproved,
      totalIssued: cardAfter.totalIssued.toString(),
    },
    mintingResult: {
      mintAmount: mintAmount.toString(),
      recipientBalance: finalBalance.toString(),
    },
    transactions: txLogs,
    status: "SUKSES_TERVERIFIKASI",
  };

  const reportPath1 = path.resolve(__dirname, "demo-flow-output.json");
  fs.writeFileSync(reportPath1, JSON.stringify(demoReport, null, 2), "utf-8");
  console.log(`\n📄 Laporan demo disimpan di: ${reportPath1}`);

  const reportPath2 = path.resolve(__dirname, "../../05_Test_dan_Deployment/integrasi/demo-flow-output.json");
  const reportDir2 = path.dirname(reportPath2);
  if (!fs.existsSync(reportDir2)) {
    fs.mkdirSync(reportDir2, { recursive: true });
  }
  fs.writeFileSync(reportPath2, JSON.stringify(demoReport, null, 2), "utf-8");
  console.log(`📄 Salinan laporan demo disimpan di: ${reportPath2}`);

  console.log(`\n🎉 End-to-End Demo Flow SELESAI DENGAN SUKSES!`);
  return demoReport;
}

if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("\n❌ Demo Flow GAGAL:\n", error);
      process.exit(1);
    });
}

module.exports = main;
