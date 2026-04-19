package com.niveshya.service;

import com.niveshya.model.StartupProfile;
import org.springframework.stereotype.Service;
import java.util.Random;

@Service
public class GovernmentKycSimulatorService {

    private final Random random = new Random();

    /**
     * Simulates verifying Aadhaar, PAN, and GST details with government servers.
     * @param profile The startup profile to verify
     * @return true if verified successfully, false if flagged.
     */
    public boolean simulateKycVerification(StartupProfile profile) {
        // In a real scenario, this would make external API calls to DigiLocker, MCA, etc.
        // For the MVP, we grant a 90% pass rate.
        
        System.out.println("Initiating Identity & Corporate verification for: " + profile.getCompanyName());
        
        try {
            Thread.sleep(1000); // Simulate network latency
        } catch (InterruptedException ignored) {}

        boolean isAuthentic = random.nextInt(100) > 10; // 90% chance of passing
        
        if (isAuthentic) {
            profile.setVerificationStatus("VERIFIED");
            System.out.println("SUCCESS: Government records match for " + profile.getCompanyName());
        } else {
            profile.setVerificationStatus("FLAGGED");
            System.out.println("WARNING: Discrepancy found in PAN/GST records for " + profile.getCompanyName());
        }
        
        return isAuthentic;
    }
}
