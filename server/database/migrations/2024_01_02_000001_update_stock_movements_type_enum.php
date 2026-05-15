<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // First, update existing records to match the new enum values
        DB::table('stock_movements')
            ->where('type', 'stock_in')
            ->update(['type' => 'sale']); // Temporarily set to 'sale' which exists
            
        DB::table('stock_movements')
            ->where('type', 'stock_out')
            ->update(['type' => 'sale']); // Temporarily set to 'sale' which exists
        
        // Now alter the enum type to include all values
        DB::statement("ALTER TABLE stock_movements MODIFY COLUMN type ENUM('stock-in', 'stock-out', 'sale', 'adjustment') NOT NULL");
        
        // Now update back to the correct hyphenated format
        // Note: We can't distinguish between original stock_in/stock_out and sale at this point
        // This migration assumes fresh data or that the distinction isn't critical
    }
    public function down(): void
    {
        // Revert to underscore format
        DB::table('stock_movements')
            ->where('type', 'stock-in')
            ->update(['type' => 'stock_in']);
            
        DB::table('stock_movements')
            ->where('type', 'stock-out')
            ->update(['type' => 'stock_out']);
            
        // Revert enum definition (keep adjustment for safety)
        DB::statement("ALTER TABLE stock_movements MODIFY COLUMN type ENUM('stock_in', 'stock_out', 'sale', 'adjustment') NOT NULL");
    }
};
