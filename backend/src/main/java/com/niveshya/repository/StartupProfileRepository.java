package com.niveshya.repository;

import com.niveshya.model.StartupProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.List;

public interface StartupProfileRepository extends JpaRepository<StartupProfile, Long> {
    Optional<StartupProfile> findByUserId(Long userId);
    
    // For investors to browse startups, optionally filter by status or a min trust score
    List<StartupProfile> findByVerificationStatus(String status);
}
