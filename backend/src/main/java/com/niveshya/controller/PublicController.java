package com.niveshya.controller;

import com.niveshya.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/public")
public class PublicController {

    @Autowired
    private StartupProfileRepository startupRepo;

    @Autowired
    private InvestorProfileRepository investorRepo;

    @Autowired
    private InvestmentRepository investmentRepo;

    @Autowired
    private MilestoneRepository milestoneRepo;

    @GetMapping("/stats")
    public ResponseEntity<?> getGlobalStats() {
        Map<String, Object> stats = new HashMap<>();
        stats.put("totalStartups", startupRepo.count());
        stats.put("totalInvestors", investorRepo.count());
        
        // Sum total funding (simplified for demo)
        double totalEth = investmentRepo.findAll().stream()
                .mapToDouble(i -> Double.parseDouble(i.getAmountWei()) / 1e18)
                .sum();
        stats.put("totalFundsSecured", totalEth);
        
        stats.put("milestonesVerified", milestoneRepo.countByStatus("APPROVED"));
        
        return ResponseEntity.ok(stats);
    }
}
