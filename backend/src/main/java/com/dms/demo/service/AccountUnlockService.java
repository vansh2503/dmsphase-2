package com.dms.demo.service;

import com.dms.demo.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

/**
 * Automatically unlocks accounts whose lock period has expired.
 *
 * Runs every 60 seconds. Finds all accounts where:
 *   accountLocked = true AND lockedUntil < now()
 * and resets them to unlocked state without any admin intervention.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AccountUnlockService {

    private final UserRepository userRepository;

    @Scheduled(fixedRate = 60_000)
    @Transactional
    public void unlockExpiredAccounts() {
        int count = userRepository.unlockExpiredAccounts(LocalDateTime.now());
        if (count > 0) {
            log.info("Auto-unlocked {} account(s) whose lock period expired", count);
        }
    }
}
