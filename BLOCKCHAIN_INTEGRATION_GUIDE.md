 # Niveshya — Complete Blockchain Integration Guide
## Spring Boot ↔ Ethereum Sepolia

> After analyzing your full codebase, the good news is: **your backend code is almost complete**.
> The blockchain plumbing (Web3Config, BlockchainService, TransactionService, EscrowController) is already written.
> You just need to wire up real credentials, deploy a smart contract, switch to PostgreSQL, and fix a few gaps.
> This guide tells you exactly what to do, step by step.

---

## WHAT ALREADY EXISTS IN YOUR CODE

| File | Status | What it does |
|------|--------|--------------|
| `Web3Config.java` | ✅ Done | Reads `alchemy.url` + `wallet.private.key`, creates Web3j + Credentials beans |
| `BlockchainService.java` | ✅ Done | Calls `releaseTranche(uint256)` on-chain, returns tx hash |
| `TransactionService.java` | ✅ Done | Saves PENDING → CONFIRMED/FAILED records to DB |
| `EscrowController.java` | ✅ Done | `POST /escrow/release` endpoint |
| `MilestoneApprovalController.java` | ✅ Done | `POST /milestone/approve` endpoint |
| `TransactionController.java` | ✅ Done | `GET /transactions` endpoint |
| `InvestorController.java` | ✅ Done | `POST /investor/invest` records MetaMask investments |
| `TransactionRecord.java` | ✅ Done | DB entity for blockchain tx records |
| `application.properties` | ❌ Placeholder | Has dummy keys — needs real values via env vars |
| Smart Contract | ❌ Missing | Not deployed yet — needs to be written + deployed |
| PostgreSQL config | ❌ Missing | Still using H2 in-memory — data lost on restart |

---

## STEP 1 — Get Your Tools Ready

Install these if you don't have them:

```bash
# Node.js (for Hardhat — Ethereum dev tool)
node -v   # should be v18+

# Install Hardhat globally
npm install -g hardhat

# PostgreSQL
sudo apt install postgresql postgresql-contrib
```

---

## STEP 2 — Set Up PostgreSQL

```bash
# Start PostgreSQL
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Create database and user
sudo -u postgres psql

# Inside psql shell:
CREATE DATABASE niveshya;
CREATE USER postgres WITH PASSWORD 'postgres';
GRANT ALL PRIVILEGES ON DATABASE niveshya TO postgres;
\q
```

Verify it works:
```bash
psql -U postgres -d niveshya -c "\dt"
# Should say "No relations found" (empty DB, that's correct)
```

---

## STEP 3 — Get Alchemy RPC URL (Free)

1. Go to https://dashboard.alchemy.com
2. Create a free account
3. Click **"Create App"**
4. Chain: **Ethereum**, Network: **Sepolia**
5. Click your app → **"API Key"** → copy the HTTPS URL
6. It looks like: `https://eth-sepolia.g.alchemy.com/v2/abc123xyz...`

---

## STEP 4 — Get a Backend Wallet (Oracle Wallet)

This is NOT your personal MetaMask. It's a dedicated backend wallet that the smart contract trusts.

**Option A — Create new wallet with MetaMask:**
1. Open MetaMask → click your account name at top
2. Click **"Add account or hardware wallet"** → **"Add a new account"**
3. Name it "Niveshya Oracle Backend"
4. Click the 3 dots → **"Account details"** → **"Show private key"**
5. Enter password → copy the private key (starts with `0x`)

**Option B — Generate via Node.js (safer for backend):**
```bash
node -e "const {Wallet} = require('ethers'); const w = Wallet.createRandom(); console.log('Address:', w.address); console.log('PrivateKey:', w.privateKey);"
```

**Fund it with Sepolia ETH (for gas fees):**
1. Go to https://sepoliafaucet.com
2. Connect MetaMask, switch to Sepolia network
3. Paste your oracle wallet address
4. Get 0.5 Sepolia ETH (free testnet)

---

## STEP 5 — Write and Deploy the Smart Contract

Create a new folder for the contract (outside your Spring Boot project):

```bash
mkdir ~/niveshya-contract
cd ~/niveshya-contract
npm init -y
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox dotenv
npx hardhat init
# Choose: "Create an empty hardhat.config.js"
```

Create the contract file:

```bash
mkdir contracts
```

Create `contracts/NiveshyaEscrow.sol`:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * NiveshyaEscrow
 *
 * Investors deposit ETH into this contract via MetaMask.
 * Only the authorised backend oracle can call releaseTranche()
 * to release funds to the startup wallet.
 */
contract NiveshyaEscrow {

    address public owner;           // Deployer (you)
    address public oracleBackend;   // Spring Boot backend wallet
    address public startupWallet;   // Where funds go on release

    event Deposited(address indexed investor, uint256 amount);
    event TrancheReleased(uint256 amount, string milestoneId, address to);

    modifier onlyOracle() {
        require(msg.sender == oracleBackend, "Only oracle backend can call this");
        _;
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner");
        _;
    }

    constructor(address _oracleBackend, address _startupWallet) {
        owner = msg.sender;
        oracleBackend = _oracleBackend;
        startupWallet = _startupWallet;
    }

    // Investors call this via MetaMask to deposit ETH
    function deposit() external payable {
        require(msg.value > 0, "Must send ETH");
        emit Deposited(msg.sender, msg.value);
    }

    // Spring Boot calls this when admin approves a milestone
    function releaseTranche(uint256 amountWei) external onlyOracle {
        require(amountWei > 0, "Amount must be > 0");
        require(address(this).balance >= amountWei, "Insufficient contract balance");

        (bool success, ) = startupWallet.call{value: amountWei}("");
        require(success, "Transfer failed");

        emit TrancheReleased(amountWei, "milestone", startupWallet);
    }

    // View contract balance
    function getBalance() external view returns (uint256) {
        return address(this).balance;
    }

    // Owner can update oracle address if needed
    function setOracleBackend(address _newOracle) external onlyOwner {
        oracleBackend = _newOracle;
    }

    // Owner can update startup wallet
    function setStartupWallet(address _newWallet) external onlyOwner {
        startupWallet = _newWallet;
    }
}
```

Create `.env` in the contract folder:

```bash
# ~/niveshya-contract/.env
ALCHEMY_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY_HERE
ORACLE_PRIVATE_KEY=0xYOUR_ORACLE_WALLET_PRIVATE_KEY
STARTUP_WALLET=0xYOUR_STARTUP_WALLET_ADDRESS
```

Create `hardhat.config.js`:

```javascript
require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

module.exports = {
  solidity: "0.8.20",
  networks: {
    sepolia: {
      url: process.env.ALCHEMY_URL,
      accounts: [process.env.ORACLE_PRIVATE_KEY]
    }
  }
};
```

Create `scripts/deploy.js`:

```javascript
const hre = require("hardhat");
require("dotenv").config();

async function main() {
  const oracleAddress = new hre.ethers.Wallet(process.env.ORACLE_PRIVATE_KEY).address;
  const startupWallet = process.env.STARTUP_WALLET;

  console.log("Deploying NiveshyaEscrow...");
  console.log("Oracle backend address:", oracleAddress);
  console.log("Startup wallet:", startupWallet);

  const Escrow = await hre.ethers.getContractFactory("NiveshyaEscrow");
  const escrow = await Escrow.deploy(oracleAddress, startupWallet);

  await escrow.waitForDeployment();

  const address = await escrow.getAddress();
  console.log("✅ Contract deployed at:", address);
  console.log("Sepolia Explorer:", `https://sepolia.etherscan.io/address/${address}`);
  console.log("\nCopy this address into your backend .env as CONTRACT_ADDRESS");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
```

Deploy:

```bash
npx hardhat run scripts/deploy.js --network sepolia
```

You'll see:
```
✅ Contract deployed at: 0xABC123...
```

**Copy that address — that's your CONTRACT_ADDRESS.**

---

## STEP 6 — Create Backend `.env` File

In your Spring Boot backend folder, create a file called `.env`:

```bash
# /Niveshya/backend/.env

# Alchemy RPC URL (from Step 3)
ALCHEMY_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY_HERE

# Oracle backend wallet private key (from Step 4, starts with 0x)
WALLET_PRIVATE_KEY=0xYOUR_ORACLE_PRIVATE_KEY_HERE

# Deployed contract address (from Step 5)
CONTRACT_ADDRESS=0xYOUR_DEPLOYED_CONTRACT_ADDRESS

# Startup wallet (receives funds on milestone release)
STARTUP_WALLET=0xYOUR_STARTUP_WALLET_ADDRESS

# PostgreSQL (from Step 2)
DB_URL=jdbc:postgresql://localhost:5432/niveshya
DB_USER=postgres
DB_PASS=postgres
```

---

## STEP 7 — Update application.properties

Replace the entire contents of `backend/src/main/resources/application.properties` with this:

```properties
# ============================================================
# Niveshya Backend — application.properties
# All secrets come from environment variables
# ============================================================

# Blockchain
alchemy.url=${ALCHEMY_URL}
wallet.private.key=${WALLET_PRIVATE_KEY}
contract.address=${CONTRACT_ADDRESS}
startup.wallet=${STARTUP_WALLET}

# PostgreSQL
spring.datasource.url=${DB_URL}
spring.datasource.username=${DB_USER}
spring.datasource.password=${DB_PASS}
spring.datasource.driver-class-name=org.postgresql.Driver

# JPA / Hibernate
spring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect
spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=false
spring.jpa.open-in-view=false

# Server
server.port=8080

# CORS
cors.allowed-origins=http://localhost:5173,http://localhost:3000

# Logging
logging.level.com.niveshya=INFO
logging.level.org.web3j=WARN
```

---

## STEP 8 — Load `.env` into Spring Boot

Spring Boot does NOT automatically read `.env` files. You need to load them in your startup script.

Update your `start.sh` to export env vars before starting Spring Boot:

```bash
# Add this block BEFORE the Spring Boot start line in start.sh

# Load backend .env
if [ -f "$PROJECT_DIR/backend/.env" ]; then
  log "Loading backend environment variables..."
  set -a
  source "$PROJECT_DIR/backend/.env"
  set +a
  ok "Backend .env loaded"
else
  err "backend/.env not found! Create it with your secrets."
  exit 1
fi
```

The full updated start.sh Spring Boot section should look like:

```bash
log "Starting Spring Boot on :8080 ..."
cd "$PROJECT_DIR/backend"

# Load secrets
set -a
source .env
set +a

"$MVN" spring-boot:run -q &
SPRING_PID=$!
```

---

## STEP 9 — Fix the Role Case Bug (From Earlier Analysis)

In `src/store/slices/authSlice.js`, update `setAuth`:

```javascript
setAuth(state, action) {
  state.token = action.payload.token
  state.profile = action.payload.profile
  state.user = action.payload.profile
  state.role = action.payload.profile?.role?.toLowerCase() ?? null  // ← ADD .toLowerCase()
  state.loading = false
},
```

---

## STEP 10 — Add `InvestmentRepository` Missing Method

Check `InvestmentRepository.java` — it needs a `findByInvestorId` method. Open the file and ensure it has:

```java
package com.niveshya.repository;

import com.niveshya.model.Investment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface InvestmentRepository extends JpaRepository<Investment, Long> {
    List<Investment> findByInvestorId(Long investorId);
    List<Investment> findByStartupId(Long startupId);
}
```

---

## STEP 11 — Add `releaseTranche` Call with milestoneId to MilestoneController

Your `MilestoneController.java` currently handles proof submission but does NOT call `releaseTranche` on approval. Add this endpoint to `MilestoneController.java`:

```java
// Add this import at the top
import com.niveshya.service.TransactionService;
import org.web3j.utils.Convert;
import java.math.BigDecimal;
import java.math.BigInteger;

// Add this autowire
@Autowired
private TransactionService transactionService;

// Add this new endpoint
@PostMapping("/{milestoneId}/approve")
public ResponseEntity<?> approveAndRelease(
        @PathVariable Long milestoneId,
        @RequestBody(required = false) java.util.Map<String, Object> body) {

    Optional<Milestone> mOpt = milestoneRepo.findById(milestoneId);
    if (mOpt.isEmpty()) return ResponseEntity.notFound().build();

    Milestone m = mOpt.get();

    // Update milestone status
    m.setStatus("APPROVED");
    milestoneRepo.save(m);

    // Release funds on blockchain
    try {
        BigInteger amountWei = new BigInteger(m.getAmountWei());
        String startupName = m.getStartupProfile().getCompanyName();

        TransactionRecord record = transactionService.releaseMilestoneFunds(
            milestoneId.toString(), startupName, amountWei
        );

        m.setStatus("FUNDED");
        milestoneRepo.save(m);

        return ResponseEntity.ok(java.util.Map.of(
            "milestone", m,
            "txHash", record.getTxHash(),
            "explorerUrl", record.getExplorerUrl(),
            "status", record.getStatus()
        ));
    } catch (Exception e) {
        return ResponseEntity.status(500).body(java.util.Map.of(
            "error", "Milestone approved but blockchain release failed: " + e.getMessage()
        ));
    }
}
```

---

## STEP 12 — Add `/blockchain/status` Endpoint

Create `backend/src/main/java/com/niveshya/controller/BlockchainStatusController.java`:

```java
package com.niveshya.controller;

import com.niveshya.service.BlockchainService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.web3j.protocol.Web3j;

import java.util.Map;

@RestController
@RequestMapping("/blockchain")
public class BlockchainStatusController {

    @Autowired
    private BlockchainService blockchainService;

    @Autowired
    private Web3j web3j;

    @Value("${contract.address}")
    private String contractAddress;

    @GetMapping("/status")
    public ResponseEntity<?> getStatus() {
        try {
            String clientVersion = web3j.web3ClientVersion().send().getWeb3ClientVersion();
            String blockNumber = web3j.ethBlockNumber().send().getBlockNumber().toString();

            return ResponseEntity.ok(Map.of(
                "connected", true,
                "network", "Sepolia",
                "blockNumber", blockNumber,
                "oracleAddress", blockchainService.getOracleAddress(),
                "contractAddress", contractAddress,
                "nodeVersion", clientVersion
            ));
        } catch (Exception e) {
            return ResponseEntity.status(503).body(Map.of(
                "connected", false,
                "error", e.getMessage()
            ));
        }
    }
}
```

Also add `/blockchain/status` to the SecurityConfig permitted routes:

```java
// In SecurityConfig.java, update this line:
.requestMatchers("/auth/**", "/h2-console/**", "/", "/health", "/blockchain/status").permitAll()
```

---

## STEP 13 — How the Full Flow Works (End to End)

```
INVEST FLOW (MetaMask → DB):
─────────────────────────────
1. Investor opens ExploreStartups page
2. Clicks "Invest" → MetaMask popup appears
3. MetaMask calls contract.deposit() with ETH
4. ETH lands in the smart contract on Sepolia
5. Frontend gets txHash from MetaMask
6. Frontend calls: POST /investor/invest
   Body: { startupId, amountWei, transactionHash }
7. Spring Boot saves investment to PostgreSQL
   status = "CONFIRMED"

MILESTONE APPROVAL FLOW (Admin → Blockchain):
───────────────────────────────────────────────
1. Startup submits proof → PUT /milestone/{id}/proof
2. AI engine evaluates → status = "PROOF_SUBMITTED"
3. Admin opens MilestoneReview page, sees pending milestones
4. Admin clicks "Approve & Release"
5. Frontend calls: POST /milestone/{id}/approve
6. Spring Boot:
   a. Updates milestone.status = "APPROVED"
   b. Reads milestone.amountWei from DB
   c. Calls BlockchainService.releaseTranche(amountWei)
   d. BlockchainService encodes releaseTranche(uint256) call
   e. Signs and broadcasts transaction to Sepolia
   f. Gets txHash back
   g. Saves TransactionRecord { txHash, status=CONFIRMED }
   h. Updates milestone.status = "FUNDED"
7. Frontend shows txHash + Etherscan link to admin
```

---

## STEP 14 — Test Everything

**Test 1: Is backend connected to blockchain?**
```bash
curl http://localhost:8080/blockchain/status
# Should return: { "connected": true, "blockNumber": "...", ... }
```

**Test 2: Is PostgreSQL working?**
```bash
curl http://localhost:8080/health
psql -U postgres -d niveshya -c "SELECT * FROM users;"
# Should show seeded demo users
```

**Test 3: Manual escrow release (without frontend)**
```bash
curl -X POST "http://localhost:8080/escrow/release?amountEth=0.001&milestoneId=test-123&startupName=TestStartup"
# Should return: { "txHash": "0x...", "explorerUrl": "https://sepolia.etherscan.io/tx/0x..." }
```

**Test 4: Check the transaction on Etherscan**
- Take the `explorerUrl` from the response above
- Open it in browser
- You should see the transaction on Sepolia testnet

**Test 5: Check all recorded transactions**
```bash
curl http://localhost:8080/transactions
# Returns list of all blockchain transactions saved to DB
```

---

## STEP 15 — Common Errors and Fixes

| Error | Cause | Fix |
|-------|-------|-----|
| `Connection refused 8080` | Spring Boot not running | Run `bash start.sh` |
| `Smart contract call failed: insufficient funds` | Oracle wallet has no Sepolia ETH | Go to sepoliafaucet.com and fund the oracle wallet |
| `Only oracle backend can call this` | Wrong private key in .env | The WALLET_PRIVATE_KEY must match the address passed to constructor when deploying |
| `HikariPool: Connection refused` | PostgreSQL not running | `sudo systemctl start postgresql` |
| `alchemy.url: Could not resolve placeholder` | .env not loaded | Ensure `source .env` runs before `mvn spring-boot:run` |
| `Network error` on login | Role case mismatch | Apply the fix in Step 9 |
| `Table users does not exist` | JPA hasn't created tables | Set `spring.jpa.hibernate.ddl-auto=update` in properties |

---

## QUICK REFERENCE — File Locations

```
Niveshya/
├── backend/
│   ├── .env                          ← CREATE THIS (Step 6)
│   └── src/main/resources/
│       └── application.properties    ← UPDATE THIS (Step 7)
│   └── src/main/java/com/niveshya/
│       ├── controller/
│       │   ├── BlockchainStatusController.java   ← CREATE THIS (Step 12)
│       │   ├── MilestoneController.java          ← ADD approve endpoint (Step 11)
│       │   └── SecurityConfig.java               ← ADD /blockchain/status (Step 12)
│       └── repository/
│           └── InvestmentRepository.java         ← VERIFY methods (Step 10)
├── start.sh                          ← ADD env loading (Step 8)
└── src/store/slices/authSlice.js     ← ADD .toLowerCase() (Step 9)

~/niveshya-contract/                  ← CREATE THIS FOLDER (Step 5)
├── contracts/NiveshyaEscrow.sol
├── scripts/deploy.js
├── hardhat.config.js
└── .env
```

---

## CHECKLIST

- [ ] PostgreSQL installed and `niveshya` database created
- [ ] Alchemy account created, Sepolia app made, URL copied
- [ ] Oracle wallet created and funded with Sepolia ETH from faucet
- [ ] Smart contract written, deployed, address noted
- [ ] `backend/.env` created with all 7 values filled
- [ ] `application.properties` updated to use `${ENV_VAR}` and PostgreSQL
- [ ] `start.sh` updated to `source .env` before starting Spring Boot
- [ ] Auth role bug fixed (`.toLowerCase()`)
- [ ] `BlockchainStatusController.java` created
- [ ] `GET /blockchain/status` returns `"connected": true`
- [ ] `POST /escrow/release` returns a real txHash
- [ ] Transaction visible on https://sepolia.etherscan.io
