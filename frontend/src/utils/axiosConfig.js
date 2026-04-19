/**
 * Axios Configuration
 * Configures HTTP client with interceptors for authentication and error handling
 */
import axios from 'axios';

// Create axios instance with base configuration
const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Request Interceptor
 * Adds JWT token to requests and cleans up empty query parameters
 */
axiosInstance.interceptors.request.use(
  (config) => {
    // Add JWT token to Authorization header if available
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Clean up empty URLSearchParams to prevent Spring Boot 500 errors
    // (prevents casting empty strings to Long/Enum types)
    if (config.url && config.url.includes('?')) {
      const [baseUrl, queryString] = config.url.split('?');
      if (queryString) {
        const params = new URLSearchParams(queryString);
        const keysToDelete = [];
        params.forEach((value, key) => {
          if (value === '' || value === 'null' || value === 'undefined') {
            keysToDelete.push(key);
          }
        });
        keysToDelete.forEach(key => params.delete(key));
        const newQueryString = params.toString();
        config.url = newQueryString ? `${baseUrl}?${newQueryString}` : baseUrl;
      }
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * Response Interceptor
 * Handles authentication errors and redirects to login when needed
 */
axiosInstance.interceptors.response.use(
  (response) => {
    // Return response as-is, preserving the ApiResponse wrapper
    return response;
  },
  (error) => {
    // Handle 401 Unauthorized - clear auth and redirect to login
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
