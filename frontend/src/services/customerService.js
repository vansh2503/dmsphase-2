/**
 * Customer Service
 * Handles all customer-related API operations including CRUD, search, and 360-degree view
 */
import axiosInstance from '../utils/axiosConfig';

export const customerService = {
  /**
   * Get all customers with search and filters
   * @param {string} searchQuery - Search term for customer name/email/phone
   * @param {Object} filters - Filter parameters (city, customerType, date range)
   * @returns {Promise<Object>} List of customers
   */
  getAllCustomers: async (searchQuery = '', filters = {}) => {
    const params = new URLSearchParams();
    if (searchQuery) params.append('search', searchQuery);
    if (filters.city) params.append('city', filters.city);
    if (filters.customerType) params.append('customerType', filters.customerType);
    if (filters.fromDate) params.append('fromDate', filters.fromDate);
    if (filters.toDate) params.append('toDate', filters.toDate);
    
    const queryString = params.toString();
    const response = await axiosInstance.get(`/customers${queryString ? `?${queryString}` : ''}`);
    return response.data;
  },

  /**
   * Get customer details by ID
   * @param {number} id - Customer ID
   * @returns {Promise<Object>} Customer details
   */
  getCustomerById: async (id) => {
    const response = await axiosInstance.get(`/customers/${id}`);
    return response.data;
  },

  /**
   * Create new customer
   * @param {Object} customerData - Customer information
   * @returns {Promise<Object>} Created customer data
   */
  createCustomer: async (customerData) => {
    const response = await axiosInstance.post('/customers', customerData);
    return response.data;
  },

  /**
   * Update existing customer
   * @param {number} id - Customer ID
   * @param {Object} customerData - Updated customer information
   * @returns {Promise<Object>} Updated customer data
   */
  updateCustomer: async (id, customerData) => {
    const response = await axiosInstance.put(`/customers/${id}`, customerData);
    return response.data;
  },

  /**
   * Delete customer
   * @param {number} id - Customer ID
   * @returns {Promise<Object>} Deletion response
   */
  deleteCustomer: async (id) => {
    const response = await axiosInstance.delete(`/customers/${id}`);
    return response.data;
  },

  /**
   * Get all bookings for a customer
   * @param {number} id - Customer ID
   * @returns {Promise<Object>} List of customer bookings
   */
  getCustomerBookings: async (id) => {
    const response = await axiosInstance.get(`/customers/${id}/bookings`);
    return response.data;
  },

  /**
   * Get comprehensive 360-degree view of customer
   * Includes bookings, test drives, exchanges, and purchase history
   * @param {number} id - Customer ID
   * @returns {Promise<Object>} Complete customer profile data
   */
  getCustomer360View: async (id) => {
    const response = await axiosInstance.get(`/customers/${id}/360`);
    return response.data;
  },

  /**
   * Import customers from CSV file
   * @param {File} file - CSV file containing customer data
   * @returns {Promise<Object>} Import result with success/failure counts
   */
  importCustomers: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await axiosInstance.post('/customers/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  /**
   * Update customer phone number
   * @param {number} id - Customer ID
   * @param {string} phone - New phone number
   * @returns {Promise<Object>} Updated customer data
   */
  updateCustomerPhone: async (id, phone) => {
    const response = await axiosInstance.patch(`/customers/${id}/phone`, { phone });
    return response.data;
  },

  /**
   * Update customer email address
   * @param {number} id - Customer ID
   * @param {string} email - New email address
   * @returns {Promise<Object>} Updated customer data
   */
  updateCustomerEmail: async (id, email) => {
    const response = await axiosInstance.patch(`/customers/${id}/email`, { email });
    return response.data;
  }
};
