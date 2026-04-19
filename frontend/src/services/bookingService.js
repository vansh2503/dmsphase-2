/**
 * Booking Service
 * Handles all booking-related API operations including creation, updates, and reporting
 */
import axiosInstance from '../utils/axiosConfig';

export const bookingService = {
  /**
   * Get all bookings with optional filters
   * @param {Object} filters - Filter parameters (status, customer, etc.)
   * @returns {Promise<Object>} List of bookings
   */
  getAllBookings: async (filters = {}) => {
    const params = new URLSearchParams(filters);
    const response = await axiosInstance.get(`/bookings?${params}`);
    return response.data;
  },

  /**
   * Get bookings with advanced filtering and pagination
   * @param {Object} filters - Advanced filter parameters
   * @returns {Promise<Object>} Paginated list of bookings
   */
  getBookingsWithFilters: async (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== '' && value !== null && value !== undefined) {
        params.append(key, value);
      }
    });
    const response = await axiosInstance.get(`/bookings/filter?${params}`);
    return response.data;
  },

  /**
   * Get booking details by ID
   * @param {number} id - Booking ID
   * @returns {Promise<Object>} Booking details
   */
  getBookingById: async (id) => {
    const response = await axiosInstance.get(`/bookings/${id}`);
    return response.data;
  },

  /**
   * Create new booking
   * @param {Object} bookingData - Booking information
   * @returns {Promise<Object>} Created booking data
   */
  createBooking: async (bookingData) => {
    const response = await axiosInstance.post('/bookings', bookingData);
    return response.data;
  },

  /**
   * Update existing booking
   * @param {number} id - Booking ID
   * @param {Object} bookingData - Updated booking information
   * @returns {Promise<Object>} Updated booking data
   */
  updateBooking: async (id, bookingData) => {
    const response = await axiosInstance.put(`/bookings/${id}`, bookingData);
    return response.data;
  },

  /**
   * Cancel booking with reason
   * @param {number} id - Booking ID
   * @param {Object} cancellationData - Cancellation reason and details
   * @returns {Promise<Object>} Cancellation response
   */
  cancelBooking: async (id, cancellationData) => {
    const response = await axiosInstance.post(`/bookings/${id}/cancel`, cancellationData);
    return response.data;
  },

  /**
   * Get booking report with filters
   * @param {Object} filters - Report filter parameters (date range, status, etc.)
   * @returns {Promise<Object>} Booking report data
   */
  getBookingReport: async (filters) => {
    const params = new URLSearchParams(filters);
    const response = await axiosInstance.get(`/bookings/report?${params}`);
    return response.data;
  },

  /**
   * Update booking status
   * @param {number} id - Booking ID
   * @param {string} status - New status (PENDING, CONFIRMED, etc.)
   * @returns {Promise<Object>} Updated booking data
   */
  updateBookingStatus: async (id, status) => {
    const response = await axiosInstance.patch(`/bookings/${id}/status`, { status });
    return response.data;
  },

  /**
   * Update expected delivery date
   * @param {number} id - Booking ID
   * @param {string} date - New delivery date (ISO format)
   * @returns {Promise<Object>} Updated booking data
   */
  updateDeliveryDate: async (id, date) => {
    const response = await axiosInstance.patch(`/bookings/${id}/delivery-date`, { expectedDeliveryDate: date });
    return response.data;
  }
};
