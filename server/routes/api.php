<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\StockMovementController;
use App\Http\Controllers\SaleController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\DashboardController;

// Public authentication routes
Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login']);
    // Route::post('/signup', [AuthController::class, 'signup']); // Disabled - Registration not allowed
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
    Route::post('/reset-password', [AuthController::class, 'resetPassword']);
});

// Protected routes (require authentication)
Route::middleware('auth:sanctum')->group(function () {
    Route::prefix('auth')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me', [AuthController::class, 'getCurrentUser']);
    });

    // Dashboard Routes (All authenticated users)
    Route::prefix('dashboard')->group(function () {
        Route::get('/', [DashboardController::class, 'index']);
        Route::get('/widget/{widgetName}', [DashboardController::class, 'widget']);
    });

    // Category Management Routes (All authenticated users can view)
    Route::prefix('categories')->group(function () {
        Route::get('/', [CategoryController::class, 'index']);
        Route::get('/{id}', [CategoryController::class, 'show']);
        
        // Only Sales Officers, Managers, and Admins can modify categories
        Route::middleware('role:sales_officer,manager,admin')->group(function () {
            Route::post('/', [CategoryController::class, 'store']);
            Route::put('/{id}', [CategoryController::class, 'update']);
            Route::delete('/{id}', [CategoryController::class, 'destroy']);
        });
    });

    // Product Management Routes (All authenticated users)
    Route::prefix('products')->group(function () {
        Route::get('/categories', [ProductController::class, 'categories']);
        Route::get('/', [ProductController::class, 'index']);
        Route::get('/{id}', [ProductController::class, 'show']);
        
        // Only Sales Officers, Managers, and Admins can modify products
        Route::middleware('role:sales_officer,manager,admin')->group(function () {
            Route::post('/', [ProductController::class, 'store']);
            Route::put('/{id}', [ProductController::class, 'update']);
            Route::delete('/{id}', [ProductController::class, 'destroy']);
        });
    });

    // Stock Movement Routes (Sales Officers, Managers, and Admins only)
    Route::prefix('stock')->middleware('role:sales_officer,manager,admin')->group(function () {
        Route::get('/movements', [StockMovementController::class, 'index']);
        Route::post('/stock-in', [StockMovementController::class, 'stockIn']);
        Route::post('/stock-out', [StockMovementController::class, 'stockOut']);
        Route::get('/product/{productId}/history', [StockMovementController::class, 'productHistory']);
    });

    // Sales Routes
    Route::prefix('sales')->group(function () {
        // All authenticated users can view sales
        Route::get('/', [SaleController::class, 'index']);
        
        // Only Managers and Admins can approve/reject/cancel sales
        // IMPORTANT: These routes must come BEFORE the /{id} catch-all route
        Route::middleware('manager')->group(function () {
            Route::get('/pending', [SaleController::class, 'pending']);
            Route::post('/{id}/approve', [SaleController::class, 'approve']);
            Route::post('/{id}/reject', [SaleController::class, 'reject']);
            Route::post('/{id}/cancel', [SaleController::class, 'cancel']);
        });
        
        // Catch-all routes (must come AFTER specific routes)
        Route::get('/{id}', [SaleController::class, 'show']);
        
        // Sales Officers, Managers, and Admins can create sales
        Route::middleware('role:sales_officer,manager,admin')->group(function () {
            Route::post('/', [SaleController::class, 'store']);
        });
    });

    // Report Routes (All authenticated users can view reports)
    Route::prefix('reports')->group(function () {
        Route::get('/dashboard', [ReportController::class, 'dashboard']);
        // Daily Sales
        Route::get('/daily-sales/pdf', [ReportController::class, 'dailySalesPdf']);
        Route::get('/daily-sales/excel', [ReportController::class, 'dailySalesExcel']);
        Route::get('/daily-sales', [ReportController::class, 'dailySales']);
        // Monthly Sales
        Route::get('/monthly-sales/pdf', [ReportController::class, 'monthlySalesPdf']);
        Route::get('/monthly-sales/excel', [ReportController::class, 'monthlySalesExcel']);
        Route::get('/monthly-sales', [ReportController::class, 'monthlySales']);
        // Stock Report
        Route::get('/stock/pdf', [ReportController::class, 'stockReportPdf']);
        Route::get('/stock/excel', [ReportController::class, 'stockReportExcel']);
        Route::get('/stock', [ReportController::class, 'stockReport']);
        // Product Performance
        Route::get('/product-performance/pdf', [ReportController::class, 'productPerformancePdf']);
        Route::get('/product-performance/excel', [ReportController::class, 'productPerformanceExcel']);
        Route::get('/product-performance', [ReportController::class, 'productPerformance']);
    });
});
