package com.niveshya.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigInteger;
import java.time.LocalDateTime;

/**
 * Persisted record of every on-chain transaction sent by this oracle.
 * Status lifecycle: PENDING → CONFIRMED | FAILED
 */
@Entity
@Table(name = "blockchain_transactions")
@Data
@NoArgsConstructor
public class TransactionRecord {

    public enum TxStatus { PENDING, CONFIRMED, FAILED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Ethereum tx hash returned by the node */
    @Column(name = "tx_hash", unique = true)
    private String txHash;

    /** Sepolia contract address that was called */
    @Column(name = "contract_address")
    private String contractAddress;

    /**
     * Supabase milestone ID — links this blockchain tx
     * back to the corresponding milestone in the React app.
     */
    @Column(name = "milestone_id")
    private String milestoneId;

    /** Startup company name — for display convenience */
    @Column(name = "startup_name")
    private String startupName;

    /** Amount in Wei that was released */
    @Column(name = "amount_wei", precision = 78)
    private String amountWei;   // stored as String to avoid BigInteger precision loss in JSON

    /** PENDING | CONFIRMED | FAILED */
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private TxStatus status = TxStatus.PENDING;

    /** Error message if status == FAILED */
    @Column(name = "error_message", length = 1024)
    private String errorMessage;

    /** Sepolia explorer link — computed on creation */
    @Column(name = "explorer_url")
    private String explorerUrl;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // ─── Convenience constructor ─────────────────────────────────────────────
    public TransactionRecord(String milestoneId, String startupName,
                              BigInteger amountWei, String contractAddress) {
        this.milestoneId = milestoneId;
        this.startupName = startupName;
        this.amountWei = amountWei.toString();
        this.contractAddress = contractAddress;
        this.status = TxStatus.PENDING;
    }
}
