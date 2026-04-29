package com.dms.demo.dto.response;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Lightweight booking response for the analytics/demo page.
 * Includes transient computed fields and the version for optimistic locking demo.
 */
@Data
public class AnalyticsBookingResponse {
    private Long bookingId;
    private String bookingNumber;
    private String customerName;
    private String dealershipName;
    private String variantName;
    private BigDecimal bookingAmount;
    private BigDecimal totalAmount;
    private LocalDate bookingDate;
    private LocalDate expectedDeliveryDate;
    private String status;

    // ── Optimistic locking ───────────────────────────────────────────────────
    private Long version;

    // ── Transient computed fields (not in DB) ────────────────────────────────
    private BigDecimal remainingAmount;
    private Boolean deliveryOverdue;
    private Long daysSinceBooking;
}
