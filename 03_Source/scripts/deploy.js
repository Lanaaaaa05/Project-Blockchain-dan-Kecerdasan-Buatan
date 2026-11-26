// scripts/deploy.js
// Deploy KonservaCard (ERC-1155 + AccessControl) contract
// Kompatibel dengan ethers v6 dan Hardhat 2.19+

const fs = require("fs");
const path = require("path");

// Resolve hardhat secara dinamis (mendukung eksekusi dari root maupun subfolder contracts)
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
 * Minimal .env loader - membaca .env dari root atau contracts/.env jika ada
 */
function loadEnv() {
  const possiblePaths = [
    path.resolve(__dirname, "../../.env"),
    path.resolve(__dirname, "../contracts/.env"),
    path.resolve(__dirname, "../.env"),
    path.resolve(__dirname, ".env"),
  ];

  for (const envPath of possiblePaths) {
    if (fs.existsSync(envPath)) {
      const lines = fs.readFileSync(envPath, "utf-8").split(/\r?\n/);
      for (const line of lines) {
        if (!line || line.startsWith("#")) continue;
        const idx = line.indexOf("=");
        if (idx === -1) continue;
        const key = line.slice(0, idx).trim();
        const val = line.slice(idx + 1).trim();
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
      break;
    }
  }
}

loadEnv();

async function main() {
  const networkName = hre.network.name;
  console.log(`\n==================================================`);
  console.log(`🚀 Deploying KonservaCard ke jaringan: "${networkName}"`);
  console.log(`==================================================`);

  const signers = await hre.ethers.getSigners();
  if (signers.length === 0) {
    throw new Error("Tidak ditemukan signer / account untuk melakukan deployment.");
  }
  const deployer = signers[0];
  console.log(`👤 Deployer address: ${deployer.address}`);

  // Deploy kontrak dengan constructor argument: admin = deployer.address
  const KonservaCardFactory = await hre.ethers.getContractFactory("KonservaCard", deployer);
  console.log(`📦 Mengirim transaksi deployment...`);
  const contract = await KonservaCardFactory.deploy(deployer.address);
  await contract.waitForDeployment();

  const contractAddress = await contract.getAddress();
  const deployTx = contract.deploymentTransaction();
  const receipt = await deployTx.wait();

  console.log(`✅ Kontrak berhasil di-deploy pada alamat: ${contractAddress}`);
  console.log(`   Transaction Hash : ${deployTx.hash}`);
  console.log(`   Gas Terpakai     : ${receipt ? receipt.gasUsed.toString() : "N/A"}`);
  console.log(`   Block Number     : ${receipt ? receipt.blockNumber : "N/A"}`);

  // Otomatis assign peran tambahan jika didefinisikan di environment
  const publisherAddr = process.env.PUBLISHER_ADDRESS;
  const curatorAddr = process.env.CURATOR_ADDRESS;

  if (publisherAddr && publisherAddr.toLowerCase() !== deployer.address.toLowerCase()) {
    const PUBLISHER_ROLE = await contract.PUBLISHER_ROLE();
    const tx = await contract.grantRole(PUBLISHER_ROLE, publisherAddr);
    await tx.wait();
    console.log(`🔑 Role PUBLISHER_ROLE diberikan kepada: ${publisherAddr}`);
  }

  if (curatorAddr && curatorAddr.toLowerCase() !== deployer.address.toLowerCase()) {
    const CURATOR_ROLE = await contract.CURATOR_ROLE();
    const tx = await contract.grantRole(CURATOR_ROLE, curatorAddr);
    await tx.wait();
    console.log(`🔑 Role CURATOR_ROLE diberikan kepada: ${curatorAddr}`);
  }

  // Simpan artefak deployment ke file JSON
  const deploymentsDir = path.resolve(__dirname, "../../03_Source/contracts/deployments");
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  const outPath = path.join(deploymentsDir, `${networkName}.json`);
  const deploymentInfo = {
    network: networkName,
    address: contractAddress,
    deployer: deployer.address,
    transactionHash: deployTx.hash,
    gasUsed: receipt ? receipt.gasUsed.toString() : "0",
    blockNumber: receipt ? receipt.blockNumber : 0,
    deployedAt: new Date().toISOString(),
    roles: {
      admin: deployer.address,
      publisher: publisherAddr || deployer.address,
      curator: curatorAddr || deployer.address,
    },
    abi: JSON.parse(contract.interface.formatJson()),
  };

  fs.writeFileSync(outPath, JSON.stringify(deploymentInfo, null, 2), "utf-8");
  console.log(`📄 Metadata deployment disimpan di: ${outPath}`);

  // Simpan juga salinan log ke folder 05_Test_dan_Deployment/blockchain/
  const logDir = path.resolve(__dirname, "../../05_Test_dan_Deployment/blockchain");
  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
  }
  const logPath = path.join(logDir, `deployment_${networkName}.json`);
  fs.writeFileSync(logPath, JSON.stringify(deploymentInfo, null, 2), "utf-8");
  console.log(`📄 Salinan log deployment disimpan di: ${logPath}\n`);

  return deploymentInfo;
}

if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("\n❌ Deployment GAGAL:\n", error);
      process.exit(1);
    });
}

module.exports = main;
