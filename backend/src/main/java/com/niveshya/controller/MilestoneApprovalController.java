package com.niveshya.controller;

import com.niveshya.dto.MilestoneApprovalRequest;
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
 * POST /milestone/approve
 *
 * Called by the React admin on MilestoneReview when they click
 * "Approve & Release Funds". This triggers the on-chain releaseTranche().
 *
 * Flow:
 *   Admin UI → Supabase (update milestone status)
 *           → Spring Boot /milestone/approve (this endpoint)
 *           → Sepolia smart contract releaseTranche()
 *           → Returns { txHash, explorerUrl }
 */
@RestController
@RequestMapping("/milestone")
public class MilestoneApprovalController {

    private static final Logger log = LoggerFactory.getLogger(MilestoneApprovalController.class);

    @Autowired
    private TransactionService transactionService;

    /**
     * Approve a milestone and release its funds on-chain.
     */
    @PostMapping("/approve")
    public ResponseEntity<?> approveMilestone(@RequestBody MilestoneApprovalRequest req) {
        log.info("POST /milestone/approve — milestoneId={}, startup={}, amountEth={}",
                req.getMilestoneId(), req.getStartupName(), req.getAmountEth());

        if (req.getMilestoneId() == null || req.getMilestoneId().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "milestoneId is required"));
        }
        if (req.getAmountEth() <= 0) {
            return ResponseEntity.badRequest().body(Map.of("error", "amountEth must be > 0"));
        }

        try {
            BigInteger amountWei = Convert
                    .toWei(BigDecimal.valueOf(req.getAmountEth()), Convert.Unit.ETHER)
                    .toBigInteger();

            TransactionRecord record = transactionService.releaseMilestoneFunds(
                    req.getMilestoneId(),
                    req.getStartupName() != null ? req.getStartupName() : "Unknown",
                    amountWei
            );

            if (record.getStatus() == TransactionRecord.TxStatus.FAILED) {
                return ResponseEntity.status(500).body(Map.of(
                        "error",       record.getErrorMessage(),
                        "milestoneId", req.getMilestoneId(),
                        "status",      "FAILED"
                ));
            }

            return ResponseEntity.ok(Map.of(
                    "txHash",      record.getTxHash(),
                    "explorerUrl", record.getExplorerUrl(),
                    "status",      record.getStatus().name(),
                    "milestoneId", req.getMilestoneId(),
                    "startupName", req.getStartupName(),
                    "amountEth",   req.getAmountEth()
            ));

        } catch (Exception e) {
            log.error("Error approving milestone {}: {}", req.getMilestoneId(), e.getMessage(), e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }
}
