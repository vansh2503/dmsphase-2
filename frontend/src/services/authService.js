/**
 * Authentication Service
 * Handles user login, registration, and authentication with backend API
 * Supports mock authentication for testing without backend
 */
import axiosInstance from '../utils/axiosConfig';

// Mock users for testing without backend
const mockUsers = [
  {
    id: 1,
    email: 'admin@hyundai.com',
    password: 'admin123',
    name: 'Admin User',
    role: 'SUPER_ADMIN',
    dealershipId: null,
    dealershipName: 'All Dealerships'
  },
  {
    id: 2,
    email: 'manager@hyundai.com',
    password: 'manager123',
    name: 'Dealer Manager',
    role: 'DEALER_MANAGER',
    dealershipId: 1,
    dealershipName: 'Hyundai Delhi Showroom'
  },
  {
    id: 3,
    email: 'sales@hyundai.com',
    password: 'sales123',
    name: 'Sales Executive',
    role: 'SALES_EXECUTIVE',
    dealershipId: 1,
    dealershipName: 'Hyundai Delhi Showroom'
  }
];

const useMockAuth = import.meta.env.VITE_USE_MOCK_DATA === 'true';

export const authService = {
  /**
   * Authenticate user with email and password.
   * Returns either a full AuthResponse (no MFA) or a LoginInitResponse (MFA required).
   */
  login: async (email, password) => {
    if (useMockAuth) {
      await new Promise(resolve => setTimeout(resolve, 500));
      const user = mockUsers.find(u => u.email === email && u.password === password);
      if (user) {
        const { password: _, ...userWithoutPassword } = user;
        return {
          success: true,
          mfaRequired: false,
          data: { token: 'mock-jwt-token-' + Date.now(), user: userWithoutPassword }
        };
      } else {
        throw new Error('Invalid credentials');
      }
    }

    const response = await axiosInstance.post('/auth/login', {
      usernameOrEmail: email,
      password
    });
    const data = response.data;

    // MFA required — backend returns { mfaRequired: true, sessionToken: "..." }
    if (data.mfaRequired) {
      return { success: true, mfaRequired: true, sessionToken: data.sessionToken };
    }

    // No MFA — backend returns JWT directly
    if (data.token) {
      return {
        success: true,
        mfaRequired: false,
        data: {
          token: data.token,
          user: {
            userId: data.userId,
            username: data.username,
            role: data.role,
            dealershipId: data.dealershipId,
            fullName: data.fullName,
            name: data.fullName,
            email: email
          }
        }
      };
    }
    return data;
  },

  /**
   * Step 2 of MFA login — verify the 6-digit TOTP code.
   * Returns a full AuthResponse with JWT on success.
   */
  verifyOtp: async (sessionToken, otpCode) => {
    const response = await axiosInstance.post('/auth/verify-otp', {
      sessionToken,
      otpCode
    });
    const data = response.data;
    if (data.token) {
      return {
        success: true,
        data: {
          token: data.token,
          user: {
            userId: data.userId,
            username: data.username,
            role: data.role,
            dealershipId: data.dealershipId,
            fullName: data.fullName,
            name: data.fullName,
          }
        }
      };
    }
    return data;
  },

  /**
   * Initiate MFA setup — generates secret and QR code for the user.
   */
  setupMfa: async (username) => {
    const response = await axiosInstance.post(`/auth/mfa/setup?username=${encodeURIComponent(username)}`);
    return response.data;
  },

  /**
   * Disable MFA for the user.
   */
  disableMfa: async (username) => {
    const response = await axiosInstance.post(`/auth/mfa/disable?username=${encodeURIComponent(username)}`);
    return response.data;
  },

  /**
   * Logout — blacklists the current JWT on the backend.
   */
  logout: async () => {
    try {
      await axiosInstance.post('/auth/logout');
    } catch (_) {
      // Ignore errors — local state is cleared regardless
    }
  },

  /**
   * Register new user account
   * @param {Object} userData - User registration data
   * @param {string} userData.email - User email
   * @param {string} userData.password - User password
   * @param {string} userData.name - User full name
   * @param {string} userData.phone - User phone number
   * @param {string} userData.role - User role
   * @returns {Promise<Object>} Registration response with token and user data
   */
  register: async (userData) => {
    if (useMockAuth) {
      await new Promise(resolve => setTimeout(resolve, 500));
      return {
        success: true,
        message: 'Registration successful',
        data: {
          token: 'mock-jwt-token-' + Date.now(),
          user: {
            id: Date.now(),
            ...userData,
            role: 'SALES_EXECUTIVE'
          }
        }
      };
    }
    
    // Transform frontend data to match backend expectations
    const backendData = {
      email: userData.email,
      password: userData.password,
      fullName: userData.name, // Backend expects 'fullName', not 'name'
      phone: userData.phone,
      role: userData.role,
    };
    
    const response = await axiosInstance.post('/auth/register', backendData);
    const data = response.data;
    
    // Transform backend response to frontend format
    if (data.token) {
      return { 
        success: true, 
        data: { 
          token: data.token, 
          user: { 
            username: data.username, 
            role: data.role,
            email: userData.email
          } 
        } 
      };
    }
    return data;
  },

  /**
   * Get current authenticated user information
   * @returns {Promise<Object>} Current user data
   */
  getCurrentUser: async () => {
    if (useMockAuth) {
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        return {
          success: true,
          data: JSON.parse(storedUser)
        };
      }
      throw new Error('Not authenticated');
    }
    
    const response = await axiosInstance.get('/auth/me');
    return response.data;
  }
};
