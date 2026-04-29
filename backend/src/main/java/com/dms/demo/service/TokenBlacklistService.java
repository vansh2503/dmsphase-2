package com.dms.demo.service;

import com.dms.demo.entity.BlacklistedToken;
import com.dms.demo.repository.BlacklistedTokenRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.HexFormat;

/**
 * Manages the JWT blacklist.
 *
 * Tokens are stored by their SHA-256 hash (not raw value) to avoid
 * persisting sensitive material in the database.
 *
 * A scheduled task runs every minute to purge entries whose original
 * JWT expiry has passed — keeping the table lean.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class TokenBlacklistService {

    private final BlacklistedTokenRepository blacklistedTokenRepository;

    /**
     * Adds a token to the blacklist.
     *
     * @param rawToken  the raw JWT string from the Authorization header
     * @param username  the username embedded in the token
     * @param expiresAt when the original JWT expires (from its 'exp' claim)
     */
    @Transactional
    public void blacklist(String rawToken, String username, LocalDateTime expiresAt) {
        String hash = sha256(rawToken);
        if (!blacklistedTokenRepository.existsByTokenHash(hash)) {
            blacklistedTokenRepository.save(new BlacklistedToken(hash, username, expiresAt));
            log.info("Token blacklisted for user: {}", username);
        }
    }

    /**
     * Returns true if the given raw token has been blacklisted.
     */
    public boolean isBlacklisted(String rawToken) {
        return blacklistedTokenRepository.existsByTokenHash(sha256(rawToken));
    }

    /**
     * Scheduled cleanup — runs every 60 seconds.
     * Removes blacklist entries whose original JWT has already expired,
     * so the table never grows unbounded.
     */
    @Scheduled(fixedRate = 60_000)
    @Transactional
    public void cleanupExpiredTokens() {
        blacklistedTokenRepository.deleteExpiredTokens(LocalDateTime.now());
        log.debug("Blacklist cleanup completed");
    }

    // ── Internal helpers ────────────────────────────────────────────────────

    private String sha256(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            // SHA-256 is guaranteed by the JDK spec — this never throws
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }
}
