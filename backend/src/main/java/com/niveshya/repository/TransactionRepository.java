package com.niveshya.repository;

import com.niveshya.model.TransactionRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TransactionRepository extends JpaRepository<TransactionRecord, Long> {

    /** Find all transactions for a given milestone */
    List<TransactionRecord> findByMilestoneIdOrderByCreatedAtDesc(String milestoneId);

    /** Find by tx hash (for status polling) */
    Optional<TransactionRecord> findByTxHash(String txHash);

    /** Latest N transactions across all milestones */
    List<TransactionRecord> findAllByOrderByCreatedAtDesc();
}
