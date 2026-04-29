package com.dms.demo.repository;

import com.dms.demo.entity.User;
import com.dms.demo.enums.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
    Optional<User> findByEmail(String email);
    boolean existsByUsername(String username);
    boolean existsByEmail(String email);

    // Dynamic dropdown queries
    List<User> findByDealershipDealershipIdAndIsActiveTrue(Long dealershipId);
    List<User> findByRoleAndIsActiveTrue(UserRole role);
    List<User> findByDealershipDealershipIdAndRoleAndIsActiveTrue(Long dealershipId, UserRole role);
    List<User> findByIsActiveTrue();

    /**
     * Bulk-unlock accounts whose lock period has expired.
     * Called by AccountUnlockService every 60 seconds.
     * Returns the number of rows updated.
     */
    @Modifying
    @Query("UPDATE User u SET u.accountLocked = false, u.failedLoginAttempts = 0, u.lockedUntil = null " +
           "WHERE u.accountLocked = true AND u.lockedUntil < :now")
    int unlockExpiredAccounts(@Param("now") LocalDateTime now);
}
