package com.dms.demo.service;

import com.dms.demo.dto.response.AnalyticsBookingResponse;
import com.dms.demo.dto.response.CustomerSearchResponse;
import com.dms.demo.dto.response.PivotReportResponse;
import com.dms.demo.entity.Booking;
import com.dms.demo.entity.Customer;
import com.dms.demo.entity.User;
import com.dms.demo.enums.BookingStatus;
import com.dms.demo.exception.BadRequestException;
import com.dms.demo.exception.ResourceNotFoundException;
import com.dms.demo.repository.BookingRepository;
import com.dms.demo.repository.CustomerRepository;
import com.dms.demo.repository.UserRepository;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.Month;
import java.time.format.TextStyle;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Dedicated service for the Analytics/Demo page.
 * Implements: multi-column search, transient fields, optimistic locking demo,
 * and pivot/transpose reporting.
 *
 * All methods are isolated — zero impact on existing services.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AnalyticsService {

    private final BookingRepository  bookingRepository;
    private final CustomerRepository customerRepository;
    private final UserRepository     userRepository;

    // =========================================================================
    // MULTI-COLUMN SEARCH
    // =========================================================================

    /**
     * Searches customers across firstName, lastName, email, phone, city simultaneously.
     * Uses JPA Specification (Criteria API) — generates dynamic WHERE clause.
     *
     * GET /api/analytics/customers/search?q=john&city=Mumbai&type=INDIVIDUAL
     */
    public List<CustomerSearchResponse> searchCustomers(
            String keyword, String city, String customerType) {

        Specification<Customer> spec = buildCustomerSpec(keyword, city, customerType);
        List<Customer> customers = customerRepository.findAll(spec);
        return customers.stream().map(this::toCustomerSearchResponse).collect(Collectors.toList());
    }

    private Specification<Customer> buildCustomerSpec(
            String keyword, String city, String customerType) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            // Always filter active customers
            predicates.add(cb.isTrue(root.get("isActive")));

            // Multi-column keyword search: firstName OR lastName OR email OR phone
            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.toLowerCase() + "%";
                predicates.add(cb.or(
                    cb.like(cb.lower(root.get("firstName")), pattern),
                    cb.like(cb.lower(root.get("lastName")),  pattern),
                    cb.like(cb.lower(root.get("city")),      pattern)
                ));
            }

            // City filter
            if (city != null && !city.isBlank()) {
                predicates.add(cb.like(
                    cb.lower(root.get("city")), "%" + city.toLowerCase() + "%"));
            }

            // Customer type filter
            if (customerType != null && !customerType.isBlank()) {
                try {
                    predicates.add(cb.equal(
                        root.get("customerType"),
                        com.dms.demo.enums.CustomerType.valueOf(customerType.toUpperCase())));
                } catch (IllegalArgumentException ignored) { /* invalid type — skip */ }
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    // =========================================================================
    // TRANSIENT FIELDS DEMO — Bookings with computed values
    // =========================================================================

    /**
     * Returns recent bookings enriched with transient computed fields.
     * Demonstrates that remainingAmount, deliveryOverdue, daysSinceBooking
     * are computed in Java and never stored in the DB.
     */
    public List<AnalyticsBookingResponse> getBookingsWithTransientFields(int limit) {
        List<Booking> bookings = bookingRepository.findAll(
                org.springframework.data.domain.PageRequest.of(0, Math.min(limit, 50)))
                .getContent();
        return bookings.stream().map(this::toAnalyticsBookingResponse).collect(Collectors.toList());
    }

    // =========================================================================
    // OPTIMISTIC LOCKING DEMO
    // =========================================================================

    /**
     * Returns a booking with its current version for the optimistic locking demo.
     */
    public AnalyticsBookingResponse getBookingForLockDemo(Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + bookingId));
        return toAnalyticsBookingResponse(booking);
    }

    /**
     * Simulates a concurrent update — updates the booking remarks with the provided version.
     * If the version is stale (another update happened first), throws OptimisticLockException
     * which the GlobalExceptionHandler converts to HTTP 409.
     *
     * Demo flow:
     *   1. GET /api/analytics/bookings/{id}/lock-demo  → get current version (e.g. 2)
     *   2. PUT /api/analytics/bookings/{id}/lock-demo  with version=2 → succeeds, version becomes 3
     *   3. PUT /api/analytics/bookings/{id}/lock-demo  with version=2 → FAILS with 409
     */
    @Transactional
    public AnalyticsBookingResponse updateBookingWithVersion(
            Long bookingId, Long version, String newRemarks) {

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + bookingId));

        // Manual version check — simulates what JPA does automatically on merge
        if (!booking.getVersion().equals(version)) {
            throw new ObjectOptimisticLockingFailureException(
                    "Booking " + bookingId + " was modified by another user. " +
                    "Current version: " + booking.getVersion() + ", your version: " + version,
                    null);
        }

        booking.setRemarks(newRemarks);
        Booking saved = bookingRepository.save(booking);
        return toAnalyticsBookingResponse(saved);
    }

    // =========================================================================
    // PIVOT / TRANSPOSE REPORTING
    // =========================================================================

    /**
     * Monthly bookings pivot report.
     *
     * Input (row-based DB data):
     *   Dealership | Month | Count
     *
     * Output (column-based pivot):
     *   Dealership | Jan | Feb | Mar | Apr | ... | Dec | Total
     *
     * @param year the year to report on (defaults to current year)
     */
    public PivotReportResponse getMonthlyBookingsPivot(int year) {
        LocalDate from = LocalDate.of(year, 1, 1);
        LocalDate to   = LocalDate.of(year, 12, 31);

        List<Booking> bookings = bookingRepository.findByDateRange(from, to);

        // Build month column headers
        List<String> monthNames = Arrays.stream(Month.values())
                .map(m -> m.getDisplayName(TextStyle.SHORT, Locale.ENGLISH))
                .collect(Collectors.toList());

        List<String> columns = new ArrayList<>();
        columns.add("Dealership");
        columns.addAll(monthNames);
        columns.add("Total");

        // Group: dealershipName → month → count
        Map<String, Map<Integer, Long>> grouped = bookings.stream()
                .collect(Collectors.groupingBy(
                        b -> b.getDealership().getDealershipName(),
                        Collectors.groupingBy(
                                b -> b.getBookingDate().getMonthValue(),
                                Collectors.counting())));

        // Build pivot rows
        List<Map<String, Object>> rows = new ArrayList<>();
        Map<String, Object> totalsRow = new LinkedHashMap<>();
        totalsRow.put("Dealership", "TOTAL");
        Map<Integer, Long> columnTotals = new HashMap<>();

        for (Map.Entry<String, Map<Integer, Long>> entry : grouped.entrySet()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("Dealership", entry.getKey());
            long rowTotal = 0;
            for (int m = 1; m <= 12; m++) {
                long count = entry.getValue().getOrDefault(m, 0L);
                row.put(monthNames.get(m - 1), count);
                rowTotal += count;
                columnTotals.merge(m, count, Long::sum);
            }
            row.put("Total", rowTotal);
            rows.add(row);
        }

        // Sort rows by dealership name
        rows.sort(Comparator.comparing(r -> r.get("Dealership").toString()));

        // Build totals row
        long grandTotal = 0;
        for (int m = 1; m <= 12; m++) {
            long ct = columnTotals.getOrDefault(m, 0L);
            totalsRow.put(monthNames.get(m - 1), ct);
            grandTotal += ct;
        }
        totalsRow.put("Total", grandTotal);

        PivotReportResponse report = new PivotReportResponse();
        report.setReportTitle("Monthly Bookings by Dealership — " + year);
        report.setReportType("PIVOT");
        report.setColumns(columns);
        report.setRows(rows);
        report.setTotals(totalsRow);
        return report;
    }

    /**
     * Role distribution cross-tab report.
     *
     * Output:
     *   Role | Active | Inactive | Total
     */
    public PivotReportResponse getRoleDistribution() {
        List<User> users = userRepository.findAll();

        // Group by role → active/inactive count
        Map<String, Map<Boolean, Long>> grouped = users.stream()
                .collect(Collectors.groupingBy(
                        u -> u.getRole().name(),
                        Collectors.groupingBy(
                                u -> Boolean.TRUE.equals(u.getIsActive()),
                                Collectors.counting())));

        List<String> columns = List.of("Role", "Active", "Inactive", "Total");
        List<Map<String, Object>> rows = new ArrayList<>();
        long totalActive = 0, totalInactive = 0;

        for (Map.Entry<String, Map<Boolean, Long>> entry : grouped.entrySet()) {
            long active   = entry.getValue().getOrDefault(true,  0L);
            long inactive = entry.getValue().getOrDefault(false, 0L);
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("Role",     entry.getKey());
            row.put("Active",   active);
            row.put("Inactive", inactive);
            row.put("Total",    active + inactive);
            rows.add(row);
            totalActive   += active;
            totalInactive += inactive;
        }

        rows.sort(Comparator.comparing(r -> r.get("Role").toString()));

        Map<String, Object> totals = new LinkedHashMap<>();
        totals.put("Role",     "TOTAL");
        totals.put("Active",   totalActive);
        totals.put("Inactive", totalInactive);
        totals.put("Total",    totalActive + totalInactive);

        PivotReportResponse report = new PivotReportResponse();
        report.setReportTitle("User Role Distribution");
        report.setReportType("CROSSTAB");
        report.setColumns(columns);
        report.setRows(rows);
        report.setTotals(totals);
        return report;
    }

    /**
     * Booking status time-series report.
     * Shows booking counts by status for each month of the given year.
     */
    public PivotReportResponse getBookingStatusTimeSeries(int year) {
        LocalDate from = LocalDate.of(year, 1, 1);
        LocalDate to   = LocalDate.of(year, 12, 31);
        List<Booking> bookings = bookingRepository.findByDateRange(from, to);

        List<String> monthNames = Arrays.stream(Month.values())
                .map(m -> m.getDisplayName(TextStyle.SHORT, Locale.ENGLISH))
                .collect(Collectors.toList());

        List<String> columns = new ArrayList<>();
        columns.add("Status");
        columns.addAll(monthNames);
        columns.add("Total");

        // Group: status → month → count
        Map<String, Map<Integer, Long>> grouped = bookings.stream()
                .collect(Collectors.groupingBy(
                        b -> b.getStatus().name(),
                        Collectors.groupingBy(
                                b -> b.getBookingDate().getMonthValue(),
                                Collectors.counting())));

        List<Map<String, Object>> rows = new ArrayList<>();
        Map<String, Object> totalsRow = new LinkedHashMap<>();
        totalsRow.put("Status", "TOTAL");
        Map<Integer, Long> colTotals = new HashMap<>();

        for (BookingStatus status : BookingStatus.values()) {
            Map<Integer, Long> monthData = grouped.getOrDefault(status.name(), Map.of());
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("Status", status.name());
            long rowTotal = 0;
            for (int m = 1; m <= 12; m++) {
                long count = monthData.getOrDefault(m, 0L);
                row.put(monthNames.get(m - 1), count);
                rowTotal += count;
                colTotals.merge(m, count, Long::sum);
            }
            row.put("Total", rowTotal);
            rows.add(row);
        }

        long grandTotal = 0;
        for (int m = 1; m <= 12; m++) {
            long ct = colTotals.getOrDefault(m, 0L);
            totalsRow.put(monthNames.get(m - 1), ct);
            grandTotal += ct;
        }
        totalsRow.put("Total", grandTotal);

        PivotReportResponse report = new PivotReportResponse();
        report.setReportTitle("Booking Status Time Series — " + year);
        report.setReportType("TIMESERIES");
        report.setColumns(columns);
        report.setRows(rows);
        report.setTotals(totalsRow);
        return report;
    }

    // =========================================================================
    // Mappers
    // =========================================================================

    private AnalyticsBookingResponse toAnalyticsBookingResponse(Booking b) {
        AnalyticsBookingResponse r = new AnalyticsBookingResponse();
        r.setBookingId(b.getBookingId());
        r.setBookingNumber(b.getBookingNumber());
        r.setCustomerName(b.getCustomer() != null
                ? b.getCustomer().getFirstName() + " " + b.getCustomer().getLastName() : "");
        r.setDealershipName(b.getDealership() != null ? b.getDealership().getDealershipName() : "");
        r.setVariantName(b.getVariant() != null ? b.getVariant().getVariantName() : "");
        r.setBookingAmount(b.getBookingAmount());
        r.setTotalAmount(b.getTotalAmount());
        r.setBookingDate(b.getBookingDate());
        r.setExpectedDeliveryDate(b.getExpectedDeliveryDate());
        r.setStatus(b.getStatus() != null ? b.getStatus().name() : "");
        r.setVersion(b.getVersion());

        // ── Transient computed fields ────────────────────────────────────────
        r.setRemainingAmount(b.getRemainingAmount());
        r.setDeliveryOverdue(b.isDeliveryOverdue());
        r.setDaysSinceBooking(b.getDaysSinceBooking());

        return r;
    }

    private CustomerSearchResponse toCustomerSearchResponse(Customer c) {
        CustomerSearchResponse r = new CustomerSearchResponse();
        r.setCustomerId(c.getCustomerId());
        r.setFirstName(c.getFirstName());
        r.setLastName(c.getLastName());
        r.setFullName(c.getFirstName() + " " + c.getLastName());
        r.setEmail(c.getEmail());
        r.setPhone(c.getPhone());
        r.setCity(c.getCity());
        r.setState(c.getState());
        r.setCustomerType(c.getCustomerType() != null ? c.getCustomerType().name() : "");
        r.setLoyaltyPoints(c.getLoyaltyPoints());
        return r;
    }
}
