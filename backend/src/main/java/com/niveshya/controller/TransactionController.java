package com.niveshya.controller;

import com.niveshya.model.TransactionRecord;
import com.niveshya.service.TransactionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * GET /transactions          — all blockchain transactions (newest first)
 * GET /transactions/{milestoneId} — by milestone
 *
 * Used by the React TransactionMonitor page to display on-chain activity.
 */
@RestController
@RequestMapping("/transactions")
public class TransactionController {

    @Autowired
    private TransactionService transactionService;

    /** All transactions, newest first */
    @GetMapping
    public ResponseEntity<List<TransactionRecord>> getAllTransactions() {
        return ResponseEntity.ok(transactionService.getAllTransactions());
    }

    /** Transactions for a specific milestone */
    @GetMapping("/{milestoneId}")
    public ResponseEntity<List<TransactionRecord>> getByMilestone(
            @PathVariable String milestoneId) {
        return ResponseEntity.ok(transactionService.getByMilestone(milestoneId));
    }
}
