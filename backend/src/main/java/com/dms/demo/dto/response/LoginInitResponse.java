package com.dms.demo.dto.response;

import lombok.AllArgsConstructor;
import lombok.Data;

/**
 * Returned by POST /api/auth/login when MFA is enabled.
 * The client must call POST /api/auth/verify-otp with this sessionToken
 * and the 6-digit TOTP code to receive the actual JWT.
 */
@Data
@AllArgsConstructor
public class LoginInitResponse {
    private boolean mfaRequired;
    private String sessionToken;
}
