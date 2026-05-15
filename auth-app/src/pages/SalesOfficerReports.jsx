import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import './SalesOfficerReports.css';

const SalesOfficerReports = () => {
  const { token } = useAuth();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const generateReport = async (reportType, format = 'csv') => {
    try {
      setLoading(true);
      setMessage('');

      let endpoint;
      if (format === 'pdf') {
        endpoint = `http://127.0.0.1:8000/api/reports/${reportType}/pdf`;
      } else if (format === 'excel') {
        endpoint = `http://127.0.0.1:8000/api/reports/${reportType}/excel`;
      } else {
        endpoint = `http://127.0.0.1:8000/api/reports/${reportType}`;
      }

      const response = await fetch(endpoint, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });

      console.log(`     Response status: ${response.status}`);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('     Error response:', errorText);
        throw new Error(`HTTP ${response.status}: Failed to generate report`);
      }

      if (format === 'pdf' || format === 'excel') {
        // Handle binary file download
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        const ext = format === 'pdf' ? 'pdf' : 'xlsx';
        link.download = `${reportType}-${new Date().toISOString().split('T')[0]}.${ext}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        setMessage(`   ${reportType.replace('-', ' ').toUpperCase()} ${format.toUpperCase()} downloaded successfully!`);
      } else {
        // Handle CSV download from JSON endpoint
        const data = await response.json();
        console.log(`     Report data received:`, data);
        
        let csvContent = '';
        let filename = '';
        
        if (reportType === 'daily-sales') {
          csvContent = generateDailySalesCSV(data);
          filename = `daily-sales-${new Date().toISOString().split('T')[0]}.csv`;
        } else if (reportType === 'monthly-sales') {
          csvContent = generateMonthlySalesCSV(data);
          filename = `monthly-sales-${data.summary?.month_name || 'report'}.csv`;
        } else if (reportType === 'stock') {
          csvContent = generateStockCSV(data);
          filename = `stock-report-${new Date().toISOString().split('T')[0]}.csv`;
        } else if (reportType === 'product-performance') {
          csvContent = generateProductPerformanceCSV(data);
          filename = `product-performance-${new Date().toISOString().split('T')[0]}.csv`;
        }

        downloadCSV(csvContent, filename);
        setMessage(`   ${reportType.replace('-', ' ').toUpperCase()} CSV downloaded successfully!`);
      }
    } catch (err) {
      console.error('     Error generating report:', err);
      setMessage(`     Failed to generate report: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const generateDailySalesCSV = (data) => {
    let csv = 'Date,Total Transactions,Total Revenue,Total VAT,Total Discount,Subtotal\n';
    
    if (data.summary) {
      const s = data.summary;
      csv += `${s.date},${s.total_transactions},${s.total_revenue},${s.total_vat},${s.total_discount},${s.subtotal}\n`;
    }
    
    return csv;
  };

  const generateMonthlySalesCSV = (data) => {
    let csv = 'Month,Total Transactions,Total Revenue,Total VAT,Total Discount,Subtotal\n';
    
    if (data.summary) {
      const s = data.summary;
      csv += `${s.month_name} ${s.year},${s.total_transactions},${s.total_revenue},${s.total_vat},${s.total_discount},${s.subtotal}\n`;
    }
    
    // Add daily breakdown if available
    if (data.daily_breakdown) {
      csv += '\n\nDaily Breakdown:\nDate,Transactions,Revenue\n';
      Object.entries(data.daily_breakdown).forEach(([date, breakdown]) => {
        csv += `${date},${breakdown.transactions},${breakdown.revenue}\n`;
      });
    }
    
    return csv;
  };

  const generateStockCSV = (data) => {
    let csv = 'Product Name,SKU,Status,Current Stock,Cost Price,Stock Value,Category\n';
    
    if (data.products && Array.isArray(data.products)) {
      data.products.forEach(product => {
        const stockValue = (product.stock_quantity * product.cost_price).toFixed(2);
        const category = product.categoryRelation?.category_name || 'N/A';
        csv += `"${product.name}","${product.sku}","${product.status}",${product.stock_quantity},${product.cost_price},${stockValue},"${category}"\n`;
      });
    }
    
    return csv;
  };

  const generateProductPerformanceCSV = (data) => {
    let csv = 'Product Name,SKU,Category,Total Sold,Total Revenue,Transaction Count,Current Stock,Selling Price\n';
    
    if (data.products && Array.isArray(data.products)) {
      data.products.forEach(product => {
        csv += `"${product.name}","${product.sku}","${product.category}",${product.total_sold},${product.total_revenue},${product.transaction_count},${product.stock_quantity},${product.selling_price}\n`;
      });
    }
    
    return csv;
  };

  const downloadCSV = (content, filename) => {
    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/csv;charset=utf-8,' + encodeURIComponent(content));
    element.setAttribute('download', filename);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="reports-container">
      <div className="reports-header">
        <div>
          <h1>     Export Reports</h1>
          <p>Generate and download various business reports in CSV or PDF format</p>
        </div>
      </div>

      {message && (
        <div className={`message-banner ${message.includes('') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}

      <div className="reports-grid">
        {/* Daily Sales Report */}
        <div className="report-card">
          <div className="report-icon"></div>
          <h3>Daily Sales Report</h3>
          <p>Sales data for each day including revenue, VAT, and discounts</p>
          <div className="report-details">
            <ul>
              <li>✓ Daily transaction count</li>
              <li>✓ Daily revenue</li>
              <li>✓ VAT collected</li>
              <li>✓ Discounts given</li>
            </ul>
          </div>
          <div className="button-group">
            <button 
              className="btn-download csv"
              onClick={() => generateReport('daily-sales', 'csv')}
              disabled={loading}
              title="Download as CSV"
            >
              {loading ? '' : ''} CSV
            </button>
            <button 
              className="btn-download pdf"
              onClick={() => generateReport('daily-sales', 'pdf')}
              disabled={loading}
              title="Download as PDF"
            >
              {loading ? '' : ''} PDF
            </button>
            <button 
              className="btn-download excel"
              onClick={() => generateReport('daily-sales', 'excel')}
              disabled={loading}
              title="Download as Excel"
            >
              {loading ? '' : ''} Excel
            </button>
          </div>
        </div>

        {/* Monthly Sales Report */}
        <div className="report-card">
          <div className="report-icon"></div>
          <h3>Monthly Sales Report</h3>
          <p>Aggregated sales data by month with trends and averages</p>
          <div className="report-details">
            <ul>
              <li>✓ Monthly transaction count</li>
              <li>✓ Monthly revenue</li>
              <li>✓ Average sale value</li>
              <li>✓ Monthly trends</li>
            </ul>
          </div>
          <div className="button-group">
            <button 
              className="btn-download csv"
              onClick={() => generateReport('monthly-sales', 'csv')}
              disabled={loading}
              title="Download as CSV"
            >
              {loading ? '' : ''} CSV
            </button>
            <button 
              className="btn-download pdf"
              onClick={() => generateReport('monthly-sales', 'pdf')}
              disabled={loading}
              title="Download as PDF"
            >
              {loading ? '' : ''} PDF
            </button>
            <button 
              className="btn-download excel"
              onClick={() => generateReport('monthly-sales', 'excel')}
              disabled={loading}
              title="Download as Excel"
            >
              {loading ? '' : ''} Excel
            </button>
          </div>
        </div>

        {/* Stock Report */}
        <div className="report-card">
          <div className="report-icon"></div>
          <h3>Stock Report</h3>
          <p>Current inventory levels and stock values by product</p>
          <div className="report-details">
            <ul>
              <li>✓ Product inventory levels</li>
              <li>✓ Stock values</li>
              <li>✓ Cost prices</li>
              <li>✓ Category breakdown</li>
            </ul>
          </div>
          <div className="button-group">
            <button 
              className="btn-download csv"
              onClick={() => generateReport('stock', 'csv')}
              disabled={loading}
              title="Download as CSV"
            >
              {loading ? '' : ''} CSV
            </button>
            <button 
              className="btn-download pdf"
              onClick={() => generateReport('stock', 'pdf')}
              disabled={loading}
              title="Download as PDF"
            >
              {loading ? '' : ''} PDF
            </button>
            <button 
              className="btn-download excel"
              onClick={() => generateReport('stock', 'excel')}
              disabled={loading}
              title="Download as Excel"
            >
              {loading ? '' : ''} Excel
            </button>
          </div>
        </div>

        {/* Product Performance Report */}
        <div className="report-card">
          <div className="report-icon"></div>
          <h3>Product Performance</h3>
          <p>Top performing products and sales metrics</p>
          <div className="report-details">
            <ul>
              <li>✓ Top selling products</li>
              <li>✓ Sales by product</li>
              <li>✓ Revenue by product</li>
              <li>✓ Profit margins</li>
            </ul>
          </div>
          <div className="button-group">
            <button 
              className="btn-download csv"
              onClick={() => generateReport('product-performance', 'csv')}
              disabled={loading}
              title="Download as CSV"
            >
              {loading ? '' : ''} CSV
            </button>
            <button 
              className="btn-download pdf"
              onClick={() => generateReport('product-performance', 'pdf')}
              disabled={loading}
              title="Download as PDF"
            >
              {loading ? '' : ''} PDF
            </button>
            <button 
              className="btn-download excel"
              onClick={() => generateReport('product-performance', 'excel')}
              disabled={loading}
              title="Download as Excel"
            >
              {loading ? '' : ''} Excel
            </button>
          </div>
        </div>
      </div>

      <div className="report-info">
        <h3>  Report Information</h3>
        <div className="info-grid">
          <div className="info-card">
            <h4>CSV Format</h4>
            <p>All reports are exported in CSV (Comma-Separated Values) format, compatible with Excel, Google Sheets, and other spreadsheet applications. CSV files open directly in Excel.</p>
          </div>
          <div className="info-card">
            <h4>PDF Format</h4>
            <p>Professional PDF reports with formatted tables, summaries, and styling. Perfect for printing and sharing with stakeholders.</p>
          </div>
          <div className="info-card">
            <h4>Data Accuracy</h4>
            <p>Reports are generated from your actual transaction data and reflect all sales, discounts, and adjustments made in the system.</p>
          </div>
          <div className="info-card">
            <h4>Confidentiality</h4>
            <p>Reports contain sensitive business data. Please keep downloaded reports secure and share only with authorized personnel.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SalesOfficerReports;
