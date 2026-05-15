import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { exportPendingApprovalsReport } from '../utils/excelExport';
import { approveSale, rejectSale } from '../services/salesApi';
import './ManagerApprovals.css';

const ManagerApprovals = () => {
  const { token } = useAuth();
  const [pendingSales, setPendingSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedSale, setSelectedSale] = useState(null);
  const [approvalNotes, setApprovalNotes] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalPending, setTotalPending] = useState(0);
  const itemsPerPage = 8;

  useEffect(() => {
    if (token) {
      loadPendingSales(1);
    }
  }, [token]);

  const loadPendingSales = useCallback(async (page = 1) => {
    try {
      setLoading(true);
      
      const response = await fetch(`http://127.0.0.1:8000/api/sales/pending?page=${page}&per_page=${itemsPerPage}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      
      // Handle paginated response
      if (data.data) {
        setPendingSales(Array.isArray(data.data) ? data.data : []);
        setTotalPages(data.last_page || 1);
        setTotalPending(data.total || 0);
        setCurrentPage(data.current_page || page);
      } else {
        // Fallback for non-paginated response
        setPendingSales(Array.isArray(data) ? data : []);
        setTotalPages(1);
        setTotalPending(Array.isArray(data) ? data.length : 0);
        setCurrentPage(1);
      }
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to load pending sales');
    } finally {
      setLoading(false);
    }
  }, [token, itemsPerPage]);

  const handleApproveSale = useCallback(async (saleId) => {
    if (!window.confirm('Are you sure you want to approve this sale? Stock will be reduced immediately.')) {
      return;
    }

    setIsProcessing(true);

    try {
      await approveSale(saleId, approvalNotes || 'Approved by manager');
      
      alert('✓ Sale approved successfully!\n\nStock has been updated and reduced for all items.');
      setApprovalNotes('');
      setSelectedSale(null);
      loadPendingSales(currentPage);
    } catch (err) {
      console.error('Error approving sale:', err);
      // Error message already formatted with rollback info from salesApi
      alert(err.message);
    } finally {
      setIsProcessing(false);
    }
  }, [approvalNotes, currentPage, loadPendingSales]);

  const handleRejectSale = useCallback(async (saleId) => {
    const reason = window.prompt('Please provide a reason for rejecting this sale:');
    if (!reason || reason.trim().length === 0) {
      return;
    }

    setIsProcessing(true);

    try {
      await rejectSale(saleId, reason);
      
      alert('✓ Sale rejected.\n\nThe sales officer has been notified.');
      setSelectedSale(null);
      loadPendingSales(currentPage);
    } catch (err) {
      console.error('Error rejecting sale:', err);
      alert('Error: ' + err.message);
    } finally {
      setIsProcessing(false);
    }
  }, [currentPage, loadPendingSales]);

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

  if (loading) {
    return (
      <div className="manager-approvals">
        <div className="loading-state">
          <div style={{ fontSize: '32px', marginBottom: '12px' }}></div>
          <div>Loading pending sales...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="manager-approvals">
      <div className="ma-header">
        <h1>Pending Approvals</h1>
        <p>Review and approve sales requiring your attention</p>
        <button
          onClick={() => {
            if (pendingSales && pendingSales.length > 0) {
              const filename = `Pending_Approvals_${new Date().toISOString().split('T')[0]}.xlsx`;
              exportPendingApprovalsReport(pendingSales, filename);
            }
          }}
          style={{
            background: '#378ADD',
            color: 'white',
            border: 'none',
            padding: '10px 16px',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '14px',
            marginTop: '12px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          Export to Excel
        </button>
      </div>

      {error && (
        <div className="error-banner">
          <span>{error}</span>
          <button onClick={loadPendingSales}>Retry</button>
        </div>
      )}

      <div className="ma-container">
        {/* Pending Sales List */}
        <div className="pending-list">
          {pendingSales.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: '48px', marginBottom: '12px' }}></div>
              <div>All caught up! No pending approvals right now.</div>
            </div>
          ) : (
            <>
              <div className="sales-grid">
                {pendingSales.map(sale => (
                  <div
                    key={sale.id}
                    className={`sale-card ${selectedSale?.id === sale.id ? 'selected' : ''}`}
                    onClick={() => setSelectedSale(sale)}
                  >
                    <div className="sale-header">
                      <div className="sale-number">{sale.sale_number}</div>
                      <div className="sale-amount">{formatCurrency(sale.total_amount)}</div>
                    </div>
                    <div className="sale-meta">
                      <div>{sale.creator?.first_name || 'Unknown'}</div>
                      <div>{formatDate(sale.created_at)}</div>
                    </div>
                    <div className="sale-items">
                      {sale.items?.slice(0, 2).map((item, idx) => (
                        <div key={idx} className="item-badge">
                          {item.product_name} × {item.quantity}
                        </div>
                      ))}
                      {sale.items?.length > 2 && (
                        <div className="item-badge">+{sale.items.length - 2} more</div>
                      )}
                    </div>
                    <div className="sale-status">
                      <span className="status-badge pending">Pending</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination Controls */}
              <div className="pagination-controls">
                <button
                  onClick={() => loadPendingSales(currentPage - 1)}
                  disabled={currentPage === 1 || loading}
                  className="pagination-btn"
                >
                  ← Previous
                </button>
                <div className="pagination-info">
                  Page {currentPage} of {totalPages} ({totalPending} pending)
                </div>
                <button
                  onClick={() => loadPendingSales(currentPage + 1)}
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
                  <span>Created:</span>
                  <span className="value">{formatDate(selectedSale.created_at)}</span>
                </div>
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
              <div className="detail-section">
                <h3>Approval Notes</h3>
                <textarea
                  value={approvalNotes}
                  onChange={(e) => setApprovalNotes(e.target.value)}
                  placeholder="Add optional notes for this approval..."
                  className="notes-input"
                  rows="3"
                />
              </div>

              {/* Action Buttons */}
              <div className="action-buttons">
                <button
                  className="btn-approve"
                  onClick={() => handleApproveSale(selectedSale.id)}
                  disabled={isProcessing}
                >
                  {isProcessing ? ' Processing...' : ' Approve Sale'}
                </button>
                <button
                  className="btn-reject"
                  onClick={() => handleRejectSale(selectedSale.id)}
                  disabled={isProcessing}
                >
                  {isProcessing ? ' Processing...' : ' Reject Sale'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ManagerApprovals;
