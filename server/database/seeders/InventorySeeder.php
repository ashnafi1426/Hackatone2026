<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\User;
use App\Models\Category;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class InventorySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Create test users
        $salesOfficer = User::firstOrCreate(
            ['email' => 'sales@qelemmeda.com'],
            [
                'first_name' => 'Sales',
                'last_name' => 'Officer',
                'password' => Hash::make('password123'),
                'role' => 'sales_officer',
            ]
        );

        $manager = User::firstOrCreate(
            ['email' => 'manager@qelemmeda.com'],
            [
                'first_name' => 'Manager',
                'last_name' => 'Admin',
                'password' => Hash::make('password123'),
                'role' => 'manager',
            ]
        );

        // Create categories
        $electronics = Category::firstOrCreate(
            ['category_name' => 'Electronics'],
            ['description' => 'Electronic devices and gadgets', 'status' => 'active']
        );

        $furniture = Category::firstOrCreate(
            ['category_name' => 'Furniture'],
            ['description' => 'Office and home furniture', 'status' => 'active']
        );

        $accessories = Category::firstOrCreate(
            ['category_name' => 'Accessories'],
            ['description' => 'Computer and office accessories', 'status' => 'active']
        );

        $storage = Category::firstOrCreate(
            ['category_name' => 'Storage'],
            ['description' => 'Data storage devices', 'status' => 'active']
        );

        // Create sample products
        $products = [
            [
                'name' => 'Laptop Dell XPS 15',
                'category_id' => $electronics->id,
                'sku' => 'DELL-XPS-15-001',
                'cost_price' => 45000,
                'selling_price' => 55000,
                'stock_quantity' => 25,
                'status' => 'active',
            ],
            [
                'name' => 'iPhone 14 Pro',
                'category_id' => $electronics->id,
                'sku' => 'APPLE-IP14P-001',
                'cost_price' => 60000,
                'selling_price' => 75000,
                'stock_quantity' => 15,
                'status' => 'active',
            ],
            [
                'name' => 'Samsung Galaxy S23',
                'category_id' => $electronics->id,
                'sku' => 'SAMS-S23-001',
                'cost_price' => 40000,
                'selling_price' => 52000,
                'stock_quantity' => 30,
                'status' => 'active',
            ],
            [
                'name' => 'Office Chair Executive',
                'category_id' => $furniture->id,
                'sku' => 'FURN-CHAIR-001',
                'cost_price' => 5000,
                'selling_price' => 7500,
                'stock_quantity' => 50,
                'status' => 'active',
            ],
            [
                'name' => 'Standing Desk',
                'category_id' => $furniture->id,
                'sku' => 'FURN-DESK-001',
                'cost_price' => 12000,
                'selling_price' => 18000,
                'stock_quantity' => 20,
                'status' => 'active',
            ],
            [
                'name' => 'Wireless Mouse Logitech',
                'category_id' => $accessories->id,
                'sku' => 'ACC-MOUSE-001',
                'cost_price' => 800,
                'selling_price' => 1200,
                'stock_quantity' => 100,
                'status' => 'active',
            ],
            [
                'name' => 'Mechanical Keyboard',
                'category_id' => $accessories->id,
                'sku' => 'ACC-KEYB-001',
                'cost_price' => 2500,
                'selling_price' => 3500,
                'stock_quantity' => 75,
                'status' => 'active',
            ],
            [
                'name' => 'USB-C Hub 7-in-1',
                'category_id' => $accessories->id,
                'sku' => 'ACC-HUB-001',
                'cost_price' => 1500,
                'selling_price' => 2200,
                'stock_quantity' => 60,
                'status' => 'active',
            ],
            [
                'name' => 'Monitor 27" 4K',
                'category_id' => $electronics->id,
                'sku' => 'ELEC-MON-001',
                'cost_price' => 15000,
                'selling_price' => 22000,
                'stock_quantity' => 18,
                'status' => 'active',
            ],
            [
                'name' => 'Printer HP LaserJet',
                'category_id' => $electronics->id,
                'sku' => 'ELEC-PRINT-001',
                'cost_price' => 8000,
                'selling_price' => 12000,
                'stock_quantity' => 12,
                'status' => 'active',
            ],
            [
                'name' => 'External SSD 1TB',
                'category_id' => $storage->id,
                'sku' => 'STOR-SSD-001',
                'cost_price' => 3500,
                'selling_price' => 5000,
                'stock_quantity' => 40,
                'status' => 'active',
            ],
            [
                'name' => 'Webcam HD 1080p',
                'category_id' => $accessories->id,
                'sku' => 'ACC-WEBCAM-001',
                'cost_price' => 2000,
                'selling_price' => 3000,
                'stock_quantity' => 35,
                'status' => 'active',
            ],
            [
                'name' => 'Headphones Noise Cancelling',
                'category_id' => $accessories->id,
                'sku' => 'ACC-HEAD-001',
                'cost_price' => 4500,
                'selling_price' => 6500,
                'stock_quantity' => 28,
                'status' => 'active',
            ],
            [
                'name' => 'Tablet iPad Air',
                'category_id' => $electronics->id,
                'sku' => 'APPLE-IPAD-001',
                'cost_price' => 35000,
                'selling_price' => 45000,
                'stock_quantity' => 10,
                'status' => 'active',
            ],
            [
                'name' => 'Desk Lamp LED',
                'category_id' => $furniture->id,
                'sku' => 'FURN-LAMP-001',
                'cost_price' => 1200,
                'selling_price' => 1800,
                'stock_quantity' => 45,
                'status' => 'active',
            ],
        ];

        foreach ($products as $product) {
            Product::firstOrCreate(
                ['sku' => $product['sku']],
                $product
            );
        }

        $this->command->info('Inventory seeder completed successfully!');
        $this->command->info('Sales Officer: sales@qelemmeda.com / password123');
        $this->command->info('Manager: manager@qelemmeda.com / password123');
    }
}
