package com.niveshya.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

/**
 * Request body for POST /milestone/approve
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class MilestoneApprovalRequest {

    /** Supabase milestone UUID */
    private String milestoneId;

    /** Human-readable company name (for records) */
    private String startupName;

    /**
     * Amount to release expressed as ETH (e.g. 0.05).
     * Converted to Wei internally.
     */
    private double amountEth;
}
