package com.niveshya.model;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "startup_profiles")
@Data
public class StartupProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne
    @JoinColumn(name = "user_id")
    private User user;

    private String companyName;
    private String registrationNumber;
    private String pitchDeckUrl;
    private String fundingGoalWei;
    
    // AI Trust Engine
    private Integer trustScore; // 0-100
    private String verificationStatus; // PENDING, FLAGGED, VERIFIED
    
    @Column(length = 1000)
    private String aiFlags; // JSON or CSV string of AI flags
    
    // Escrow interaction
    private String walletAddress;
}
