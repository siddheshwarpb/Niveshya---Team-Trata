package com.niveshya.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "investments")
@Data
public class Investment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "investor_id")
    private InvestorProfile investor;

    @ManyToOne
    @JoinColumn(name = "startup_id")
    private StartupProfile startup;

    private String amountWei;
    private String transactionHash;
    private String status; // PENDING, CONFIRMED, FAILED
    
    private LocalDateTime investedAt;
}
