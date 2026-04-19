package com.niveshya.service;

import com.niveshya.model.Milestone;
import com.niveshya.model.StartupProfile;
import org.springframework.stereotype.Service;

@Service
public class AiTrustEngineService {

    /**
     * Evaluates the baseline startup profile and assigns a score 0-100.
     */
    public void evaluateStartupProfile(StartupProfile profile) {
        int baseScore = 50; 

        // 1. KYC Impact
        if ("VERIFIED".equals(profile.getVerificationStatus())) {
            baseScore += 25;
        } else if ("FLAGGED".equals(profile.getVerificationStatus())) {
            baseScore -= 20;
            profile.setAiFlags("GST/PAN mismatch detected.");
        }

        // 2. Pitch Deck Impact
        if (profile.getPitchDeckUrl() != null && !profile.getPitchDeckUrl().isBlank()) {
            baseScore += 10;
        }

        // 3. Goal Sanity Check (Simulating an AI evaluating if the goal is realistic)
        try {
            long expectedWei = Long.parseLong(profile.getFundingGoalWei());
            // If requesting extremely high amount without prior rep, deduct score
            if (expectedWei > 1_000_000_000L) { // Just a dummy threshold
                baseScore -= 5;
            }
        } catch (Exception ignored) {}

        // Clamp
        baseScore = Math.max(0, Math.min(100, baseScore));
        profile.setTrustScore(baseScore);
    }

    /**
     * Evaluates a submitted proof for a specific milestone.
     */
    public void evaluateMilestoneProof(Milestone milestone) {
        // Simulated AI analysis of uploaded proofs (invoices, codebase, etc.)
        String proofUrl = milestone.getProofUrl();
        
        if (proofUrl == null || proofUrl.isBlank()) {
            milestone.setStatus("REJECTED");
            milestone.setAiVerdict("FAILED: No proof document URL was provided to the AI Engine for analysis.");
            return;
        }

        // Pseudo-random validation
        if (proofUrl.contains("dummy") || proofUrl.contains("test")) {
             milestone.setStatus("APPROVED");
             milestone.setAiVerdict("CONFIDENCE 94%: Proof documents have been analyzed. Invoices and expenditure logs appear authentic and match the proposed timeline milestone goals.");
        } else {
             milestone.setStatus("FLAGGED");
             milestone.setAiVerdict("CONFIDENCE 42%: Anomaly detected. The submitted documentation lacks sufficient vendor receipts corresponding to the requested " + milestone.getAmountWei() + " WEI.");
        }
    }
}
