package com.niveshya.controller;

import com.niveshya.model.Milestone;
import com.niveshya.model.TransactionRecord;
import com.niveshya.repository.MilestoneRepository;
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
import java.util.Optional;

/**
 * POST /admin/approve-milestone
 *
 * Admin triggers on-chain fund release after verifying a milestone.
 *
 * Flow:
 *   1. Fetch the Milestone from PostgreSQL by ID
 *   2. Read amountWei from the milestone record
 *   3. Call blockchain releaseTranche(amountWei)
 *   4. Get tx_hash, update milestone status → APPROVED in DB
 *   5. TransactionRecord is saved with type=RELEASE, status=SUCCESS
 */
@RestController
@RequestMapping("/admin")
public class AdminController {

    private static final Logger log = LoggerFactory.getLogger(AdminController.class);

    @Autowired
    private MilestoneRepository milestoneRepository;

    @Autowired
    private TransactionService transactionService;

    /**
     * Approve a milestone and release its funds on-chain.
     *
     * @param body JSON: { "milestoneId": 1, "amountEth": 0.01 }
     *             amountEth is optional — if omitted, reads from milestone.amountWei
     */
    @PostMapping("/approve-milestone")
    public ResponseEntity<?> approveMilestone(@RequestBody Map<String, Object> body) {

        Object milestoneIdRaw = body.get("milestoneId");
        if (milestoneIdRaw == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "milestoneId is required"));
        }

        Long milestoneId;
        try {
            milestoneId = Long.parseLong(milestoneIdRaw.toString());
        } catch (NumberFormatException e) {
            return ResponseEntity.badRequest().body(Map.of("error", "milestoneId must be a number"));
        }

        Optional<Milestone> opt = milestoneRepository.findById(milestoneId);
        if (opt.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of("error", "Milestone not found: " + milestoneId));
        }

        Milestone milestone = opt.get();
        log.info("Admin approving milestone {} — current status: {}", milestoneId, milestone.getStatus());

        // Determine amount in Wei
        BigInteger amountWei;
        if (body.containsKey("amountEth")) {
            double amountEth = Double.parseDouble(body.get("amountEth").toString());
            amountWei = Convert.toWei(BigDecimal.valueOf(amountEth), Convert.Unit.ETHER).toBigInteger();
        } else if (milestone.getAmountWei() != null && !milestone.getAmountWei().isBlank()) {
            amountWei = new BigInteger(milestone.getAmountWei());
        } else {
            return ResponseEntity.badRequest().body(Map.of(
                "error", "No amount provided. Pass amountEth in request body or set milestone.amountWei in DB"
            ));
        }

        String startupName = milestone.getStartupProfile() != null
                ? milestone.getStartupProfile().getCompanyName()
                : "Unknown Startup";

        // Call blockchain, save TransactionRecord
        TransactionRecord record = transactionService.releaseMilestoneFunds(
                String.valueOf(milestoneId), startupName, amountWei);

        if (record.getStatus() == TransactionRecord.TxStatus.FAILED) {
            log.error("Blockchain release failed for milestone {}: {}", milestoneId, record.getErrorMessage());
            return ResponseEntity.status(500).body(Map.of(
                    "error", record.getErrorMessage(),
                    "milestoneId", milestoneId,
                    "status", "FAILED"
            ));
        }

        // Update milestone status to APPROVED
        milestone.setStatus("APPROVED");
        milestoneRepository.save(milestone);
        log.info("Milestone {} approved and saved. tx_hash={}", milestoneId, record.getTxHash());

        return ResponseEntity.ok(Map.of(
                "milestoneId",   milestoneId,
                "startupName",   startupName,
                "txHash",        record.getTxHash(),
                "explorerUrl",   record.getExplorerUrl(),
                "status",        "APPROVED",
                "amountWei",     amountWei.toString()
        ));
    }

    /**
     * GET /admin/milestones/pending — list milestones awaiting admin approval
     */
    @GetMapping("/milestones/pending")
    public ResponseEntity<?> pendingMilestones() {
        return ResponseEntity.ok(milestoneRepository.findByStatus("PROOF_SUBMITTED"));
    }
}
