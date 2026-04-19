/**
 * Form Toast Hook
 * Provides lightweight inline toast notifications for forms
 * Auto-dismisses success messages after 4 seconds
 */
import { useState, useCallback } from 'react';

/**
 * Custom hook for managing form toast notifications
 * @returns {Object} Toast state and control functions
 * @returns {Object|null} toast - Current toast object with type and message
 * @returns {Function} showSuccess - Display success message
 * @returns {Function} showError - Display error message
 * @returns {Function} clearToast - Manually clear toast
 */
export const useFormToast = () => {
  const [toast, setToast] = useState(null);

  /**
   * Show success toast (auto-dismisses after 4 seconds)
   * @param {string} message - Success message to display
   */
  const showSuccess = useCallback((message) => {
    setToast({ type: 'success', message });
    setTimeout(() => setToast(null), 4000);
  }, []);

  /**
   * Show error toast (persists until manually cleared)
   * @param {string} message - Error message to display
   */
  const showError = useCallback((message) => {
    setToast({ type: 'error', message });
  }, []);

  /**
   * Clear current toast
   */
  const clearToast = useCallback(() => setToast(null), []);

  return { toast, showSuccess, showError, clearToast };
};
