package com.niveshya.controller;

import com.niveshya.model.Milestone;
import com.niveshya.model.TransactionRecord;
import com.niveshya.repository.MilestoneRepository;
import com.niveshya.service.AiTrustEngineService;
import com.niveshya.service.TransactionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigInteger;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/milestone")
public class MilestoneController {

    @Autowired
    private MilestoneRepository milestoneRepo;

    @Autowired
    private AiTrustEngineService aiEngine;

    @Autowired
    private TransactionService transactionService;

    @GetMapping("/startup/{startupProfileId}")
    public ResponseEntity<List<Milestone>> getMilestonesByStartup(@PathVariable Long startupProfileId) {
        return ResponseEntity.ok(milestoneRepo.findByStartupProfileId(startupProfileId));
    }

    @GetMapping("/{milestoneId}")
    public ResponseEntity<Milestone> getMilestone(@PathVariable Long milestoneId) {
        return milestoneRepo.findById(milestoneId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/pending")
    public ResponseEntity<List<Milestone>> getPendingProofsForAdmin() {
        return ResponseEntity.ok(milestoneRepo.findByStatus("PROOF_SUBMITTED"));
    }

    @PutMapping("/{milestoneId}/proof")
    public ResponseEntity<?> submitProof(@PathVariable Long milestoneId, @RequestBody Map<String, String> body) {
        Optional<Milestone> mOpt = milestoneRepo.findById(milestoneId);
        if (mOpt.isEmpty())
            return ResponseEntity.notFound().build();

        Milestone m = mOpt.get();
        if (!"PENDING".equals(m.getStatus()) && !"IN_PROGRESS".equals(m.getStatus())) {
            return ResponseEntity.badRequest()
                    .body("Proof can only be submitted for PENDING or IN_PROGRESS milestones.");
        }

        m.setProofUrl(body.get("proofUrl"));

        // Pass through AI evaluation
        aiEngine.evaluateMilestoneProof(m);

        // If the AI somehow didn't approve/reject it directly, mark it as
        // PROOF_SUBMITTED for admin manual review
        if (!"APPROVED".equals(m.getStatus()) && !"REJECTED".equals(m.getStatus())
                && !"FLAGGED".equals(m.getStatus())) {
            m.setStatus("PROOF_SUBMITTED");
        }

        milestoneRepo.save(m);
        return ResponseEntity.ok(m);
    }

    /**
     * POST /milestone/{id}/approve
     *
     * Admin approves a milestone AND triggers the on-chain releaseTranche().
     * Flow:
     * 1. Fetch milestone from DB
     * 2. Mark status = APPROVED
     * 3. Read amountWei from milestone record
     * 4. Call TransactionService.releaseMilestoneFunds() → blockchain
     * 5. On success: status = FUNDED, tx_hash saved
     */
    @PostMapping("/{milestoneId}/approve")
    public ResponseEntity<?> approveAndRelease(
            @PathVariable Long milestoneId,
            @RequestBody(required = false) Map<String, Object> body) {

        Optional<Milestone> mOpt = milestoneRepo.findById(milestoneId);
        if (mOpt.isEmpty())
            return ResponseEntity.notFound().build();

        Milestone m = mOpt.get();

        // Determine amount in Wei — body overrides DB value
        BigInteger amountWei;
        try {
            if (body != null && body.containsKey("amountWei")) {
                amountWei = new BigInteger(body.get("amountWei").toString());
            } else if (m.getAmountWei() != null && !m.getAmountWei().isBlank()) {
                amountWei = new BigInteger(m.getAmountWei());
            } else {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "No amountWei found. Set milestone.amountWei in DB or pass it in request body."));
            }
        } catch (NumberFormatException e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid amountWei: " + e.getMessage()));
        }

        String startupName = (m.getStartupProfile() != null)
                ? m.getStartupProfile().getCompanyName()
                : "Unknown Startup";

        // Mark APPROVED before blockchain call
        m.setStatus("APPROVED");
        milestoneRepo.save(m);

        // Call blockchain
        TransactionRecord record = transactionService.releaseMilestoneFunds(
                milestoneId.toString(), startupName, amountWei);

        if (record.getStatus() == TransactionRecord.TxStatus.CONFIRMED) {
            // Funds actually moved — mark as FUNDED
            m.setStatus("FUNDED");
            milestoneRepo.save(m);
            return ResponseEntity.ok(Map.of(
                    "milestoneId", milestoneId,
                    "startupName", startupName,
                    "status", "FUNDED",
                    "txHash", record.getTxHash(),
                    "explorerUrl", record.getExplorerUrl(),
                    "amountWei", amountWei.toString()));
        } else {
            // Blockchain failed — keep status APPROVED (funds not released)
            return ResponseEntity.status(500).body(Map.of(
                    "milestoneId", milestoneId,
                    "status", "APPROVED",
                    "error", "Milestone approved in DB but blockchain release failed: " + record.getErrorMessage(),
                    "hint", "Retry via POST /admin/approve-milestone or check oracle wallet balance"));
        }
    }
}
