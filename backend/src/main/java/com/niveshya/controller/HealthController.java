package com.niveshya.controller;

import com.niveshya.service.BlockchainService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Root health check endpoint — prevents the Whitelabel 404 page
 * and gives a quick status overview of the oracle backend.
 */
@RestController
public class HealthController {

    @Autowired
    private BlockchainService blockchainService;

    @GetMapping("/")
    public Map<String, Object> home() {
        return Map.of(
                "service", "Niveshya Blockchain Oracle",
                "status", "running",
                "oracleWallet", blockchainService.getOracleAddress(),
                "endpoints", Map.of(
                        "POST /escrow/release", "Release funds on-chain",
                        "POST /milestone/approve", "Admin approve + release",
                        "GET /transactions", "All blockchain tx records",
                        "GET /transactions/{milestoneId}", "Tx by milestone",
                        "GET /h2-console", "Database console"
                )
        );
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "UP");
    }
}
