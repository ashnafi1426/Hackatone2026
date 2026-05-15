import * as XLSX from 'xlsx';

/**
 * Export Sales Report to Excel
 * @param {Array} sales - Array of sales data
 * @param {string} filename - Output filename
 */
export const exportSalesReport = (sales, filename = 'Sales_Report.xlsx') => {
  if (!sales || sales.length === 0) {
    alert('No data to export');
    return;
  }

  // Transform sales data for Excel
  const data = sales.map(sale => ({
    'Sale Number': sale.sale_number,
    'Officer': sale.creator?.first_name || 'Unknown',
    'Items': sale.items?.map(item => `${item.product_name} × ${item.quantity}`).join(', ') || '',
    'Subtotal': sale.subtotal || 0,
    'Discount %': sale.discount_percentage || 0,
    'Discount Amount': sale.discount_amount || 0,
    'Taxable Amount': sale.taxable_amount || 0,
    'VAT (15%)': sale.vat_amount || 0,
    'Total Amount': sale.total_amount || 0,
    'Status': sale.status || 'Unknown',
    'Created Date': new Date(sale.created_at).toLocaleString('en-US'),
    'Approved Date': sale.approved_at ? new Date(sale.approved_at).toLocaleString('en-US') : 'N/A',
    'Notes': sale.approval_notes || ''
  }));

  // Create workbook and worksheet
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Sales');

  // Set column widths
  const colWidths = [
    { wch: 15 }, // Sale Number
    { wch: 15 }, // Officer
    { wch: 30 }, // Items
    { wch: 12 }, // Subtotal
    { wch: 12 }, // Discount %
    { wch: 15 }, // Discount Amount
    { wch: 15 }, // Taxable Amount
    { wch: 12 }, // VAT
    { wch: 15 }, // Total Amount
    { wch: 12 }, // Status
    { wch: 20 }, // Created Date
    { wch: 20 }, // Approved Date
    { wch: 25 }  // Notes
  ];
  ws['!cols'] = colWidths;

  // Write file
  XLSX.writeFile(wb, filename);
};

/**
 * Export Stock Movements Report to Excel
 * @param {Array} movements - Array of stock movement data
 * @param {string} filename - Output filename
 */
export const exportStockMovementsReport = (movements, filename = 'Stock_Movements_Report.xlsx') => {
  if (!movements || movements.length === 0) {
    alert('No data to export');
    return;
  }

  // Transform movements data for Excel
  const data = movements.map(movement => ({
    'Date': new Date(movement.created_at).toLocaleString('en-US'),
    'Type': movement.type === 'stock_in' ? 'Stock In' : movement.type === 'stock_out' ? 'Stock Out' : 'Sale',
    'Product': movement.product?.name || 'Unknown',
    'SKU': movement.product?.sku || 'N/A',
    'Previous Stock': movement.previous_stock || 0,
    'Quantity': movement.quantity || 0,
    'New Stock': movement.new_stock || 0,
    'User': movement.user?.first_name || 'Unknown',
    'Notes': movement.notes || ''
  }));

  // Create workbook and worksheet
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Stock Movements');

  // Set column widths
  const colWidths = [
    { wch: 20 }, // Date
    { wch: 12 }, // Type
    { wch: 20 }, // Product
    { wch: 12 }, // SKU
    { wch: 15 }, // Previous Stock
    { wch: 12 }, // Quantity
    { wch: 12 }, // New Stock
    { wch: 15 }, // User
    { wch: 25 }  // Notes
  ];
  ws['!cols'] = colWidths;

  // Write file
  XLSX.writeFile(wb, filename);
};

/**
 * Export Analytics Report to Excel
 * @param {Object} analytics - Analytics data object
 * @param {string} filename - Output filename
 */
export const exportAnalyticsReport = (analytics, filename = 'Analytics_Report.xlsx') => {
  if (!analytics) {
    alert('No data to export');
    return;
  }

  const wb = XLSX.utils.book_new();

  // Sheet 1: Summary
  const summaryData = [
    { Metric: 'Total Revenue', Value: analytics.sales_summary?.total_revenue || 0 },
    { Metric: 'Total Transactions', Value: analytics.sales_summary?.total_transactions || 0 },
    { Metric: 'Completed Sales', Value: analytics.sales_summary?.completed_sales || 0 },
    { Metric: 'Completed Revenue', Value: analytics.sales_summary?.completed_revenue || 0 },
    { Metric: 'Pending Approvals', Value: analytics.sales_summary?.pending_approvals || 0 },
    { Metric: 'Pending Revenue', Value: analytics.sales_summary?.pending_revenue || 0 },
    { Metric: 'Rejected Sales', Value: analytics.sales_summary?.rejected_sales || 0 },
    { Metric: 'Rejected Revenue', Value: analytics.sales_summary?.rejected_revenue || 0 },
    { Metric: 'Average Sale Value', Value: analytics.sales_summary?.average_sale_value || 0 },
    { Metric: 'Total VAT', Value: analytics.sales_summary?.total_vat || 0 },
    { Metric: 'Total Discount', Value: analytics.sales_summary?.total_discount || 0 }
  ];

  const summaryWs = XLSX.utils.json_to_sheet(summaryData);
  summaryWs['!cols'] = [{ wch: 25 }, { wch: 15 }];
  XLSX.utils.book_append_sheet(wb, summaryWs, 'Summary');

  // Sheet 2: Team Performance
  if (analytics.user_activity && analytics.user_activity.length > 0) {
    const teamData = analytics.user_activity.map(user => ({
      'Officer': user.creator?.first_name || 'Unknown',
      'Sales Count': user.sales_count || 0,
      'Total Revenue': user.total_revenue || 0,
      'Average Sale': user.sales_count > 0 ? (user.total_revenue || 0) / user.sales_count : 0
    }));

    const teamWs = XLSX.utils.json_to_sheet(teamData);
    teamWs['!cols'] = [{ wch: 20 }, { wch: 12 }, { wch: 15 }, { wch: 15 }];
    XLSX.utils.book_append_sheet(wb, teamWs, 'Team Performance');
  }

  // Sheet 3: Product Performance
  if (analytics.product_performance && analytics.product_performance.length > 0) {
    const productData = analytics.product_performance.map(product => ({
      'Product': product.name || 'Unknown',
      'Units Sold': product.units_sold || 0,
      'Revenue': product.revenue || 0,
      'Profit': product.profit || 0
    }));

    const productWs = XLSX.utils.json_to_sheet(productData);
    productWs['!cols'] = [{ wch: 25 }, { wch: 12 }, { wch: 15 }, { wch: 15 }];
    XLSX.utils.book_append_sheet(wb, productWs, 'Product Performance');
  }

  // Write file
  XLSX.writeFile(wb, filename);
};

/**
 * Export Pending Approvals Report to Excel
 * @param {Array} pendingSales - Array of pending sales
 * @param {string} filename - Output filename
 */
export const exportPendingApprovalsReport = (pendingSales, filename = 'Pending_Approvals_Report.xlsx') => {
  if (!pendingSales || pendingSales.length === 0) {
    alert('No data to export');
    return;
  }

  // Transform pending sales data for Excel
  const data = pendingSales.map(sale => ({
    'Sale Number': sale.sale_number,
    'Officer': sale.creator?.first_name || 'Unknown',
    'Items': sale.items?.map(item => `${item.product_name} × ${item.quantity}`).join(', ') || '',
    'Subtotal': sale.subtotal || 0,
    'Discount %': sale.discount_percentage || 0,
    'Discount Amount': sale.discount_amount || 0,
    'Taxable Amount': sale.taxable_amount || 0,
    'VAT (15%)': sale.vat_amount || 0,
    'Total Amount': sale.total_amount || 0,
    'Created Date': new Date(sale.created_at).toLocaleString('en-US'),
    'Days Pending': Math.floor((new Date() - new Date(sale.created_at)) / (1000 * 60 * 60 * 24))
  }));

  // Create workbook and worksheet
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Pending Approvals');

  // Set column widths
  const colWidths = [
    { wch: 15 }, // Sale Number
    { wch: 15 }, // Officer
    { wch: 30 }, // Items
    { wch: 12 }, // Subtotal
    { wch: 12 }, // Discount %
    { wch: 15 }, // Discount Amount
    { wch: 15 }, // Taxable Amount
    { wch: 12 }, // VAT
    { wch: 15 }, // Total Amount
    { wch: 20 }, // Created Date
    { wch: 15 }  // Days Pending
  ];
  ws['!cols'] = colWidths;

  // Write file
  XLSX.writeFile(wb, filename);
};

/**
 * Export Product Management Report to Excel
 * @param {Array} products - Array of products
 * @param {string} filename - Output filename
 */
export const exportProductsReport = (products, filename = 'Products_Report.xlsx') => {
  if (!products || products.length === 0) {
    alert('No data to export');
    return;
  }

  // Transform products data for Excel
  const data = products.map(product => ({
    'Product Name': product.name || 'Unknown',
    'SKU': product.sku || 'N/A',
    'Category': product.category?.name || 'Unknown',
    'Cost Price': product.cost_price || 0,
    'Selling Price': product.selling_price || 0,
    'Stock Quantity': product.stock_quantity || 0,
    'Reorder Level': product.reorder_level || 0,
    'Status': product.stock_quantity <= product.reorder_level ? 'Low Stock' : 'In Stock',
    'Created Date': new Date(product.created_at).toLocaleString('en-US')
  }));

  // Create workbook and worksheet
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Products');

  // Set column widths
  const colWidths = [
    { wch: 25 }, // Product Name
    { wch: 12 }, // SKU
    { wch: 15 }, // Category
    { wch: 12 }, // Cost Price
    { wch: 15 }, // Selling Price
    { wch: 15 }, // Stock Quantity
    { wch: 15 }, // Reorder Level
    { wch: 12 }, // Status
    { wch: 20 }  // Created Date
  ];
  ws['!cols'] = colWidths;

  // Write file
  XLSX.writeFile(wb, filename);
};
