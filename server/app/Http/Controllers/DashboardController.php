<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Sale;
use App\Models\Category;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    /**
     * Get comprehensive dashboard statistics.
     */
    public function index(Request $request)
    {
        $period = $request->get('period', 'today');

        $startDate = match($period) {
            'today' => now()->startOfDay(),
            'week' => now()->startOfWeek(),
            'month' => now()->startOfMonth(),
            'year' => now()->startOfYear(),
            default => now()->startOfDay(),
        };

        // Sales Statistics - Use aggregates instead of loading all records
        $salesStats = Sale::where('created_at', '>=', $startDate)
            ->whereIn('status', ['completed', 'approved'])
            ->select(
                DB::raw('COUNT(*) as total_sales'),
                DB::raw('SUM(total_amount) as total_revenue'),
                DB::raw('SUM(vat_amount) as total_vat'),
                DB::raw('SUM(discount_amount) as total_discount')
            )
            ->first();

        $totalSales = $salesStats->total_sales ?? 0;
        $totalRevenue = $salesStats->total_revenue ?? 0;
        $totalVAT = $salesStats->total_vat ?? 0;
        $totalDiscount = $salesStats->total_discount ?? 0;

        // Pending Approvals
        $pendingApprovals = Sale::where('status', 'pending')->count();

        // Product Statistics
        $productStats = Product::select(
                DB::raw('COUNT(*) as total'),
                DB::raw('SUM(CASE WHEN status = "active" THEN 1 ELSE 0 END) as active'),
                DB::raw('SUM(CASE WHEN status = "inactive" THEN 1 ELSE 0 END) as inactive'),
                DB::raw('SUM(CASE WHEN stock_quantity <= 10 AND stock_quantity > 0 THEN 1 ELSE 0 END) as low_stock'),
                DB::raw('SUM(CASE WHEN stock_quantity = 0 THEN 1 ELSE 0 END) as out_of_stock'),
                DB::raw('SUM(cost_price * stock_quantity) as total_stock_value')
            )
            ->first();

        $totalProducts = $productStats->total ?? 0;
        $activeProducts = $productStats->active ?? 0;
        $inactiveProducts = $productStats->inactive ?? 0;
        
        // Low Stock (≤ 10 items)
        $lowStockThreshold = $request->get('low_stock_threshold', 10);
        $lowStockProducts = Product::where('stock_quantity', '<=', $lowStockThreshold)
            ->where('stock_quantity', '>', 0)
            ->select('id', 'name', 'sku', 'stock_quantity')
            ->limit(5)
            ->get();
        
        // Out of Stock
        $outOfStockProducts = Product::where('stock_quantity', 0)
            ->select('id', 'name', 'sku')
            ->limit(5)
            ->get();

        // Total Stock Value
        $totalStockValue = $productStats->total_stock_value ?? 0;

        // Top Selling Products
        $topProducts = DB::table('sale_items')
            ->join('products', 'sale_items.product_id', '=', 'products.id')
            ->join('sales', 'sale_items.sale_id', '=', 'sales.id')
            ->where('sales.created_at', '>=', $startDate)
            ->whereIn('sales.status', ['completed', 'approved'])
            ->select(
                'products.id',
                'products.name',
                'products.sku',
                'products.selling_price',
                'products.stock_quantity',
                DB::raw('SUM(sale_items.quantity) as total_sold'),
                DB::raw('SUM(sale_items.subtotal) as total_revenue'),
                DB::raw('COUNT(DISTINCT sales.id) as transaction_count')
            )
            ->groupBy('products.id', 'products.name', 'products.sku', 'products.selling_price', 'products.stock_quantity')
            ->orderByDesc('total_sold')
            ->limit(10)
            ->get();

        // Recent Sales
        $recentSales = Sale::with(['items.product', 'creator'])
            ->orderBy('created_at', 'desc')
            ->limit(10)
            ->get();

        // Sales by Category
        $salesByCategory = DB::table('sale_items')
            ->join('products', 'sale_items.product_id', '=', 'products.id')
            ->join('sales', 'sale_items.sale_id', '=', 'sales.id')
            ->join('categories', 'products.category_id', '=', 'categories.id')
            ->where('sales.created_at', '>=', $startDate)
            ->whereIn('sales.status', ['completed', 'approved'])
            ->select(
                'categories.category_name as category',
                DB::raw('SUM(sale_items.quantity) as total_quantity'),
                DB::raw('SUM(sale_items.subtotal) as total_revenue'),
                DB::raw('COUNT(DISTINCT sales.id) as transaction_count')
            )
            ->groupBy('categories.id', 'categories.category_name')
            ->orderByDesc('total_revenue')
            ->get();

        // Monthly Sales Trend (Last 6 months)
        $monthlySalesTrend = Sale::where('created_at', '>=', now()->subMonths(6))
            ->whereIn('status', ['completed', 'approved'])
            ->select(
                DB::raw('DATE_FORMAT(created_at, "%Y-%m") as month'),
                DB::raw('COUNT(*) as transaction_count'),
                DB::raw('SUM(total_amount) as revenue'),
                DB::raw('SUM(vat_amount) as vat'),
                DB::raw('SUM(discount_amount) as discount')
            )
            ->groupBy('month')
            ->orderBy('month')
            ->get();

        // Category Statistics
        $categoryStats = Category::withCount('products')
            ->where('status', 'active')
            ->get();

        // User Activity (Sales by User)
        $userActivity = Sale::where('created_at', '>=', $startDate)
            ->whereIn('status', ['completed', 'approved'])
            ->select(
                'created_by',
                DB::raw('COUNT(*) as sales_count'),
                DB::raw('SUM(total_amount) as total_revenue')
            )
            ->groupBy('created_by')
            ->orderByDesc('sales_count')
            ->get();

        return response()->json([
            'period' => $period,
            'start_date' => $startDate->toDateString(),
            
            // Sales Summary
            'sales_summary' => [
                'total_transactions' => $totalSales,
                'total_revenue' => round($totalRevenue, 2),
                'total_vat' => round($totalVAT, 2),
                'total_discount' => round($totalDiscount, 2),
                'pending_approvals' => $pendingApprovals,
                'average_sale_value' => $totalSales > 0 ? round($totalRevenue / $totalSales, 2) : 0,
            ],
            
            // Product Summary
            'product_summary' => [
                'total_products' => $totalProducts,
                'active_products' => $activeProducts,
                'inactive_products' => $inactiveProducts,
                'low_stock_count' => $lowStockProducts->count(),
                'out_of_stock_count' => $outOfStockProducts->count(),
                'total_stock_value' => round($totalStockValue, 2),
            ],
            
            // Alerts
            'alerts' => [
                'low_stock_products' => $lowStockProducts,
                'out_of_stock_products' => $outOfStockProducts,
                'pending_approvals_count' => $pendingApprovals,
            ],
            
            // Analytics
            'top_products' => $topProducts,
            'recent_sales' => $recentSales,
            'sales_by_category' => $salesByCategory,
            'monthly_trend' => $monthlySalesTrend,
            'category_stats' => $categoryStats,
            'user_activity' => $userActivity,
        ]);
    }

    /**
     * Get widget data for specific widget.
     */
    public function widget(Request $request, $widgetName)
    {
        switch ($widgetName) {
            case 'total-products':
                return response()->json([
                    'value' => Product::count(),
                    'label' => 'Total Products'
                ]);
            
            case 'total-sales':
                $today = Sale::whereDate('created_at', today())
                    ->whereIn('status', ['completed', 'approved'])
                    ->count();
                return response()->json([
                    'value' => $today,
                    'label' => 'Today\'s Sales'
                ]);
            
            case 'revenue':
                $revenue = Sale::whereDate('created_at', today())
                    ->whereIn('status', ['completed', 'approved'])
                    ->sum('total_amount');
                return response()->json([
                    'value' => round($revenue, 2),
                    'label' => 'Today\'s Revenue'
                ]);
            
            case 'low-stock':
                $count = Product::where('stock_quantity', '<=', 10)
                    ->where('stock_quantity', '>', 0)
                    ->count();
                return response()->json([
                    'value' => $count,
                    'label' => 'Low Stock Items'
                ]);
            
            case 'pending-approvals':
                $count = Sale::where('status', 'pending')->count();
                return response()->json([
                    'value' => $count,
                    'label' => 'Pending Approvals'
                ]);
            
            default:
                return response()->json([
                    'message' => 'Widget not found'
                ], 404);
        }
    }
}
