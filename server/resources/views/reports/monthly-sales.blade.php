<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Monthly Sales Report</title>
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
        .section-title {
            font-size: 14px;
            font-weight: bold;
            color: #1a2332;
            margin-top: 25px;
            margin-bottom: 10px;
            border-bottom: 1px solid #378ADD;
            padding-bottom: 5px;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 10px;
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
        <h1>📈 Monthly Sales Report</h1>
        <p>Period: {{ $summary['month_name'] }} {{ $summary['year'] }}</p>
        <p>Generated: {{ $generated_at }}</p>
    </div>

    <div class="summary">
        <div class="summary-grid">
            <div class="summary-item">
                <div class="summary-label">Total Transactions</div>
                <div class="summary-value">{{ $summary['total_transactions'] }}</div>
            </div>
            <div class="summary-item">
                <div class="summary-label">Total Revenue</div>
                <div class="summary-value">Br {{ number_format($summary['total_revenue'], 2) }}</div>
            </div>
            <div class="summary-item">
                <div class="summary-label">Subtotal</div>
                <div class="summary-value">Br {{ number_format($summary['subtotal'], 2) }}</div>
            </div>
            <div class="summary-item">
                <div class="summary-label">Total VAT (15%)</div>
                <div class="summary-value">Br {{ number_format($summary['total_vat'], 2) }}</div>
            </div>
            <div class="summary-item">
                <div class="summary-label">Total Discount</div>
                <div class="summary-value">Br {{ number_format($summary['total_discount'], 2) }}</div>
            </div>
            <div class="summary-item">
                <div class="summary-label">Average Sale Value</div>
                <div class="summary-value">Br {{ number_format($summary['total_transactions'] > 0 ? $summary['total_revenue'] / $summary['total_transactions'] : 0, 2) }}</div>
            </div>
        </div>
    </div>

    <div class="section-title">Daily Breakdown</div>
    @if($daily_breakdown->count() > 0)
    <table>
        <thead>
            <tr>
                <th>Date</th>
                <th>Transactions</th>
                <th>Revenue</th>
            </tr>
        </thead>
        <tbody>
            @foreach($daily_breakdown as $day)
            <tr>
                <td>{{ $day['date'] }}</td>
                <td>{{ $day['transactions'] }}</td>
                <td>Br {{ number_format($day['revenue'], 2) }}</td>
            </tr>
            @endforeach
        </tbody>
    </table>
    @else
    <p style="color: #999;">No sales data available for this period.</p>
    @endif

    <div class="footer">
        <p>This is an automatically generated report. Please keep it confidential.</p>
        <p>Qelem Inventory Management System</p>
    </div>
</body>
</html>
