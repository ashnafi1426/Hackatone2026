import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import productApi from '../services/productApi';
import SalesOfficerMySales from './SalesOfficerMySales';
import SalesOfficerStockMovements from './SalesOfficerStockMovements';
import SalesOfficerReports from './SalesOfficerReports';
import CreateSaleInline from './CreateSaleInline';
import logo from '../assets/logo.png';
import './SalesOfficerDashboard.css';

const SalesOfficerDashboard = () => {
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeSection, setActiveSection] = useState('dashboard'); // 'dashboard' or 'products'
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const profileMenuRef = useRef(null);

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
    console.log('SalesOfficerDashboard component mounted');
    
    if (!token || token === 'undefined' || token === 'null') {
      console.error('No valid token found');
      setError('No authentication token found. Please log in again.');
      setLoading(false);
      return;
    }

    fetchDashboardData(token);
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
      setLoading(true);
      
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
            onClick={fetchDashboardData}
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
      {/* Sidebar */}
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
          className={`nav-item ${activeSection === 'create-sale' ? 'active' : ''}`}
          onClick={() => setActiveSection('create-sale')}
          style={{ background: 'none', border: 'none', textAlign: 'left', width: '100%' }}
        >
          <i className="ti ti-shopping-cart"></i> New sale
        </button>
        <button 
          className={`nav-item ${activeSection === 'my-sales' ? 'active' : ''}`}
          onClick={() => setActiveSection('my-sales')}
          style={{ background: 'none', border: 'none', textAlign: 'left', width: '100%' }}
        >
          <i className="ti ti-receipt"></i> My sales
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
          className={`nav-item ${activeSection === 'reports' ? 'active' : ''}`}
          onClick={() => setActiveSection('reports')}
          style={{ background: 'none', border: 'none', textAlign: 'left', width: '100%' }}
        >
          <i className="ti ti-file-export"></i> Export reports
        </button>
        
        <div className="divider" style={{ margin: '8px 16px' }}></div>
        
        <button 
          className="nav-item"
          onClick={() => setActiveSection('dashboard')}
          style={{ marginTop: 'auto', background: 'none', border: 'none', textAlign: 'left', width: '100%' }}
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

      {/* Main Content */}
      <div className="main">
        {/* Top Bar */}
        <div className="topbar">
          <div>
            <div className="topbar-title">Sales officer dashboard</div>
            <div className="topbar-date">{getCurrentDate()}</div>
          </div>
          <div className="topbar-right">
            <span className="notif-btn">
              <i className="ti ti-bell" style={{ fontSize: '18px' }}></i>
              <span className="notif-dot"></span>
            </span>
            
            {/* Profile Menu */}
            <div className="profile-menu-container" ref={profileMenuRef}>
              <button 
                className="avatar-btn"
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                title="Profile menu"
              >
                <div className="avatar">SO</div>
              </button>
              
              {showProfileMenu && (
                <div className="profile-dropdown">
                  <div className="profile-header">
                    <div className="profile-avatar-large">SO</div>
                    <div className="profile-info">
                      <div className="profile-name">
                        {(() => {
                          try {
                            const userData = JSON.parse(localStorage.getItem('user') || '{}');
                            return userData.firstName || 'Sales Officer';
                          } catch {
                            return 'Sales Officer';
                          }
                        })()}
                      </div>
                      <div className="profile-email">
                        {(() => {
                          try {
                            const userData = JSON.parse(localStorage.getItem('user') || '{}');
                            return userData.email || 'user@example.com';
                          } catch {
                            return 'user@example.com';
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
                <i className="ti ti-user" style={{ fontSize: '12px' }}></i>
                Hey {(() => {
                  try {
                    const user = JSON.parse(localStorage.getItem('user') || '{}');
                    return user.firstName || 'there';
                  } catch {
                    return 'there';
                  }
                })()}!  You're logged in as Sales Officer
              </div>

              {/* Pending Banner */}
              {dashboardData?.sales_summary?.pending_approvals > 0 && (
                <div className="pending-banner">
                  <i className="ti ti-clock-hour-4"></i>
                  <span>
                    Heads up! You have <strong>{dashboardData.sales_summary.pending_approvals} large {dashboardData.sales_summary.pending_approvals === 1 ? 'sale' : 'sales'}</strong> waiting for manager approval. Don't worry, we'll let you know once they're reviewed! 
                  </span>
                </div>
              )}

              {/* KPI Cards */}
              <div className="kpi-grid">
                <div className="kpi-card">
                  <div className="kpi-icon kpi-blue">
                    <i className="ti ti-currency-dollar"></i>
                  </div>
                  <div className="kpi-label"> Money made today</div>
                  <div className="kpi-val">
                    {formatCurrency(dashboardData?.sales_summary?.total_revenue || 0)}
                  </div>
                  <div className="kpi-sub">
                    Birr · {dashboardData?.sales_summary?.total_transactions || 0} {dashboardData?.sales_summary?.total_transactions === 1 ? 'sale' : 'sales'}
                  </div>
                </div>

                <div className="kpi-card">
                  <div className="kpi-icon kpi-green">
                    <i className="ti ti-chart-bar"></i>
                  </div>
                  <div className="kpi-label">     This month so far</div>
                  <div className="kpi-val">
                    {formatCurrency(dashboardData?.sales_summary?.total_revenue || 0)}
                  </div>
                  <div className="kpi-sub">
                    Birr · {dashboardData?.sales_summary?.total_transactions || 0} {dashboardData?.sales_summary?.total_transactions === 1 ? 'transaction' : 'transactions'}
                  </div>
                </div>

                <div className="kpi-card">
                  <div className="kpi-icon kpi-amber">
                    <i className="ti ti-clock"></i>
                  </div>
                  <div className="kpi-label">Waiting for approval</div>
                  <div className="kpi-val">
                    {dashboardData?.sales_summary?.pending_approvals || 0}
                  </div>
                  <div className="kpi-sub">{dashboardData?.sales_summary?.pending_approvals === 1 ? 'Sale needs' : 'Sales need'} manager review</div>
                </div>

                <div className="kpi-card">
                  <div className="kpi-icon kpi-red">
                    <i className="ti ti-alert-triangle"></i>
                  </div>
                  <div className="kpi-label">Running low on stock</div>
                  <div className="kpi-val">
                    {dashboardData?.product_summary?.low_stock_count || 0}
                  </div>
                  <div className="kpi-sub">{dashboardData?.product_summary?.low_stock_count === 1 ? 'Product needs' : 'Products need'} restocking</div>
                </div>
              </div>

              {/* Row 2: Chart and Stock Alerts */}
              <div className="row2">
                {/* Revenue Chart */}
                <div className="card">
                  <div className="card-title">
                    Daily revenue — last 7 days
                    <span className="card-title-action">view full report</span>
                  </div>
                  <div className="chart-bars">
                    {dashboardData?.monthly_trend?.slice(-7).map((day, index) => {
                      const maxRevenue = Math.max(...(dashboardData?.monthly_trend?.map(d => d.revenue) || [1]));
                      const height = (day.revenue / maxRevenue) * 100;
                      const isToday = index === 6;
                      
                      return (
                        <div className="bar-wrap" key={index}>
                          <div className="bar-val">{formatCurrency(day.revenue / 1000)}k</div>
                          <div 
                            className={`bar ${isToday ? 'active-bar' : ''}`} 
                            style={{ height: `${height}%` }}
                          ></div>
                          <div className="bar-label">{isToday ? 'Today' : day.month?.slice(-2)}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Low Stock Alerts */}
                <div className="card">
                  <div className="card-title">
                    Low stock alerts
                    <span className="card-title-action">restock</span>
                  </div>
                  <div className="stock-list">
                    {dashboardData?.alerts?.low_stock_products?.slice(0, 5).map((product, index) => (
                      <div className="stock-item" key={index}>
                        <i className="ti ti-package" style={{ fontSize: '14px', color: 'var(--color-text-secondary)' }}></i>
                        <span className="stock-name">{product.name}</span>
                        <span className={`badge ${product.stock_quantity <= 5 ? 'badge-red' : 'badge-amber'}`}>
                          {product.stock_quantity} left
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Row 3: Recent Transactions and Quick Actions */}
              <div className="row3">
                {/* Recent Transactions Table */}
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
                          <th>Products</th>
                          <th>Subtotal</th>
                          <th>Discount</th>
                          <th>VAT (15%)</th>
                          <th>Total (Birr)</th>
                          <th>Status</th>
                          <th>Time</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dashboardData?.recent_sales?.map((sale, index) => (
                          <tr key={index}>
                            <td style={{ fontFamily: 'var(--font-mono)', fontSize: '11px' }}>
                              {sale.sale_number}
                            </td>
                            <td>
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
                            <td style={{ fontWeight: '500' }}>{formatCurrency(sale.total_amount)}</td>
                            <td>
                              <span className={`status-dot ${
                                sale.status === 'completed' || sale.status === 'approved' ? 'dot-green' :
                                sale.status === 'pending' ? 'dot-amber' : 'dot-red'
                              }`}></span>
                              <span className={`badge ${
                                sale.status === 'completed' || sale.status === 'approved' ? 'badge-green' :
                                sale.status === 'pending' ? 'badge-amber' : 'badge-red'
                              }`}>
                                {sale.status.charAt(0).toUpperCase() + sale.status.slice(1)}
                              </span>
                            </td>
                            <td style={{ color: 'var(--color-text-secondary)' }}>
                              {new Date(sale.created_at).toLocaleTimeString('en-US', { 
                                hour: '2-digit', 
                                minute: '2-digit' 
                              })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="card">
                  <div className="card-title">Quick actions</div>
                  <div className="quick-actions">
                    <button className="action-btn action-green">
                      <i className="ti ti-file-download"></i>
                      Export monthly sales report (PDF)
                    </button>
                    <button className="action-btn action-blue">
                      <i className="ti ti-table-export"></i>
                      Export stock report (Excel)
                    </button>
                    <button className="action-btn action-purple">
                      <i className="ti ti-settings"></i>
                      Configure VAT rate (currently 15%)
                    </button>
                    <button className="action-btn action-amber">
                      <i className="ti ti-clipboard-check"></i>
                      Review all {dashboardData?.sales_summary?.pending_approvals || 0} pending approvals
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : activeSection === 'my-sales' ? (
            <SalesOfficerMySales />
          ) : activeSection === 'create-sale' ? (
            <CreateSaleInline />
          ) : activeSection === 'stock-movements' ? (
            <SalesOfficerStockMovements />
          ) : activeSection === 'reports' ? (
            <SalesOfficerReports />
          ) : (
            // Products Section
            <div style={{ padding: '20px' }}>
                        <h2 style={{ marginBottom: '20px', fontSize: '24px', fontWeight: '600' }}> Product Management</h2>
              {productsLoading ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>
                            <div style={{ fontSize: '32px', marginBottom: '12px' }}></div>
                  <div>Loading products...</div>
                </div>
              ) : (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                  gap: '16px'
                }}>
                  {products.length === 0 ? (
                    <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: '#999' }}>
                      <div style={{ fontSize: '48px', marginBottom: '12px' }}>📭</div>
                      <div>No products found</div>
                    </div>
                  ) : (
                    products.map(product => (
                      <div key={product.id} style={{
                        border: '1px solid #e0e0e0',
                        borderRadius: '8px',
                        padding: '16px',
                        backgroundColor: '#f9f9f9'
                      }}>
                        <h3 style={{ margin: '0 0 8px 0', fontSize: '16px', fontWeight: '600' }}>
                          {product.name}
                        </h3>
                        <p style={{ margin: '4px 0', fontSize: '12px', color: '#666' }}>
                          SKU: <code>{product.sku}</code>
                        </p>
                        <p style={{ margin: '4px 0', fontSize: '12px', color: '#666' }}>
                          Price: <strong>{formatCurrency(product.selling_price)}</strong>
                        </p>
                        <p style={{ margin: '4px 0', fontSize: '12px', color: '#666' }}>
                          Stock: <strong>{product.stock_quantity} units</strong>
                        </p>
                        <p style={{ margin: '8px 0 0 0', fontSize: '11px', color: '#999' }}>
                          Status: {product.status === 'active' ? '   Active' : '⛔ Inactive'}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SalesOfficerDashboard;
