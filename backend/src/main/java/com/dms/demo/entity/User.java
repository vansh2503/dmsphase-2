package com.dms.demo.entity;

import com.dms.demo.enums.UserRole;
import jakarta.persistence.*;
import lombok.Data;
import org.springframework.data.annotation.CreatedBy;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "users", indexes = {
    @Index(name = "idx_user_username", columnList = "username"),
    @Index(name = "idx_user_email", columnList = "email"),
    @Index(name = "idx_user_role", columnList = "role"),
    @Index(name = "idx_user_dealership", columnList = "dealership_id"),
    @Index(name = "idx_user_active", columnList = "is_active")
})
@EntityListeners(AuditingEntityListener.class)
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "user_id")
    private Long userId;

    @Column(unique = true, nullable = false, length = 50)
    private String username;

    @Column(nullable = false)
    private String password;

    @Column(unique = true, nullable = false, length = 100)
    private String email;

    @Column(name = "full_name", nullable = false, length = 100)
    private String fullName;

    @Column(length = 15)
    private String phone;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private UserRole role;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "dealership_id")
    private Dealership dealership;

    @Column(name = "is_active")
    private Boolean isActive = true;

    // ── MFA fields ───────────────────────────────────────────────────────────

    /** Whether TOTP-based MFA is enabled for this user. */
    @Column(name = "mfa_enabled", nullable = false)
    private Boolean mfaEnabled = false;

    /**
     * Base32-encoded TOTP secret key.
     * Stored encrypted via EncryptedStringConverter.
     */
    @Column(name = "mfa_secret", length = 255)
    @Convert(converter = com.dms.demo.security.converter.EncryptedStringConverter.class)
    private String mfaSecret;

    // ── Account lock fields ──────────────────────────────────────────────────

    /** Number of consecutive failed login attempts. */
    @Column(name = "failed_login_attempts", nullable = false)
    private Integer failedLoginAttempts = 0;

    /** Whether the account is currently locked. */
    @Column(name = "account_locked", nullable = false)
    private Boolean accountLocked = false;

    /** When the lock expires — null if not locked. */
    @Column(name = "locked_until")
    private LocalDateTime lockedUntil;

    // ── Audit fields ─────────────────────────────────────────────────────────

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

    // ── Transient Fields (computed, never stored in DB) ──────────────────────

    /**
     * True if account is currently locked (flag set AND lock hasn't expired yet).
     */
    @jakarta.persistence.Transient
    public boolean isCurrentlyLocked() {
        return Boolean.TRUE.equals(accountLocked)
                && lockedUntil != null
                && java.time.LocalDateTime.now().isBefore(lockedUntil);
    }

    /**
     * Minutes remaining until account unlocks. Returns 0 if not locked.
     */
    @jakarta.persistence.Transient
    public long getLockRemainingMinutes() {
        if (!isCurrentlyLocked()) return 0;
        return java.time.temporal.ChronoUnit.MINUTES.between(
                java.time.LocalDateTime.now(), lockedUntil);
    }
}
