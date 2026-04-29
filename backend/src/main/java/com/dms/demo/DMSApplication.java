package com.dms.demo;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling   // Required for: TokenBlacklistService, MfaSessionStore, AccountUnlockService
public class DMSApplication {

    public static void main(String[] args) {
        SpringApplication.run(DMSApplication.class, args);
    }
}
