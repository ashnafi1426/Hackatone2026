<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\StockMovement;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;

class SaleController extends Controller
{
    /**
     * Display a listing of sales.
     */
    public function index(Request $request)
    {
        try {
            $startTime = microtime(true);

            // Optimize query with column selection
            $query = Sale::select([
                'id',
                'sale_number',
                'created_by',
                'approved_by',
                'status',
                'subtotal',
                'discount_percentage',
                'discount_amount',
                'taxable_amount',
                'vat_amount',
                'total_amount',
                'approval_notes',
                'created_at',
                'approved_at'
            ])
                ->with([
                    'items:id,sale_id,product_id,product_name,quantity,unit_price,subtotal',
                    'items.product:id,name,sku,selling_price',
                    'creator:id,first_name,last_name,email',
                    'approver:id,first_name,last_name,email'
                ]);

            // Filter by status
            if ($request->has('status')) {
                $query->where('status', $request->input('status'));
            }

            // Filter by date range
            if ($request->has('from_date')) {
                $query->whereDate('created_at', '>=', $request->input('from_date'));
            }

            if ($request->has('to_date')) {
                $query->whereDate('created_at', '<=', $request->input('to_date'));
            }

            // Filter by creator - if not specified, default to current user for sales officers
            if ($request->has('created_by')) {
                $query->where('created_by', $request->input('created_by'));
            } else if (auth()->user() && auth()->user()->isSalesOfficer()) {
                // Sales officers only see their own sales
                $query->where('created_by', auth()->id());
            }

            $sales = $query->orderBy('created_at', 'desc')
                ->paginate($request->input('per_page', 50));

            $endTime = microtime(true);
            $duration = ($endTime - $startTime) * 1000;

            Log::info('Sales index query completed', [
                'duration_ms' => round($duration, 2),
                'count' => $sales->count(),
                'total' => $sales->total(),
                'user_id' => auth()->id(),
                'user_role' => auth()->user()?->role
            ]);

            return response()->json($sales);
        } catch (\Exception $e) {
            Log::error('Error loading sales:', ['error' => $e->getMessage()]);
            return response()->json([
                'message' => 'Error loading sales',
                'error' => $e->getMessage()
            ], 500);
        }
    }
public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
            'discount_percentage' => 'nullable|numeric|min:0|max:100',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        // Start transaction with explicit isolation level
        DB::beginTransaction();

        $sale = null;
        $createdSaleItems = [];
        $stockMovements = [];

        try {
            Log::info('Starting sale creation transaction', [
                'user_id' => auth()->id(),
                'items_count' => count($request->input('items'))
            ]);

            // Calculate sale totals
            $subtotal = 0;
            $saleItems = [];

            // Phase 1: Validate stock and calculate subtotal with pessimistic locking
            foreach ($request->input('items') as $index => $item) {
                $product = Product::lockForUpdate()->findOrFail($item['product_id']);

                // Check stock availability
                if (!$product->hasSufficientStock($item['quantity'])) {
                    throw new \Exception(
                        "Insufficient stock for product '{$product->name}'. " .
                        "Available: {$product->stock_quantity}, Requested: {$item['quantity']}"
                    );
                }

                $itemSubtotal = $product->selling_price * $item['quantity'];
                $subtotal += $itemSubtotal;

                $saleItems[] = [
                    'product' => $product,
                    'quantity' => $item['quantity'],
                    'unit_price' => $product->selling_price,
                    'subtotal' => $itemSubtotal,
                ];

                Log::debug("Item {$index} validated", [
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'available_stock' => $product->stock_quantity,
                    'requested_quantity' => $item['quantity']
                ]);
            }

            // Phase 2: Calculate financial components
            $discountPercentage = $request->input('discount_percentage', 0);
            $discountAmount = ($subtotal * $discountPercentage) / 100;
            $taxableAmount = $subtotal - $discountAmount;
            $vatPercentage = 15; // Fixed 15% VAT
            $vatAmount = ($taxableAmount * $vatPercentage) / 100;
            $totalAmount = $taxableAmount + $vatAmount;

            // Determine status based on amount
            $status = $totalAmount > 50000 ? 'pending' : 'completed';

            Log::info('Sale calculations completed', [
                'subtotal' => $subtotal,
                'discount_percentage' => $discountPercentage,
                'total_amount' => $totalAmount,
                'status' => $status
            ]);

            // Phase 3: Create sale record
            $sale = Sale::create([
                'sale_number' => Sale::generateSaleNumber(),
                'subtotal' => $subtotal,
                'discount_percentage' => $discountPercentage,
                'discount_amount' => $discountAmount,
                'taxable_amount' => $taxableAmount,
                'vat_percentage' => $vatPercentage,
                'vat_amount' => $vatAmount,
                'total_amount' => $totalAmount,
                'status' => $status,
                'created_by' => auth()->id(),
            ]);

            if (!$sale || !$sale->id) {
                throw new \Exception('Failed to create sale record');
            }

            Log::info('Sale record created', ['sale_id' => $sale->id, 'sale_number' => $sale->sale_number]);

            // Phase 4: Create sale items and update stock
            foreach ($saleItems as $index => $item) {
                $product = $item['product'];

                // Create sale item
                $saleItem = SaleItem::create([
                    'sale_id' => $sale->id,
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'product_sku' => $product->sku,
                    'quantity' => $item['quantity'],
                    'unit_price' => $item['unit_price'],
                    'subtotal' => $item['subtotal'],
                ]);

                if (!$saleItem || !$saleItem->id) {
                    throw new \Exception("Failed to create sale item for product '{$product->name}'");
                }

                $createdSaleItems[] = $saleItem->id;

                // Only reduce stock if sale is completed (not pending approval)
                if ($status === 'completed') {
                    $previousStock = $product->stock_quantity;
                    
                    // Reduce stock
                    $product->reduceStock($item['quantity']);
                    $product->refresh();

                    // Verify stock was actually reduced
                    if ($product->stock_quantity !== ($previousStock - $item['quantity'])) {
                        throw new \Exception(
                            "Stock reduction verification failed for product '{$product->name}'. " .
                            "Expected: " . ($previousStock - $item['quantity']) . ", Got: {$product->stock_quantity}"
                        );
                    }

                    // Record stock movement
                    $stockMovement = StockMovement::create([
                        'product_id' => $product->id,
                        'type' => 'sale',
                        'quantity' => $item['quantity'],
                        'previous_stock' => $previousStock,
                        'new_stock' => $product->stock_quantity,
                        'notes' => "Sale #{$sale->sale_number}",
                        'user_id' => auth()->id(),
                        'sale_id' => $sale->id,
                    ]);

                    if (!$stockMovement || !$stockMovement->id) {
                        throw new \Exception("Failed to create stock movement for product '{$product->name}'");
                    }

                    $stockMovements[] = $stockMovement->id;

                    Log::debug("Stock reduced for item {$index}", [
                        'product_id' => $product->id,
                        'previous_stock' => $previousStock,
                        'new_stock' => $product->stock_quantity,
                        'quantity_reduced' => $item['quantity']
                    ]);
                }
            }

            // Phase 5: Commit transaction
            DB::commit();

            Log::info('Sale transaction committed successfully', [
                'sale_id' => $sale->id,
                'sale_number' => $sale->sale_number,
                'status' => $status,
                'total_amount' => $totalAmount,
                'items_created' => count($createdSaleItems),
                'stock_movements_created' => count($stockMovements)
            ]);

            // Load relationships
            $sale->load(['items.product', 'creator']);

            return response()->json([
                'message' => $status === 'pending' 
                    ? 'Sale created and pending manager approval' 
                    : 'Sale completed successfully',
                'data' => $sale,
                'requires_approval' => $status === 'pending'
            ], 201);

        } catch (\Exception $e) {
            // Rollback transaction
            DB::rollBack();

            Log::error('CRITICAL: Sale creation failed - Transaction rolled back', [
                'error_message' => $e->getMessage(),
                'error_file' => $e->getFile(),
                'error_line' => $e->getLine(),
                'sale_id' => $sale?->id,
                'sale_number' => $sale?->sale_number ?? 'N/A',
                'created_sale_items' => $createdSaleItems,
                'stock_movements' => $stockMovements,
                'user_id' => auth()->id(),
                'trace' => $e->getTraceAsString()
            ]);

            // Return appropriate error response
            $statusCode = 500;
            $message = 'Failed to process sale. All changes have been rolled back.';

            if (str_contains($e->getMessage(), 'Insufficient stock')) {
                $statusCode = 400;
                $message = $e->getMessage();
            } elseif (str_contains($e->getMessage(), 'verification failed')) {
                $statusCode = 500;
                $message = 'Stock update verification failed. Transaction rolled back.';
            }

            return response()->json([
                'message' => $message,
                'error' => $e->getMessage(),
                'rollback_confirmed' => true
            ], $statusCode);
        }
    }

    /**
     * Display the specified sale.
     */
    public function show(int $id)
    {
        try {
            $sale = Sale::with(['items.product', 'creator', 'approver', 'stockMovements'])
                ->findOrFail($id);

            return response()->json(['data' => $sale]);
        } catch (\Exception $e) {
            Log::error('Error loading sale:', ['id' => $id, 'error' => $e->getMessage()]);
            return response()->json([
                'message' => 'Sale not found',
                'error' => $e->getMessage()
            ], 404);
        }
    }

    /**
     * Approve a pending sale (Manager only).
     */
    public function approve(Request $request, int $id)
    {
        $validator = Validator::make($request->all(), [
            'approval_notes' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        // Check if user is a manager
        if (!auth()->user()->isManager() && !auth()->user()->isAdmin()) {
            return response()->json([
                'message' => 'Unauthorized. Only managers can approve sales.'
            ], 403);
        }

        DB::beginTransaction();

        $stockMovements = [];
        $updatedProducts = [];

        try {
            Log::info('Starting sale approval transaction', [
                'sale_id' => $id,
                'manager_id' => auth()->id()
            ]);

            $sale = Sale::with('items.product')->lockForUpdate()->findOrFail($id);

            if ($sale->status !== 'pending') {
                throw new \Exception("Sale is not pending approval. Current status: {$sale->status}");
            }

            Log::info('Sale locked for approval', [
                'sale_id' => $sale->id,
                'sale_number' => $sale->sale_number,
                'items_count' => $sale->items->count()
            ]);

            // Phase 1: Validate stock availability for all items with pessimistic locking
            foreach ($sale->items as $index => $item) {
                $product = Product::lockForUpdate()->find($item->product_id);
                
                if (!$product) {
                    throw new \Exception("Product not found (ID: {$item->product_id})");
                }

                if (!$product->hasSufficientStock($item->quantity)) {
                    throw new \Exception(
                        "Insufficient stock for product '{$product->name}'. " .
                        "Available: {$product->stock_quantity}, Required: {$item->quantity}"
                    );
                }

                Log::debug("Item {$index} stock validated", [
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'available_stock' => $product->stock_quantity,
                    'required_quantity' => $item->quantity
                ]);
            }

            // Phase 2: Reduce stock for each item and create stock movements
            foreach ($sale->items as $index => $item) {
                $product = $item->product;
                $previousStock = $product->stock_quantity;
                
                // Reduce stock
                $product->reduceStock($item->quantity);
                $product->refresh();

                // Verify stock was actually reduced
                $expectedStock = $previousStock - $item->quantity;
                if ($product->stock_quantity !== $expectedStock) {
                    throw new \Exception(
                        "Stock reduction verification failed for product '{$product->name}'. " .
                        "Expected: {$expectedStock}, Got: {$product->stock_quantity}"
                    );
                }

                $updatedProducts[] = [
                    'product_id' => $product->id,
                    'previous_stock' => $previousStock,
                    'new_stock' => $product->stock_quantity
                ];

                // Record stock movement
                $stockMovement = StockMovement::create([
                    'product_id' => $product->id,
                    'type' => 'sale',
                    'quantity' => $item->quantity,
                    'previous_stock' => $previousStock,
                    'new_stock' => $product->stock_quantity,
                    'notes' => "Sale #{$sale->sale_number} - Approved",
                    'user_id' => auth()->id(),
                    'sale_id' => $sale->id,
                ]);

                if (!$stockMovement || !$stockMovement->id) {
                    throw new \Exception("Failed to create stock movement for product '{$product->name}'");
                }

                $stockMovements[] = $stockMovement->id;

                Log::debug("Stock reduced for item {$index}", [
                    'product_id' => $product->id,
                    'previous_stock' => $previousStock,
                    'new_stock' => $product->stock_quantity,
                    'stock_movement_id' => $stockMovement->id
                ]);
            }

            // Phase 3: Update sale status
            $updateResult = $sale->update([
                'status' => 'approved',
                'approved_by' => auth()->id(),
                'approved_at' => now(),
                'approval_notes' => $request->input('approval_notes'),
            ]);

            if (!$updateResult) {
                throw new \Exception('Failed to update sale status');
            }

            // Phase 4: Commit transaction
            DB::commit();

            Log::info('Sale approval transaction committed successfully', [
                'sale_id' => $sale->id,
                'sale_number' => $sale->sale_number,
                'stock_movements_created' => count($stockMovements),
                'products_updated' => count($updatedProducts),
                'approved_by' => auth()->id()
            ]);

            $sale->load(['items.product', 'creator', 'approver']);

            return response()->json([
                'message' => 'Sale approved successfully',
                'data' => $sale
            ]);

        } catch (\Exception $e) {
            // Rollback transaction
            DB::rollBack();

            Log::error('CRITICAL: Sale approval failed - Transaction rolled back', [
                'sale_id' => $id,
                'error_message' => $e->getMessage(),
                'error_file' => $e->getFile(),
                'error_line' => $e->getLine(),
                'stock_movements_attempted' => $stockMovements,
                'products_updated' => $updatedProducts,
                'manager_id' => auth()->id(),
                'trace' => $e->getTraceAsString()
            ]);

            // Return appropriate error response
            $statusCode = 500;
            $message = 'Failed to approve sale. All changes have been rolled back.';

            if (str_contains($e->getMessage(), 'Insufficient stock')) {
                $statusCode = 400;
                $message = $e->getMessage();
            } elseif (str_contains($e->getMessage(), 'not pending approval')) {
                $statusCode = 400;
                $message = $e->getMessage();
            } elseif (str_contains($e->getMessage(), 'verification failed')) {
                $statusCode = 500;
                $message = 'Stock update verification failed. Transaction rolled back.';
            }

            return response()->json([
                'message' => $message,
                'error' => $e->getMessage(),
                'rollback_confirmed' => true
            ], $statusCode);
        }
    }

    /**
     * Reject a pending sale (Manager only).
     */
    public function reject(Request $request, int $id)
    {
        $validator = Validator::make($request->all(), [
            'approval_notes' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        // Check if user is a manager
        if (!auth()->user()->isManager() && !auth()->user()->isAdmin()) {
            return response()->json([
                'message' => 'Unauthorized. Only managers can reject sales.'
            ], 403);
        }

        try {
            $sale = Sale::findOrFail($id);

            if ($sale->status !== 'pending') {
                return response()->json([
                    'message' => 'Sale is not pending approval'
                ], 400);
            }

            $sale->update([
                'status' => 'rejected',
                'approved_by' => auth()->id(),
                'approved_at' => now(),
                'approval_notes' => $request->input('approval_notes'),
            ]);

            $sale->load(['items.product', 'creator', 'approver']);

            Log::info('Sale rejected successfully:', ['sale_id' => $sale->id]);

            return response()->json([
                'message' => 'Sale rejected',
                'data' => $sale
            ]);
        } catch (\Exception $e) {
            Log::error('Error rejecting sale:', ['id' => $id, 'error' => $e->getMessage()]);
            return response()->json([
                'message' => 'Error rejecting sale',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get pending sales for approval.
     */
    public function pending(Request $request)
    {
        try {
            $startTime = microtime(true);

            // Optimize query with selective column loading
            $sales = Sale::select('id', 'sale_number', 'created_by', 'total_amount', 'subtotal', 'discount_percentage', 'discount_amount', 'taxable_amount', 'vat_amount', 'status', 'created_at', 'approved_at')
                ->with([
                    'items' => function ($query) {
                        $query->select('id', 'sale_id', 'product_id', 'quantity', 'unit_price', 'subtotal')
                            ->with('product:id,name');
                    },
                    'creator:id,first_name,email'
                ])
                ->where('status', 'pending')
                ->orderBy('created_at', 'desc')
                ->paginate($request->input('per_page', 15));

            $endTime = microtime(true);
            $duration = ($endTime - $startTime) * 1000;
            Log::info('Pending sales query completed', ['duration_ms' => round($duration, 2)]);

            return response()->json($sales);
        } catch (\Exception $e) {
            Log::error('Error loading pending sales:', ['error' => $e->getMessage()]);
            return response()->json([
                'message' => 'Error loading pending sales',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Cancel a sale and rollback all stock changes (Critical operation).
     * This method can be used to cancel completed sales and restore stock.
     */
    public function cancel(Request $request, int $id)
    {
        $validator = Validator::make($request->all(), [
            'cancellation_reason' => 'required|string|min:10',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        // Only managers and admins can cancel sales
        if (!auth()->user()->isManager() && !auth()->user()->isAdmin()) {
            return response()->json([
                'message' => 'Unauthorized. Only managers can cancel sales.'
            ], 403);
        }

        DB::beginTransaction();

        $restoredProducts = [];
        $reversalMovements = [];

        try {
            Log::info('Starting sale cancellation transaction', [
                'sale_id' => $id,
                'cancelled_by' => auth()->id(),
                'reason' => $request->input('cancellation_reason')
            ]);

            $sale = Sale::with(['items.product', 'stockMovements'])->lockForUpdate()->findOrFail($id);

            // Can only cancel completed or approved sales
            if (!in_array($sale->status, ['completed', 'approved'])) {
                throw new \Exception(
                    "Cannot cancel sale with status '{$sale->status}'. " .
                    "Only 'completed' or 'approved' sales can be cancelled."
                );
            }

            Log::info('Sale locked for cancellation', [
                'sale_id' => $sale->id,
                'sale_number' => $sale->sale_number,
                'current_status' => $sale->status,
                'items_count' => $sale->items->count()
            ]);

            // Phase 1: Restore stock for each item
            foreach ($sale->items as $index => $item) {
                $product = Product::lockForUpdate()->find($item->product_id);
                
                if (!$product) {
                    Log::warning("Product not found during cancellation, skipping stock restoration", [
                        'product_id' => $item->product_id,
                        'sale_id' => $sale->id
                    ]);
                    continue;
                }

                $previousStock = $product->stock_quantity;
                
                // Restore stock
                $product->increaseStock($item->quantity);
                $product->refresh();

                // Verify stock was actually increased
                $expectedStock = $previousStock + $item->quantity;
                if ($product->stock_quantity !== $expectedStock) {
                    throw new \Exception(
                        "Stock restoration verification failed for product '{$product->name}'. " .
                        "Expected: {$expectedStock}, Got: {$product->stock_quantity}"
                    );
                }

                $restoredProducts[] = [
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'previous_stock' => $previousStock,
                    'restored_stock' => $product->stock_quantity,
                    'quantity_restored' => $item->quantity
                ];

                // Create reversal stock movement
                $reversalMovement = StockMovement::create([
                    'product_id' => $product->id,
                    'type' => 'adjustment',
                    'quantity' => $item->quantity,
                    'previous_stock' => $previousStock,
                    'new_stock' => $product->stock_quantity,
                    'notes' => "Sale #{$sale->sale_number} - CANCELLED: {$request->input('cancellation_reason')}",
                    'user_id' => auth()->id(),
                    'sale_id' => $sale->id,
                ]);

                if (!$reversalMovement || !$reversalMovement->id) {
                    throw new \Exception("Failed to create reversal stock movement for product '{$product->name}'");
                }

                $reversalMovements[] = $reversalMovement->id;

                Log::debug("Stock restored for item {$index}", [
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'previous_stock' => $previousStock,
                    'restored_stock' => $product->stock_quantity,
                    'reversal_movement_id' => $reversalMovement->id
                ]);
            }

            // Phase 2: Update sale status to cancelled
            $updateResult = $sale->update([
                'status' => 'cancelled',
                'approval_notes' => ($sale->approval_notes ? $sale->approval_notes . "\n\n" : '') . 
                                   "CANCELLED by " . auth()->user()->first_name . " " . auth()->user()->last_name . 
                                   " on " . now()->format('Y-m-d H:i:s') . 
                                   "\nReason: " . $request->input('cancellation_reason'),
            ]);

            if (!$updateResult) {
                throw new \Exception('Failed to update sale status to cancelled');
            }

            // Phase 3: Commit transaction
            DB::commit();

            Log::info('Sale cancellation transaction committed successfully', [
                'sale_id' => $sale->id,
                'sale_number' => $sale->sale_number,
                'products_restored' => count($restoredProducts),
                'reversal_movements_created' => count($reversalMovements),
                'cancelled_by' => auth()->id()
            ]);

            $sale->load(['items.product', 'creator', 'approver', 'stockMovements']);

            return response()->json([
                'message' => 'Sale cancelled successfully. Stock has been restored.',
                'data' => $sale,
                'restored_products' => $restoredProducts
            ]);

        } catch (\Exception $e) {
            // Rollback transaction
            DB::rollBack();

            Log::error('CRITICAL: Sale cancellation failed - Transaction rolled back', [
                'sale_id' => $id,
                'error_message' => $e->getMessage(),
                'error_file' => $e->getFile(),
                'error_line' => $e->getLine(),
                'restored_products' => $restoredProducts,
                'reversal_movements' => $reversalMovements,
                'cancelled_by' => auth()->id(),
                'trace' => $e->getTraceAsString()
            ]);

            // Return appropriate error response
            $statusCode = 500;
            $message = 'Failed to cancel sale. All changes have been rolled back.';

            if (str_contains($e->getMessage(), 'Cannot cancel sale')) {
                $statusCode = 400;
                $message = $e->getMessage();
            } elseif (str_contains($e->getMessage(), 'verification failed')) {
                $statusCode = 500;
                $message = 'Stock restoration verification failed. Transaction rolled back.';
            }

            return response()->json([
                'message' => $message,
                'error' => $e->getMessage(),
                'rollback_confirmed' => true
            ], $statusCode);
        }
    }
}
