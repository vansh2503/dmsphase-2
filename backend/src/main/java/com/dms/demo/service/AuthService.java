package com.dms.demo.service;

import com.dms.demo.dto.request.LoginRequest;
import com.dms.demo.dto.request.RegisterRequest;
import com.dms.demo.dto.request.VerifyOtpRequest;
import com.dms.demo.dto.response.AuthResponse;
import com.dms.demo.dto.response.LoginInitResponse;
import com.dms.demo.dto.response.MfaSetupResponse;

public interface AuthService {

    /**
     * Step 1 of login.
     * - If MFA disabled: returns JWT directly (AuthResponse).
     * - If MFA enabled:  returns session token (LoginInitResponse).
     * Return type is Object so the controller can cast appropriately.
     */
    Object login(LoginRequest request);

    /**
     * Step 2 of login — only called when MFA is enabled.
     * Validates the TOTP code against the pending session token
     * and returns the actual JWT on success.
     */
    AuthResponse verifyOtp(VerifyOtpRequest request);

    /** Registers a new user and returns a JWT (MFA not required on first registration). */
    AuthResponse register(RegisterRequest request);

    /** Blacklists the current request's JWT token. */
    void logout(String rawToken);

    /** Enables MFA for the given user and returns setup info (secret + QR). */
    MfaSetupResponse setupMfa(String username);

    /** Disables MFA for the given user. */
    void disableMfa(String username);
}
