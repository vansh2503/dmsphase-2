package com.dms.demo.security.converter;

import jakarta.annotation.PostConstruct;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Base64;

/**
 * JPA AttributeConverter — AES-256-GCM transparent field-level encryption.
 *
 * HOW IT WORKS:
 * JPA instantiates AttributeConverter classes directly (not via Spring),
 * so @Value injection on instance fields does NOT work on the JPA-managed instance.
 *
 * Solution: use a static field for the key. Spring creates ONE instance of this
 * class as a @Component bean and calls @PostConstruct, which writes the key into
 * the static field. All JPA-managed instances (created by Hibernate) then read
 * from the same static field.
 *
 * Stored format: Base64( IV[12 bytes] || AES-GCM-ciphertext+tag[16 bytes] )
 * Minimum stored length after decoding: 12 + 1 + 16 = 29 bytes
 *
 * MIGRATION SAFETY:
 * Existing plain-text rows are detected by checking if the stored value decodes
 * to fewer than 29 bytes. They are returned as-is (readable). New writes are
 * always encrypted. This allows zero-downtime migration.
 */
@Component
@Converter(autoApply = false)
public class EncryptedStringConverter implements AttributeConverter<String, String> {

    private static final String ALGORITHM         = "AES/GCM/NoPadding";
    private static final int    IV_LENGTH         = 12;
    private static final int    TAG_LENGTH_BITS   = 128;
    private static final int    MIN_ENCRYPTED_LEN = IV_LENGTH + 1 + 16; // IV + 1 byte data + GCM tag

    // ── Static key storage ────────────────────────────────────────────────────
    // Written once by the Spring-managed bean via @PostConstruct.
    // Read by all JPA-managed instances (created by Hibernate outside Spring).
    private static volatile byte[] ENCRYPTION_KEY = null;

    // ── Spring injects the key into the Spring-managed bean instance ──────────
    @Value("${pii.encryption.key:DMS_DEFAULT_KEY_32BYTES_CHANGE_ME}")
    private String rawKey;

    @PostConstruct
    public void init() {
        byte[] keyBytes   = rawKey.getBytes(StandardCharsets.UTF_8);
        byte[] normalized = new byte[32];
        System.arraycopy(keyBytes, 0, normalized, 0, Math.min(keyBytes.length, 32));
        ENCRYPTION_KEY = normalized;
    }

    // ── Encrypt on write ─────────────────────────────────────────────────────

    @Override
    public String convertToDatabaseColumn(String plaintext) {
        if (plaintext == null || plaintext.isEmpty()) return plaintext;

        ensureKeyInitialized();

        try {
            byte[] iv = new byte[IV_LENGTH];
            new SecureRandom().nextBytes(iv);

            Cipher cipher = Cipher.getInstance(ALGORITHM);
            cipher.init(Cipher.ENCRYPT_MODE,
                    new SecretKeySpec(ENCRYPTION_KEY, "AES"),
                    new GCMParameterSpec(TAG_LENGTH_BITS, iv));

            byte[] ciphertext = cipher.doFinal(plaintext.getBytes(StandardCharsets.UTF_8));

            // Layout: [IV (12 bytes)] [ciphertext + GCM tag (variable)]
            byte[] combined = ByteBuffer.allocate(IV_LENGTH + ciphertext.length)
                    .put(iv)
                    .put(ciphertext)
                    .array();

            return Base64.getEncoder().encodeToString(combined);

        } catch (Exception e) {
            throw new IllegalStateException("PII encryption failed for field value", e);
        }
    }

    // ── Decrypt on read ──────────────────────────────────────────────────────

    @Override
    public String convertToEntityAttribute(String stored) {
        if (stored == null || stored.isEmpty()) return stored;

        // ── Migration guard ───────────────────────────────────────────────────
        // Plain-text legacy values either fail Base64 decoding or decode to
        // fewer bytes than a valid encrypted value. Return them as-is.
        byte[] decoded = tryBase64Decode(stored);
        if (decoded == null || decoded.length < MIN_ENCRYPTED_LEN) {
            return stored; // legacy plain-text — pass through unchanged
        }

        ensureKeyInitialized();

        try {
            ByteBuffer buf = ByteBuffer.wrap(decoded);

            byte[] iv = new byte[IV_LENGTH];
            buf.get(iv);

            byte[] ciphertext = new byte[buf.remaining()];
            buf.get(ciphertext);

            Cipher cipher = Cipher.getInstance(ALGORITHM);
            cipher.init(Cipher.DECRYPT_MODE,
                    new SecretKeySpec(ENCRYPTION_KEY, "AES"),
                    new GCMParameterSpec(TAG_LENGTH_BITS, iv));

            return new String(cipher.doFinal(ciphertext), StandardCharsets.UTF_8);

        } catch (Exception e) {
            // Key mismatch or corrupted data — return raw value rather than crashing
            return stored;
        }
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private void ensureKeyInitialized() {
        if (ENCRYPTION_KEY == null) {
            // Fallback: if Spring hasn't injected the key yet (should not happen
            // in normal operation), use the default key so the app doesn't crash.
            byte[] fallback = "DMS_DEFAULT_KEY_32BYTES_CHANGE_ME"
                    .getBytes(StandardCharsets.UTF_8);
            byte[] normalized = new byte[32];
            System.arraycopy(fallback, 0, normalized, 0, Math.min(fallback.length, 32));
            ENCRYPTION_KEY = normalized;
        }
    }

    private byte[] tryBase64Decode(String value) {
        try {
            return Base64.getDecoder().decode(value);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }
}
