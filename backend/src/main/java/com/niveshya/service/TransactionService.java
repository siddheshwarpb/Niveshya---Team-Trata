package com.niveshya.service;

import com.niveshya.model.TransactionRecord;
import com.niveshya.repository.TransactionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigInteger;
import java.util.List;

/**
 * Orchestrates milestone fund releases:
 *   1. Persist a PENDING transaction record
 *   2. Call BlockchainService to broadcast releaseTranche()
 *   3. Update record to CONFIRMED (or FAILED on error)
 */
@Service
public class TransactionService {

    private static final Logger log = LoggerFactory.getLogger(TransactionService.class);

    @Autowired private BlockchainService blockchainService;
    @Autowired private TransactionRepository repo;

    @Value("${contract.address}")
    private String contractAddress;

    /**
     * Release funds for a milestone via the smart contract.
     *
     * @param milestoneId  Supabase milestone UUID
     * @param startupName  Company name (for logging/display)
     * @param amountWei    Amount in Wei to release
     * @return Saved TransactionRecord (CONFIRMED or FAILED)
     */
    public TransactionRecord releaseMilestoneFunds(
            String milestoneId, String startupName, BigInteger amountWei) {

        // 1. Create pending record
        TransactionRecord record = new TransactionRecord(milestoneId, startupName, amountWei, contractAddress);
        record = repo.save(record);
        log.info("Created pending tx record #{} for milestone {}", record.getId(), milestoneId);

        // 2. Broadcast on-chain
        try {
            String txHash = blockchainService.releaseTranche(amountWei);
            record.setTxHash(txHash);
            record.setExplorerUrl(blockchainService.getExplorerUrl(txHash));
            record.setStatus(TransactionRecord.TxStatus.CONFIRMED);
            log.info("Milestone {} tx confirmed: {}", milestoneId, txHash);
        } catch (Exception e) {
            record.setStatus(TransactionRecord.TxStatus.FAILED);
            record.setErrorMessage(e.getMessage());
            log.error("Milestone {} tx failed: {}", milestoneId, e.getMessage());
        }

        // 3. Persist final state
        return repo.save(record);
    }

    /** All transactions, newest first */
    public List<TransactionRecord> getAllTransactions() {
        return repo.findAllByOrderByCreatedAtDesc();
    }

    /** Transactions for a specific milestone */
    public List<TransactionRecord> getByMilestone(String milestoneId) {
        return repo.findByMilestoneIdOrderByCreatedAtDesc(milestoneId);
    }
}
