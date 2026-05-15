<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{
  
    public function index(Request $request)
    {
        try {
            // Use select to only fetch needed columns
            $query = Product::select('id', 'name', 'category_id', 'sku', 'cost_price', 'selling_price', 'stock_quantity', 'status', 'created_at')
                ->with('categoryRelation:id,category_name');

            // Search functionality
            if ($request->has('search')) {
                $search = $request->input('search');
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                      ->orWhere('sku', 'like', "%{$search}%");
                });
            }

            // Filter by category_id
            if ($request->has('category_id')) {
                $query->where('category_id', $request->input('category_id'));
            }

            // Filter by status
            if ($request->has('status')) {
                $query->where('status', $request->input('status'));
            }

            // Sort
            $sortBy = $request->input('sort_by', 'created_at');
            $sortOrder = $request->input('sort_order', 'desc');
            
            // Validate sort column to prevent SQL injection
            $allowedSortColumns = ['id', 'name', 'sku', 'cost_price', 'selling_price', 'stock_quantity', 'status', 'created_at'];
            if (!\in_array($sortBy, $allowedSortColumns)) {
                $sortBy = 'created_at';
            }
            
            $query->orderBy($sortBy, $sortOrder);

            // Paginate results - default to 1000 for better performance
            $perPage = min($request->input('per_page', 1000), 1000);
            $products = $query->paginate($perPage);

            return response()->json($products);
        } catch (\Exception $e) {
            Log::error('Error loading products:', ['error' => $e->getMessage()]);
            return response()->json([
                'message' => 'Error loading products',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Store a newly created product.
     */
    public function store(Request $request)
    {
        try {
            Log::info('Product store request:', $request->all());
            
            $validator = Validator::make($request->all(), [
                'name' => 'required|string|max:255',
                'category_id' => 'required|integer|exists:categories,id',
                'sku' => 'required|string|max:255|unique:products,sku',
                'cost_price' => 'required|numeric|min:0',
                'selling_price' => 'required|numeric|min:0',
                'stock_quantity' => 'required|integer|min:0',
                'status' => 'sometimes|in:active,inactive',
            ]);

            if ($validator->fails()) {
                Log::error('Validation failed:', $validator->errors()->toArray());
                return response()->json([
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            // Validate that selling price is greater than or equal to cost price
            $costPrice = (float) $request->input('cost_price');
            $sellingPrice = (float) $request->input('selling_price');
            
            if ($sellingPrice < $costPrice) {
                return response()->json([
                    'message' => 'Validation failed',
                    'errors' => ['selling_price' => ['Selling price must be greater than or equal to cost price']]
                ], 422);
            }
            
            $productData = $request->all();
            
            Log::info('Creating product with data:', $productData);
            
            $product = Product::create($productData);
            $product->load('categoryRelation');

            Log::info('Product created successfully:', $product->toArray());

            return response()->json([
                'message' => 'Product created successfully',
                'data' => $product
            ], 201);
        } catch (\Exception $e) {
            Log::error('Error creating product:', ['error' => $e->getMessage(), 'trace' => $e->getTraceAsString()]);
            return response()->json([
                'message' => 'Error creating product',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Display the specified product.
     */
    public function show(int $id)
    {
        try {
            $product = Product::with('categoryRelation')->findOrFail($id);
            return response()->json(['data' => $product]);
        } catch (\Exception $e) {
            Log::error('Error loading product:', ['id' => $id, 'error' => $e->getMessage()]);
            return response()->json([
                'message' => 'Product not found',
                'error' => $e->getMessage()
            ], 404);
        }
    }

    /**
     * Update the specified product.
     */
    public function update(Request $request, int $id)
    {
        try {
            $product = Product::findOrFail($id);

            $validator = Validator::make($request->all(), [
                'name' => 'sometimes|required|string|max:255',
                'category_id' => 'sometimes|required|integer|exists:categories,id',
                'sku' => [
                    'sometimes',
                    'required',
                    'string',
                    'max:255',
                    Rule::unique('products')->ignore($product->id)
                ],
                'cost_price' => 'sometimes|required|numeric|min:0',
                'selling_price' => 'sometimes|required|numeric|min:0',
                'stock_quantity' => 'sometimes|required|integer|min:0',
                'status' => 'sometimes|in:active,inactive',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            // Validate price logic
            $costPrice = $request->has('cost_price') ? (float) $request->input('cost_price') : (float) $product->cost_price;
            $sellingPrice = $request->has('selling_price') ? (float) $request->input('selling_price') : (float) $product->selling_price;
            
            if ($sellingPrice < $costPrice) {
                return response()->json([
                    'message' => 'Validation failed',
                    'errors' => ['selling_price' => ['Selling price must be greater than or equal to cost price']]
                ], 422);
            }

            // If category_id is provided, validate it exists
            if ($request->has('category_id')) {
                $category = Category::find($request->input('category_id'));
                if (!$category) {
                    return response()->json([
                        'message' => 'Validation failed',
                        'errors' => ['category_id' => ['The selected category is invalid.']]
                    ], 422);
                }
            }
            
            $productData = $request->all();
            $product->update($productData);
            $product->load('categoryRelation');

            return response()->json([
                'message' => 'Product updated successfully',
                'data' => $product
            ]);
        } catch (\Exception $e) {
            Log::error('Error updating product:', ['id' => $id, 'error' => $e->getMessage()]);
            return response()->json([
                'message' => 'Error updating product',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Remove the specified product.
     */
    public function destroy(int $id)
    {
        try {
            $product = Product::findOrFail($id);
            $product->delete();

            return response()->json([
                'message' => 'Product deleted successfully',
                'data' => $product
            ]);
        } catch (\Exception $e) {
            Log::error('Error deleting product:', ['id' => $id, 'error' => $e->getMessage()]);
            return response()->json([
                'message' => 'Error deleting product',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get all categories.
     */
    public function categories()
    {
        try {
            // Cache categories for 1 hour since they change infrequently
            $categories = \Cache::remember('active_categories', 3600, function () {
                return Category::where('status', 'active')
                    ->select('id', 'category_name')
                    ->orderBy('category_name')
                    ->get();
            });

            return response()->json(['data' => $categories]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Error loading categories',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}
