require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

const RPC_URL = "https://sepolia.infura.io/v3/4eb9e1888b954a06956eaae5dbed1726";
const PRIVATE_KEY = "0xbb86c0a4e59e7a01672fcb0706d089e058d2ceb5c60ddbf4f5272a31050be848";

module.exports = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    sepolia: {
      url: RPC_URL,
      accounts: [PRIVATE_KEY],
      chainId: 11155111,
    },
  },
};

console.log("RPC:", RPC_URL);
console.log("PK:", PRIVATE_KEY ? "loaded" : "missing");