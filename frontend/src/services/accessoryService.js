/**
 * Accessory Service
 * Handles accessory catalog and order management
 */
import axiosInstance from '../utils/axiosConfig';

export const accessoryService = {
  /**
   * Get all accessories with optional filters
   * @param {Object} filters - Filter parameters (search, category, price range)
   * @returns {Promise<Object>} List of accessories
   */
  getAllAccessories: async (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.search) params.append('search', filters.search);
    if (filters.category) params.append('category', filters.category);
    if (filters.minPrice) params.append('minPrice', filters.minPrice);
    if (filters.maxPrice) params.append('maxPrice', filters.maxPrice);
    
    const queryString = params.toString();
    const url = queryString ? `/accessories?${queryString}` : '/accessories';
    const response = await axiosInstance.get(url);
    return response.data;
  },

  /**
   * Get accessory details by ID
   * @param {number} id - Accessory ID
   * @returns {Promise<Object>} Accessory details
   */
  getAccessoryById: async (id) => {
    const response = await axiosInstance.get(`/accessories/${id}`);
    return response.data;
  },

  /**
   * Create new accessory
   * @param {Object} accessoryData - Accessory information
   * @returns {Promise<Object>} Created accessory data
   */
  createAccessory: async (accessoryData) => {
    const response = await axiosInstance.post('/accessories', accessoryData);
    return response.data;
  },

  /**
   * Update existing accessory
   * @param {number} id - Accessory ID
   * @param {Object} accessoryData - Updated accessory information
   * @returns {Promise<Object>} Updated accessory data
   */
  updateAccessory: async (id, accessoryData) => {
    const response = await axiosInstance.put(`/accessories/${id}`, accessoryData);
    return response.data;
  },

  /**
   * Delete accessory
   * @param {number} id - Accessory ID
   * @returns {Promise<Object>} Deletion response
   */
  deleteAccessory: async (id) => {
    const response = await axiosInstance.delete(`/accessories/${id}`);
    return response.data;
  },

  /**
   * Get all accessory orders
   * @returns {Promise<Object>} List of accessory orders
   */
  getAllAccessoryOrders: async () => {
    const response = await axiosInstance.get('/accessory-orders');
    return response.data;
  },

  /**
   * Create new accessory order
   * @param {Object} orderData - Order information (accessories, quantities, customer)
   * @returns {Promise<Object>} Created order data
   */
  createAccessoryOrder: async (orderData) => {
    const response = await axiosInstance.post('/accessory-orders', orderData);
    return response.data;
  }
};
