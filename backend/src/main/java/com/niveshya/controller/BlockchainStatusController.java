package com.niveshya.controller;

import com.niveshya.service.BlockchainService;
import com.niveshya.service.TransactionService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.web3j.protocol.Web3j;

import java.util.Map;

/**
 * GET /blockchain/status
 *
 * Live check against Alchemy/Sepolia node — returns block number,
 * oracle wallet address, contract address, and aggregate tx stats.
 */
@RestController
@RequestMapping("/blockchain")
public class BlockchainStatusController {

    private static final Logger log = LoggerFactory.getLogger(BlockchainStatusController.class);

    @Autowired
    private BlockchainService blockchainService;

    @Autowired
    private TransactionService transactionService;

    @Autowired
    private Web3j web3j;

    @Value("${contract.address}")
    private String contractAddress;

    @GetMapping("/status")
    public ResponseEntity<?> status() {
        try {
            // Live node queries
            String clientVersion = web3j.web3ClientVersion().send().getWeb3ClientVersion();
            String blockNumber   = web3j.ethBlockNumber().send().getBlockNumber().toString();
            String oracleAddress = blockchainService.getOracleAddress();

            long totalTx   = transactionService.getAllTransactions().size();
            long confirmed = transactionService.getAllTransactions().stream()
                    .filter(t -> "CONFIRMED".equals(t.getStatus().name())).count();
            long failed    = transactionService.getAllTransactions().stream()
                    .filter(t -> "FAILED".equals(t.getStatus().name())).count();

            return ResponseEntity.ok(Map.of(
                    "connected",          true,
                    "network",            "Ethereum Sepolia Testnet",
                    "blockNumber",        blockNumber,
                    "nodeVersion",        clientVersion,
                    "oracleWallet",       oracleAddress,
                    "contractAddress",    contractAddress,
                    "explorerContract",   "https://sepolia.etherscan.io/address/" + contractAddress,
                    "totalTransactions",  totalTx,
                    "confirmedTx",        confirmed,
                    "failedTx",           failed
            ));
        } catch (Exception e) {
            log.error("Blockchain status check failed: {}", e.getMessage(), e);
            return ResponseEntity.status(503).body(Map.of(
                    "connected", false,
                    "error",     e.getMessage(),
                    "hint",      "Check ALCHEMY_URL in .env and ensure Sepolia node is reachable"
            ));
        }
    }
}
