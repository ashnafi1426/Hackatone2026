import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import productApi from '../services/productApi';
import ManagerProductManagement from './ManagerProductManagement';
import ManagerApprovals from './ManagerApprovals';
import ManagerAllSales from './ManagerAllSales';
import ManagerStockMovements from './ManagerStockMovements';
import ManagerAnalytics from './ManagerAnalytics';
import ManagerExportReports from './ManagerExportReports';
import logo from '../assets/logo.png';
import './ManagerDashboard.css';

const ManagerDashboard = () => {
  // Initialize state first
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const profileMenuRef = useRef(null);
  
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState(null);
  const [pendingSales, setPendingSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeSection, setActiveSection] = useState('dashboard'); // 'dashboard' or 'products'
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);

  const handleLogout = async () => {
    try {
      // Call logout endpoint if needed
      if (token) {
        try {
          await fetch('http://127.0.0.1:8000/api/auth/logout', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
        } catch (err) {
          console.error('Logout API error:', err);
          // Continue with local logout even if API fails
        }
      }
      
      // Clear local auth state
      logout();
      
      // Redirect to login
      navigate('/');
    } catch (err) {
      console.error('Logout error:', err);
      alert('Logout failed. Please try again.');
    }
  };

  // Handle click outside profile menu
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setShowProfileMenu(false);
      }
    };

    if (showProfileMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showProfileMenu]);

  const loadProducts = async () => {
    try {
      setProductsLoading(true);
      const response = await productApi.getProducts();
      setProducts(response.data || []);
    } catch (err) {
      console.error('     Error loading products:', err);
    } finally {
      setProductsLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const response = await productApi.getCategories();
      setCategories(response.data || []);
    } catch (err) {
      console.error('     Error loading categories:', err);
    }
  };

  const handleShowProducts = () => {
    setActiveSection('products');
    if (products.length === 0) {
      loadProducts();
      loadCategories();
    }
  };

  useEffect(() => {
    console.log('Manager Dashboard component mounted');
    
    if (!token) {
      console.error('No token found');
      setError('No authentication token available. Please log in again.');
      setLoading(false);
      return;
    }

    fetchDashboardData(token);
    fetchPendingSales(token);
  }, [token]);

  const fetchDashboardData = async (authToken) => {
    try {
      if (!authToken || typeof authToken !== 'string') {
        console.error('Invalid token type:', typeof authToken);
        setError('Invalid authentication token. Please log in again.');
        setLoading(false);
        return;
      }

      setError(null);
      
      const url = 'http://127.0.0.1:8000/api/dashboard?period=today';
      const headers = {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      };

      const response = await fetch(url, {
        method: 'GET',
        headers: headers
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error response:', errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }
      
      const data = await response.json();
      setDashboardData(data);
      setLoading(false);
    } catch (error) {
      console.error('Error:', error.message);
      setError('Error: ' + error.message);
      setLoading(false);
    }
  };

  const fetchPendingSales = async (authToken) => {
    try {
      if (!authToken || typeof authToken !== 'string') {
        console.error('Invalid token type:', typeof authToken);
        return;
      }

      const url = 'http://127.0.0.1:8000/api/sales/pending';
      const headers = {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      };

      const response = await fetch(url, {
        method: 'GET',
        headers: headers
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error response:', errorText);
        throw new Error(`HTTP ${response.status}`);
      }
      
      const data = await response.json();
      setPendingSales(data.data || []);
    } catch (error) {
      console.error('Error:', error.message);
    }
  };

  const handleApprove = async (saleId) => {
    if (!window.confirm('Are you sure you want to approve this sale? Stock will be reduced immediately.')) {
      return;
    }
    
    try {
      if (!token) {
        alert('No authentication token found. Please log in again.');
        return;
      }
      
      const response = await fetch(`http://127.0.0.1:8000/api/sales/${saleId}/approve`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ approval_notes: 'Approved by manager' })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Approve error response:', errorText);
        throw new Error(`Failed to approve sale (${response.status})`);
      }
      
      // Show success message
      alert('Sale approved successfully! Stock has been updated.');
      
      // Refresh data
      if (token) {
        fetchPendingSales(token);
        fetchDashboardData(token);
      }
    } catch (error) {
      console.error('Error approving sale:', error);
      alert('Oops! Something went wrong while approving the sale. Error: ' + error.message);
    }
  };

  const handleReject = async (saleId) => {
    const reason = window.prompt('Please provide a reason for rejecting this sale:');
    if (!reason) {
      return; // User cancelled
    }
    try {
      if (!token) {
        alert('No authentication token found. Please log in again.');
        return;
      }
      
      const response = await fetch(`http://127.0.0.1:8000/api/sales/${saleId}/reject`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ approval_notes: reason })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Reject error response:', errorText);
        throw new Error(`Failed to reject sale (${response.status})`);
      }
      
      // Show success message
      alert('Sale rejected. The sales officer has been notified.');
      
      // Refresh data
      if (token) {
        fetchPendingSales(token);
        fetchDashboardData(token);
      }
    } catch (error) {
      console.error('Error rejecting sale:', error);
      alert('Oops! Something went wrong while rejecting the sale. Error: ' + error.message);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US').format(amount);
  };

  const getCurrentDate = () => {
    const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
    return new Date().toLocaleDateString('en-US', options);
  };

  if (loading) {
    return (
      <div className="loading">
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '32px', marginBottom: '12px' }}></div>
          <div>Loading your dashboard...</div>
          <div style={{ fontSize: '11px', color: '#999', marginTop: '4px' }}>
            Just a moment while we fetch your data
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="loading">
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '32px', marginBottom: '12px', color: '#E24B4A' }}> </div>
          <div style={{ marginBottom: '16px', color: '#A32D2D' }}>{error}</div>
          <button 
            onClick={() => {
              if (token) {
                fetchDashboardData(token);
                fetchPendingSales(token);
              }
            }}
            style={{
              background: '#185FA5',
              color: 'white',
              border: 'none',
              padding: '10px 20px',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="shell">
      {/* Dark Sidebar */}
      <div className="sidebar">
        <div className="logo" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <img src={logo} alt="Logo" style={{ height: '60px', width: '60px', borderRadius: '50%', objectFit: 'cover' }} />
        </div>
        
        <div className="nav-section">Main</div>
        <button 
          className={`nav-item ${activeSection === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveSection('dashboard')}
          style={{ background: 'none', border: 'none', textAlign: 'left', width: '100%' }}
        >
          <i className="ti ti-layout-dashboard"></i> Dashboard
        </button>
        <button 
          className={`nav-item ${activeSection === 'approvals' ? 'active' : ''}`}
          onClick={() => setActiveSection('approvals')}
          style={{ background: 'none', border: 'none', textAlign: 'left', width: '100%' }}
        >
          <i className="ti ti-clipboard-check"></i> Approvals
        </button>
        <button 
          className={`nav-item ${activeSection === 'all-sales' ? 'active' : ''}`}
          onClick={() => setActiveSection('all-sales')}
          style={{ background: 'none', border: 'none', textAlign: 'left', width: '100%' }}
        >
          <i className="ti ti-receipt"></i> All sales
        </button>
        
        <div className="nav-section">Inventory</div>
        <button 
          className={`nav-item ${activeSection === 'products' ? 'active' : ''}`}
          onClick={handleShowProducts}
          style={{ background: 'none', border: 'none', textAlign: 'left', width: '100%' }}
        >
          <i className="ti ti-box"></i> Products
        </button>
        <button 
          className={`nav-item ${activeSection === 'stock-movements' ? 'active' : ''}`}
          onClick={() => setActiveSection('stock-movements')}
          style={{ background: 'none', border: 'none', textAlign: 'left', width: '100%' }}
        >
          <i className="ti ti-arrows-up-down"></i> Stock movements
        </button>
        
        <div className="nav-section">Reports</div>
        <button 
          className={`nav-item ${activeSection === 'analytics' ? 'active' : ''}`}
          onClick={() => setActiveSection('analytics')}
          style={{ background: 'none', border: 'none', textAlign: 'left', width: '100%' }}
        >
          <i className="ti ti-chart-line"></i> Analytics
        </button>
        <button 
          className={`nav-item ${activeSection === 'export-reports' ? 'active' : ''}`}
          onClick={() => setActiveSection('export-reports')}
          style={{ background: 'none', border: 'none', textAlign: 'left', width: '100%' }}
        >
          <i className="ti ti-file-export"></i> Export reports
        </button>

        <button 
          className="nav-item"
          onClick={() => setActiveSection('dashboard')}
          style={{ background: 'none', border: 'none', textAlign: 'left', width: '100%' }}
        >
          <i className="ti ti-users"></i>
        </button>
        
        <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <button 
            className="nav-item"
            onClick={() => setActiveSection('dashboard')}
            style={{ background: 'none', border: 'none', textAlign: 'left', width: '100%' }}
          >
            <i className="ti ti-settings"></i>
          </button>
          <button 
            className="nav-item"
            onClick={handleLogout}
            style={{ background: 'none', border: 'none', textAlign: 'left', width: '100%' }}
          >
            <i className="ti ti-logout"></i> Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="main">
        {/* Top Bar */}
        <div className="topbar">
          <div>
            <div className="topbar-title">Manager dashboard</div>
            <div className="topbar-date">{getCurrentDate()}</div>
          </div>
          <div className="topbar-right">
            <span className="notif-btn">
              <i className="ti ti-bell" style={{ fontSize: '18px' }}></i>
              {pendingSales.length > 0 && <span className="notif-dot"></span>}
            </span>
            
            {/* Profile Menu */}
            <div className="profile-menu-container" ref={profileMenuRef}>
              <button 
                className="avatar-btn"
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                title="Profile menu"
              >
                <div className="avatar">MG</div>
              </button>
              
              {showProfileMenu && (
                <div className="profile-dropdown">
                  <div className="profile-header">
                    <div className="profile-avatar-large">MG</div>
                    <div className="profile-info">
                      <div className="profile-name">
                        {(() => {
                          try {
                            const userData = JSON.parse(localStorage.getItem('user') || '{}');
                            return userData.firstName || 'Manager';
                          } catch {
                            return 'Manager';
                          }
                        })()}
                      </div>
                      <div className="profile-email">
                        {(() => {
                          try {
                            const userData = JSON.parse(localStorage.getItem('user') || '{}');
                            return userData.email || 'manager@example.com';
                          } catch {
                            return 'manager@example.com';
                          }
                        })()}
                      </div>
                    </div>
                  </div>
                  
                  <div className="profile-divider"></div>
                  
                  <div className="profile-menu-items">
                    <button className="profile-menu-item">
                      <i className="ti ti-user"></i>
                      <span>My Profile</span>
                    </button>
                  </div>
                  
                  <div className="profile-divider"></div>
                  
                  <button 
                    className="profile-menu-item logout-item"
                    onClick={() => {
                      setShowProfileMenu(false);
                      handleLogout();
                    }}
                  >
                    <i className="ti ti-logout"></i>
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div className="content">
          {activeSection === 'dashboard' ? (
            <>
              {/* Role Badge */}
              <div className="role-badge">
                <i className="ti ti-shield-check" style={{ fontSize: '12px' }}></i>
            Welcome back, {localStorage.getItem('userName') || 'Manager'}! You have manager access
          </div>

          {/* KPI Cards */}
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-icon kpi-blue">
                <i className="ti ti-currency-dollar"></i>
              </div>
              <div className="kpi-label">Total revenue today</div>
              <div className="kpi-val">
                {formatCurrency(dashboardData?.sales_summary?.total_revenue || 0)}
              </div>
              <div className="kpi-sub" style={{ color: '#3B6D11' }}>
                ↑ {dashboardData?.sales_summary?.total_transactions || 0} {dashboardData?.sales_summary?.total_transactions === 1 ? 'transaction' : 'transactions'} completed
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon kpi-green">
                <i className="ti ti-check-circle"></i>
              </div>
              <div className="kpi-label">Approved by you today</div>
              <div className="kpi-val">
                {dashboardData?.sales_summary?.total_transactions || 0}
              </div>
              <div className="kpi-sub" style={{ color: '#3B6D11' }}>
                Great job keeping things moving!
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon kpi-amber">
                <i className="ti ti-clock-hour-4"></i>
              </div>
              <div className="kpi-label">Needs your attention</div>
              <div className="kpi-val">
                {dashboardData?.sales_summary?.pending_approvals || 0}
              </div>
              <div className="kpi-sub" style={{ color: '#854F0B' }}>
                {dashboardData?.sales_summary?.pending_approvals === 0 ? 'All caught up!' : `${dashboardData?.sales_summary?.pending_approvals} ${dashboardData?.sales_summary?.pending_approvals === 1 ? 'sale awaits' : 'sales await'} your review`}
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon kpi-purple">
                <i className="ti ti-users"></i>
              </div>
              <div className="kpi-label">Your team today</div>
              <div className="kpi-val">
                {dashboardData?.user_activity?.length || 0}
              </div>
              <div className="kpi-sub" style={{ color: '#534AB7' }}>
                {dashboardData?.user_activity?.length === 1 ? 'Sales officer' : 'Sales officers'} active
              </div>
            </div>
          </div>

          {/* Row 2: Pending Approvals and Team Activity */}
          <div className="row2">
            {/* Pending Approvals */}
            <div className="card">
              <div className="card-title">
                Pending approvals ({pendingSales.length})
                <span className="card-title-action">view all</span>
              </div>
              <div className="approval-list">
                {pendingSales.slice(0, 3).map((sale, index) => (
                  <div className="approval-item" key={index}>
                    <div className="approval-header">
                      <div>
                        <div className="approval-id">{sale.sale_number}</div>
                        <div className="approval-meta">
                          By {sale.creator?.first_name} · {new Date(sale.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                      <div className="approval-amount">
                        {formatCurrency(sale.total_amount)} Birr
                      </div>
                    </div>
                    <div className="approval-details">
                      {sale.items?.map(item => `${item.product_name} × ${item.quantity}`).join(', ')}
                    </div>
                    <div className="approval-actions">
                      <button 
                        className="approve-btn"
                        onClick={() => handleApprove(sale.id)}
                      >
                        <i className="ti ti-check"></i> Approve
                      </button>
                      <button 
                        className="reject-btn"
                        onClick={() => handleReject(sale.id)}
                      >
                        <i className="ti ti-x"></i> Reject
                      </button>
                    </div>
                  </div>
                ))}
                {pendingSales.length === 0 && (
                  <div className="empty-state">
                    <i className="ti ti-check-circle" style={{ fontSize: '32px', color: '#3B6D11', marginBottom: '8px' }}></i>
                    <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>
                      All caught up! No pending approvals right now.
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Team Activity */}
            <div className="card">
              <div className="card-title">
                Team activity
                <span className="card-title-action">view details</span>
              </div>
              <div className="team-list">
                {dashboardData?.user_activity?.map((user, index) => (
                  <div className="team-item" key={index}>
                    <div className="team-avatar">{user.creator?.first_name?.charAt(0) || 'U'}</div>
                    <div className="team-info">
                      <div className="team-name">{user.creator?.first_name || 'User'}</div>
                      <div className="team-stats">{user.sales_count} sales · {formatCurrency(user.total_revenue)} Birr</div>
                    </div>
                    <span className="badge badge-green">Active</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Row 3: Recent Transactions and Quick Stats */}
          <div className="row3">
            {/* Recent Transactions */}
            <div className="card">
              <div className="card-title">
                Recent transactions
                <span className="card-title-action">view all</span>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Sale ID</th>
                      <th>Officer</th>
                      <th>Products</th>
                      <th>Total (Birr)</th>
                      <th>Status</th>
                      <th>Time</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboardData?.recent_sales?.map((sale, index) => (
                      <tr key={index}>
                        <td style={{ fontFamily: 'monospace', fontSize: '11px' }}>
                          {sale.sale_number}
                        </td>
                        <td>{sale.creator?.first_name || 'N/A'}</td>
                        <td>
                          {sale.items?.slice(0, 2).map(item => item.product_name).join(', ')}
                          {sale.items?.length > 2 && '...'}
                        </td>
                        <td style={{ fontWeight: '500' }}>{formatCurrency(sale.total_amount)}</td>
                        <td>
                          <span className={`badge ${
                            sale.status === 'completed' || sale.status === 'approved' ? 'badge-green' :
                            sale.status === 'pending' ? 'badge-amber' : 'badge-red'
                          }`}>
                            {sale.status.charAt(0).toUpperCase() + sale.status.slice(1)}
                          </span>
                        </td>
                        <td style={{ color: 'var(--color-text-secondary)', fontSize: '11px' }}>
                          {new Date(sale.created_at).toLocaleTimeString('en-US', { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </td>
                        <td>
                          {sale.status === 'pending' && (
                            <button className="view-btn">
                              <i className="ti ti-eye"></i>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="card">
              <div className="card-title">Quick stats</div>
              <div className="stats-list">
                <div className="stat-item">
                  <div className="stat-label">
                    <i className="ti ti-receipt"></i>
                    Total sales
                  </div>
                  <div className="stat-value">{dashboardData?.sales_summary?.total_transactions || 0}</div>
                </div>
                <div className="stat-item">
                  <div className="stat-label">
                    <i className="ti ti-currency-dollar"></i>
                    Avg. sale value
                  </div>
                  <div className="stat-value">
                    {formatCurrency(dashboardData?.sales_summary?.average_sale_value || 0)}
                  </div>
                </div>
                <div className="stat-item">
                  <div className="stat-label">
                    <i className="ti ti-percentage"></i>
                    Total VAT
                  </div>
                  <div className="stat-value">
                    {formatCurrency(dashboardData?.sales_summary?.total_vat || 0)}
                  </div>
                </div>
                <div className="stat-item">
                  <div className="stat-label">
                    <i className="ti ti-discount"></i>
                    Total discounts
                  </div>
                  <div className="stat-value">
                    {formatCurrency(dashboardData?.sales_summary?.total_discount || 0)}
                  </div>
                </div>
                <div className="stat-item">
                  <div className="stat-label">
                    <i className="ti ti-box"></i>
                    Total products
                  </div>
                  <div className="stat-value">{dashboardData?.product_summary?.total_products || 0}</div>
                </div>
                <div className="stat-item">
                  <div className="stat-label">
                    <i className="ti ti-alert-triangle"></i>
                    Low stock
                  </div>
                  <div className="stat-value" style={{ color: '#A32D2D' }}>
                    {dashboardData?.product_summary?.low_stock_count || 0}
                  </div>
                </div>
              </div>
            </div>
          </div>
            </>
          ) : activeSection === 'products' ? (
            <ManagerProductManagement />
          ) : activeSection === 'approvals' ? (
            <ManagerApprovals />
          ) : activeSection === 'all-sales' ? (
            <ManagerAllSales />
          ) : activeSection === 'stock-movements' ? (
            <ManagerStockMovements />
          ) : activeSection === 'analytics' ? (
            <ManagerAnalytics />
          ) : activeSection === 'export-reports' ? (
            <ManagerExportReports />
          ) : (
            <ManagerProductManagement />
          )}
        </div>
      </div>
    </div>
  );
};

export default ManagerDashboard;
