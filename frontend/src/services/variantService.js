/**
 * Variant Service
 * Manages vehicle model variants (trim levels, configurations)
 */
import axiosInstance from '../utils/axiosConfig';

export const variantService = {
  /**
   * Get all variants with optional filters
   * @param {Object} filters - Filter parameters (search, model, fuel type, transmission)
   * @returns {Promise<Object>} List of variants
   */
  getAllVariants: async (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.search) params.append('search', filters.search);
    if (filters.modelId) params.append('modelId', filters.modelId);
    if (filters.fuelType) params.append('fuelType', filters.fuelType);
    if (filters.transmission) params.append('transmission', filters.transmission);
    
    const queryString = params.toString();
    const url = queryString ? `/variants?${queryString}` : '/variants';
    const response = await axiosInstance.get(url);
    return response.data;
  },

  /**
   * Get variant details by ID
   * @param {number} id - Variant ID
   * @returns {Promise<Object>} Variant details
   */
  getVariantById: async (id) => {
    const response = await axiosInstance.get(`/variants/${id}`);
    return response.data;
  },

  /**
   * Get only active variants
   * @returns {Promise<Object>} List of active variants
   */
  getActiveVariants: async () => {
    const response = await axiosInstance.get('/variants/active');
    return response.data;
  },

  /**
   * Create new variant
   * @param {Object} variantData - Variant information (model, name, specs, price)
   * @returns {Promise<Object>} Created variant data
   */
  createVariant: async (variantData) => {
    const response = await axiosInstance.post('/variants', variantData);
    return response.data;
  },

  /**
   * Update existing variant
   * @param {number} id - Variant ID
   * @param {Object} variantData - Updated variant information
   * @returns {Promise<Object>} Updated variant data
   */
  updateVariant: async (id, variantData) => {
    const response = await axiosInstance.put(`/variants/${id}`, variantData);
    return response.data;
  },

  /**
   * Delete variant
   * @param {number} id - Variant ID
   * @returns {Promise<Object>} Deletion response
   */
  deleteVariant: async (id) => {
    const response = await axiosInstance.delete(`/variants/${id}`);
    return response.data;
  }
};
