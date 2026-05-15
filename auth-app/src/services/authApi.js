/**
 * Authentication API Service
 * Handles all auth-related API calls
 */

import apiFetch from './api';

const authApi = {
  /**
   * Login user
   * @param {Object} credentials - { email, password }
   * @returns {Promise<{user: Object, token: string}>}
   */
  login: async (credentials) => {
    return await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  },

  /**
   * Sign up new user
   * @param {Object} userData - { firstName, lastName, email, password }
   * @returns {Promise<{user: Object, token: string}>}
   */
  signup: async (userData) => {
    return await apiFetch('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  },

  /**
   * Logout user
   * @param {string} token - Auth token
   * @returns {Promise<{message: string}>}
   */
  logout: async (token) => {
    return await apiFetch('/auth/logout', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  },

  /**
   * Get current user
   * @param {string} token - Auth token
   * @returns {Promise<{user: Object}>}
   */
  getCurrentUser: async (token) => {
    return await apiFetch('/auth/me', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  },

  /**
   * Forgot password
   * @param {string} email - User email
   * @returns {Promise<{message: string}>}
   */
  forgotPassword: async (email) => {
    return await apiFetch('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },
};

export default authApi;
