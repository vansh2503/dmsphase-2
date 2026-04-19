/**
 * Exchange Service
 * Handles vehicle exchange requests and evaluations
 */
import axiosInstance from '../utils/axiosConfig';

export const exchangeService = {
  /**
   * Get all exchange requests with optional filters
   * @param {Object} filters - Filter parameters (search, status, vehicle, date range)
   * @returns {Promise<Object>} List of exchange requests
   */
  getAllExchangeRequests: async (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.search) params.append('search', filters.search);
    if (filters.status) params.append('status', filters.status);
    if (filters.vehicleId) params.append('vehicleId', filters.vehicleId);
    if (filters.fromDate) params.append('fromDate', filters.fromDate);
    if (filters.toDate) params.append('toDate', filters.toDate);
    
    const queryString = params.toString();
    const url = queryString ? `/exchange?${queryString}` : '/exchange';
    const response = await axiosInstance.get(url);
    return response.data;
  },

  /**
   * Get exchange request details by ID
   * @param {number} id - Exchange request ID
   * @returns {Promise<Object>} Exchange request details
   */
  getExchangeRequestById: async (id) => {
    const response = await axiosInstance.get(`/exchange/${id}`);
    return response.data;
  },

  /**
   * Create new exchange request
   * @param {Object} data - Exchange request data (customer, old vehicle details, new vehicle)
   * @returns {Promise<Object>} Created exchange request
   */
  createExchangeRequest: async (data) => {
    const response = await axiosInstance.post('/exchange', data);
    return response.data;
  },

  /**
   * Evaluate exchange and set offered amount
   * @param {number} id - Exchange request ID
   * @param {number} offeredAmount - Offered amount for old vehicle
   * @returns {Promise<Object>} Updated exchange request
   */
  evaluateExchange: async (id, offeredAmount) => {
    const response = await axiosInstance.patch(`/exchange/${id}/evaluate?offeredAmount=${offeredAmount}`);
    return response.data;
  },

  /**
   * Update exchange request status
   * @param {number} id - Exchange request ID
   * @param {string} status - New status (PENDING, EVALUATED, APPROVED, REJECTED)
   * @returns {Promise<Object>} Updated exchange request
   */
  updateStatus: async (id, status) => {
    const response = await axiosInstance.patch(`/exchange/${id}/status?status=${status}`);
    return response.data;
  },
};
