/**
 * Report Service
 * Generates various business reports and analytics
 */
import axiosInstance from '../utils/axiosConfig';

/**
 * Build URL query parameters from filters object
 * Excludes empty, null, or undefined values
 * @param {Object} filters - Filter parameters
 * @returns {string} URL-encoded query string
 */
const buildParams = (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== '' && value !== null && value !== undefined) {
      params.append(key, value);
    }
  });
  return params.toString();
};

export const reportService = {
  /**
   * Get sales summary report
   * @param {Object} filters - Filter parameters (date range, dealership, etc.)
   * @returns {Promise<Object>} Sales summary data
   */
  getSalesSummary: async (filters = {}) => {
    const response = await axiosInstance.get(`/reports/sales-summary?${buildParams(filters)}`);
    return response.data;
  },

  /**
   * Get inventory status report
   * @param {Object} filters - Filter parameters (status, model, etc.)
   * @returns {Promise<Object>} Inventory status data
   */
  getInventoryStatus: async (filters = {}) => {
    const response = await axiosInstance.get(`/reports/inventory-status?${buildParams(filters)}`);
    return response.data;
  },

  /**
   * Get dispatch summary report
   * @param {Object} filters - Filter parameters (date range, status, etc.)
   * @returns {Promise<Object>} Dispatch summary data
   */
  getDispatchSummary: async (filters = {}) => {
    const response = await axiosInstance.get(`/reports/dispatch-summary?${buildParams(filters)}`);
    return response.data;
  },

  /**
   * Get booking analysis report
   * @param {Object} filters - Filter parameters (date range, status, etc.)
   * @returns {Promise<Object>} Booking analysis data
   */
  getBookingAnalysis: async (filters = {}) => {
    const response = await axiosInstance.get(`/reports/booking-analysis?${buildParams(filters)}`);
    return response.data;
  },

  /**
   * Get top-selling models report
   * @param {Object} filters - Filter parameters (date range, limit, etc.)
   * @returns {Promise<Object>} Top models data
   */
  getTopModels: async (filters = {}) => {
    const response = await axiosInstance.get(`/reports/top-models?${buildParams(filters)}`);
    return response.data;
  },
};
