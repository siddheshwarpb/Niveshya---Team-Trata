const { ethers } = require("hardhat");
require("dotenv").config({ path: "../.env" });

async function main() {
  const privateKey = process.env.WALLET_PRIVATE_KEY;
  if (!privateKey) throw new Error("WALLET_PRIVATE_KEY missing in .env");

  const contractAddress = process.env.CONTRACT_ADDRESS;
  if (!contractAddress) throw new Error("CONTRACT_ADDRESS missing in .env");

  const provider = new ethers.JsonRpcProvider("https://sepolia.infura.io/v3/4eb9e1888b954a06956eaae5dbed1726");
  const wallet = new ethers.Wallet(privateKey, provider);

  console.log("Using wallet:", wallet.address);
  console.log("Contract Address:", contractAddress);

  // 1. Get contract instance
  const Escrow = await ethers.getContractFactory("NiveshyaEscrow");
  const contract = Escrow.attach(contractAddress).connect(wallet);

  const initialBalance = await ethers.provider.getBalance(contractAddress);
  console.log("Initial Contract Balance:", ethers.formatEther(initialBalance), "ETH");

  // 2. Simulate Investor Deposit
  console.log("\n--- Simulating Investor Deposit ---");
  const depositAmount = ethers.parseEther("0.001");
  console.log("Depositing 0.001 ETH...");
  
  const depositTx = await contract.deposit({ value: depositAmount });
  console.log("Deposit tx sent:", depositTx.hash);
  await depositTx.wait();
  console.log("✅ Deposit confirmed!");

  const postDepositBalance = await ethers.provider.getBalance(contractAddress);
  console.log("Contract Balance After Deposit:", ethers.formatEther(postDepositBalance), "ETH");

  // 3. Simulate Oracle (Admin) Release
  console.log("\n--- Simulating Admin Approval (Oracle Release) ---");
  console.log("Releasing 0.001 ETH to startup...");
  
  const releaseTx = await contract.releaseTranche(depositAmount);
  console.log("Release tx sent:", releaseTx.hash);
  await releaseTx.wait();
  console.log("✅ Release confirmed!");

  const finalBalance = await ethers.provider.getBalance(contractAddress);
  console.log("Final Contract Balance:", ethers.formatEther(finalBalance), "ETH");

  console.log("\n🎉 End-to-end blockchain flow tested successfully!");
}

main().catch(console.error);
