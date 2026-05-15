<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Product Performance Report</title>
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
        .period-info {
            background-color: #f5f5f5;
            padding: 10px;
            border-radius: 5px;
            margin-bottom: 20px;
            font-size: 12px;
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
        .top-performer {
            background-color: #d4edda !important;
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
        <h1>⭐ Product Performance Report</h1>
        <p>Generated: {{ $generated_at }}</p>
    </div>

    <div class="period-info">
        <strong>Period:</strong> {{ $start_date }} to {{ $end_date }}
    </div>

    @if($products->count() > 0)
    <table>
        <thead>
            <tr>
                <th>Product Name</th>
                <th>SKU</th>
                <th>Total Sold</th>
                <th>Transactions</th>
                <th>Total Revenue</th>
                <th>Avg Price</th>
                <th>Current Stock</th>
            </tr>
        </thead>
        <tbody>
            @foreach($products as $product)
            <tr @if($loop->index < 3) class="top-performer" @endif>
                <td>{{ $product->name }}</td>
                <td>{{ $product->sku }}</td>
                <td>{{ $product->total_sold }}</td>
                <td>{{ $product->transaction_count }}</td>
                <td>Br {{ number_format($product->total_revenue, 2) }}</td>
                <td>Br {{ number_format($product->total_revenue / $product->total_sold, 2) }}</td>
                <td>{{ $product->stock_quantity }}</td>
            </tr>
            @endforeach
        </tbody>
    </table>

    <div style="margin-top: 20px; padding: 10px; background-color: #d4edda; border-radius: 5px;">
        <p style="margin: 0; font-size: 12px; color: #155724;">
            <strong>Top Performers:</strong> The first 3 products highlighted in green are your top performers by revenue during this period.
        </p>
    </div>
    @else
    <p style="text-align: center; color: #999; margin-top: 20px;">No product performance data available for this period.</p>
    @endif

    <div class="footer">
        <p>This is an automatically generated report. Please keep it confidential.</p>
        <p>Qelem Inventory Management System</p>
    </div>
</body>
</html>
