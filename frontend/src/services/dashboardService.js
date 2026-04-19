/**
 * Dashboard Service
 * Provides data for dashboard KPIs, charts, and widgets
 */
import axiosInstance from '../utils/axiosConfig';

export const dashboardService = {
  /**
   * Get Key Performance Indicators (KPIs) data
   * @param {number|null} dealershipId - Optional dealership filter
   * @returns {Promise<Object>} KPI metrics (sales, bookings, revenue, etc.)
   */
  getKPIData: async (dealershipId = null) => {
    const params = dealershipId ? `?dealershipId=${dealershipId}` : '';
    const response = await axiosInstance.get(`/dashboard/kpi${params}`);
    return response.data;
  },

  /**
   * Get monthly sales data for chart visualization
   * @param {number|null} dealershipId - Optional dealership filter
   * @returns {Promise<Object>} Monthly sales data
   */
  getMonthlySales: async (dealershipId = null) => {
    const params = dealershipId ? `?dealershipId=${dealershipId}` : '';
    const response = await axiosInstance.get(`/dashboard/monthly-sales${params}`);
    return response.data;
  },

  /**
   * Get inventory distribution by status for pie chart
   * @param {number|null} dealershipId - Optional dealership filter
   * @returns {Promise<Object>} Inventory status breakdown
   */
  getInventoryByStatus: async (dealershipId = null) => {
    const params = dealershipId ? `?dealershipId=${dealershipId}` : '';
    const response = await axiosInstance.get(`/dashboard/inventory-status${params}`);
    return response.data;
  },

  /**
   * Get today's scheduled test drives
   * @param {number|null} dealershipId - Optional dealership filter
   * @returns {Promise<Object>} List of today's test drives
   */
  getTodayTestDrives: async (dealershipId = null) => {
    const params = dealershipId ? `?dealershipId=${dealershipId}` : '';
    const response = await axiosInstance.get(`/dashboard/today-test-drives${params}`);
    return response.data;
  },

  /**
   * Get recent bookings
   * @param {number|null} dealershipId - Optional dealership filter
   * @param {number} limit - Maximum number of bookings to return
   * @returns {Promise<Object>} List of recent bookings
   */
  getRecentBookings: async (dealershipId = null, limit = 10) => {
    const params = new URLSearchParams();
    if (dealershipId) params.append('dealershipId', dealershipId);
    params.append('limit', limit);
    const response = await axiosInstance.get(`/dashboard/recent-bookings?${params}`);
    return response.data;
  },

  /**
   * Get vehicles due for dispatch
   * @param {number|null} dealershipId - Optional dealership filter
   * @returns {Promise<Object>} List of vehicles pending dispatch
   */
  getVehiclesDueForDispatch: async (dealershipId = null) => {
    const params = dealershipId ? `?dealershipId=${dealershipId}` : '';
    const response = await axiosInstance.get(`/dashboard/due-for-dispatch${params}`);
    return response.data;
  }
};
