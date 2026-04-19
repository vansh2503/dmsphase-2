/**
 * Model Service
 * Handles vehicle model data retrieval
 */
import axiosInstance from '../utils/axiosConfig';

export const modelService = {
  /**
   * Get all vehicle models
   * @returns {Promise<Object>} List of vehicle models
   */
  getAllModels: async () => {
    const response = await axiosInstance.get('/models');
    return response.data;
  }
};
