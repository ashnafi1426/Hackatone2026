import apiFetch from './api';

/**
 * Sales API Service
 * Handles all sale-related API calls with proper error handling for rollback scenarios
 */

/**
 * Create a new sale
 * @param {Object} saleData - Sale data including items and discount
 * @returns {Promise<Object>} Created sale data
 */
export const createSale = async (saleData) => {
  try {
    const response = await apiFetch('/sales', {
      method: 'POST',
      body: JSON.stringify(saleData),
    });
    return response;
  } catch (error) {
    // Check if this is a rollback error
    if (error.message.includes('Insufficient stock') || error.message.includes('rolled back')) {
      throw new Error(`Transaction Failed: ${error.message}\n\nAll changes have been rolled back. No data was modified.`);
    }
    throw error;
  }
};

/**
 * Get all sales with optional filters
 * @param {Object} filters - Optional filters (status, from_date, to_date, created_by)
 * @returns {Promise<Object>} Paginated sales data
 */
export const getSales = async (filters = {}) => {
  const queryParams = new URLSearchParams(filters).toString();
  const endpoint = queryParams ? `/sales?${queryParams}` : '/sales';
  return await apiFetch(endpoint);
};

/**
 * Get a single sale by ID
 * @param {number} id - Sale ID
 * @returns {Promise<Object>} Sale data
 */
export const getSale = async (id) => {
  return await apiFetch(`/sales/${id}`);
};

/**
 * Get pending sales (Manager only)
 * @returns {Promise<Object>} Paginated pending sales
 */
export const getPendingSales = async () => {
  return await apiFetch('/sales/pending');
};

/**
 * Approve a pending sale (Manager only)
 * @param {number} id - Sale ID
 * @param {string} approvalNotes - Optional approval notes
 * @returns {Promise<Object>} Approved sale data
 */
export const approveSale = async (id, approvalNotes = '') => {
  try {
    const response = await apiFetch(`/sales/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify({ approval_notes: approvalNotes }),
    });
    return response;
  } catch (error) {
    // Check if this is a rollback error
    if (error.message.includes('Insufficient stock') || error.message.includes('rolled back')) {
      throw new Error(`Approval Failed: ${error.message}\n\nTransaction rolled back. Stock was not modified.`);
    }
    throw error;
  }
};

/**
 * Reject a pending sale (Manager only)
 * @param {number} id - Sale ID
 * @param {string} approvalNotes - Required rejection reason
 * @returns {Promise<Object>} Rejected sale data
 */
export const rejectSale = async (id, approvalNotes) => {
  return await apiFetch(`/sales/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify({ approval_notes: approvalNotes }),
  });
};

/**
 * Cancel a completed/approved sale (Manager only)
 * @param {number} id - Sale ID
 * @param {string} cancellationReason - Required cancellation reason (min 10 chars)
 * @returns {Promise<Object>} Cancelled sale data with restored products info
 */
export const cancelSale = async (id, cancellationReason) => {
  try {
    const response = await apiFetch(`/sales/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ cancellation_reason: cancellationReason }),
    });
    return response;
  } catch (error) {
    // Check if this is a rollback error
    if (error.message.includes('rolled back')) {
      throw new Error(`Cancellation Failed: ${error.message}\n\nTransaction rolled back. Stock was not modified.`);
    }
    throw error;
  }
};

/**
 * Check if a sale can be cancelled
 * @param {Object} sale - Sale object
 * @returns {boolean} True if sale can be cancelled
 */
export const canCancelSale = (sale) => {
  return sale && (sale.status === 'completed' || sale.status === 'approved');
};

/**
 * Check if a sale requires approval
 * @param {Object} sale - Sale object
 * @returns {boolean} True if sale requires approval
 */
export const requiresApproval = (sale) => {
  return sale && sale.total_amount > 50000;
};

/**
 * Format sale status for display
 * @param {string} status - Sale status
 * @returns {Object} Status display info with color and label
 */
export const formatSaleStatus = (status) => {
  const statusMap = {
    pending: { label: 'Pending Approval', color: 'warning', icon: '⏳' },
    approved: { label: 'Approved', color: 'success', icon: '✓' },
    rejected: { label: 'Rejected', color: 'danger', icon: '✗' },
    completed: { label: 'Completed', color: 'success', icon: '✓' },
    cancelled: { label: 'Cancelled', color: 'secondary', icon: '⊘' },
  };
  return statusMap[status] || { label: status, color: 'default', icon: '?' };
};

export default {
  createSale,
  getSales,
  getSale,
  getPendingSales,
  approveSale,
  rejectSale,
  cancelSale,
  canCancelSale,
  requiresApproval,
  formatSaleStatus,
};
