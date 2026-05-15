import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { exportAnalyticsReport } from '../utils/excelExport';
import './ManagerAnalytics.css';

const ManagerAnalytics = () => {
  const { token } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dateRange, setDateRange] = useState('today');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    if (token) {
      loadAnalytics(1);
    }
  }, [token, dateRange]);

  const loadAnalytics = async (page = 1) => {
    try {
      setLoading(true);
      console.log('     Loading analytics page', page, 'with token:', token?.substring(0, 20) + '...');
      
      const response = await fetch(`http://127.0.0.1:8000/api/dashboard?period=${dateRange}&page=${page}&per_page=${itemsPerPage}`, {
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
      console.log('   Analytics data:', data);
      
      // Handle paginated response
      if (data.data) {
        setAnalytics(data.data);
        setTotalPages(data.last_page || 1);
        setCurrentPage(data.current_page || page);
      } else {
        setAnalytics(data);
        setTotalPages(1);
        setCurrentPage(1);
      }
      setError(null);
    } catch (err) {
      console.error('     Error loading analytics:', err);
      setError(err.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
  };

  if (loading) {
    return (
      <div className="manager-analytics">
        <div className="loading-state">
          <div style={{ fontSize: '32px', marginBottom: '12px' }}></div>
          <div>Loading analytics...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="manager-analytics">
      <div className="ma-header">
        <h1>     Analytics & Reports</h1>
        <p>View sales performance and insights</p>
      </div>

      {error && (
        <div className="error-banner">
          <span>     {error}</span>
          <button onClick={loadAnalytics}>Retry</button>
        </div>
      )}

      <div className="ma-filters">
        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
          className="filter-select"
        >
          <option value="today">       Today</option>
          <option value="week">       This Week</option>
          <option value="month">       This Month</option>
          <option value="all">       All Time</option>
        </select>
        <button
          onClick={() => {
            if (analytics) {
              const filename = `Analytics_Report_${new Date().toISOString().split('T')[0]}.xlsx`;
              exportAnalyticsReport(analytics, filename);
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
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          Export to Excel
        </button>
      </div>

      {analytics && (
        <div className="ma-container">
          {/* KPI Cards */}
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Total Revenue</div>
              <div className="kpi-value">{formatCurrency(analytics.sales_summary?.total_revenue || 0)}</div>
              <div className="kpi-sub">
                {analytics.sales_summary?.total_transactions || 0} transactions
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon" style={{ background: '#e8f8f0' }}></div>
              <div className="kpi-label">Completed Sales</div>
              <div className="kpi-value">{analytics.sales_summary?.completed_sales || 0}</div>
              <div className="kpi-sub">
                {formatCurrency(analytics.sales_summary?.completed_revenue || 0)}
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">Pending Approvals</div>
              <div className="kpi-value">{analytics.sales_summary?.pending_approvals || 0}</div>
              <div className="kpi-sub">
                {formatCurrency(analytics.sales_summary?.pending_revenue || 0)}
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon" style={{ background: '#f8e8e8' }}> </div>
              <div className="kpi-label">Rejected Sales</div>
              <div className="kpi-value">{analytics.sales_summary?.rejected_sales || 0}</div>
              <div className="kpi-sub">
                {formatCurrency(analytics.sales_summary?.rejected_revenue || 0)}
              </div>
            </div>
          </div>

          {/* Team Performance */}
          <div className="analytics-section">
            <h2>👥 Team Performance</h2>
            <div className="team-table">
              <div className="table-header">
                <div>Officer</div>
                <div>Sales</div>
                <div>Revenue</div>
                <div>Avg Sale</div>
              </div>
              {analytics.user_activity?.map((user, idx) => (
                <div key={idx} className="table-row">
                  <div>{user.creator?.first_name || 'Unknown'}</div>
                  <div>{user.sales_count || 0}</div>
                  <div>{formatCurrency(user.total_revenue || 0)}</div>
                  <div>
                    {user.sales_count > 0
                      ? formatCurrency((user.total_revenue || 0) / user.sales_count)
                      : '$0.00'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Product Performance */}
          <div className="analytics-section">
            <h2> Top Products</h2>
            <div className="products-table">
              <div className="table-header">
                <div>Product</div>
                <div>Units Sold</div>
                <div>Revenue</div>
                <div>Profit</div>
              </div>
              {analytics.product_performance?.slice(0, 10).map((product, idx) => (
                <div key={idx} className="table-row">
                  <div>{product.name || 'Unknown'}</div>
                  <div>{product.units_sold || 0}</div>
                  <div>{formatCurrency(product.revenue || 0)}</div>
                  <div className="profit">
                    {formatCurrency(product.profit || 0)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Summary Stats */}
          <div className="summary-grid">
            <div className="summary-card">
              <div className="summary-icon"></div>
              <div className="summary-label">Avg Transaction Value</div>
              <div className="summary-value">
                {analytics.sales_summary?.total_transactions > 0
                  ? formatCurrency(
                      (analytics.sales_summary?.total_revenue || 0) /
                        analytics.sales_summary?.total_transactions
                    )
                  : '$0.00'}
              </div>
            </div>

            <div className="summary-card">
              <div className="summary-icon"></div>
              <div className="summary-label">Approval Rate</div>
              <div className="summary-value">
                {analytics.sales_summary?.total_transactions > 0
                  ? Math.round(
                      ((analytics.sales_summary?.completed_sales || 0) /
                        analytics.sales_summary?.total_transactions) *
                        100
                    ) + '%'
                  : '0%'}
              </div>
            </div>

            <div className="summary-card">
              <div className="summary-icon"></div>
              <div className="summary-label">Active Officers</div>
              <div className="summary-value">{analytics.user_activity?.length || 0}</div>
            </div>

            <div className="summary-card">
              <div className="summary-icon"></div>
              <div className="summary-label">Products Sold</div>
              <div className="summary-value">
                {analytics.product_performance?.reduce((sum, p) => sum + (p.units_sold || 0), 0) || 0}
              </div>
            </div>
          </div>

          {/* Pagination Controls */}
          <div className="pagination-controls">
            <button
              onClick={() => loadAnalytics(currentPage - 1)}
              disabled={currentPage === 1 || loading}
              className="pagination-btn"
            >
              ← Previous
            </button>
            <div className="pagination-info">
              Page {currentPage} of {totalPages}
            </div>
            <button
              onClick={() => loadAnalytics(currentPage + 1)}
              disabled={currentPage === totalPages || loading}
              className="pagination-btn"
            >
              Next →
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManagerAnalytics;
