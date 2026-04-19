package com.niveshya.repository;

import com.niveshya.model.Milestone;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MilestoneRepository extends JpaRepository<Milestone, Long> {
    List<Milestone> findByStartupProfileId(Long startupProfileId);
    
    // For admin dashboard
    List<Milestone> findByStatus(String status);
    long countByStatus(String status);
}
