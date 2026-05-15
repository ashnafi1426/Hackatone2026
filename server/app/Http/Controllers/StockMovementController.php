<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\StockMovement;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
class StockMovementController extends Controller
{
    public function index(Request $request)
    {
        try {
            Log::info('Stock movements request received', [
                'type' => $request->get('type'),
                'from_date' => $request->get('from_date'),
                'to_date' => $request->get('to_date'),
                'page' => $request->get('page'),
                'per_page' => $request->get('per_page')
            ]);

            $query = StockMovement::with(['product', 'user', 'sale']);

            // Filter by product
            if ($request->has('product_id')) {
                $query->where('product_id', $request->product_id);
            }

            // Filter by type
            if ($request->has('type') && $request->type !== '') {
                Log::info('Filtering by type', ['type' => $request->type]);
                $query->where('type', $request->type);
            }

            // Date range filter
            if ($request->has('from_date') && $request->from_date !== '') {
                Log::info('Filtering from date', ['from_date' => $request->from_date]);
                $query->whereDate('created_at', '>=', $request->from_date);
            }

            if ($request->has('to_date') && $request->to_date !== '') {
                Log::info('Filtering to date', ['to_date' => $request->to_date]);
                $query->whereDate('created_at', '<=', $request->to_date);
            }

            $movements = $query->orderBy('created_at', 'desc')
                ->paginate($request->input('per_page', 15));

            Log::info('Stock movements query result', [
                'total' => $movements->total(),
                'current_page' => $movements->currentPage(),
                'last_page' => $movements->lastPage()
            ]);

            return response()->json($movements);
        } catch (\Exception $e) {
            Log::error('Error loading stock movements:', ['error' => $e->getMessage()]);
            return response()->json([
                'message' => 'Error loading stock movements',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Stock-In: Manually increase stock levels.
     */
    public function stockIn(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'product_id' => 'required|exists:products,id',
            'quantity' => 'required|integer|min:1',
            'notes' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        DB::beginTransaction();

        try {
            $product = Product::lockForUpdate()->findOrFail($request->product_id);
            $previousStock = $product->stock_quantity;
            $newStock = $previousStock + $request->quantity;

            // Update product stock
            $product->stock_quantity = $newStock;
            $product->save();

            // Record stock movement
            $movement = StockMovement::create([
                'product_id' => $product->id,
                'type' => 'stock-in', // Use hyphen to match database enum
                'quantity' => $request->quantity,
                'previous_stock' => $previousStock,
                'new_stock' => $newStock,
                'notes' => $request->notes ?? 'Manual stock addition',
                'user_id' => auth()->id(),
            ]);

            DB::commit();

            $movement->load('product', 'user');

            Log::info('Stock added successfully', [
                'product_id' => $product->id,
                'quantity' => $request->quantity,
                'previous_stock' => $previousStock,
                'new_stock' => $newStock
            ]);

            return response()->json([
                'message' => 'Stock added successfully',
                'data' => $movement
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Error adding stock - Transaction rolled back', [
                'product_id' => $request->product_id,
                'quantity' => $request->quantity,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'message' => 'Failed to add stock. Transaction rolled back.',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Stock-Out: Manually reduce stock levels.
     */
    public function stockOut(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'product_id' => 'required|exists:products,id',
            'quantity' => 'required|integer|min:1',
            'notes' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        DB::beginTransaction();

        try {
            $product = Product::lockForUpdate()->findOrFail($request->product_id);
            
            // Check if sufficient stock is available
            if ($product->stock_quantity < $request->quantity) {
                DB::rollBack();
                Log::warning('Insufficient stock for stock-out operation', [
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'available_stock' => $product->stock_quantity,
                    'requested_quantity' => $request->quantity
                ]);
                return response()->json([
                    'message' => 'Insufficient stock',
                    'product_name' => $product->name,
                    'available_stock' => $product->stock_quantity,
                    'requested_quantity' => $request->quantity
                ], 400);
            }

            $previousStock = $product->stock_quantity;
            $newStock = $previousStock - $request->quantity;

            // Update product stock
            $product->stock_quantity = $newStock;
            $product->save();

            // Record stock movement
            $movement = StockMovement::create([
                'product_id' => $product->id,
                'type' => 'stock-out', // Use hyphen to match database enum
                'quantity' => $request->quantity,
                'previous_stock' => $previousStock,
                'new_stock' => $newStock,
                'notes' => $request->notes ?? 'Manual stock reduction',
                'user_id' => auth()->id(),
            ]);

            DB::commit();

            $movement->load('product', 'user');

            Log::info('Stock reduced successfully', [
                'product_id' => $product->id,
                'quantity' => $request->quantity,
                'previous_stock' => $previousStock,
                'new_stock' => $newStock
            ]);

            return response()->json([
                'message' => 'Stock reduced successfully',
                'data' => $movement
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Error reducing stock - Transaction rolled back', [
                'product_id' => $request->product_id,
                'quantity' => $request->quantity,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'message' => 'Failed to reduce stock. Transaction rolled back.',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get stock movement history for a specific product.
     */
    public function productHistory($productId)
    {
        try {
            $product = Product::findOrFail($productId);
            
            $movements = StockMovement::where('product_id', $productId)
                ->with(['user', 'sale'])
                ->orderBy('created_at', 'desc')
                ->get();

            return response()->json([
                'data' => [
                    'product' => $product,
                    'movements' => $movements
                ]
            ]);
        } catch (\Exception $e) {
            Log::error('Error loading product history:', ['error' => $e->getMessage()]);
            return response()->json([
                'message' => 'Error loading product history',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}
