import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  exportSalesReport,
  exportStockMovementsReport,
  exportAnalyticsReport,
  exportPendingApprovalsReport,
  exportProductsReport
} from '../utils/excelExport';
import './ManagerExportReports.css';

const ManagerExportReports = () => {
  const { token } = useAuth();
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [dateRange, setDateRange] = useState('today');
  const [selectedReports, setSelectedReports] = useState({
    sales: false,
    movements: false,
    analytics: false,
    pendingApprovals: false,
    products: false
  });
  const [reportData, setReportData] = useState({
    sales: [],
    movements: [],
    analytics: {},
    pendingApprovals: [],
    products: []
  });

  // Load all report data on component mount
  useEffect(() => {
    if (token) {
      loadAllReportData();
    }
  }, [token, dateRange]);

  const loadAllReportData = async () => {
    try {
      setLoading(true);
      setError(null);
      setSuccess(null);

      if (!token) {
        setError('No authentication token available');
        setLoading(false);
        return;
      }

      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      };

      // Load sales data
      const salesRes = await fetch('http://127.0.0.1:8000/api/sales?per_page=1000', { headers });
      if (!salesRes.ok) throw new Error('Failed to load sales data');
      const salesData = await salesRes.json();
      
      // Load stock movements data
      const movementsRes = await fetch('http://127.0.0.1:8000/api/stock/movements?per_page=1000', { headers });
      if (!movementsRes.ok) throw new Error('Failed to load stock movements data');
      const movementsData = await movementsRes.json();
      
      // Load analytics data
      const analyticsRes = await fetch(`http://127.0.0.1:8000/api/dashboard?period=${dateRange}`, { headers });
      if (!analyticsRes.ok) throw new Error('Failed to load analytics data');
      const analyticsData = await analyticsRes.json();
      
      // Load pending approvals data
      const pendingRes = await fetch('http://127.0.0.1:8000/api/sales/pending?per_page=1000', { headers });
      if (!pendingRes.ok) throw new Error('Failed to load pending approvals data');
      const pendingData = await pendingRes.json();
      
      // Load products data
      const productsRes = await fetch('http://127.0.0.1:8000/api/products', { headers });
      if (!productsRes.ok) throw new Error('Failed to load products data');
      const productsData = await productsRes.json();

      setReportData({
        sales: Array.isArray(salesData.data) ? salesData.data : [],
        movements: Array.isArray(movementsData.data) ? movementsData.data : [],
        analytics: analyticsData || {},
        pendingApprovals: Array.isArray(pendingData.data) ? pendingData.data : [],
        products: Array.isArray(productsData.data) ? productsData.data : []
      });

      setSuccess('Report data loaded successfully!');
    } catch (err) {
      console.error('     Error loading report data:', err);
      setError('Failed to load report data: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleReport = (reportType) => {
    setSelectedReports(prev => ({
      ...prev,
      [reportType]: !prev[reportType]
    }));
  };

  const handleExportAll = async () => {
    try {
      setExporting(true);
      setError(null);
      setSuccess(null);

      const timestamp = new Date().toISOString().split('T')[0];
      let exportedCount = 0;
      
      if (reportData.sales && reportData.sales.length > 0) {
        exportSalesReport(reportData.sales, `Sales_Report_${timestamp}.xlsx`);
        exportedCount++;
      }
      if (reportData.movements && reportData.movements.length > 0) {
        exportStockMovementsReport(reportData.movements, `Stock_Movements_${timestamp}.xlsx`);
        exportedCount++;
      }
      if (reportData.analytics && Object.keys(reportData.analytics).length > 0) {
        exportAnalyticsReport(reportData.analytics, `Analytics_Report_${timestamp}.xlsx`);
        exportedCount++;
      }
      if (reportData.pendingApprovals && reportData.pendingApprovals.length > 0) {
        exportPendingApprovalsReport(reportData.pendingApprovals, `Pending_Approvals_${timestamp}.xlsx`);
        exportedCount++;
      }
      if (reportData.products && reportData.products.length > 0) {
        exportProductsReport(reportData.products, `Products_Report_${timestamp}.xlsx`);
        exportedCount++;
      }
      
      if (exportedCount === 0) {
        setError('No data available to export');
      } else {
        setSuccess(`   Successfully exported ${exportedCount} report(s)!`);
      }
    } catch (err) {
      console.error('     Error exporting reports:', err);
      setError('Failed to export reports: ' + err.message);
    } finally {
      setExporting(false);
    }
  };

  const handleExportSelected = async () => {
    try {
      setExporting(true);
      setError(null);
      setSuccess(null);

      const hasSelection = Object.values(selectedReports).some(v => v);
      if (!hasSelection) {
        setError('Please select at least one report to export');
        setExporting(false);
        return;
      }

      const timestamp = new Date().toISOString().split('T')[0];
      let exportedCount = 0;
      
      if (selectedReports.sales && reportData.sales && reportData.sales.length > 0) {
        exportSalesReport(reportData.sales, `Sales_Report_${timestamp}.xlsx`);
        exportedCount++;
      }
      if (selectedReports.movements && reportData.movements && reportData.movements.length > 0) {
        exportStockMovementsReport(reportData.movements, `Stock_Movements_${timestamp}.xlsx`);
        exportedCount++;
      }
      if (selectedReports.analytics && reportData.analytics && Object.keys(reportData.analytics).length > 0) {
        exportAnalyticsReport(reportData.analytics, `Analytics_Report_${timestamp}.xlsx`);
        exportedCount++;
      }
      if (selectedReports.pendingApprovals && reportData.pendingApprovals && reportData.pendingApprovals.length > 0) {
        exportPendingApprovalsReport(reportData.pendingApprovals, `Pending_Approvals_${timestamp}.xlsx`);
        exportedCount++;
      }
      if (selectedReports.products && reportData.products && reportData.products.length > 0) {
        exportProductsReport(reportData.products, `Products_Report_${timestamp}.xlsx`);
        exportedCount++;
      }
      
      if (exportedCount === 0) {
        setError('Selected reports have no data to export');
      } else {
        setSuccess(`   Successfully exported ${exportedCount} selected report(s)!`);
        // Reset selections after successful export
        setSelectedReports({
          sales: false,
          movements: false,
          analytics: false,
          pendingApprovals: false,
          products: false
        });
      }
    } catch (err) {
      console.error('     Error exporting reports:', err);
      setError('Failed to export reports: ' + err.message);
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadSingle = (reportType) => {
    try {
      setError(null);
      setSuccess(null);
      const timestamp = new Date().toISOString().split('T')[0];

      switch (reportType) {
        case 'sales':
          if (!reportData.sales || reportData.sales.length === 0) {
            setError('No sales data available to export');
            return;
          }
          exportSalesReport(reportData.sales, `Sales_Report_${timestamp}.xlsx`);
          setSuccess('   Sales report downloaded successfully!');
          break;
        case 'movements':
          if (!reportData.movements || reportData.movements.length === 0) {
            setError('No stock movements data available to export');
            return;
          }
          exportStockMovementsReport(reportData.movements, `Stock_Movements_${timestamp}.xlsx`);
          setSuccess('   Stock movements report downloaded successfully!');
          break;
        case 'analytics':
          if (!reportData.analytics || Object.keys(reportData.analytics).length === 0) {
            setError('No analytics data available to export');
            return;
          }
          exportAnalyticsReport(reportData.analytics, `Analytics_Report_${timestamp}.xlsx`);
          setSuccess('   Analytics report downloaded successfully!');
          break;
        case 'pendingApprovals':
          if (!reportData.pendingApprovals || reportData.pendingApprovals.length === 0) {
            setError('No pending approvals data available to export');
            return;
          }
          exportPendingApprovalsReport(reportData.pendingApprovals, `Pending_Approvals_${timestamp}.xlsx`);
          setSuccess('   Pending approvals report downloaded successfully!');
          break;
        case 'products':
          if (!reportData.products || reportData.products.length === 0) {
            setError('No products data available to export');
            return;
          }
          exportProductsReport(reportData.products, `Products_Report_${timestamp}.xlsx`);
          setSuccess('   Products report downloaded successfully!');
          break;
        default:
          setError('Unknown report type');
      }
    } catch (err) {
      console.error('     Error downloading report:', err);
      setError('Failed to download report: ' + err.message);
    }
  };

  if (loading) {
    return (
      <div className="export-reports">
        <div className="loading-state">
          <div style={{ fontSize: '32px', marginBottom: '12px' }}></div>
          <div>Loading report data...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="export-reports">
      <div className="er-header">
        <h1>     Export Reports</h1>
        <p>Generate and download comprehensive Excel reports for all your business data</p>
      </div>

      {error && (
        <div className="error-banner">
          <span>     {error}</span>
          <button onClick={loadAllReportData}>Retry</button>
        </div>
      )}

      {success && (
        <div className="success-banner">
          <span>{success}</span>
          <button onClick={() => setSuccess(null)}>✕</button>
        </div>
      )}

      <div className="er-controls">
        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
          className="date-range-select"
        >
          <option value="today">       Today</option>
          <option value="week">       This Week</option>
          <option value="month">       This Month</option>
          <option value="all">       All Time</option>
        </select>

        <div className="action-buttons">
          <button
            onClick={handleExportAll}
            className="btn-export-all"
            disabled={exporting}
          >
            {exporting ? ' Exporting...' : ' Export All Reports'}
          </button>
          <button
            onClick={handleExportSelected}
            className="btn-export-selected"
            disabled={!Object.values(selectedReports).some(v => v) || exporting}
          >
            {exporting ? ' Exporting...' : ' Export Selected'}
          </button>
        </div>
      </div>

      <div className="reports-grid">
        {/* Sales Report */}
        <div className="report-card">
          <div className="report-header">
            <input
              type="checkbox"
              checked={selectedReports.sales}
              onChange={() => toggleReport('sales')}
              className="report-checkbox"
            />
            <h3> Sales Report</h3>
          </div>
          <div className="report-description">
            Complete sales transactions with details including items, amounts, discounts, VAT, and approval status.
          </div>
          <div className="report-stats">
            <div className="stat">
              <span className="stat-label">Total Records:</span>
              <span className="stat-value">{reportData.sales?.length || 0}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Total Revenue:</span>
              <span className="stat-value">
                {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(
                  (reportData.sales || []).reduce((sum, s) => sum + (s.total_amount || 0), 0)
                )}
              </span>
            </div>
          </div>
          <button
            onClick={() => handleDownloadSingle('sales')}
            className="btn-download"
            disabled={exporting || !reportData.sales || reportData.sales.length === 0}
          >
            Download
          </button>
        </div>

        {/* Stock Movements Report */}
        <div className="report-card">
          <div className="report-header">
            <input
              type="checkbox"
              checked={selectedReports.movements}
              onChange={() => toggleReport('movements')}
              className="report-checkbox"
            />
            <h3> Stock Movements</h3>
          </div>
          <div className="report-description">
            All inventory movements including stock in, stock out, and sales with previous and new stock levels.
          </div>
          <div className="report-stats">
            <div className="stat">
              <span className="stat-label">Total Movements:</span>
              <span className="stat-value">{reportData.movements?.length || 0}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Stock In:</span>
              <span className="stat-value">
                {(reportData.movements || []).filter(m => m.type === 'stock_in' || m.type === 'stock-in').reduce((sum, m) => sum + (m.quantity || 0), 0)}
              </span>
            </div>
          </div>
          <button
            onClick={() => handleDownloadSingle('movements')}
            className="btn-download"
            disabled={exporting || !reportData.movements || reportData.movements.length === 0}
          >
            Download
          </button>
        </div>

        {/* Analytics Report */}
        <div className="report-card">
          <div className="report-header">
            <input
              type="checkbox"
              checked={selectedReports.analytics}
              onChange={() => toggleReport('analytics')}
              className="report-checkbox"
            />
            <h3> Analytics Report</h3>
          </div>
          <div className="report-description">
            Comprehensive analytics including sales summary, team performance, and product performance metrics.
          </div>
          <div className="report-stats">
            <div className="stat">
              <span className="stat-label">Total Revenue:</span>
              <span className="stat-value">
                {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(
                  reportData.analytics?.sales_summary?.total_revenue || 0
                )}
              </span>
            </div>
            <div className="stat">
              <span className="stat-label">Team Members:</span>
              <span className="stat-value">{reportData.analytics?.user_activity?.length || 0}</span>
            </div>
          </div>
          <button
            onClick={() => handleDownloadSingle('analytics')}
            className="btn-download"
            disabled={exporting || !reportData.analytics || Object.keys(reportData.analytics).length === 0}
          >
            Download
          </button>
        </div>

        {/* Pending Approvals Report */}
        <div className="report-card">
          <div className="report-header">
            <input
              type="checkbox"
              checked={selectedReports.pendingApprovals}
              onChange={() => toggleReport('pendingApprovals')}
              className="report-checkbox"
            />
            <h3>Pending Approvals</h3>
          </div>
          <div className="report-description">
            All sales awaiting approval with details on items, amounts, and days pending for follow-up.
          </div>
          <div className="report-stats">
            <div className="stat">
              <span className="stat-label">Pending Sales:</span>
              <span className="stat-value">{reportData.pendingApprovals?.length || 0}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Pending Amount:</span>
              <span className="stat-value">
                {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(
                  (reportData.pendingApprovals || []).reduce((sum, s) => sum + (s.total_amount || 0), 0)
                )}
              </span>
            </div>
          </div>
          <button
            onClick={() => handleDownloadSingle('pendingApprovals')}
            className="btn-download"
            disabled={exporting || !reportData.pendingApprovals || reportData.pendingApprovals.length === 0}
          >
            Download
          </button>
        </div>

        {/* Products Report */}
        <div className="report-card">
          <div className="report-header">
            <input
              type="checkbox"
              checked={selectedReports.products}
              onChange={() => toggleReport('products')}
              className="report-checkbox"
            />
            <h3> Products Inventory</h3>
          </div>
          <div className="report-description">
            Complete product inventory with pricing, stock levels, categories, and profit margins.
          </div>
          <div className="report-stats">
            <div className="stat">
              <span className="stat-label">Total Products:</span>
              <span className="stat-value">{reportData.products?.length || 0}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Low Stock:</span>
              <span className="stat-value" style={{ color: '#E24B4A' }}>
                {(reportData.products || []).filter(p => p.stock_quantity < 10).length}
              </span>
            </div>
          </div>
          <button
            onClick={() => handleDownloadSingle('products')}
            className="btn-download"
            disabled={exporting || !reportData.products || reportData.products.length === 0}
          >
            Download
          </button>
        </div>
      </div>

      <div className="export-info">
        <div className="info-card">
          <h4>Export Features</h4>
          <ul>
            <li>   Professional Excel formatting with proper column widths</li>
            <li>   Multiple sheets for complex reports (Analytics)</li>
            <li>   Automatic date formatting and currency conversion</li>
            <li>   Summary statistics and calculations</li>
            <li>   Ready for printing and sharing</li>
          </ul>
        </div>
        <div className="info-card">
          <h4>  Report Contents</h4>
          <ul>
            <li>Sales: All transactions with full details</li>
            <li>Stock: All movements with quantity tracking</li>
            <li>Analytics: Summary, team, and product performance</li>
            <li>Approvals: Pending sales with aging information</li>
            <li>Products: Inventory with pricing and margins</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default ManagerExportReports;
