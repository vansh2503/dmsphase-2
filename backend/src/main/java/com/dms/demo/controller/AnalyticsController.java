package com.dms.demo.controller;

import com.dms.demo.dto.response.AnalyticsBookingResponse;
import com.dms.demo.dto.response.ApiResponse;
import com.dms.demo.dto.response.CustomerSearchResponse;
import com.dms.demo.dto.response.PivotReportResponse;
import com.dms.demo.service.AnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * Dedicated controller for the Analytics/Demo page.
 *
 * Demonstrates:
 *   1. Multi-column search  — GET /api/analytics/customers/search
 *   2. Transient fields     — GET /api/analytics/bookings/transient-demo
 *   3. Optimistic locking   — GET/PUT /api/analytics/bookings/{id}/lock-demo
 *   4. Pivot reporting      — GET /api/analytics/reports/*
 *
 * All endpoints are isolated — zero impact on existing APIs.
 */
@RestController
@RequestMapping("/api/analytics")
@RequiredArgsConstructor
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    // ── 1. Multi-Column Search ────────────────────────────────────────────────

    /**
     * GET /api/analytics/customers/search?q=john&city=Mumbai&type=INDIVIDUAL
     *
     * Searches customers across firstName, lastName, email, phone, city
     * simultaneously using JPA Specifications (Criteria API).
     * Generates dynamic WHERE clause — no hardcoded SQL.
     */
    @GetMapping("/customers/search")
    public ResponseEntity<ApiResponse<List<CustomerSearchResponse>>> searchCustomers(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String type) {

        List<CustomerSearchResponse> results = analyticsService.searchCustomers(q, city, type);
        return ResponseEntity.ok(ApiResponse.success(
                "Multi-column search completed. Found " + results.size() + " customer(s).",
                results));
    }

    // ── 2. Transient Fields Demo ──────────────────────────────────────────────

    /**
     * GET /api/analytics/bookings/transient-demo?limit=10
     *
     * Returns bookings enriched with @Transient computed fields:
     *   - remainingAmount  = totalAmount - bookingAmount
     *   - deliveryOverdue  = expectedDeliveryDate < today && not completed
     *   - daysSinceBooking = days elapsed since booking date
     *
     * These fields are computed in Java — they do NOT exist in the DB.
     */
    @GetMapping("/bookings/transient-demo")
    public ResponseEntity<ApiResponse<List<AnalyticsBookingResponse>>> getBookingsWithTransientFields(
            @RequestParam(defaultValue = "10") int limit) {

        List<AnalyticsBookingResponse> bookings =
                analyticsService.getBookingsWithTransientFields(limit);
        return ResponseEntity.ok(ApiResponse.success(
                "Transient fields demo: remainingAmount, deliveryOverdue, daysSinceBooking " +
                "are computed in Java — not stored in DB.", bookings));
    }

    // ── 3. Optimistic Locking Demo ────────────────────────────────────────────

    /**
     * GET /api/analytics/bookings/{id}/lock-demo
     *
     * Returns the booking with its current @Version value.
     * Use this version in the PUT call below.
     */
    @GetMapping("/bookings/{id}/lock-demo")
    public ResponseEntity<ApiResponse<AnalyticsBookingResponse>> getBookingForLockDemo(
            @PathVariable Long id) {

        AnalyticsBookingResponse booking = analyticsService.getBookingForLockDemo(id);
        return ResponseEntity.ok(ApiResponse.success(
                "Current version: " + booking.getVersion() +
                ". Use this version in PUT to demonstrate optimistic locking.", booking));
    }

    /**
     * PUT /api/analytics/bookings/{id}/lock-demo
     * Body: { "version": 2, "remarks": "Updated by User A" }
     *
     * If version matches current DB version → update succeeds, version increments.
     * If version is stale (another update happened) → HTTP 409 Conflict.
     *
     * Demo:
     *   1. GET to get version=2
     *   2. PUT with version=2 → success, version becomes 3
     *   3. PUT with version=2 again → 409 "Record was modified by another user"
     */
    @PutMapping("/bookings/{id}/lock-demo")
    public ResponseEntity<ApiResponse<AnalyticsBookingResponse>> updateBookingWithVersion(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {

        Long version = Long.valueOf(body.get("version").toString());
        String remarks = body.getOrDefault("remarks", "Updated via lock demo").toString();

        AnalyticsBookingResponse updated =
                analyticsService.updateBookingWithVersion(id, version, remarks);
        return ResponseEntity.ok(ApiResponse.success(
                "Update successful. New version: " + updated.getVersion(), updated));
    }

    // ── 4. Pivot / Transpose Reports ──────────────────────────────────────────

    /**
     * GET /api/analytics/reports/monthly-bookings?year=2026
     *
     * Pivot report: rows = dealerships, columns = months (Jan–Dec) + Total.
     * Input is row-based DB data; output is column-based pivot — transformation in Java.
     */
    @GetMapping("/reports/monthly-bookings")
    public ResponseEntity<ApiResponse<PivotReportResponse>> getMonthlyBookingsPivot(
            @RequestParam(defaultValue = "0") int year) {

        if (year == 0) year = LocalDate.now().getYear();
        PivotReportResponse report = analyticsService.getMonthlyBookingsPivot(year);
        return ResponseEntity.ok(ApiResponse.success(
                "Pivot report: row-based DB data transposed to column-based layout.", report));
    }

    /**
     * GET /api/analytics/reports/role-distribution
     *
     * Cross-tab report: rows = roles, columns = Active | Inactive | Total.
     */
    @GetMapping("/reports/role-distribution")
    public ResponseEntity<ApiResponse<PivotReportResponse>> getRoleDistribution() {
        PivotReportResponse report = analyticsService.getRoleDistribution();
        return ResponseEntity.ok(ApiResponse.success("Role distribution cross-tab report.", report));
    }

    /**
     * GET /api/analytics/reports/booking-status-timeseries?year=2026
     *
     * Time-series report: rows = booking statuses, columns = months.
     */
    @GetMapping("/reports/booking-status-timeseries")
    public ResponseEntity<ApiResponse<PivotReportResponse>> getBookingStatusTimeSeries(
            @RequestParam(defaultValue = "0") int year) {

        if (year == 0) year = LocalDate.now().getYear();
        PivotReportResponse report = analyticsService.getBookingStatusTimeSeries(year);
        return ResponseEntity.ok(ApiResponse.success("Booking status time-series report.", report));
    }
}
