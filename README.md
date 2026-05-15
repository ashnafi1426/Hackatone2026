Inventory & Sales Management System - User Guide

1. How to Run the System

 Backend Setup (Laravel)
1. Open your terminal and go to the server folder
2. Run `composer install` to install dependencies
3. Copy `.env.example` to `.env` and set your database details
4. Run `php artisan key:generate` to create app key
5. Run `php artisan migrate` to create database tables
6. Run `php artisan db:seed` to add sample data
7. Start the server with `php artisan serve`

The backend will run at: http://127.0.0.1:8000

 Frontend Setup (React)
1. Open a new terminal and go to the auth-app folder
2. Run `npm install` to install dependencies
3. Create a `.env` file with your API URL
4. Run `npm run dev` to start the app

The frontend will run at: http://localhost:5173

Test Accounts
- **Sales Officer**: sales@qelemmeda.com / password123
- **Manager**: manager@qelemmeda.com / password123

---

 2. How the System Works

 For Sales Officers

 Step 1: Login
- Open the app in your browser
- Enter your email and password
- Click "Sign In"

 Step 2: View Dashboard
After login, you'll see:
- Money made today
- Sales this month
- Sales waiting for approval
- Products running low on stock

 Step 3: Create a New Sale
- Click "New sale" in the sidebar
- Select products from the list
- Enter quantity for each product
- Add customer name and phone (optional)
- Click "Submit Sale"
- Your sale will be sent to the manager for approval

 Step 4: View Your Sales
- Click "My sales" in the sidebar
- See all your sales with their status:
  - **Pending**: Waiting for manager approval
  - **Approved**: Manager approved the sale
  - **Rejected**: Manager rejected the sale
- Click on any sale to see details

 Step 5: Check Stock Movements
- Click "Stock movements" in the sidebar
- See all inventory changes:
  - Stock In (green): Products added
  - Stock Out (red): Products removed
  - Adjustments: Manual corrections
- Use filters to find specific movements

 Step 6: View Reports
- Click "Export reports" in the sidebar
- Generate PDF reports for:
  - Daily sales
  - Monthly sales
  - Stock levels
  - Product performance

---

 For Managers

 Step 1: Login
- Open the app in your browser
- Enter your manager email and password
- Click "Sign In"

 Step 2: View Dashboard
After login, you'll see:
- Total sales overview
- Pending approvals count
- Top selling products
- Sales trends chart
- Low stock alerts

 Step 3: Approve or Reject Sales
- Click "Approvals" in the sidebar
- See all pending sales from sales officers
- Review each sale details:
  - Products sold
  - Quantities
  - Total amount
  - Sales officer name
- Click "Approve" to accept the sale
- Click "Reject" if there's an issue
- Add a note when rejecting (optional)

 Step 4: View All Sales
- Click "All sales" in the sidebar
- See every sale in the system
- Filter by:
  - Status (pending, approved, rejected)
  - Date range
  - Sales officer
  - Product
- Export sales data to Excel

 Step 5: Manage Products
- Click "Products" in the sidebar
- View all products with:
  - Current stock levels
  - Prices
  - Categories
- Add new products
- Edit existing products
- Adjust stock levels manually
- Set low stock alerts

 Step 6: Track Stock Movements
- Click "Stock movements" in the sidebar
- Monitor all inventory changes
- See who made each change
- Filter by type and date
- Track stock in/out patterns

 Step 7: View Analytics
- Click "Analytics" in the sidebar
- See detailed charts:
  - Sales trends over time
  - Top performing products
  - Sales by category
  - Revenue analysis
- Compare different time periods

 Step 8: Generate Reports
- Click "Export reports" in the sidebar
- Create professional PDF reports:
  - Daily sales summary
  - Monthly sales report
  - Stock status report
  - Product performance report
- Download and share reports

---
 Common Tasks

 How to Handle Low Stock
1. Manager sees low stock alert on dashboard
2. Manager goes to "Products"
3. Click "Adjust Stock" on the low product
4. Select "Stock In" and enter quantity
5. Add a note (e.g., "Restocked from supplier")
6. Click "Save"

 How to Fix a Wrong Sale
1. Sales officer creates sale by mistake
2. Manager sees it in "Approvals"
3. Manager clicks "Reject"
4. Manager adds note explaining the issue
5. Sales officer sees rejection in "My sales"
6. Sales officer creates a new correct sale

 How to Track Daily Performance
1. Manager logs in each morning
2. Dashboard shows yesterday's sales
3. Click "Analytics" for detailed view
4. Check top products and trends
5. Generate daily report if needed

---

 Tips for Best Results

**For Sales Officers:**
- Always double-check quantities before submitting
- Add customer details when possible
- Check stock levels before promising products
- Review rejected sales to avoid mistakes

**For Managers:**
- Review pending sales daily
- Keep stock levels updated
- Set appropriate low stock alerts
- Use analytics to plan inventory
- Generate reports regularly for records

---




