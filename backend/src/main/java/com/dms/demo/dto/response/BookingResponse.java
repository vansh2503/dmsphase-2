package com.dms.demo.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;

import lombok.Data;

@Data
public class BookingResponse {
    private Long bookingId;
    private String bookingNumber;
    private String customerName;
    private String vehicleModel;
    private String variantName;
    private String dealershipName;
    private String salesExecutiveName;
    private BigDecimal bookingAmount;
    private BigDecimal totalAmount;
    private LocalDate bookingDate;
    private LocalDate expectedDeliveryDate;
    private String status;
    private String paymentMode;
    private String remarks;

    // ── Optimistic locking ───────────────────────────────────────────────────
    /** Current version — must be sent back on update to detect concurrent edits. */
    private Long version;

    // ── Transient computed fields ────────────────────────────────────────────
    /** Remaining balance = totalAmount - bookingAmount (deposit). Not stored in DB. */
    private BigDecimal remainingAmount;

    /** True if expected delivery date has passed and booking is not completed. */
    private Boolean deliveryOverdue;

    /** Days elapsed since booking was created. */
    private Long daysSinceBooking;
}
