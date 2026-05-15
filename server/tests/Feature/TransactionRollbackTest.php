<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\Sale;
use App\Models\User;
use App\Models\Category;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class TransactionRollbackTest extends TestCase
{
    use RefreshDatabase;

    protected $user;
    protected $product;

    protected function setUp(): void
    {
        parent::setUp();

        // Create test user
        $this->user = User::factory()->create([
            'role' => 'sales_officer'
        ]);

        // Create test category
        $category = Category::create([
            'category_name' => 'Test Category',
            'description' => 'Test category description'
        ]);

        // Create test product
        $this->product = Product::create([
            'name' => 'Test Product',
            'sku' => 'TEST-001',
            'category_id' => $category->id,
            'cost_price' => 100,
            'selling_price' => 150,
            'stock_quantity' => 10,
            'status' => 'active',
        ]);
    }

    /**
     * Test that insufficient stock triggers rollback
     */
    public function test_insufficient_stock_triggers_rollback()
    {
        $initialStock = $this->product->stock_quantity;
        $initialSaleCount = Sale::count();

        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/sales', [
                'items' => [
                    [
                        'product_id' => $this->product->id,
                        'quantity' => 100 // More than available
                    ]
                ]
            ]);

        $response->assertStatus(400);
        $response->assertJson([
            'message' => 'Insufficient stock'
        ]);

        // Verify no stock was deducted
        $this->product->refresh();
        $this->assertEquals($initialStock, $this->product->stock_quantity);

        // Verify no sale was created
        $this->assertEquals($initialSaleCount, Sale::count());
    }

    /**
     * Test that database errors trigger complete rollback
     */
    public function test_database_error_triggers_complete_rollback()
    {
        $initialStock = $this->product->stock_quantity;

        // Force a database error by using invalid data
        DB::shouldReceive('commit')->andThrow(new \Exception('Database error'));

        try {
            $response = $this->actingAs($this->user, 'sanctum')
                ->postJson('/api/sales', [
                    'items' => [
                        [
                            'product_id' => $this->product->id,
                            'quantity' => 5
                        ]
                    ]
                ]);
        } catch (\Exception $e) {
            // Expected exception
        }

        // Verify stock was not modified
        $this->product->refresh();
        $this->assertEquals($initialStock, $this->product->stock_quantity);
    }

    /**
     * Test concurrent sale attempts with same product
     */
    public function test_concurrent_sales_prevent_overselling()
    {
        $this->product->update(['stock_quantity' => 10]);

        // Simulate two concurrent requests for 8 units each
        $response1 = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/sales', [
                'items' => [
                    ['product_id' => $this->product->id, 'quantity' => 8]
                ]
            ]);

        $response2 = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/sales', [
                'items' => [
                    ['product_id' => $this->product->id, 'quantity' => 8]
                ]
            ]);

        // One should succeed, one should fail
        $this->assertTrue(
            ($response1->status() === 201 && $response2->status() === 400) ||
            ($response1->status() === 400 && $response2->status() === 201)
        );

        // Verify final stock is correct (should be 2, not negative)
        $this->product->refresh();
        $this->assertGreaterThanOrEqual(0, $this->product->stock_quantity);
    }

    /**
     * Test stock-out operation rollback on insufficient stock
     */
    public function test_stock_out_rollback_on_insufficient_stock()
    {
        $this->product->update(['stock_quantity' => 5]);
        $initialStock = $this->product->stock_quantity;

        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/stock/stock-out', [
                'product_id' => $this->product->id,
                'quantity' => 10, // More than available
                'notes' => 'Test stock out'
            ]);

        $response->assertStatus(400);
        $response->assertJson([
            'message' => 'Insufficient stock'
        ]);

        // Verify stock unchanged
        $this->product->refresh();
        $this->assertEquals($initialStock, $this->product->stock_quantity);
    }

    /**
     * Test sale approval rollback when stock becomes insufficient
     */
    public function test_sale_approval_rollback_when_stock_insufficient()
    {
        // Create a manager user
        $manager = User::factory()->create(['role' => 'manager']);

        // Create a pending sale (over 50000)
        $sale = Sale::create([
            'sale_number' => 'SALE-TEST-001',
            'subtotal' => 60000,
            'discount_percentage' => 0,
            'discount_amount' => 0,
            'taxable_amount' => 60000,
            'vat_percentage' => 15,
            'vat_amount' => 9000,
            'total_amount' => 69000,
            'status' => 'pending',
            'created_by' => $this->user->id,
        ]);

        $sale->items()->create([
            'product_id' => $this->product->id,
            'product_name' => $this->product->name,
            'product_sku' => $this->product->sku,
            'quantity' => 8,
            'unit_price' => 150,
            'subtotal' => 1200,
        ]);

        // Reduce stock to insufficient level
        $this->product->update(['stock_quantity' => 5]);

        // Attempt approval
        $response = $this->actingAs($manager, 'sanctum')
            ->postJson("/api/sales/{$sale->id}/approve", [
                'approval_notes' => 'Approved'
            ]);

        $response->assertStatus(400);
        $response->assertJson([
            'message' => 'Insufficient stock for approval'
        ]);

        // Verify sale status unchanged
        $sale->refresh();
        $this->assertEquals('pending', $sale->status);

        // Verify stock unchanged
        $this->product->refresh();
        $this->assertEquals(5, $this->product->stock_quantity);
    }

    /**
     * Test successful transaction commits all changes
     */
    public function test_successful_sale_commits_all_changes()
    {
        $initialStock = $this->product->stock_quantity;

        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/sales', [
                'items' => [
                    [
                        'product_id' => $this->product->id,
                        'quantity' => 5
                    ]
                ]
            ]);

        $response->assertStatus(201);

        // Verify stock was deducted
        $this->product->refresh();
        $this->assertEquals($initialStock - 5, $this->product->stock_quantity);

        // Verify sale was created
        $this->assertDatabaseHas('sales', [
            'created_by' => $this->user->id,
            'status' => 'completed'
        ]);

        // Verify stock movement was recorded
        $this->assertDatabaseHas('stock_movements', [
            'product_id' => $this->product->id,
            'type' => 'sale',
            'quantity' => 5
        ]);
    }

    /**
     * Test sale cancellation restores stock correctly
     */
    public function test_sale_cancellation_restores_stock()
    {
        $manager = User::factory()->create(['role' => 'manager']);
        $initialStock = $this->product->stock_quantity;

        // Create a completed sale
        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/sales', [
                'items' => [
                    [
                        'product_id' => $this->product->id,
                        'quantity' => 5
                    ]
                ]
            ]);

        $response->assertStatus(201);
        $sale = Sale::latest()->first();

        // Verify stock was reduced
        $this->product->refresh();
        $this->assertEquals($initialStock - 5, $this->product->stock_quantity);

        // Cancel the sale
        $response = $this->actingAs($manager, 'sanctum')
            ->postJson("/api/sales/{$sale->id}/cancel", [
                'cancellation_reason' => 'Customer requested cancellation due to change of mind'
            ]);

        $response->assertStatus(200);
        $response->assertJson([
            'message' => 'Sale cancelled successfully. Stock has been restored.'
        ]);

        // Verify stock was restored
        $this->product->refresh();
        $this->assertEquals($initialStock, $this->product->stock_quantity);

        // Verify sale status is cancelled
        $sale->refresh();
        $this->assertEquals('cancelled', $sale->status);

        // Verify reversal stock movement was created
        $this->assertDatabaseHas('stock_movements', [
            'product_id' => $this->product->id,
            'type' => 'adjustment',
            'quantity' => 5,
            'sale_id' => $sale->id
        ]);
    }

    /**
     * Test cancellation rollback on failure
     */
    public function test_cancellation_rollback_on_failure()
    {
        $manager = User::factory()->create(['role' => 'manager']);
        $initialStock = $this->product->stock_quantity;

        // Create a completed sale
        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/sales', [
                'items' => [
                    [
                        'product_id' => $this->product->id,
                        'quantity' => 5
                    ]
                ]
            ]);

        $sale = Sale::latest()->first();
        $stockAfterSale = $this->product->fresh()->stock_quantity;

        // Attempt to cancel with invalid reason (too short)
        $response = $this->actingAs($manager, 'sanctum')
            ->postJson("/api/sales/{$sale->id}/cancel", [
                'cancellation_reason' => 'Short' // Less than 10 characters
            ]);

        $response->assertStatus(422);

        // Verify stock was NOT changed
        $this->product->refresh();
        $this->assertEquals($stockAfterSale, $this->product->stock_quantity);

        // Verify sale status is still completed
        $sale->refresh();
        $this->assertEquals('completed', $sale->status);
    }

    /**
     * Test cannot cancel pending or rejected sales
     */
    public function test_cannot_cancel_pending_or_rejected_sales()
    {
        $manager = User::factory()->create(['role' => 'manager']);

        // Create a pending sale (over 50000)
        $sale = Sale::create([
            'sale_number' => 'SALE-TEST-002',
            'subtotal' => 60000,
            'discount_percentage' => 0,
            'discount_amount' => 0,
            'taxable_amount' => 60000,
            'vat_percentage' => 15,
            'vat_amount' => 9000,
            'total_amount' => 69000,
            'status' => 'pending',
            'created_by' => $this->user->id,
        ]);

        // Attempt to cancel pending sale
        $response = $this->actingAs($manager, 'sanctum')
            ->postJson("/api/sales/{$sale->id}/cancel", [
                'cancellation_reason' => 'Testing cancellation of pending sale'
            ]);

        $response->assertStatus(400);
        $response->assertJson([
            'rollback_confirmed' => true
        ]);

        // Verify sale status unchanged
        $sale->refresh();
        $this->assertEquals('pending', $sale->status);
    }
}
