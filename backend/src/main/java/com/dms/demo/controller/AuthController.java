package com.dms.demo.controller;

import com.dms.demo.dto.request.LoginRequest;
import com.dms.demo.dto.request.RegisterRequest;
import com.dms.demo.dto.request.VerifyOtpRequest;
import com.dms.demo.dto.response.ApiResponse;
import com.dms.demo.dto.response.AuthResponse;
import com.dms.demo.dto.response.LoginInitResponse;
import com.dms.demo.dto.response.MfaSetupResponse;
import com.dms.demo.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    // ── Step 1: Login ─────────────────────────────────────────────────────────
    /**
     * POST /api/auth/login
     *
     * If MFA is disabled → returns AuthResponse (token + user info).
     * If MFA is enabled  → returns LoginInitResponse (mfaRequired=true, sessionToken).
     */
    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        Object result = authService.login(request);
        return ResponseEntity.ok(result);
    }

    // ── Step 2: OTP Verification ──────────────────────────────────────────────
    /**
     * POST /api/auth/verify-otp
     *
     * Validates the 6-digit TOTP code against the pending session token.
     * Returns the actual JWT on success.
     */
    @PostMapping("/verify-otp")
    public ResponseEntity<AuthResponse> verifyOtp(@Valid @RequestBody VerifyOtpRequest request) {
        return ResponseEntity.ok(authService.verifyOtp(request));
    }

    // ── Register ──────────────────────────────────────────────────────────────
    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    // ── Logout ────────────────────────────────────────────────────────────────
    /**
     * POST /api/auth/logout
     *
     * Blacklists the current JWT so it cannot be reused.
     * The client must send the token in the Authorization header as usual.
     */
    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(HttpServletRequest request) {
        String rawToken = extractToken(request);
        authService.logout(rawToken);
        return ResponseEntity.ok(ApiResponse.success("Logged out successfully", (Void) null));
    }

    // ── MFA Setup ─────────────────────────────────────────────────────────────
    /**
     * POST /api/auth/mfa/setup?username={username}
     *
     * Generates a TOTP secret and QR code for the user.
     * The user scans the QR code with Google Authenticator.
     */
    @PostMapping("/mfa/setup")
    public ResponseEntity<ApiResponse<MfaSetupResponse>> setupMfa(@RequestParam String username) {
        MfaSetupResponse setup = authService.setupMfa(username);
        return ResponseEntity.ok(ApiResponse.success("MFA setup successful. Scan the QR code with Google Authenticator.", setup));
    }

    /**
     * POST /api/auth/mfa/disable?username={username}
     *
     * Disables MFA for the user.
     */
    @PostMapping("/mfa/disable")
    public ResponseEntity<ApiResponse<Void>> disableMfa(@RequestParam String username) {
        authService.disableMfa(username);
        return ResponseEntity.ok(ApiResponse.success("MFA disabled successfully", (Void) null));
    }

    // ── Helper ────────────────────────────────────────────────────────────────
    private String extractToken(HttpServletRequest request) {
        String bearer = request.getHeader("Authorization");
        if (StringUtils.hasText(bearer) && bearer.startsWith("Bearer ")) {
            return bearer.substring(7);
        }
        return null;
    }
}
