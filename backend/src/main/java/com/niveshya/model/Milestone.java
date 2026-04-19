package com.niveshya.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "milestones")
@Data
public class Milestone {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "startup_profile_id")
    private StartupProfile startupProfile;

    private String title;
    
    @Column(length = 1000)
    private String description;
    
    private String amountWei; 
    private LocalDateTime deadline;
    
    private String status; // PENDING, IN_PROGRESS, PROOF_SUBMITTED, APPROVED, FUNDED, REJECTED
    private String proofUrl;
    
    @Column(length = 2000)
    private String aiVerdict; // Output from AiTrustEngine
}
