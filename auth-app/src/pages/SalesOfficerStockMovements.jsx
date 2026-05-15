import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import './SalesOfficerStockMovements.css';

const SalesOfficerStockMovements = () => {
  const { token } = useAuth();
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [typeFilter, setTypeFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [dateRangeStart, setDateRangeStart] = useState('');
  const [dateRangeEnd, setDateRangeEnd] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMode, setFilterMode] = useState('single'); // 'single' or 'range'

  useEffect(() => {
    if (token) {
      loadMovements();
    }
  }, [token, typeFilter, dateFilter, dateRangeStart, dateRangeEnd]); // Reload when filters change

  // Helper function to normalize movement type
  const normalizeType = (type) => {
    return type?.toLowerCase().replace(/-/g, '_') || '';
  };

  // Helper function to calculate total quantity for a specific type
  const calculateTypeTotal = (movementsList, type) => {
    return movementsList
      .filter(m => normalizeType(m.type) === type)
      .reduce((sum, m) => sum + (parseInt(m.quantity) || 0), 0);
  };

  // Get today's date in YYYY-MM-DD format
  const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  // Get the start of this week (Monday)
  const getWeekStart = () => {
    const today = new Date();
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    const weekStart = new Date(today.setDate(diff));
    return weekStart.toISOString().split('T')[0];
  };

  // Get the start of this month
  const getMonthStart = () => {
    const today = new Date();
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    return monthStart.toISOString().split('T')[0];
  };

  const loadMovements = async () => {
    try {
      setLoading(true);
      
      // Build query parameters
      const params = new URLSearchParams();

      // Add type filter if selected
      if (typeFilter) {
        params.append('type', typeFilter);
      }

      // Add date filters based on mode
      if (filterMode === 'single' && dateFilter) {
        params.append('from_date', dateFilter);
        params.append('to_date', dateFilter);
      } else if (filterMode === 'range') {
        if (dateRangeStart) {
          params.append('from_date', dateRangeStart);
        }
        if (dateRangeEnd) {
          params.append('to_date', dateRangeEnd);
        }
      }

      const url = `http://127.0.0.1:8000/api/stock/movements${params.toString() ? '?' + params.toString() : ''}`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error response:', errorText);
        throw new Error(`HTTP ${response.status}: Failed to load stock movements`);
      }

      const data = await response.json();
      
      // Handle both paginated and direct array responses
      const movementsData = data.data || data;
      setMovements(Array.isArray(movementsData) ? movementsData : []);
      setError(null);
    } catch (err) {
      console.error('Error loading movements:', err);
      setError(err.message || 'Failed to load stock movements');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getMovementBadge = (type) => {
    const badges = {
      'stock_in': { bg: '#d4edda', color: '#155724', icon: '', label: 'Stock In' },
      'stock-in': { bg: '#d4edda', color: '#155724', icon: '', label: 'Stock In' },
      'stock_out': { bg: '#f8d7da', color: '#721c24', icon: '', label: 'Stock Out' },
      'stock-out': { bg: '#f8d7da', color: '#721c24', icon: '', label: 'Stock Out' },
      'adjustment': { bg: '#cfe2ff', color: '#084298', icon: '', label: 'Adjustment' },
      'sale': { bg: '#fff3cd', color: '#856404', icon: '', label: 'Sale' }
    };
    return badges[type] || badges['adjustment'];
  };

  // Filter movements - only search term filtering on frontend
  // Type and date filtering is done on backend
  const filteredMovements = movements.filter(movement => {
    // Search filter - search in product name and notes
    let matchesSearch = true;
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      const productName = movement.product?.name?.toLowerCase() || '';
      const notes = movement.notes?.toLowerCase() || '';
      const saleId = movement.sale_id?.toString() || '';
      matchesSearch = productName.includes(searchLower) || notes.includes(searchLower) || saleId.includes(searchLower);
    }
    
    return matchesSearch;
  });



  if (loading) {
    return (
      <div className="stock-movements-container">
        <div className="loading-state">
          <div style={{ fontSize: '32px', marginBottom: '12px' }}></div>
          <div>Loading stock movements...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="stock-movements-container">
      <div className="sm-header">
        <div>
          <h1>Stock Movements</h1>
          <p>Track all inventory movements and adjustments</p>
        </div>
      </div>

      {error && (
        <div className="error-banner">
          <span>{error}</span>
          <button onClick={loadMovements}>Retry</button>
        </div>
      )}

      {/* Filters */}
      <div className="filters-wrapper">
        <div className="quick-filters">
          <button
            className={`quick-filter-btn ${dateFilter === getTodayDate() && filterMode === 'single' ? 'active' : ''}`}
            onClick={() => {
              setFilterMode('single');
              setDateFilter(getTodayDate());
              setDateRangeStart('');
              setDateRangeEnd('');
            }}
            title="Show movements from today"
          >
            Today
          </button>
          <button
            className={`quick-filter-btn ${filterMode === 'range' && dateRangeStart === getWeekStart() ? 'active' : ''}`}
            onClick={() => {
              setFilterMode('range');
              setDateFilter('');
              setDateRangeStart(getWeekStart());
              setDateRangeEnd(getTodayDate());
            }}
            title="Show movements from this week"
          >
            This Week
          </button>
          <button
            className={`quick-filter-btn ${filterMode === 'range' && dateRangeStart === getMonthStart() ? 'active' : ''}`}
            onClick={() => {
              setFilterMode('range');
              setDateFilter('');
              setDateRangeStart(getMonthStart());
              setDateRangeEnd(getTodayDate());
            }}
            title="Show movements from this month"
          >
            This Month
          </button>
        </div>

        <div className="filters">
          <input
            type="text"
            placeholder="Search by product, notes, or sale ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="filter-input search-input"
          />
          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
            }}
            className="filter-select"
          >
            <option value="">All Types</option>
            <option value="stock_in">Stock In</option>
            <option value="stock_out">Stock Out</option>
            <option value="adjustment">Adjustment</option>
            <option value="sale">Sale</option>
          </select>

          {/* Date Filter Mode Toggle */}
          <div className="date-filter-mode">
            <button
              className={`mode-btn ${filterMode === 'single' ? 'active' : ''}`}
              onClick={() => {
                setFilterMode('single');
                setDateRangeStart('');
                setDateRangeEnd('');
              }}
              title="Filter by single date"
            >
              Single Date
            </button>
            <button
              className={`mode-btn ${filterMode === 'range' ? 'active' : ''}`}
              onClick={() => {
                setFilterMode('range');
                setDateFilter('');
              }}
              title="Filter by date range"
            >
              Date Range
            </button>
          </div>

          {/* Single Date Filter */}
          {filterMode === 'single' && (
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
              }}
              className="filter-input"
              title="Select a date to filter movements"
            />
          )}

          {/* Date Range Filter */}
          {filterMode === 'range' && (
            <div className="date-range-inputs">
              <input
                type="date"
                value={dateRangeStart}
                onChange={(e) => {
                  setDateRangeStart(e.target.value);
                }}
                className="filter-input"
                title="Start date"
              />
              <span className="date-range-separator">to</span>
              <input
                type="date"
                value={dateRangeEnd}
                onChange={(e) => {
                  setDateRangeEnd(e.target.value);
                }}
                className="filter-input"
                title="End date"
              />
            </div>
          )}

          {/* Clear Filters Button */}
          {(typeFilter || dateFilter || dateRangeStart || dateRangeEnd || searchTerm) && (
            <button 
              onClick={() => {
                setTypeFilter('');
                setDateFilter('');
                setDateRangeStart('');
                setDateRangeEnd('');
                setSearchTerm('');
              }}
              className="filter-reset-btn"
              title="Clear all filters"
            >
              ✕ Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Movements Table */}
      <div className="movements-table">
        <table>
          <thead>
            <tr>
              <th>Date & Time</th>
              <th>Product</th>
              <th>Type</th>
              <th>Quantity</th>
              <th>Previous Stock</th>
              <th>New Stock</th>
              <th>Reference</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {filteredMovements.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
                  📭 No stock movements found
                </td>
              </tr>
            ) : (
              filteredMovements.map((movement, index) => {
                const badge = getMovementBadge(movement.type);
                // Determine if this is a stock increase or decrease based on type
                const isStockIncrease = movement.type === 'stock_in' || movement.type === 'stock-in';
                const isStockDecrease = movement.type === 'stock_out' || movement.type === 'stock-out' || movement.type === 'sale';
                
                // Calculate the display quantity with correct sign
                let displayQuantity = Math.abs(movement.quantity);
                let quantitySign = '';
                let quantityColor = '#666';
                
                if (isStockIncrease) {
                  quantitySign = '+';
                  quantityColor = '#3B6D11';
                } else if (isStockDecrease) {
                  quantitySign = '-';
                  quantityColor = '#E24B4A';
                } else {
                  // For adjustments, use the actual sign from the quantity
                  if (movement.quantity > 0) {
                    quantitySign = '+';
                    quantityColor = '#3B6D11';
                  } else if (movement.quantity < 0) {
                    quantitySign = '-';
                    quantityColor = '#E24B4A';
                  }
                }
                
                return (
                  <tr key={index}>
                    <td style={{ fontSize: '12px', color: '#666' }}>
                      {formatDate(movement.created_at)}
                    </td>
                    <td style={{ fontWeight: '500' }}>
                      {movement.product?.name || 'Unknown'}
                    </td>
                    <td>
                      <span 
                        style={{
                          display: 'inline-block',
                          padding: '4px 8px',
                          borderRadius: '4px',
                          background: badge.bg,
                          color: badge.color,
                          fontSize: '12px',
                          fontWeight: '500'
                        }}
                      >
                        {badge.icon} {badge.label}
                      </span>
                    </td>
                    <td style={{ fontWeight: '600', color: quantityColor }}>
                      {quantitySign}{displayQuantity}
                    </td>
                    <td style={{ color: '#666' }}>
                      {movement.previous_stock}
                    </td>
                    <td style={{ fontWeight: '600', color: '#378ADD' }}>
                      {movement.new_stock}
                    </td>
                    <td style={{ fontSize: '12px', fontFamily: 'monospace' }}>
                      {movement.sale_id ? `Sale #${movement.sale_id}` : '—'}
                    </td>
                    <td style={{ fontSize: '12px', color: '#666', maxWidth: '150px' }}>
                      {movement.notes || '—'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Summary */}
      {movements.length > 0 && (
        <div className="summary">
          <div className="summary-card">
            <div className="summary-label">Total Movements</div>
            <div className="summary-value">{filteredMovements.length}</div>
            <div className="summary-sub">{movements.length} total</div>
          </div>
          <div className="summary-card">
            <div className="summary-label">Stock In</div>
            <div className="summary-value" style={{ color: '#3B6D11' }}>
              {calculateTypeTotal(filteredMovements, 'stock_in')}
            </div>
            <div className="summary-sub">
              {calculateTypeTotal(movements, 'stock_in')} total
            </div>
          </div>
          <div className="summary-card">
            <div className="summary-label">Stock Out</div>
            <div className="summary-value" style={{ color: '#E24B4A' }}>
              {calculateTypeTotal(filteredMovements, 'stock_out')}
            </div>
            <div className="summary-sub">
              {calculateTypeTotal(movements, 'stock_out')} total
            </div>
          </div>
          <div className="summary-card">
            <div className="summary-label">Net Change</div>
            <div className="summary-value">
              {calculateTypeTotal(filteredMovements, 'stock_in') - calculateTypeTotal(filteredMovements, 'stock_out')}
            </div>
            <div className="summary-sub">
              {calculateTypeTotal(movements, 'stock_in') - calculateTypeTotal(movements, 'stock_out')} total
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalesOfficerStockMovements;
