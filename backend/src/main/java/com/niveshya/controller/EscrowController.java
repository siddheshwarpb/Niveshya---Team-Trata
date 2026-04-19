package com.niveshya.controller;

import com.niveshya.model.TransactionRecord;
import com.niveshya.service.TransactionService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.web3j.utils.Convert;

import java.math.BigDecimal;
import java.math.BigInteger;
import java.util.Map;

/**
 * POST /escrow/release — Directly release a fund tranche on-chain.
 *
 * This is the low-level endpoint. For admin-driven approvals, prefer
 * /milestone/approve (MilestoneApprovalController), which also accepts
 * the startup name and milestone linkage.
 */
@RestController
@RequestMapping("/escrow")
public class EscrowController {

    private static final Logger log = LoggerFactory.getLogger(EscrowController.class);

    @Autowired
    private TransactionService transactionService;

    /**
     * Release funds on-chain.
     *
     * @param amountEth  Amount in ETH (e.g. 0.01)
     * @param milestoneId Optional Supabase milestone UUID for record linking
     * @param startupName Optional company name for record display
     */
    @PostMapping("/release")
    public ResponseEntity<?> releaseFunds(
            @RequestParam double amountEth,
            @RequestParam(defaultValue = "unknown") String milestoneId,
            @RequestParam(defaultValue = "Unknown Startup") String startupName) {

        log.info("POST /escrow/release — {} ETH for milestone {}", amountEth, milestoneId);

        try {
            BigInteger amountWei = Convert
                    .toWei(BigDecimal.valueOf(amountEth), Convert.Unit.ETHER)
                    .toBigInteger();

            TransactionRecord record = transactionService.releaseMilestoneFunds(
                    milestoneId, startupName, amountWei);

            if (record.getStatus() == TransactionRecord.TxStatus.FAILED) {
                return ResponseEntity.status(500).body(Map.of(
                        "error", record.getErrorMessage(),
                        "milestoneId", milestoneId
                ));
            }

            return ResponseEntity.ok(Map.of(
                    "txHash",      record.getTxHash(),
                    "explorerUrl", record.getExplorerUrl(),
                    "status",      record.getStatus().name(),
                    "milestoneId", milestoneId,
                    "amountEth",   amountEth
            ));

        } catch (Exception e) {
            log.error("Unexpected error in /escrow/release: {}", e.getMessage(), e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }
}
