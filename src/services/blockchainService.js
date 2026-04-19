import { ethers } from "ethers";
import { CONTRACT_ADDRESS } from "../config/contract";
import ABI from "../config/abi.json";

let provider;
let signer;
let account;

export async function init() {
  if (!window.ethereum) throw new Error("MetaMask not found! Please install it.");

  // Ensure user is on Sepolia testnet
  await window.ethereum.request({
    method: "wallet_switchEthereumChain",
    params: [{ chainId: "0xaa36a7" }],
  });

  // Use MetaMask provider only (Option 1 - Best Practice)
  // This removes ALL direct fetch/CORS issues to Infura
  provider = new ethers.BrowserProvider(window.ethereum);
  signer = await provider.getSigner();

  const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
  account = accounts[0];
  
  return account;
}

export async function deposit(amountEth) {
  if (!account || !signer) await init();

  const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
  const tx = await contract.deposit({
    value: ethers.parseEther(amountEth.toString())
  });

  // Wait for the transaction to be mined
  const receipt = await tx.wait();
  
  return receipt.hash;
}

export async function getContractBalance() {
  if (!provider) await init();
  
  const balance = await provider.getBalance(CONTRACT_ADDRESS);
  return balance;
}

export { ABI };

export function getAccount() {
  return account;
}