/**
 * Analytics Service
 * Calls the dedicated /api/analytics/* endpoints for the demo page.
 */
import axiosInstance from '../utils/axiosConfig';

export const analyticsService = {

  // ── Multi-Column Search ────────────────────────────────────────────────────
  searchCustomers: async (q = '', city = '', type = '') => {
    const params = new URLSearchParams();
    if (q)    params.append('q',    q);
    if (city) params.append('city', city);
    if (type) params.append('type', type);
    const response = await axiosInstance.get(`/analytics/customers/search?${params}`);
    return response.data;
  },

  // ── Transient Fields Demo ──────────────────────────────────────────────────
  getBookingsWithTransientFields: async (limit = 10) => {
    const response = await axiosInstance.get(`/analytics/bookings/transient-demo?limit=${limit}`);
    return response.data;
  },

  // ── Optimistic Locking Demo ────────────────────────────────────────────────
  getBookingForLockDemo: async (id) => {
    const response = await axiosInstance.get(`/analytics/bookings/${id}/lock-demo`);
    return response.data;
  },

  updateBookingWithVersion: async (id, version, remarks) => {
    const response = await axiosInstance.put(`/analytics/bookings/${id}/lock-demo`, {
      version,
      remarks,
    });
    return response.data;
  },

  // ── Pivot Reports ──────────────────────────────────────────────────────────
  getMonthlyBookingsPivot: async (year = new Date().getFullYear()) => {
    const response = await axiosInstance.get(`/analytics/reports/monthly-bookings?year=${year}`);
    return response.data;
  },

  getRoleDistribution: async () => {
    const response = await axiosInstance.get('/analytics/reports/role-distribution');
    return response.data;
  },

  getBookingStatusTimeSeries: async (year = new Date().getFullYear()) => {
    const response = await axiosInstance.get(`/analytics/reports/booking-status-timeseries?year=${year}`);
    return response.data;
  },
};
