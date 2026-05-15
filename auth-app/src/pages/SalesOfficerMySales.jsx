import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import './SalesOfficerMySales.css';

const SalesOfficerMySales = () => {
  const { token } = useAuth();
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [dateRangeStart, setDateRangeStart] = useState('');
  const [dateRangeEnd, setDateRangeEnd] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMode, setFilterMode] = useState('single'); // 'single' or 'range'

  // Get today's date in YYYY-MM-DD format
  const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  // Get the start of this week (Monday)
  const getWeekStart = () => {
    const today = new Date();
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
    const weekStart = new Date(today.setDate(diff));
    return weekStart.toISOString().split('T')[0];
  };

  // Get the start of this month
  const getMonthStart = () => {
    const today = new Date();
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    return monthStart.toISOString().split('T')[0];
  };

  useEffect(() => {
    if (token) {
      loadSales();
    }
  }, [token]);

  const loadSales = async () => {
    try {
      setLoading(true);
      
      const response = await fetch('http://127.0.0.1:8000/api/sales', {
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
        throw new Error(`HTTP ${response.status}: Failed to load sales`);
      }

      const data = await response.json();
      
      // Handle paginated response - Laravel returns { data: [...], ... }
      const salesData = data.data || data;
      console.log('Sales data received:', salesData);
      setSales(Array.isArray(salesData) ? salesData : []);
      setError(null);
    } catch (err) {
      console.error('Error loading sales:', err);
      setError(err.message || 'Failed to load sales');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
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

  const getStatusBadge = (status) => {
    const badges = {
      'pending': { bg: '#fff3cd', color: '#856404' },
      'approved': { bg: '#d4edda', color: '#155724' },
      'completed': { bg: '#d4edda', color: '#155724' },
      'rejected': { bg: '#f8d7da', color: '#721c24' }
    };
    const badge = badges[status] || badges['pending'];
    return badge;
  };

  // Filter sales with improved logic
  const filteredSales = sales.filter(sale => {
    // Status filter
    const matchesStatus = !statusFilter || (sale.status && sale.status.toLowerCase() === statusFilter.toLowerCase());
    
    // Date filter - compare just the date part (YYYY-MM-DD format)
    let matchesDate = true;
    if (filterMode === 'single' && dateFilter) {
      try {
        // Get the sale date in YYYY-MM-DD format
        const saleDate = sale.created_at ? sale.created_at.split('T')[0] : '';
        // Compare with the selected date
        matchesDate = saleDate === dateFilter;
      } catch (err) {
        console.error('     Error parsing date:', err);
        matchesDate = true; // If error, include the sale
      }
    } else if (filterMode === 'range' && (dateRangeStart || dateRangeEnd)) {
      try {
        const saleDate = sale.created_at ? sale.created_at.split('T')[0] : '';
        const startMatch = !dateRangeStart || saleDate >= dateRangeStart;
        const endMatch = !dateRangeEnd || saleDate <= dateRangeEnd;
        matchesDate = startMatch && endMatch;
      } catch (err) {
        console.error('     Error parsing date range:', err);
        matchesDate = true;
      }
    }
    
    // Search filter - search in sale number and products
    let matchesSearch = true;
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      const saleNumber = sale.sale_number ? sale.sale_number.toLowerCase() : '';
      const products = sale.items?.map(item => item.product_name?.toLowerCase()).join(' ') || '';
      matchesSearch = saleNumber.includes(searchLower) || products.includes(searchLower);
    }
    
    return matchesStatus && matchesDate && matchesSearch;
  });

  if (loading) {
    return (
      <div className="my-sales-container">
        <div className="loading-state">
          <div style={{ fontSize: '32px', marginBottom: '12px' }}></div>
          <div>Loading your sales...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="my-sales-container">
      <div className="ms-header">
        <div>
          <h1>My Sales</h1>
          <p>View all your sales transactions and their status</p>
        </div>
      </div>

      {error && (
        <div className="error-banner">
          <span>{error}</span>
          <button onClick={loadSales}>Retry</button>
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
            title="Show sales from today"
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
            title="Show sales from this week"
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
            title="Show sales from this month"
          >
            This Month
          </button>
        </div>

        <div className="filters">
          <input
            type="text"
            placeholder="Search by sale ID or product..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="filter-input search-input"
          />
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
            }}
            className="filter-select"
          >
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="completed">Completed</option>
            <option value="rejected">Rejected</option>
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
              title="Select a date to filter sales"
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
                placeholder="From"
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
                placeholder="To"
              />
            </div>
          )}

          {/* Clear Filters Button */}
          {(statusFilter || dateFilter || dateRangeStart || dateRangeEnd || searchTerm) && (
            <button 
              onClick={() => {
                setStatusFilter('');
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

      {/* Sales Table */}
      <div className="sales-table">
        <table>
          <thead>
            <tr>
              <th>Sale ID</th>
              <th>Date & Time</th>
              <th>Products</th>
              <th>Subtotal</th>
              <th>Discount</th>
              <th>VAT (15%)</th>
              <th>Total (Birr)</th>
              <th>Status</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {filteredSales.length === 0 ? (
              <tr>
                <td colSpan="9" style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
                  📭 No sales found
                </td>
              </tr>
            ) : (
              filteredSales.map(sale => {
                const badge = getStatusBadge(sale.status);
                return (
                  <tr key={sale.id}>
                    <td style={{ fontFamily: 'monospace', fontSize: '12px', fontWeight: '600' }}>
                      {sale.sale_number}
                    </td>
                    <td style={{ fontSize: '12px', color: '#666' }}>
                      {formatDate(sale.created_at)}
                    </td>
                    <td style={{ fontSize: '12px' }}>
                      {sale.items?.map(item => `${item.product_name} × ${item.quantity}`).join(', ')}
                    </td>
                    <td>{formatCurrency(sale.subtotal)}</td>
                    <td>
                      {sale.discount_amount > 0 
                        ? `${formatCurrency(sale.discount_amount)} (${sale.discount_percentage}%)`
                        : '—'
                      }
                    </td>
                    <td>{formatCurrency(sale.vat_amount)}</td>
                    <td style={{ fontWeight: '600', color: '#378ADD' }}>
                      {formatCurrency(sale.total_amount)}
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
                        {badge.icon} {sale.status.charAt(0).toUpperCase() + sale.status.slice(1)}
                      </span>
                    </td>
                    <td style={{ fontSize: '12px', color: '#666', maxWidth: '150px' }}>
                      {sale.approval_notes || '—'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Summary */}
      {sales.length > 0 && (
        <div className="summary">
          <div className="summary-card">
            <div className="summary-label">Total Sales</div>
            <div className="summary-value">{filteredSales.length}</div>
            <div className="summary-sub">{sales.length} total</div>
          </div>
          <div className="summary-card">
            <div className="summary-label">Total Revenue</div>
            <div className="summary-value">
              {formatCurrency(filteredSales.reduce((sum, s) => sum + (parseFloat(s.total_amount) || 0), 0))}
            </div>
            <div className="summary-sub">
              {formatCurrency(sales.reduce((sum, s) => sum + (parseFloat(s.total_amount) || 0), 0))} all time
            </div>
          </div>
          <div className="summary-card">
            <div className="summary-label">Pending Approval</div>
            <div className="summary-value" style={{ color: '#E24B4A' }}>
              {filteredSales.filter(s => s.status === 'pending').length}
            </div>
            <div className="summary-sub">
              {sales.filter(s => s.status === 'pending').length} total pending
            </div>
          </div>
          <div className="summary-card">
            <div className="summary-label">Approved</div>
            <div className="summary-value" style={{ color: '#3B6D11' }}>
              {filteredSales.filter(s => s.status === 'approved' || s.status === 'completed').length}
            </div>
            <div className="summary-sub">
              {sales.filter(s => s.status === 'approved' || s.status === 'completed').length} total approved
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalesOfficerMySales;
