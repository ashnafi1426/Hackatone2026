/**
 * Product API Service
 * Handles all product-related API calls
 */

import apiFetch from './api';

const productApi = {
  /**
   * Get all products
   * @param {Object} params - { search, category, status, page, limit }
   * @returns {Promise<{data: Array, total: number}>}
   */
  getProducts: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return await apiFetch(`/products${queryString ? '?' + queryString : ''}`, {
      method: 'GET',
    });
  },

  /**
   * Get single product
   * @param {number} id - Product ID
   * @returns {Promise<{data: Object}>}
   */
  getProduct: async (id) => {
    return await apiFetch(`/products/${id}`, {
      method: 'GET',
    });
  },

  /**
   * Create new product
   * @param {Object} productData - { name, category_id, sku, cost_price, selling_price, stock_quantity }
   * @returns {Promise<{data: Object}>}
   */
  createProduct: async (productData) => {
    return await apiFetch('/products', {
      method: 'POST',
      body: JSON.stringify(productData),
    });
  },

  /**
   * Update product
   * @param {number} id - Product ID
   * @param {Object} productData - Fields to update
   * @returns {Promise<{data: Object}>}
   */
  updateProduct: async (id, productData) => {
    return await apiFetch(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(productData),
    });
  },

  /**
   * Delete product
   * @param {number} id - Product ID
   * @returns {Promise<{message: string}>}
   */
  deleteProduct: async (id) => {
    return await apiFetch(`/products/${id}`, {
      method: 'DELETE',
    });
  },

  /**
   * Get all categories
   * @returns {Promise<{data: Array}>}
   */
  getCategories: async () => {
    return await apiFetch('/categories', {
      method: 'GET',
    });
  },

  /**
   * Get products by category
   * @param {number} categoryId - Category ID
   * @returns {Promise<{data: Array}>}
   */
  getProductsByCategory: async (categoryId) => {
    return await apiFetch(`/products?category_id=${categoryId}`, {
      method: 'GET',
    });
  },
};

export default productApi;
