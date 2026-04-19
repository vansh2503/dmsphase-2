/**
 * Admin Service
 * Handles administrative functions including user, dealership, and system management
 */
import axiosInstance from '../utils/axiosConfig';

export const adminService = {
  // User Management
  
  /**
   * Get all users in the system
   * @returns {Promise<Object>} List of users
   */
  getAllUsers: async () => {
    const response = await axiosInstance.get('/users');
    return response.data;
  },

  /**
   * Create new user account
   * @param {Object} userData - User information (email, name, role, dealership)
   * @returns {Promise<Object>} Created user data
   */
  createUser: async (userData) => {
    const response = await axiosInstance.post('/users', userData);
    return response.data;
  },

  /**
   * Update existing user
   * @param {number} userId - User ID
   * @param {Object} userData - Updated user information
   * @returns {Promise<Object>} Updated user data
   */
  updateUser: async (userId, userData) => {
    const response = await axiosInstance.put(`/users/${userId}`, userData);
    return response.data;
  },

  /**
   * Toggle user active/inactive status
   * @param {number} userId - User ID
   * @returns {Promise<Object>} Updated user data
   */
  toggleUserStatus: async (userId) => {
    const response = await axiosInstance.patch(`/users/${userId}/toggle-status`);
    return response.data;
  },

  /**
   * Delete user account
   * @param {number} userId - User ID
   * @returns {Promise<Object>} Deletion response
   */
  deleteUser: async (userId) => {
    const response = await axiosInstance.delete(`/users/${userId}`);
    return response.data;
  },

  // Dealership Management
  
  /**
   * Get all dealerships
   * @returns {Promise<Object>} List of dealerships
   */
  getAllDealerships: async () => {
    const response = await axiosInstance.get('/dealerships');
    return response.data;
  },

  /**
   * Create new dealership
   * @param {Object} dealershipData - Dealership information (name, location, contact)
   * @returns {Promise<Object>} Created dealership data
   */
  createDealership: async (dealershipData) => {
    const response = await axiosInstance.post('/dealerships', dealershipData);
    return response.data;
  },

  /**
   * Update existing dealership
   * @param {number} dealershipId - Dealership ID
   * @param {Object} dealershipData - Updated dealership information
   * @returns {Promise<Object>} Updated dealership data
   */
  updateDealership: async (dealershipId, dealershipData) => {
    const response = await axiosInstance.put(`/dealerships/${dealershipId}`, dealershipData);
    return response.data;
  },

  /**
   * Delete dealership
   * @param {number} dealershipId - Dealership ID
   * @returns {Promise<Object>} Deletion response
   */
  deleteDealership: async (dealershipId) => {
    const response = await axiosInstance.delete(`/dealerships/${dealershipId}`);
    return response.data;
  },

  // System Settings
  
  /**
   * Get system-wide settings
   * @returns {Promise<Object>} System settings
   */
  getSystemSettings: async () => {
    const response = await axiosInstance.get('/settings');
    return response.data;
  },

  /**
   * Update system settings
   * @param {Object} settings - Updated settings object
   * @returns {Promise<Object>} Updated settings
   */
  updateSystemSettings: async (settings) => {
    const response = await axiosInstance.put('/settings', settings);
    return response.data;
  },

  // Audit Log
  
  /**
   * Get audit logs with optional filters
   * @param {Object} filters - Filter parameters (user, action, date range)
   * @returns {Promise<Object>} List of audit log entries
   */
  getAuditLogs: async (filters = {}) => {
    const params = new URLSearchParams(filters);
    const response = await axiosInstance.get(`/audit-logs?${params}`);
    return response.data;
  }
};
