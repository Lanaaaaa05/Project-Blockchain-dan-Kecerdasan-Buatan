require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

// RPC URL dan private key dibaca dari .env — JANGAN hardcode secret.
const SEPOLIA_RPC_URL = process.env.SEPOLIA_RPC_URL || "";
const DEPLOYER_PRIVATE_KEY = process.env.DEPLOYER_PRIVATE_KEY || "0x" + "0".repeat(64);

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.24",
    settings: {
      evmVersion: "cancun",
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    // Jaringan lokal Hardhat (default chainId 31337)
    localhost: {
      url: "http://127.0.0.1:8545",
    },
    // Sepolia testnet (chainId 11155111)
    sepolia: {
      url: SEPOLIA_RPC_URL,
      accounts: DEPLOYER_PRIVATE_KEY !== ("0x" + "0".repeat(64))
        ? [DEPLOYER_PRIVATE_KEY]
        : [],
    },
  },
};
