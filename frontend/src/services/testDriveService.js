/**
 * Test Drive Service
 * Manages test drive scheduling and status updates
 */
import axiosInstance from '../utils/axiosConfig';

export const testDriveService = {
  /**
   * Get all test drives
   * @returns {Promise<Object>} List of test drives
   */
  getAllTestDrives: async () => {
    const response = await axiosInstance.get('/test-drives');
    return response.data;
  },

  /**
   * Get test drive details by ID
   * @param {number} id - Test drive ID
   * @returns {Promise<Object>} Test drive details
   */
  getTestDriveById: async (id) => {
    const response = await axiosInstance.get(`/test-drives/${id}`);
    return response.data;
  },

  /**
   * Schedule new test drive
   * @param {Object} testDriveData - Test drive information (customer, vehicle, date/time)
   * @returns {Promise<Object>} Created test drive data
   */
  createTestDrive: async (testDriveData) => {
    const response = await axiosInstance.post('/test-drives', testDriveData);
    return response.data;
  },

  /**
   * Update test drive status
   * @param {number} id - Test drive ID
   * @param {string} status - New status (SCHEDULED, COMPLETED, CANCELLED)
   * @param {string|null} feedback - Optional feedback after completion
   * @returns {Promise<Object>} Updated test drive data
   */
  updateStatus: async (id, status, feedback = null) => {
    const params = new URLSearchParams({ status });
    if (feedback) params.append('feedback', feedback);
    const response = await axiosInstance.patch(`/test-drives/${id}/status?${params.toString()}`);
    return response.data;
  },

  /**
   * Cancel test drive
   * @param {number} id - Test drive ID
   * @returns {Promise<Object>} Cancellation response
   */
  cancelTestDrive: async (id) => {
    const response = await axiosInstance.delete(`/test-drives/${id}`);
    return response.data;
  }
};
