const hre = require("hardhat");
require("dotenv").config({ path: "../.env" }); // reads the root .env

async function main() {
  const ORACLE_PRIVATE_KEY = process.env.WALLET_PRIVATE_KEY;
  const STARTUP_WALLET = process.env.STARTUP_WALLET;

  if (!ORACLE_PRIVATE_KEY || !STARTUP_WALLET) {
    throw new Error(
      "WALLET_PRIVATE_KEY and STARTUP_WALLET must be set in .env"
    );
  }

  // Derive oracle address from private key
  const oracleWallet = new hre.ethers.Wallet(ORACLE_PRIVATE_KEY);
  const oracleAddress = oracleWallet.address;

  console.log("=".repeat(60));
  console.log("  Deploying NiveshyaEscrow to Sepolia...");
  console.log("=".repeat(60));
  console.log("  Oracle backend address :", oracleAddress);
  console.log("  Startup wallet address :", STARTUP_WALLET);
  console.log("=".repeat(60));

  const Escrow = await hre.ethers.getContractFactory("NiveshyaEscrow");
  const escrow = await Escrow.deploy(oracleAddress, STARTUP_WALLET);

  console.log("  Waiting for deployment...");
  await escrow.waitForDeployment();

  const address = await escrow.getAddress();

  console.log("\n✅  Contract deployed!");
  console.log("  CONTRACT_ADDRESS =", address);
  console.log(
    "  Sepolia Explorer  : https://sepolia.etherscan.io/address/" + address
  );
  console.log("\n👉  Update your backend .env:");
  console.log("     CONTRACT_ADDRESS=" + address);
  console.log("=".repeat(60));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
