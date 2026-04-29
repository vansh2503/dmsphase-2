package com.dms.demo.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Lightweight in-memory store for pending MFA sessions.
 *
 * After a successful password check, a short-lived session token is issued.
 * The user must complete OTP verification within 5 minutes using that token.
 * Sessions are cleaned up automatically every minute.
 */
@Slf4j
@Component
public class MfaSessionStore {

    /** Session TTL: 5 minutes. */
    private static final long SESSION_TTL_SECONDS = 300;

    private record Session(String username, Instant expiresAt) {}

    private final Map<String, Session> sessions = new ConcurrentHashMap<>();

    /** Creates a new session token for the given username. */
    public String createSession(String username) {
        String token = UUID.randomUUID().toString();
        sessions.put(token, new Session(username, Instant.now().plusSeconds(SESSION_TTL_SECONDS)));
        return token;
    }

    /**
     * Validates the session token and returns the associated username.
     * Returns null if the token is unknown or expired.
     */
    public String resolveUsername(String sessionToken) {
        Session session = sessions.get(sessionToken);
        if (session == null || Instant.now().isAfter(session.expiresAt())) {
            sessions.remove(sessionToken);
            return null;
        }
        return session.username();
    }

    /** Removes the session after successful OTP verification. */
    public void invalidate(String sessionToken) {
        sessions.remove(sessionToken);
    }

    /** Scheduled cleanup — runs every 60 seconds. */
    @Scheduled(fixedRate = 60_000)
    public void cleanupExpiredSessions() {
        Instant now = Instant.now();
        sessions.entrySet().removeIf(e -> now.isAfter(e.getValue().expiresAt()));
        log.debug("MFA session cleanup completed");
    }
}
