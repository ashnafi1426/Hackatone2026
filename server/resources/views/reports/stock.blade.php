<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Stock Report</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            margin: 20px;
            color: #333;
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 2px solid #378ADD;
            padding-bottom: 15px;
        }
        .header h1 {
            margin: 0;
            color: #1a2332;
            font-size: 24px;
        }
        .header p {
            margin: 5px 0;
            color: #666;
        }
        .summary {
            background-color: #f5f5f5;
            padding: 15px;
            border-radius: 5px;
            margin-bottom: 20px;
        }
        .summary-grid {
            display: grid;
            grid-template-columns: 1fr 1fr 1fr;
            gap: 15px;
        }
        .summary-item {
            background: white;
            padding: 10px;
            border-left: 4px solid #378ADD;
        }
        .summary-label {
            font-size: 12px;
            color: #666;
            text-transform: uppercase;
        }
        .summary-value {
            font-size: 18px;
            font-weight: bold;
            color: #1a2332;
            margin-top: 5px;
        }
        .alert {
            background-color: #fff3cd;
            border-left: 4px solid #ffc107;
            padding: 10px;
            margin-bottom: 15px;
            border-radius: 3px;
        }
        .alert-title {
            font-weight: bold;
            color: #856404;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
        }
        th {
            background-color: #378ADD;
            color: white;
            padding: 10px;
            text-align: left;
            font-size: 12px;
        }
        td {
            padding: 8px;
            border-bottom: 1px solid #ddd;
            font-size: 11px;
        }
        tr:nth-child(even) {
            background-color: #f9f9f9;
        }
        .low-stock {
            background-color: #fff3cd !important;
        }
        .out-of-stock {
            background-color: #f8d7da !important;
        }
        .footer {
            margin-top: 30px;
            padding-top: 15px;
            border-top: 1px solid #ddd;
            font-size: 10px;
            color: #999;
            text-align: center;
        }
    </style>
</head>
<body>
    <div class="header">
        <h1> Stock Report</h1>
        <p>Generated: {{ $generated_at }}</p>
    </div>

    <div class="summary">
        <div class="summary-grid">
            <div class="summary-item">
                <div class="summary-label">Total Products</div>
                <div class="summary-value">{{ $summary['total_products'] }}</div>
            </div>
            <div class="summary-item">
                <div class="summary-label">Active Products</div>
                <div class="summary-value">{{ $summary['active_products'] }}</div>
            </div>
            <div class="summary-item">
                <div class="summary-label">Inactive Products</div>
                <div class="summary-value">{{ $summary['inactive_products'] }}</div>
            </div>
            <div class="summary-item">
                <div class="summary-label">Total Stock Value</div>
                <div class="summary-value">Br {{ number_format($summary['total_stock_value'], 2) }}</div>
            </div>
            <div class="summary-item">
                <div class="summary-label">Low Stock Items</div>
                <div class="summary-value" style="color: #ffc107;">{{ $summary['low_stock_items'] }}</div>
            </div>
            <div class="summary-item">
                <div class="summary-label">Out of Stock</div>
                <div class="summary-value" style="color: #dc3545;">{{ $summary['out_of_stock_items'] }}</div>
            </div>
        </div>
    </div>

    @if($summary['low_stock_items'] > 0 || $summary['out_of_stock_items'] > 0)
    <div class="alert">
        <div class="alert-title"> Attention Required</div>
        <p>{{ $summary['low_stock_items'] }} items are running low on stock and {{ $summary['out_of_stock_items'] }} items are out of stock. Please review and reorder as needed.</p>
    </div>
    @endif

    <table>
        <thead>
            <tr>
                <th>Product Name</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Status</th>
                <th>Stock Qty</th>
                <th>Cost Price</th>
                <th>Stock Value</th>
            </tr>
        </thead>
        <tbody>
            @foreach($products as $product)
            <tr class="@if($product->stock_quantity == 0) out-of-stock @elseif($product->stock_quantity <= 10) low-stock @endif">
                <td>{{ $product->name }}</td>
                <td>{{ $product->sku }}</td>
                <td>{{ $product->categoryRelation?->category_name ?? 'N/A' }}</td>
                <td>{{ ucfirst($product->status) }}</td>
                <td>{{ $product->stock_quantity }}</td>
                <td>Br {{ number_format($product->cost_price, 2) }}</td>
                <td>Br {{ number_format($product->stock_quantity * $product->cost_price, 2) }}</td>
            </tr>
            @endforeach
        </tbody>
    </table>

    <div class="footer">
        <p>This is an automatically generated report. Please keep it confidential.</p>
        <p>Qelem Inventory Management System</p>
    </div>
</body>
</html>
