package com.niveshya.controller;

import com.niveshya.model.*;
import com.niveshya.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/investor")
public class InvestorController {

    @Autowired
    private StartupProfileRepository startupRepo;

    @Autowired
    private InvestorProfileRepository investorRepo;

    @Autowired
    private InvestmentRepository investmentRepo;

    @Autowired
    private UserRepository userRepo;

    @GetMapping("/startups")
    public ResponseEntity<List<StartupProfile>> browseStartups() {
        // Find all verified startups
        return ResponseEntity.ok(startupRepo.findByVerificationStatus("VERIFIED"));
    }

    @PostMapping("/invest")
    public ResponseEntity<?> recordInvestment(@RequestBody java.util.Map<String, String> body, Authentication auth) {
        String email = auth.getName();
        Optional<User> userOpt = userRepo.findByEmail(email);
        if (userOpt.isEmpty()) return ResponseEntity.status(401).build();

        InvestorProfile ip = investorRepo.findByUserId(userOpt.get().getId()).orElse(new InvestorProfile());
        ip.setUser(userOpt.get());
        if (body.containsKey("walletAddress")) {
            ip.setWalletAddress(body.get("walletAddress"));
        }
        if (ip.getId() == null) {
            investorRepo.save(ip); // Initialize
        } else if (body.containsKey("walletAddress")) {
            investorRepo.save(ip); // Update wallet if changed
        }

        Long startupId = Long.parseLong(body.get("startupId"));
        Optional<StartupProfile> spOpt = startupRepo.findById(startupId);
        if (spOpt.isEmpty()) return ResponseEntity.notFound().build();

        Investment investment = new Investment();
        investment.setInvestor(ip);
        investment.setStartup(spOpt.get());
        investment.setAmountWei(body.get("amountWei"));
        investment.setTransactionHash(body.get("transactionHash"));
        investment.setStatus("CONFIRMED");
        investment.setInvestedAt(LocalDateTime.now());
        
        investmentRepo.save(investment);
        return ResponseEntity.ok(investment);
    }

    @GetMapping("/portfolio")
    public ResponseEntity<?> getMyPortfolio(Authentication auth) {
        String email = auth.getName();
        Optional<User> userOpt = userRepo.findByEmail(email);
        if (userOpt.isEmpty()) return ResponseEntity.status(401).build();

        Optional<InvestorProfile> ipOpt = investorRepo.findByUserId(userOpt.get().getId());
        if (ipOpt.isEmpty()) return ResponseEntity.ok(List.of());

        return ResponseEntity.ok(investmentRepo.findByInvestorId(ipOpt.get().getId()));
    }
}
