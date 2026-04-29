package com.dms.demo.config;

import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.concurrent.ConcurrentMapCache;
import org.springframework.cache.support.SimpleCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

/**
 * Internal cache configuration using Spring's SimpleCacheManager
 * backed by ConcurrentMapCache (zero extra dependencies required).
 *
 * Cache regions:
 *   dealerships     — master data, low churn
 *   vehicles        — inventory, moderate churn
 *   vehicleVariants — master data, low churn
 *   users           — user lookup, moderate churn
 *   vehicleModels   — master data, very low churn
 *
 * Invalidation is handled explicitly via @CacheEvict on all
 * write/delete operations in the service layer.
 *
 * NOTE: To enable TTL-based expiry, add the Caffeine dependency to pom.xml
 * and replace this bean with a CaffeineCacheManager configuration.
 * The cache name constants and all @Cacheable/@CacheEvict annotations
 * will remain unchanged — only this class needs updating.
 */
@Configuration
@EnableCaching
public class CacheConfig {

    // ── Cache name constants ────────────────────────────────────────────────
    // Reference these in @Cacheable / @CacheEvict to avoid magic strings.
    public static final String DEALERSHIPS      = "dealerships";
    public static final String VEHICLES         = "vehicles";
    public static final String VEHICLE_VARIANTS = "vehicleVariants";
    public static final String USERS            = "users";
    public static final String VEHICLE_MODELS   = "vehicleModels";
    public static final String ACCESSORIES      = "accessories";

    @Bean
    public CacheManager cacheManager() {
        SimpleCacheManager manager = new SimpleCacheManager();
        manager.setCaches(List.of(
                new ConcurrentMapCache(DEALERSHIPS),
                new ConcurrentMapCache(VEHICLES),
                new ConcurrentMapCache(VEHICLE_VARIANTS),
                new ConcurrentMapCache(USERS),
                new ConcurrentMapCache(VEHICLE_MODELS),
                new ConcurrentMapCache(ACCESSORIES)
        ));
        return manager;
    }
}
