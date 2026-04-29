package com.dms.demo.service.impl;

import com.dms.demo.dto.request.LoginRequest;
import com.dms.demo.dto.request.RegisterRequest;
import com.dms.demo.dto.request.VerifyOtpRequest;
import com.dms.demo.dto.response.AuthResponse;
import com.dms.demo.dto.response.LoginInitResponse;
import com.dms.demo.dto.response.MfaSetupResponse;
import com.dms.demo.entity.User;
import com.dms.demo.enums.UserRole;
import com.dms.demo.exception.BadRequestException;
import com.dms.demo.repository.UserRepository;
import com.dms.demo.security.jwt.JwtTokenProvider;
import com.dms.demo.service.AuthService;
import com.dms.demo.service.MfaSessionStore;
import com.dms.demo.service.TokenBlacklistService;
import com.dms.demo.service.TotpService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private static final int MAX_FAILED_ATTEMPTS  = 5;
    private static final int LOCK_DURATION_MINUTES = 10;

    private final AuthenticationManager  authenticationManager;
    private final UserRepository         userRepository;
    private final PasswordEncoder        passwordEncoder;
    private final JwtTokenProvider       tokenProvider;
    private final TokenBlacklistService  tokenBlacklistService;
    private final TotpService            totpService;
    private final MfaSessionStore        mfaSessionStore;

    // =========================================================================
    // LOGIN — Step 1
    // =========================================================================

    /**
     * NOT @Transactional at this level — we manage transactions manually so that
     * the failed-attempt counter is committed even when authentication fails.
     * (A @Transactional method that throws will roll back, losing the counter update.)
     */
    @Override
    public Object login(LoginRequest request) {
        String input = request.getUsernameOrEmail();

        // Load user — read-only, no transaction needed
        User user = userRepository.findByEmail(input)
                .orElseGet(() -> userRepository.findByUsername(input)
                        .orElseThrow(() -> new BadRequestException("Invalid username/email or password")));

        // ── Active check ─────────────────────────────────────────────────────
        if (!user.getIsActive()) {
            log.warn("Login rejected — inactive account: {}", user.getUsername());
            throw new BadRequestException("Account is inactive. Please contact administrator.");
        }

        // ── Lock check ───────────────────────────────────────────────────────
        if (Boolean.TRUE.equals(user.getAccountLocked())) {
            if (user.getLockedUntil() != null && LocalDateTime.now().isBefore(user.getLockedUntil())) {
                log.warn("Login rejected — account locked until {}: {}", user.getLockedUntil(), user.getUsername());
                String lockedUntilStr = user.getLockedUntil()
                        .format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss"));
                throw new BadRequestException("ACCOUNT_LOCKED:" + lockedUntilStr);
            }
            // Lock expired — auto-unlock inline
            unlockUser(user.getUserId());
            // Reload fresh state
            user = userRepository.findById(user.getUserId()).orElseThrow();
        }

        // ── Credential verification ──────────────────────────────────────────
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(user.getUsername(), request.getPassword()));

            // Success — reset counter in its own committed transaction
            resetFailedAttempts(user.getUserId());

            SecurityContextHolder.getContext().setAuthentication(authentication);

            // MFA gate
            if (Boolean.TRUE.equals(user.getMfaEnabled())) {
                String sessionToken = mfaSessionStore.createSession(user.getUsername());
                log.info("MFA required for user: {}", user.getUsername());
                return new LoginInitResponse(true, sessionToken);
            }

            String jwt = tokenProvider.generateToken(authentication);
            log.info("Login successful: {}", user.getUsername());
            return buildAuthResponse(user, jwt);

        } catch (BadCredentialsException | LockedException ex) {
            // Persist the failed attempt in its OWN transaction so it commits
            // regardless of what happens next (no rollback risk).
            int newAttempts = recordFailedAttempt(user.getUserId());
            int remaining   = MAX_FAILED_ATTEMPTS - newAttempts;

            if (remaining <= 0) {
                // Account was just locked inside recordFailedAttempt — reload to get lockedUntil
                User locked = userRepository.findById(user.getUserId()).orElseThrow();
                String lockedUntilStr = locked.getLockedUntil()
                        .format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss"));
                log.warn("Account locked after {} attempts: {}", newAttempts, user.getUsername());
                throw new BadRequestException("ACCOUNT_LOCKED:" + lockedUntilStr);
            }

            log.warn("Failed login attempt {}/{} for user: {}", newAttempts, MAX_FAILED_ATTEMPTS, user.getUsername());
            throw new BadRequestException("INVALID_CREDENTIALS:" + remaining);
        }
    }

    // =========================================================================
    // LOGIN — Step 2 (OTP verification)
    // =========================================================================

    @Override
    @Transactional
    public AuthResponse verifyOtp(VerifyOtpRequest request) {
        String username = mfaSessionStore.resolveUsername(request.getSessionToken());
        if (username == null) {
            throw new BadRequestException("Invalid or expired session token. Please log in again.");
        }

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new BadRequestException("User not found"));

        if (user.getMfaSecret() == null) {
            throw new BadRequestException("MFA is not configured for this account");
        }

        if (!totpService.verifyCode(user.getMfaSecret(), request.getOtpCode())) {
            log.warn("Invalid OTP for user: {}", username);
            throw new BadRequestException("Invalid OTP code. Please try again.");
        }

        mfaSessionStore.invalidate(request.getSessionToken());
        String jwt = tokenProvider.generateTokenForUsername(username);
        log.info("MFA verification successful for user: {}", username);
        return buildAuthResponse(user, jwt);
    }

    // =========================================================================
    // REGISTER
    // =========================================================================

    @Override
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        log.info("Registration attempt for email: {}", request.getEmail());

        String username = (request.getUsername() != null && !request.getUsername().isBlank())
                ? request.getUsername()
                : request.getEmail().split("@")[0];

        if (userRepository.existsByUsername(username)) {
            username = username + "_" + System.currentTimeMillis() % 10000;
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BadRequestException("Email already exists");
        }

        User user = new User();
        user.setUsername(username);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setEmail(request.getEmail());
        user.setFullName(request.getFullName());
        user.setPhone(request.getPhone());
        user.setRole(request.getRole() != null ? request.getRole() : UserRole.SALES_EXECUTIVE);
        user.setIsActive(true);
        user.setMfaEnabled(false);
        user.setFailedLoginAttempts(0);
        user.setAccountLocked(false);
        userRepository.save(user);

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(username, request.getPassword()));
        String jwt = tokenProvider.generateToken(authentication);

        log.info("Registration successful: {}", username);
        return buildAuthResponse(user, jwt);
    }

    // =========================================================================
    // LOGOUT
    // =========================================================================

    @Override
    public void logout(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) return;
        try {
            String username   = tokenProvider.getUsernameFromToken(rawToken);
            LocalDateTime exp = tokenProvider.getExpiryDate(rawToken);
            tokenBlacklistService.blacklist(rawToken, username, exp);
            log.info("Token blacklisted on logout for user: {}", username);
        } catch (Exception e) {
            log.warn("Could not blacklist token on logout: {}", e.getMessage());
        }
    }

    // =========================================================================
    // MFA SETUP
    // =========================================================================

    @Override
    @Transactional
    public MfaSetupResponse setupMfa(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new BadRequestException("User not found: " + username));

        String secret     = totpService.generateSecret();
        String otpAuthUri = totpService.buildOtpAuthUri(secret, username, "Hyundai DMS");
        String qrCodeUrl  = totpService.buildQrCodeUrl(otpAuthUri);

        user.setMfaSecret(secret);
        user.setMfaEnabled(true);
        userRepository.save(user);

        log.info("MFA setup completed for user: {}", username);
        return new MfaSetupResponse(secret, otpAuthUri, qrCodeUrl);
    }

    @Override
    @Transactional
    public void disableMfa(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new BadRequestException("User not found: " + username));
        user.setMfaEnabled(false);
        user.setMfaSecret(null);
        userRepository.save(user);
        log.info("MFA disabled for user: {}", username);
    }

    // =========================================================================
    // Private helpers — each runs in its OWN transaction (REQUIRES_NEW)
    // so the DB write commits immediately, independent of the caller's context.
    // =========================================================================

    /**
     * Increments failed login attempts for the given user ID.
     * Locks the account if MAX_FAILED_ATTEMPTS is reached.
     * Runs in a NEW transaction so it commits even if the caller throws.
     *
     * @return the new (post-increment) failed attempt count
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public int recordFailedAttempt(Long userId) {
        User user = userRepository.findById(userId).orElseThrow();
        int attempts = user.getFailedLoginAttempts() + 1;
        user.setFailedLoginAttempts(attempts);

        if (attempts >= MAX_FAILED_ATTEMPTS) {
            user.setAccountLocked(true);
            user.setLockedUntil(LocalDateTime.now().plusMinutes(LOCK_DURATION_MINUTES));
        }

        userRepository.save(user);
        return attempts;
    }

    /** Resets failed attempts on successful login. Runs in its own transaction. */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void resetFailedAttempts(Long userId) {
        User user = userRepository.findById(userId).orElseThrow();
        if (user.getFailedLoginAttempts() > 0) {
            user.setFailedLoginAttempts(0);
            user.setAccountLocked(false);
            user.setLockedUntil(null);
            userRepository.save(user);
        }
    }

    /** Unlocks an account whose lock period has expired. Runs in its own transaction. */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void unlockUser(Long userId) {
        User user = userRepository.findById(userId).orElseThrow();
        user.setAccountLocked(false);
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        userRepository.save(user);
    }

    private AuthResponse buildAuthResponse(User user, String jwt) {
        return new AuthResponse(
                jwt,
                user.getUsername(),
                user.getRole().name(),
                user.getUserId(),
                user.getDealership() != null ? user.getDealership().getDealershipId() : null,
                user.getFullName());
    }
}
