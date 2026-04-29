package com.dms.demo.entity;

import com.dms.demo.enums.BookingStatus;
import jakarta.persistence.*;
import lombok.Data;
import org.springframework.data.annotation.CreatedBy;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "bookings", indexes = {
    @Index(name = "idx_booking_number", columnList = "booking_number"),
    @Index(name = "idx_booking_customer", columnList = "customer_id"),
    @Index(name = "idx_booking_vehicle", columnList = "vehicle_id"),
    @Index(name = "idx_booking_dealership", columnList = "dealership_id"),
    @Index(name = "idx_booking_status", columnList = "status"),
    @Index(name = "idx_booking_date", columnList = "booking_date"),
    @Index(name = "idx_booking_sales_exec", columnList = "sales_executive_id")
})
@EntityListeners(AuditingEntityListener.class)
public class Booking {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "booking_id")
    private Long bookingId;
    
    @Column(name = "booking_number", unique = true, nullable = false, length = 30)
    private String bookingNumber;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "vehicle_id")
    private Vehicle vehicle;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "variant_id", nullable = false)
    private VehicleVariant variant;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "dealership_id", nullable = false)
    private Dealership dealership;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sales_executive_id", nullable = false)
    private User salesExecutive;
    
    @Column(name = "booking_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal bookingAmount;
    
    @Column(name = "total_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal totalAmount;
    
    @Column(name = "booking_date", nullable = false)
    private LocalDate bookingDate;
    
    @Column(name = "expected_delivery_date")
    private LocalDate expectedDeliveryDate;
    
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private BookingStatus status = BookingStatus.PENDING;
    
    @Column(name = "payment_mode", length = 30)
    private String paymentMode;
    
    @Column(columnDefinition = "TEXT")
    private String remarks;
    
    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
    
    @LastModifiedDate
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
    
    @CreatedBy
    @Column(name = "created_by")
    private String createdBy;
    
    @org.springframework.data.annotation.LastModifiedBy
    @Column(name = "updated_by")
    private String updatedBy;

    // ── Optimistic Locking ───────────────────────────────────────────────────
    /**
     * JPA @Version field — Hibernate automatically includes this in every UPDATE:
     *   UPDATE bookings SET ... WHERE booking_id = ? AND version = ?
     * If the version doesn't match (concurrent edit), throws OptimisticLockException.
     * Version starts at 0 and increments by 1 on every successful update.
     */
    @Version
    @Column(name = "version", nullable = false)
    private Long version = 0L;

    // ── Transient Fields (computed, never stored in DB) ──────────────────────

    /**
     * Remaining amount = totalAmount - bookingAmount (deposit paid).
     * @Transient means Hibernate ignores this field completely.
     */
    @jakarta.persistence.Transient
    public java.math.BigDecimal getRemainingAmount() {
        if (totalAmount == null || bookingAmount == null) return java.math.BigDecimal.ZERO;
        return totalAmount.subtract(bookingAmount);
    }

    /**
     * True if expected delivery date has passed and booking is not yet COMPLETED.
     */
    @jakarta.persistence.Transient
    public boolean isDeliveryOverdue() {
        if (expectedDeliveryDate == null) return false;
        return expectedDeliveryDate.isBefore(java.time.LocalDate.now())
                && status != BookingStatus.COMPLETED
                && status != BookingStatus.CANCELLED;
    }

    /**
     * Number of days since booking was created.
     */
    @jakarta.persistence.Transient
    public long getDaysSinceBooking() {
        if (bookingDate == null) return 0;
        return java.time.temporal.ChronoUnit.DAYS.between(bookingDate, java.time.LocalDate.now());
    }
}
