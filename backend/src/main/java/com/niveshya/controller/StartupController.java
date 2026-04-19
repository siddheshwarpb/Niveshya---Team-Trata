package com.niveshya.controller;

import com.niveshya.model.StartupProfile;
import com.niveshya.model.User;
import com.niveshya.repository.StartupProfileRepository;
import com.niveshya.repository.UserRepository;
import com.niveshya.service.AiTrustEngineService;
import com.niveshya.service.GovernmentKycSimulatorService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;

@RestController
@RequestMapping("/startup")
public class StartupController {

    @Autowired
    private StartupProfileRepository startupRepo;

    @Autowired
    private UserRepository userRepo;

    @Autowired
    private GovernmentKycSimulatorService kycService;

    @Autowired
    private AiTrustEngineService aiEngine;

    @GetMapping("/profile")
    public ResponseEntity<?> getMyProfile(Authentication auth) {
        String email = auth.getName();
        Optional<User> userOpt = userRepo.findByEmail(email);
        if (userOpt.isEmpty()) return ResponseEntity.status(401).body("User not found");

        Optional<StartupProfile> profileOpt = startupRepo.findByUserId(userOpt.get().getId());
        if (profileOpt.isEmpty()) {
            return ResponseEntity.status(404).body("Profile not initialized.");
        }
        return ResponseEntity.ok(profileOpt.get());
    }

    @Autowired
    private com.niveshya.repository.InvestmentRepository investmentRepo;

    @GetMapping("/{id}/investments")
    public ResponseEntity<?> getStartupInvestments(@PathVariable Long id) {
        return ResponseEntity.ok(investmentRepo.findByStartupId(id));
    }

    @PostMapping("/profile")
    public ResponseEntity<?> createOrUpdateProfile(@RequestBody StartupProfile profileData, Authentication auth) {
        String email = auth.getName();
        Optional<User> userOpt = userRepo.findByEmail(email);
        if (userOpt.isEmpty()) return ResponseEntity.status(401).build();

        StartupProfile profile = startupRepo.findByUserId(userOpt.get().getId()).orElse(new StartupProfile());
        
        profile.setUser(userOpt.get());
        profile.setCompanyName(profileData.getCompanyName());
        profile.setRegistrationNumber(profileData.getRegistrationNumber());
        profile.setPitchDeckUrl(profileData.getPitchDeckUrl());
        profile.setFundingGoalWei(profileData.getFundingGoalWei());
        profile.setWalletAddress(profileData.getWalletAddress());

        // Simulate KYC logic
        kycService.simulateKycVerification(profile);

        // Run AI evaluation based on the profile
        aiEngine.evaluateStartupProfile(profile);

        startupRepo.save(profile);
        return ResponseEntity.ok(profile);
    }
}
