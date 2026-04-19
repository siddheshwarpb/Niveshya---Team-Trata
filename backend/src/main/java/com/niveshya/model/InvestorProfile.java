package com.niveshya.model;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "investor_profiles")
@Data
public class InvestorProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne
    @JoinColumn(name = "user_id")
    private User user;

    private String walletAddress;
    private String totalInvestedWei;
}
