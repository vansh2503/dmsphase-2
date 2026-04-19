/**
 * Vehicle Service
 * Handles all vehicle-related API operations including CRUD and filtering
 */
import axiosInstance from '../utils/axiosConfig';

export const vehicleService = {
  /**
   * Get all vehicles with optional filters
   * @param {Object} filters - Filter parameters (status, model, etc.)
   * @returns {Promise<Object>} List of vehicles
   */
  getAllVehicles: async (filters = {}) => {
    const params = new URLSearchParams(filters);
    const response = await axiosInstance.get(`/vehicles?${params}`);
    return response.data;
  },

  /**
   * Get vehicles with advanced filtering and pagination
   * @param {Object} filters - Advanced filter parameters
   * @returns {Promise<Object>} Paginated list of vehicles
   */
  getVehiclesWithFilters: async (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== '' && value !== null && value !== undefined) {
        params.append(key, value);
      }
    });
    const response = await axiosInstance.get(`/vehicles?${params}`);
    return response.data;
  },

  /**
   * Get vehicle details by ID
   * @param {number} id - Vehicle ID
   * @returns {Promise<Object>} Vehicle details
   */
  getVehicleById: async (id) => {
    const response = await axiosInstance.get(`/vehicles/${id}`);
    return response.data;
  },

  /**
   * Create new vehicle
   * @param {Object} vehicleData - Vehicle information
   * @returns {Promise<Object>} Created vehicle data
   */
  createVehicle: async (vehicleData) => {
    const response = await axiosInstance.post('/vehicles', vehicleData);
    return response.data;
  },

  /**
   * Update existing vehicle
   * @param {number} id - Vehicle ID
   * @param {Object} vehicleData - Updated vehicle information
   * @returns {Promise<Object>} Updated vehicle data
   */
  updateVehicle: async (id, vehicleData) => {
    const response = await axiosInstance.put(`/vehicles/${id}`, vehicleData);
    return response.data;
  },

  /**
   * Update vehicle status
   * @param {number} id - Vehicle ID
   * @param {string} status - New status (IN_TRANSIT, IN_STOCKYARD, etc.)
   * @returns {Promise<Object>} Updated vehicle data
   */
  updateVehicleStatus: async (id, status) => {
    const params = new URLSearchParams({ status });
    const response = await axiosInstance.patch(`/vehicles/${id}/status?${params}`);
    return response.data;
  },

  /**
   * Update vehicle price
   * @param {number} id - Vehicle ID
   * @param {number} price - New price
   * @returns {Promise<Object>} Updated vehicle data
   */
  updateVehiclePrice: async (id, price) => {
    const response = await axiosInstance.patch(`/vehicles/${id}/price`, { price });
    return response.data;
  },

  /**
   * Delete vehicle
   * @param {number} id - Vehicle ID
   * @returns {Promise<Object>} Success response
   */
  deleteVehicle: async (id) => {
    // Backend returns 204 No Content
    await axiosInstance.delete(`/vehicles/${id}`);
    return { success: true };
  },

  /**
   * Get all vehicles currently in stockyard
   * @returns {Promise<Object>} List of stockyard vehicles
   */
  getStockyardVehicles: async () => {
    const response = await axiosInstance.get('/vehicles/stockyard');
    return response.data;
  }
};
