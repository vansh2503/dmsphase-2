package com.dms.demo.service;

import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.security.InvalidKeyException;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;

/**
 * RFC 6238 TOTP implementation using pure JDK crypto.
 * Compatible with Google Authenticator and any standard TOTP app.
 *
 * Algorithm:
 *   1. Decode the Base32 secret key
 *   2. Compute counter = floor(currentTime / 30)
 *   3. HMAC-SHA1(key, counter as 8-byte big-endian)
 *   4. Dynamic truncation → 6-digit OTP
 */
@Service
public class TotpService {

    private static final int    OTP_DIGITS    = 6;
    private static final int    TIME_STEP_SEC = 30;
    private static final int    WINDOW        = 1;   // ±1 step tolerance for clock skew
    private static final String HMAC_ALGO     = "HmacSHA1";

    // Base32 alphabet (RFC 4648)
    private static final String BASE32_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

    // ── Public API ───────────────────────────────────────────────────────────

    /**
     * Generates a cryptographically random Base32-encoded secret key.
     * 20 bytes = 160 bits, standard for TOTP.
     */
    public String generateSecret() {
        byte[] bytes = new byte[20];
        new SecureRandom().nextBytes(bytes);
        return base32Encode(bytes);
    }

    /**
     * Builds a Google Authenticator compatible otpauth:// URI.
     * Scan this as a QR code to set up the authenticator app.
     *
     * @param secret   Base32 secret
     * @param username account identifier shown in the app
     * @param issuer   app/company name shown in the app
     */
    public String buildOtpAuthUri(String secret, String username, String issuer) {
        return String.format(
                "otpauth://totp/%s:%s?secret=%s&issuer=%s&algorithm=SHA1&digits=6&period=30",
                encode(issuer), encode(username), secret, encode(issuer));
    }

    /**
     * Builds a QR code image URL using the Google Charts API.
     * The frontend can render this URL directly as an <img> tag.
     */
    public String buildQrCodeUrl(String otpAuthUri) {
        String encoded = encode(otpAuthUri);
        // %7C is the URL-encoded pipe character "|" — used as separator in chld param
        return "https://chart.googleapis.com/chart?chs=200x200&chld=M%7C0&cht=qr&chl=" + encoded;
    }

    /**
     * Validates a 6-digit OTP code against the secret.
     * Accepts codes from the current time step and ±1 step to handle clock skew.
     *
     * @param secret  Base32-encoded secret
     * @param code    6-digit code entered by the user
     */
    public boolean verifyCode(String secret, String code) {
        if (code == null || code.length() != OTP_DIGITS) return false;
        long counter = Instant.now().getEpochSecond() / TIME_STEP_SEC;
        for (int i = -WINDOW; i <= WINDOW; i++) {
            if (generateCode(secret, counter + i).equals(code)) {
                return true;
            }
        }
        return false;
    }

    // ── Internal helpers ─────────────────────────────────────────────────────

    private String generateCode(String secret, long counter) {
        try {
            byte[] key = base32Decode(secret);
            byte[] msg = ByteBuffer.allocate(8).putLong(counter).array();

            Mac mac = Mac.getInstance(HMAC_ALGO);
            mac.init(new SecretKeySpec(key, HMAC_ALGO));
            byte[] hash = mac.doFinal(msg);

            // Dynamic truncation (RFC 4226 §5.4)
            int offset = hash[hash.length - 1] & 0x0F;
            int binary = ((hash[offset]     & 0x7F) << 24)
                       | ((hash[offset + 1] & 0xFF) << 16)
                       | ((hash[offset + 2] & 0xFF) <<  8)
                       |  (hash[offset + 3] & 0xFF);

            int otp = binary % (int) Math.pow(10, OTP_DIGITS);
            return String.format("%0" + OTP_DIGITS + "d", otp);

        } catch (NoSuchAlgorithmException | InvalidKeyException e) {
            throw new IllegalStateException("TOTP generation failed", e);
        }
    }

    /** RFC 4648 Base32 encoder. */
    private String base32Encode(byte[] data) {
        StringBuilder sb = new StringBuilder();
        int buffer = 0, bitsLeft = 0;
        for (byte b : data) {
            buffer = (buffer << 8) | (b & 0xFF);
            bitsLeft += 8;
            while (bitsLeft >= 5) {
                bitsLeft -= 5;
                sb.append(BASE32_CHARS.charAt((buffer >> bitsLeft) & 0x1F));
            }
        }
        if (bitsLeft > 0) {
            sb.append(BASE32_CHARS.charAt((buffer << (5 - bitsLeft)) & 0x1F));
        }
        return sb.toString();
    }

    /** RFC 4648 Base32 decoder — handles both upper and lower case. */
    private byte[] base32Decode(String encoded) {
        String upper = encoded.toUpperCase().replaceAll("[^A-Z2-7]", "");
        int outputLen = upper.length() * 5 / 8;
        byte[] result = new byte[outputLen];
        int buffer = 0, bitsLeft = 0, idx = 0;
        for (char c : upper.toCharArray()) {
            buffer = (buffer << 5) | BASE32_CHARS.indexOf(c);
            bitsLeft += 5;
            if (bitsLeft >= 8) {
                bitsLeft -= 8;
                result[idx++] = (byte) ((buffer >> bitsLeft) & 0xFF);
            }
        }
        return result;
    }

    /** URL-encodes a string for use in URIs. */
    private String encode(String value) {
        try {
            return java.net.URLEncoder.encode(value, "UTF-8");
        } catch (java.io.UnsupportedEncodingException e) {
            return value;
        }
    }
}
