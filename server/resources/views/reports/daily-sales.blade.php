<!DOCTYPE html>
<html>

<head>
    <meta charset="UTF-8">
    <title>Daily Sales Report</title>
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
            grid-template-columns: 1fr 1fr;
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
        <h1> Daily Sales Report</h1>
        <p>Date: {{ $summary['date'] }}</p>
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
        </div>
    </div>

    @if($sales->count() > 0)
    <table>
        <thead>
            <tr>
                <th>Sale #</th>
                <th>Time</th>
                <th>Items</th>
                <th>Subtotal</th>
                <th>Discount</th>
                <th>VAT</th>
                <th>Total</th>
                <th>Status</th>
            </tr>
        </thead>
        <tbody>
            @foreach($sales as $sale)
            <tr>
                <td>{{ $sale->sale_number }}</td>
                <td>{{ $sale->created_at->format('H:i:s') }}</td>
                <td>{{ $sale->items->count() }}</td>
                <td>Br {{ number_format($sale->subtotal, 2) }}</td>
                <td>Br {{ number_format($sale->discount_amount, 2) }}</td>
                <td>Br {{ number_format($sale->vat_amount, 2) }}</td>
                <td><strong>Br {{ number_format($sale->total_amount, 2) }}</strong></td>
                <td>{{ ucfirst($sale->status) }}</td>
            </tr>
            @endforeach
        </tbody>
    </table>
    @else
    <p style="text-align: center; color: #999; margin-top: 20px;">No sales data available for this date.</p>
    @endif

    <div class="footer">
        <p>This is an automatically generated report. Please keep it confidential.</p>
        <p>Qelem Inventory Management System</p>
    </div>
</body>

</html>