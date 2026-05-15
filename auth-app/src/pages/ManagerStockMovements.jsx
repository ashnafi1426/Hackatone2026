import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { exportStockMovementsReport } from '../utils/excelExport';
import './ManagerStockMovements.css';

const ManagerStockMovements = () => {
  const { token } = useAuth();
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [typeFilter, setTypeFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalMovements, setTotalMovements] = useState(0);
  const itemsPerPage = 12;

  // Stock In/Out Modal State
  const [showStockModal, setShowStockModal] = useState(false);
  const [modalType, setModalType] = useState('stock-in'); // 'stock-in' or 'stock-out'
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [quantity, setQuantity] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (token) {
      loadMovements(1);
      loadProducts();
    }
  }, [token, typeFilter, startDate, endDate]); // Reload when filters change

  const loadProducts = async () => {
    try {
      const response = await fetch('http://127.0.0.1:8000/api/products', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setProducts(data.data || data || []);
      }
    } catch (err) {
      console.error('     Error loading products:', err);
    }
  };

  const handleStockOperation = async (e) => {
    e.preventDefault();
    
    if (!selectedProduct || !quantity) {
      alert('Please fill in all required fields');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = modalType === 'stock-in' ? '/api/stock/stock-in' : '/api/stock/stock-out';
      
      const response = await fetch(`http://127.0.0.1:8000${endpoint}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          product_id: selectedProduct,
          quantity: parseInt(quantity),
          notes: notes
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Operation failed');
      }

      alert(`   Stock ${modalType === 'stock-in' ? 'added' : 'reduced'} successfully!`);
      setShowStockModal(false);
      setSelectedProduct('');
      setQuantity('');
      setNotes('');
      // Reload both movements and products to show updated data
      loadMovements(1);
      loadProducts();
    } catch (err) {
      alert(`     Error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const loadMovements = async (page) => {
    try {
      setLoading(true);
      console.log(' Loading stock movements page', page, 'with filters:', { typeFilter, startDate, endDate });
      
      // Build query parameters
      const params = new URLSearchParams({
        page: page,
        per_page: itemsPerPage
      });

      // Add type filter if selected
      if (typeFilter) {
        params.append('type', typeFilter);
      }

      // Add date filters if selected
      if (startDate) {
        params.append('from_date', startDate);
      }

      if (endDate) {
        params.append('to_date', endDate);
      }

      const url = `http://127.0.0.1:8000/api/stock/movements?${params.toString()}`;
      console.log(' Fetching URL:', url);
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      console.log(' Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(' Error response:', errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      console.log('   Stock movements data:', data);
      
      // Handle paginated response
      if (data.data) {
        setMovements(Array.isArray(data.data) ? data.data : []);
        setTotalPages(data.last_page || 1);
        setTotalMovements(data.total || 0);
        setCurrentPage(data.current_page || page);
      } else {
        // Fallback for non-paginated response
        setMovements(Array.isArray(data) ? data : []);
        setTotalPages(1);
        setTotalMovements(Array.isArray(data) ? data.length : 0);
        setCurrentPage(1);
      }
      setError(null);
    } catch (err) {
      console.error('     Error loading movements:', err);
      setError(err.message || 'Failed to load stock movements');
    } finally {
      setLoading(false);
    }
  };

  const filteredMovements = movements.filter(movement => {
    // Only filter by search term on frontend (product name or notes)
    // Type and date filtering is done on backend
    const matchesSearch = !searchTerm || 
                         movement.product?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         movement.notes?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getTypeInfo = (type) => {
    // Normalize type to handle both underscore and hyphen formats
    const normalizedType = type?.replace(/_/g, '-');
    
    const types = {
      sale: { icon: '', label: 'Sale', color: '#3B6D11' },
      'stock-in': { icon: '', label: 'Stock In', color: '#378ADD' },
      'stock-out': { icon: '', label: 'Stock Out', color: '#E24B4A' }
    };
    return types[normalizedType] || { icon: '', label: 'Unknown', color: '#999' };
  };

  if (loading) {
    return (
      <div className="manager-stock-movements">
        <div className="loading-state">
          <div style={{ fontSize: '32px', marginBottom: '12px' }}></div>
          <div>Loading stock movements...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="manager-stock-movements">
      <div className="msm-header">
        <h1>Stock Movements</h1>
        <p>Track all inventory changes and movements</p>
        <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
          <button 
            onClick={() => { setModalType('stock-in'); setShowStockModal(true); }}
            style={{
              background: '#3B6D11',
              color: 'white',
              border: 'none',
              padding: '10px 16px',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '14px'
            }}
          >
            Add Stock
          </button>
          <button 
            onClick={() => { setModalType('stock-out'); setShowStockModal(true); }}
            style={{
              background: '#E24B4A',
              color: 'white',
              border: 'none',
              padding: '10px 16px',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '14px'
            }}
          >
            Remove Stock
          </button>
          <button 
            onClick={() => {
              if (movements && movements.length > 0) {
                const filename = `Stock_Movements_${new Date().toISOString().split('T')[0]}.xlsx`;
                exportStockMovementsReport(movements, filename);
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
              fontSize: '14px'
            }}
          >
            Export to Excel
          </button>
        </div>
      </div>

      {/* Stock Operation Modal */}
      {showStockModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '24px',
            maxWidth: '400px',
            width: '90%',
            boxShadow: '0 10px 40px rgba(0,0,0,0.2)'
          }}>
            <h2 style={{ marginBottom: '16px', fontSize: '18px', fontWeight: '600' }}>
              {modalType === 'stock-in' ? ' Add Stock' : ' Remove Stock'}
            </h2>
            
            <form onSubmit={handleStockOperation}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: '500', fontSize: '14px' }}>
                  Product *
                </label>
                <select
                  value={selectedProduct}
                  onChange={(e) => setSelectedProduct(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px',
                    border: '1px solid #ddd',
                    borderRadius: '6px',
                    fontSize: '14px',
                    fontFamily: 'inherit'
                  }}
                  required
                >
                  <option value="">Select a product...</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Stock: {p.stock_quantity})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: '500', fontSize: '14px' }}>
                  Quantity *
                </label>
                <input
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  min="1"
                  style={{
                    width: '100%',
                    padding: '10px',
                    border: '1px solid #ddd',
                    borderRadius: '6px',
                    fontSize: '14px',
                    fontFamily: 'inherit'
                  }}
                  required
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: '500', fontSize: '14px' }}>
                  Notes (Optional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px',
                    border: '1px solid #ddd',
                    borderRadius: '6px',
                    fontSize: '14px',
                    fontFamily: 'inherit',
                    minHeight: '80px',
                    resize: 'vertical'
                  }}
                  placeholder="Add any notes about this stock movement..."
                />
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    flex: 1,
                    background: modalType === 'stock-in' ? '#3B6D11' : '#E24B4A',
                    color: 'white',
                    border: 'none',
                    padding: '10px',
                    borderRadius: '6px',
                    cursor: submitting ? 'not-allowed' : 'pointer',
                    fontWeight: '600',
                    opacity: submitting ? 0.6 : 1
                  }}
                >
                  {submitting ? 'Processing...' : 'Confirm'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowStockModal(false)}
                  disabled={submitting}
                  style={{
                    flex: 1,
                    background: '#f0f0f0',
                    color: '#333',
                    border: 'none',
                    padding: '10px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontWeight: '600'
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {error && (
        <div className="error-banner">
          <span> {error}</span>
          <button onClick={() => loadMovements(1)}>Retry</button>
        </div>
      )}

      <div className="msm-filters">
        <input
          type="text"
          placeholder=" Search by product or notes..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="filter-select"
        >
          <option value="">All Types</option>
          <option value="sale"> Sale</option>
          <option value="stock_in"> Stock In</option>
          <option value="stock_out"> Stock Out</option>
        </select>
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="date-input"
          placeholder="Start Date"
          title="Start Date"
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="date-input"
          placeholder="End Date"
          title="End Date"
        />
        {(startDate || endDate) && (
          <button
            onClick={() => {
              setStartDate('');
              setEndDate('');
              setCurrentPage(1);
            }}
            style={{
              background: '#f0f0f0',
              border: '1px solid #ddd',
              padding: '8px 12px',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '500'
            }}
          >
            Clear Dates
          </button>
        )}
      </div>

      <div className="msm-container">
        {filteredMovements.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontSize: '48px', marginBottom: '12px' }}>📭</div>
            <div>No stock movements found</div>
          </div>
        ) : (
          <>
            <div className="movements-grid">
              {filteredMovements.map((movement, idx) => {
                const typeInfo = getTypeInfo(movement.type);
                return (
                  <div key={idx} className="movement-card">
                    <div className="movement-header">
                      <div className="type-badge" style={{ background: typeInfo.color }}>
                        {typeInfo.icon} {typeInfo.label}
                      </div>
                      <div className="movement-date">{formatDate(movement.created_at)}</div>
                    </div>

                    <div className="movement-product">
                      <div className="product-name">{movement.product?.name || 'Unknown'}</div>
                      <div className="product-sku">SKU: {movement.product?.sku || 'N/A'}</div>
                    </div>

                    <div className="movement-quantities">
                      <div className="qty-row">
                        <span>Previous Stock:</span>
                        <span className="qty-value">{movement.previous_stock}</span>
                      </div>
                      <div className="qty-row">
                        <span>Quantity:</span>
                        <span
                          className={`qty-value ${movement.type === 'stock-in' ? 'positive' : 'negative'
                            }`}
                        >
                          {movement.type === 'stock-in' ? '+' : '+'}
                          {movement.quantity}
                        </span>
                      </div>
                      <div className="qty-row total">
                        <span>New Stock:</span>
                        <span className="qty-value">{movement.new_stock}</span>
                      </div>
                    </div>

                    {movement.notes && (
                      <div className="movement-notes">
                        <div className="notes-label"> Notes</div>
                        <div className="notes-text">{movement.notes}</div>
                      </div>
                    )}

                    <div className="movement-user">
                      <span> {movement.user?.first_name || 'Unknown'}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Controls */}
            <div className="pagination-controls">
              <button
                onClick={() => loadMovements(currentPage - 1)}
                disabled={currentPage === 1 || loading}
                className="pagination-btn"
              >
                ← Previous
              </button>
              <div className="pagination-info">
                Page {currentPage} of {totalPages} ({totalMovements} total movements)
              </div>
              <button
                onClick={() => loadMovements(currentPage + 1)}
                disabled={currentPage === totalPages || loading}
                className="pagination-btn"
              >
                Next →
              </button>
            </div>
          </>
        )}
      </div>

      {/* Summary Stats */}
      {filteredMovements.length > 0 && (
        <div className="msm-summary">
          <div className="summary-card">
            <div className="summary-label"> Total Stock In</div>
            <div className="summary-value">
              {filteredMovements
                .filter(m => m.type === 'stock-in' || m.type === 'stock_in')
                .reduce((sum, m) => sum + m.quantity, 0)}
            </div>
          </div>
          <div className="summary-card">
            <div className="summary-label"> Total Stock Out</div>
            <div className="summary-value">
              {filteredMovements
                .filter(m => m.type === 'stock-out' || m.type === 'stock_out')
                .reduce((sum, m) => sum + m.quantity, 0)}
            </div>
          </div>
          <div className="summary-card">
            <div className="summary-label"> Total Sales</div>
            <div className="summary-value">
              {filteredMovements
                .filter(m => m.type === 'sale')
                .reduce((sum, m) => sum + m.quantity, 0)}
            </div>
          </div>
          <div className="summary-card">
            <div className="summary-label"> Total Movements</div>
            <div className="summary-value">{filteredMovements.length}</div>
          </div>
        </div>
      )}
    </div>
  )}
export default ManagerStockMovements;
