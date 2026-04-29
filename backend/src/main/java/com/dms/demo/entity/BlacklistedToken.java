package com.dms.demo.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Stores invalidated JWT tokens until their natural expiry.
 * The scheduled cleanup in TokenBlacklistService removes expired entries
 * so the table stays small.
 */
@Data
@NoArgsConstructor
@Entity
@Table(name = "blacklisted_tokens", indexes = {
    @Index(name = "idx_blacklist_token", columnList = "token_hash"),
    @Index(name = "idx_blacklist_expiry", columnList = "expires_at")
})
public class BlacklistedToken {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * SHA-256 hash of the raw JWT string.
     * We store the hash, not the raw token, to avoid persisting sensitive material.
     */
    @Column(name = "token_hash", nullable = false, unique = true, length = 64)
    private String tokenHash;

    /** Username the token belonged to — for audit purposes. */
    @Column(name = "username", nullable = false, length = 50)
    private String username;

    /** When the original JWT expires — used by the cleanup scheduler. */
    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    /** When this blacklist entry was created. */
    @Column(name = "blacklisted_at", nullable = false)
    private LocalDateTime blacklistedAt;

    @PrePersist
    protected void onCreate() {
        blacklistedAt = LocalDateTime.now();
    }

    public BlacklistedToken(String tokenHash, String username, LocalDateTime expiresAt) {
        this.tokenHash = tokenHash;
        this.username = username;
        this.expiresAt = expiresAt;
    }
}
