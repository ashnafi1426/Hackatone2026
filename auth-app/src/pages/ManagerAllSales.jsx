import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { exportSalesReport } from '../utils/excelExport';
import { cancelSale, canCancelSale, formatSaleStatus } from '../services/salesApi';
import './ManagerAllSales.css';

const ManagerAllSales = () => {
  const { token } = useAuth();
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSale, setSelectedSale] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalSales, setTotalSales] = useState(0);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancellationReason, setCancellationReason] = useState('');
  const [cancellingId, setCancellingId] = useState(null);
  const [cancelError, setCancelError] = useState(null);
  const itemsPerPage = 50;

  useEffect(() => {
    if (token) {
      loadSales(1);
    }
  }, [token]);

  const loadSales = useCallback(async (page = 1) => {
    try {
      setLoading(true);
      const startTime = performance.now();
      console.log('     Loading sales page', page, 'with token:', token?.substring(0, 20) + '...');
      
      const response = await fetch(`http://127.0.0.1:8000/api/sales?page=${page}&per_page=${itemsPerPage}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      console.log('     Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('     Error response:', errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      const endTime = performance.now();
      const duration = endTime - startTime;
      console.log(`   Sales data loaded in ${duration.toFixed(2)}ms:`, data);
      
      // Handle paginated response
      if (data.data) {
        setSales(Array.isArray(data.data) ? data.data : []);
        setTotalPages(data.last_page || 1);
        setTotalSales(data.total || 0);
        setCurrentPage(data.current_page || page);
      } else {
        // Fallback for non-paginated response
        setSales(Array.isArray(data) ? data : []);
        setTotalPages(1);
        setTotalSales(Array.isArray(data) ? data.length : 0);
        setCurrentPage(1);
      }
      setError(null);
    } catch (err) {
      console.error('     Error loading sales:', err);
      setError(err.message || 'Failed to load sales');
    } finally {
      setLoading(false);
    }
  }, [token, itemsPerPage]);

  const filteredSales = useMemo(() => {
    return sales.filter(sale => {
      const matchesStatus = !statusFilter || sale.status === statusFilter;
      const matchesSearch = sale.sale_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           sale.creator?.first_name?.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesStatus && matchesSearch;
    });
  }, [sales, statusFilter, searchTerm]);

  const formatCurrency = useCallback((amount) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
  }, []);

  const formatDate = useCallback((dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }, []);

  const getStatusBadge = useCallback((status) => {
    const statusInfo = formatSaleStatus(status);
    const colorMap = {
      success: '#3B6D11',
      warning: '#FFA500',
      danger: '#E24B4A',
      secondary: '#999',
      default: '#999'
    };
    return {
      icon: statusInfo.icon,
      label: statusInfo.label,
      color: colorMap[statusInfo.color] || colorMap.default
    };
  }, []);

  const handlePreviousPage = useCallback(() => {
    loadSales(currentPage - 1);
  }, [currentPage, loadSales]);

  const handleNextPage = useCallback(() => {
    loadSales(currentPage + 1);
  }, [currentPage, loadSales]);

  const handleExportToExcel = useCallback(() => {
    if (sales && sales.length > 0) {
      const filename = `Sales_Report_${new Date().toISOString().split('T')[0]}.xlsx`;
      exportSalesReport(sales, filename);
    }
  }, [sales]);

  const handleCancelSale = useCallback(async () => {
    if (!selectedSale || !cancellationReason.trim()) {
      setCancelError('Please provide a cancellation reason (minimum 10 characters)');
      return;
    }

    if (cancellationReason.trim().length < 10) {
      setCancelError('Cancellation reason must be at least 10 characters');
      return;
    }

    try {
      setCancellingId(selectedSale.id);
      setCancelError(null);
      
      const result = await cancelSale(selectedSale.id, cancellationReason);
      
      // Show success message
      alert(`✓ Sale cancelled successfully!\n\nStock has been restored:\n${result.restored_products?.map(p => `• ${p.product_name}: ${p.quantity_restored} units restored`).join('\n') || 'Stock restored'}`);
      
      // Reload sales
      await loadSales(currentPage);
      
      // Close modal and reset
      setShowCancelModal(false);
      setCancellationReason('');
      setSelectedSale(null);
    } catch (error) {
      console.error('Error cancelling sale:', error);
      setCancelError(error.message || 'Failed to cancel sale');
    } finally {
      setCancellingId(null);
    }
  }, [selectedSale, cancellationReason, loadSales, currentPage]);

  const openCancelModal = useCallback((sale) => {
    setSelectedSale(sale);
    setShowCancelModal(true);
    setCancellationReason('');
    setCancelError(null);
  }, []);

  const closeCancelModal = useCallback(() => {
    setShowCancelModal(false);
    setCancellationReason('');
    setCancelError(null);
  }, []);

  if (loading) {
    return (
      <div className="manager-all-sales">
        <div className="loading-state">
          <div style={{ fontSize: '32px', marginBottom: '12px' }}></div>
          <div>Loading sales...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="manager-all-sales">
      <div className="mas-header">
        <h1> All Sales</h1>
        <p>View and manage all sales transactions</p>
      </div>

      {error && (
        <div className="error-banner">
          <span> {error}</span>
          <button onClick={loadSales}>Retry</button>
        </div>
      )}

      <div className="mas-filters">
        <input
          type="text"
          placeholder=" Search by sale number or officer..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="filter-select"
        >
          <option value="">All Status</option>
          <option value="completed"> Completed</option>
          <option value="pending"> Pending</option>
          <option value="approved"> Approved</option>
          <option value="rejected"> Rejected</option>
        </select>
        <button
          onClick={handleExportToExcel}
          style={{
            background: '#378ADD',
            color: 'white',
            border: 'none',
            padding: '10px 16px',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '14px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          Export to Excel
        </button>
      </div>

      <div className="mas-container">
        {/* Sales Table */}
        <div className="sales-table-container">
          {filteredSales.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: '48px', marginBottom: '12px' }}>📭</div>
              <div>No sales found</div>
            </div>
          ) : (
            <>
              <table className="sales-table">
                <thead>
                  <tr>
                    <th>Sale Number</th>
                    <th>Officer</th>
                    <th>Items</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSales.map(sale => {
                    const badge = getStatusBadge(sale.status);
                    return (
                      <tr key={sale.id}>
                        <td className="sale-number">{sale.sale_number}</td>
                        <td>{sale.creator?.first_name || 'Unknown'}</td>
                        <td>
                          <div className="items-list">
                            {sale.items?.slice(0, 2).map((item, idx) => (
                              <div key={idx} className="item-tag">
                                {item.product_name} × {item.quantity}
                              </div>
                            ))}
                            {sale.items?.length > 2 && (
                              <div className="item-tag">+{sale.items.length - 2} more</div>
                            )}
                          </div>
                        </td>
                        <td className="amount">{formatCurrency(sale.total_amount)}</td>
                        <td>
                          <span className="status-badge" style={{ background: badge.color }}>
                            {badge.icon} {badge.label}
                          </span>
                        </td>
                        <td className="date">{formatDate(sale.created_at)}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              className="btn-view"
                              onClick={() => setSelectedSale(sale)}
                            >
                              View
                            </button>
                            {canCancelSale(sale) && (
                              <button
                                className="btn-cancel"
                                onClick={() => openCancelModal(sale)}
                                title="Cancel this sale and restore stock"
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Pagination Controls */}
              <div className="pagination-controls">
                <button
                  onClick={handlePreviousPage}
                  disabled={currentPage === 1 || loading}
                  className="pagination-btn"
                >
                  ← Previous
                </button>
                <div className="pagination-info">
                  Page {currentPage} of {totalPages} ({totalSales} total sales)
                </div>
                <button
                  onClick={handleNextPage}
                  disabled={currentPage === totalPages || loading}
                  className="pagination-btn"
                >
                  Next →
                </button>
              </div>
            </>
          )}
        </div>

        {/* Sale Details Panel */}
        {selectedSale && (
          <div className="sale-details">
            <div className="details-header">
              <h2>Sale Details</h2>
              <button
                className="btn-close"
                onClick={() => setSelectedSale(null)}
              >
                ✕
              </button>
            </div>

            <div className="details-content">
              {/* Sale Info */}
              <div className="detail-section">
                <h3>Sale Information</h3>
                <div className="detail-row">
                  <span>Sale Number:</span>
                  <span className="value">{selectedSale.sale_number}</span>
                </div>
                <div className="detail-row">
                  <span>Sales Officer:</span>
                  <span className="value">{selectedSale.creator?.first_name || 'Unknown'}</span>
                </div>
                <div className="detail-row">
                  <span>Status:</span>
                  <span className="value">
                    {getStatusBadge(selectedSale.status).icon} {getStatusBadge(selectedSale.status).label}
                  </span>
                </div>
                <div className="detail-row">
                  <span>Created:</span>
                  <span className="value">{formatDate(selectedSale.created_at)}</span>
                </div>
                {selectedSale.approved_at && (
                  <div className="detail-row">
                    <span>Approved:</span>
                    <span className="value">{formatDate(selectedSale.approved_at)}</span>
                  </div>
                )}
              </div>

              {/* Items */}
              <div className="detail-section">
                <h3>Items</h3>
                <div className="items-table">
                  <div className="table-header">
                    <div>Product</div>
                    <div>Qty</div>
                    <div>Price</div>
                    <div>Subtotal</div>
                  </div>
                  {selectedSale.items?.map((item, idx) => (
                    <div key={idx} className="table-row">
                      <div>{item.product_name}</div>
                      <div>{item.quantity}</div>
                      <div>{formatCurrency(item.unit_price)}</div>
                      <div>{formatCurrency(item.subtotal)}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Calculations */}
              <div className="detail-section">
                <h3>Calculations</h3>
                <div className="calc-row">
                  <span>Subtotal:</span>
                  <span>{formatCurrency(selectedSale.subtotal)}</span>
                </div>
                {selectedSale.discount_percentage > 0 && (
                  <>
                    <div className="calc-row">
                      <span>Discount ({selectedSale.discount_percentage}%):</span>
                      <span>-{formatCurrency(selectedSale.discount_amount)}</span>
                    </div>
                  </>
                )}
                <div className="calc-row">
                  <span>Taxable Amount:</span>
                  <span>{formatCurrency(selectedSale.taxable_amount)}</span>
                </div>
                <div className="calc-row">
                  <span>VAT (15%):</span>
                  <span>{formatCurrency(selectedSale.vat_amount)}</span>
                </div>
                <div className="calc-row total">
                  <span>Total Amount:</span>
                  <span>{formatCurrency(selectedSale.total_amount)}</span>
                </div>
              </div>

              {/* Approval Notes */}
              {selectedSale.approval_notes && (
                <div className="detail-section">
                  <h3>Approval Notes</h3>
                  <div className="notes-display">{selectedSale.approval_notes}</div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Cancel Sale Modal */}
      {showCancelModal && (
        <div className="modal-overlay" onClick={closeCancelModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>⚠️ Cancel Sale</h2>
              <button className="btn-close" onClick={closeCancelModal}>✕</button>
            </div>
            
            <div className="modal-body">
              <div className="warning-box">
                <p><strong>Warning:</strong> This action will:</p>
                <ul>
                  <li>Cancel sale <strong>{selectedSale?.sale_number}</strong></li>
                  <li>Restore stock for all items in this sale</li>
                  <li>Create reversal stock movements for audit trail</li>
                  <li>This action uses transaction rollback - if any step fails, no changes will be made</li>
                </ul>
              </div>

              <div className="form-group">
                <label htmlFor="cancellationReason">
                  Cancellation Reason <span style={{ color: '#E24B4A' }}>*</span>
                </label>
                <textarea
                  id="cancellationReason"
                  value={cancellationReason}
                  onChange={(e) => setCancellationReason(e.target.value)}
                  placeholder="Enter reason for cancellation (minimum 10 characters)..."
                  rows="4"
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #ddd',
                    borderRadius: '6px',
                    fontSize: '14px',
                    fontFamily: 'inherit',
                    resize: 'vertical'
                  }}
                />
                <small style={{ color: '#666', marginTop: '4px', display: 'block' }}>
                  {cancellationReason.length}/10 characters minimum
                </small>
              </div>

              {cancelError && (
                <div className="error-message" style={{
                  background: '#FEE',
                  border: '1px solid #E24B4A',
                  color: '#E24B4A',
                  padding: '12px',
                  borderRadius: '6px',
                  marginTop: '12px'
                }}>
                  {cancelError}
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                className="btn-secondary"
                onClick={closeCancelModal}
                disabled={cancellingId}
              >
                Keep Sale
              </button>
              <button
                className="btn-danger"
                onClick={handleCancelSale}
                disabled={cancellingId || cancellationReason.trim().length < 10}
              >
                {cancellingId ? 'Cancelling...' : 'Cancel Sale & Restore Stock'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManagerAllSales;
