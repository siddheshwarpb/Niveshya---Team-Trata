package com.niveshya.controller;

import com.niveshya.model.Investment;
import com.niveshya.model.InvestorProfile;
import com.niveshya.model.StartupProfile;
import com.niveshya.model.TransactionRecord;
import com.niveshya.repository.InvestmentRepository;
import com.niveshya.repository.InvestorProfileRepository;
import com.niveshya.repository.StartupProfileRepository;
import com.niveshya.repository.TransactionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;

/**
 * POST /invest/deposit
 *
 * Called after the investor completes a MetaMask transaction on the frontend.
 * Stores the investment record with status=DEPOSITED and creates a
 * blockchain_transactions record with type=DEPOSIT.
 *
 * The frontend sends: { investorId, startupId, amountWei, txHash }
 */
@RestController
@RequestMapping("/invest")
public class InvestmentController {

    private static final Logger log = LoggerFactory.getLogger(InvestmentController.class);

    @Autowired
    private InvestmentRepository investmentRepository;

    @Autowired
    private InvestorProfileRepository investorProfileRepository;

    @Autowired
    private StartupProfileRepository startupProfileRepository;

    @Autowired
    private TransactionRepository transactionRepository;

    @Value("${contract.address}")
    private String contractAddress;

    /**
     * Record an on-chain investor deposit (already broadcast via MetaMask).
     *
     * Body: {
     *   "investorId": 1,
     *   "startupId":  2,
     *   "amountWei":  "10000000000000000",
     *   "txHash":     "0x..."
     * }
     */
    @PostMapping("/deposit")
    public ResponseEntity<?> recordDeposit(@RequestBody Map<String, Object> body) {

        String txHash   = (String) body.get("txHash");
        String amountWei = body.get("amountWei") != null ? body.get("amountWei").toString() : null;

        if (txHash == null || txHash.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "txHash is required"));
        }
        if (amountWei == null || amountWei.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "amountWei is required"));
        }

        // Resolve investor
        InvestorProfile investor = null;
        if (body.get("investorId") != null) {
            Long investorId = Long.parseLong(body.get("investorId").toString());
            Optional<InvestorProfile> optInv = investorProfileRepository.findById(investorId);
            if (optInv.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Investor not found: " + investorId));
            }
            investor = optInv.get();
        }

        // Resolve startup
        StartupProfile startup = null;
        if (body.get("startupId") != null) {
            Long startupId = Long.parseLong(body.get("startupId").toString());
            Optional<StartupProfile> optSt = startupProfileRepository.findById(startupId);
            if (optSt.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Startup not found: " + startupId));
            }
            startup = optSt.get();
        }

        // Persist investment
        Investment investment = new Investment();
        investment.setInvestor(investor);
        investment.setStartup(startup);
        investment.setAmountWei(amountWei);
        investment.setTransactionHash(txHash);
        investment.setStatus("DEPOSITED");
        investment.setInvestedAt(LocalDateTime.now());
        investmentRepository.save(investment);
        log.info("Investment recorded: txHash={}, amountWei={}", txHash, amountWei);

        // Persist blockchain tx record (type=DEPOSIT in milestoneId field for traceability)
        TransactionRecord txRecord = new TransactionRecord(
                "DEPOSIT",
                startup != null ? startup.getCompanyName() : "Unknown",
                new java.math.BigInteger(amountWei),
                contractAddress
        );
        txRecord.setTxHash(txHash);
        txRecord.setExplorerUrl("https://sepolia.etherscan.io/tx/" + txHash);
        txRecord.setStatus(TransactionRecord.TxStatus.CONFIRMED);
        transactionRepository.save(txRecord);
        log.info("Blockchain deposit tx record saved: {}", txHash);

        return ResponseEntity.ok(Map.of(
                "message",     "Deposit recorded successfully",
                "txHash",      txHash,
                "explorerUrl", "https://sepolia.etherscan.io/tx/" + txHash,
                "amountWei",   amountWei,
                "status",      "DEPOSITED"
        ));
    }
}
