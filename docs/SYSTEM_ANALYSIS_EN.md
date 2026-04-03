# System Analysis and Design Document
## Women's Jewelry Accessories E-Commerce Website

**Version:** 1.1  
**Last Updated:** 02/10/2026  
**Project Type:** E-commerce Website  
**Domain:** Jewelry Accessories for Women

---

## 📋 Table of Contents

- [1. General Overview](#1-general-overview)
  - [1.1 Technology Stack](#11-technology-stack)
  - [1.2 Objectives](#12-objectives)
  - [1.3 Target Users](#13-target-users)
  - [1.4 System Survey](#14-system-survey)
- [2. System Features](#2-system-features)
  - [2.1 Customer Features](#21-customer-features)
  - [2.2 Staff Features](#22-staff-features)
  - [2.3 Core Business Features](#23-core-business-features)
- [3. Business Workflows](#3-business-workflows)
  - [3.1 Customer Workflow](#31-customer-workflow)
  - [3.2 System Workflow](#32-system-workflow)
  - [3.3 Staff Workflow](#33-staff-workflow)
  - [3.4 Administrator Workflow](#34-administrator-workflow)

---

## 1. General Overview

### 1.1 Technology Stack

#### Frontend
- **Framework:** React 
- **Version:** Latest stable
- **UI Libraries:** Shadcn-UI
- **Styles:** TailwindCSS
- **State Management:** Zustand
- **HTTP Client:** Axios

#### Backend
- **Framework:** Express
- **Version:** 
- **Architecture:** RESTful API
- **Authentication:** JWT (JSON Web Tokens)
- **ORM:** Prisma
- **Database:**  PostgreSQL

#### Deployment
- **Frontend:** Vercel / Netlify
- **Backend:** Azure / AWS
- **Database:** Cloud-hosted

---

### 1.2 Objectives

#### 🎯 Primary Objectives
Build a dedicated e-commerce system for women's jewelry accessories with the following capabilities:

**For Customers:**
- ✅ Easily browse and search for products
- ✅ Place orders securely online
- ✅ Support multiple payment methods
- ✅ Real-time order tracking
- ✅ Submit product ratings and reviews

**For Administration:**
- ✅ Manage products and categories
- ✅ Automated inventory management
- ✅ Manage orders and promotions
- ✅ Manage customers and staff
- ✅ Manage suppliers
- ✅ Detailed reporting and analytics

**System Role Hierarchy:**
- 👑 **Admin:** Full system control
- 👔 **Staff:** Order processing, inventory management
- 👤 **Customer:** Online shopping

---

### 1.3 Target Users

#### 👤 Customer
- **Role:** End user
- **Purpose:** Purchase women's fashion accessories online
- **Primary Activities:**
  - Browse and search for products
  - Place orders and make payments
  - Track order status

#### 👔 Staff
- **Role:** Sales representative, warehouse staff
- **Purpose:** Process orders and manage inventory
- **Primary Activities:**
  - Confirm and process orders
  - Update delivery status
  - Manage inventory

#### 👑 Admin (Administrator)
- **Role:** System administrator, store owner
- **Purpose:** Manage the entire system
- **Primary Activities:**
  - Oversee the full system
  - View reports and analytics
  - Make business decisions

---

### 1.4 System Survey

#### 1.4.1 Actor Analysis

---

### A. CUSTOMER

**Description:** End users who shop for women's fashion accessories on the website.

**Purpose:** Search for products, view product information, place orders, and track order status.

**Detailed Requirements:**

#### 🔐 Account Management
- Register a new account with email and password
- Log in to the system (Email/Password, Social Login)
- Forgot password and recovery via email
- Update personal information:
  - Full name
  - Phone number
  - Shipping addresses (multiple addresses supported)
  - Profile avatar

#### 🔍 Product Browsing & Search
- **Category Browsing:**
  - View product listings by category (necklaces, earrings, bracelets, handbags, scarves, sunglasses, etc.)
  - Pagination and lazy loading

- **Search:**
  - Keyword-based product search
  - Search suggestions (autocomplete)
  - Search history

- **Filtering & Sorting:**
  - Filter by price range (custom range)
  - Filter by brand
  - Filter by material
  - Filter by color
  - Sort by: Newest, Best Selling, Price Low → High, Price High → Low, Biggest Discount

- **Product Detail:**
  - Product images (multiple images, zoom, 360° view)
  - Detailed description
  - Technical specifications
  - Original price and promotional price
  - Stock quantity
  - Customer ratings and reviews
  - Related products

#### 🛒 Shopping Cart & Order Placement
- **Cart Management:**
  - Add products to cart
  - View cart item list
  - Edit item quantities
  - Remove items from cart
  - Persistent cart (saved across sessions)

- **Order Placement:**
  - Apply promo codes / vouchers
  - Enter shipping information:
    - Recipient's full name
    - Phone number
    - Detailed address
    - Order notes
  - Select payment method:
    - COD (Cash on Delivery)
    - Bank transfer
    - E-wallet (MoMo, ZaloPay, VNPay)
    - Credit / Debit card
  - Confirm order
  - Receive order confirmation email

#### 📦 Order Tracking
- View all placed orders
- Track order status in real-time:
  - ⏳ Pending Confirmation
  - ✅ Confirmed
  - 📦 Packing
  - 🚚 Out for Delivery
  - ✅ Delivered Successfully
  - ❌ Cancelled
  - 🔄 Returned
- View order details:
  - Item list
  - Quantities and prices
  - Total amount
  - Shipping address
  - Shipping information
- Cancel order (if not yet confirmed)
- Submit return / exchange request

#### ⭐ Ratings & Reviews
- Rate products after purchase:
  - Star rating (1–5 stars)
  - Written review
  - Upload real product photos
- View other customers' reviews
- Search and filter reviews
- Report inappropriate reviews

---

### B. STORE STAFF

**Description:** Sales staff, warehouse staff, order processors, and product managers.

**Purpose:** Process orders, update delivery status, manage inventory, and maintain product information.

**Detailed Requirements:**

#### 🔐 Account Management
- Log in to the admin panel with Staff-level access
- View and update personal profile
- Change password

#### 📦 Product Management
- **Add New Product:**
  - Product name
  - Detailed description
  - Selling price
  - Purchase cost
  - Upload product images (multiple)
  - Select category
  - Select brand
  - Material, color
  - SKU (Stock Keeping Unit)
  - Barcode

- **Edit Product:**
  - Update product information
  - Change product images
  - Adjust pricing

- **Product Submission:**
  - Submit products for Admin approval (approval workflow)

#### 📋 Order Management
- **Order Dashboard:**
  - View new orders (pending confirmation)
  - Filter orders by status
  - Search orders by order code or customer name

- **Order Processing:**
  - View order details:
    - Customer information
    - Product list
    - Shipping address
    - Payment method
    - Order notes
  - Check stock availability before confirming
  - Confirm order (transition status to "Confirmed")
  - Reject order (if out of stock or invalid information)
  - Update delivery status:
    - "Packing"
    - "Out for Delivery"
    - "Delivered Successfully"
    - "Delivery Failed"
  - Print invoices / delivery slips
  - Print shipping labels
  - Handle return / complaint orders
  - Add internal notes to orders

#### 🏪 Inventory Management
- **Stock Overview:**
  - View real-time product list with stock quantities
  - Search and filter products
  - View detailed import/export history

- **Stock Import:**
  - Create goods receipt notes (GRN)
  - Enter product quantities
  - Record purchase cost
  - Add source/supplier notes

- **Stock Export:**
  - Auto-deduct stock upon order confirmation
  - Manually create stock issue vouchers

- **Alerts:**
  - View low-stock alerts (quantity < threshold)
  - View slow-moving products (long unsold)
  - Receive real-time notifications

#### 👥 Customer Management
- View customer list
- View customer purchase history
- Search customers by:
  - Name
  - Phone number
  - Email
- View customer statistics (order count, total spending)

---

### C. ADMINISTRATOR (Admin)

**Description:** Store owner or senior manager with full system authority.

**Purpose:** Administer the entire system, monitor business operations, and make strategic decisions.

**Detailed Requirements:**

#### 🔐 Account Management
- Log in to the admin panel with Administrator-level access
- Manage personal account information

#### 📦 Comprehensive Product Management
- **Full CRUD for Products (Highest Privilege):**
  - Add new products
  - Edit any product
  - Delete products (soft delete)
  - Restore deleted products

- **Product Approval:**
  - Approve products submitted by staff
  - Reject and request revisions

- **Category Management:**
  - Add / Edit / Delete product categories
  - Reorder category display order
  - Upload category icons / banners

- **Brand Management:**
  - Add / Edit / Delete brands
  - Upload brand logos

- **Pricing:**
  - Set original prices
  - Set promotional prices
  - Apply bulk discounts

- **Visibility:**
  - Activate / Deactivate products on the website
  - Mark products as Featured
  - Manage new arrivals and best-sellers

#### 🎁 Promotion Management
- **Create Voucher / Promo Codes:**
  - Type: Percentage discount / Fixed amount / Free shipping
  - Custom promo code
  - Limited quantity
  - Application conditions:
    - Minimum order value
    - Applicable to specific categories
    - Applicable to specific products
  - Validity period (start date – end date)
  - Usage limit per customer

- **Manage Promotions:**
  - Edit vouchers
  - Delete vouchers
  - Temporarily deactivate
  - Duplicate voucher

- **Performance Reports:**
  - Number of uses
  - Revenue generated from vouchers
  - Customers who used the vouchers

#### 📋 Order Management
- **Full Order View:**
  - Overview dashboard
  - Order list

- **Filtering & Search:**
  - Filter by status
  - Filter by date (day / month / year)
  - Filter by customer
  - Filter by processing staff
  - Search by order code

- **Order Processing (Highest Privilege):**
  - Confirm or cancel any order
  - Override staff decisions
  - View order details and status change history
  - View activity logs

- **Special Processing:**
  - Refund processing
  - Product return / exchange
  - Complaint handling
  - Order adjustment

#### 👥 Customer Management
- **Customer List:**
  - View all customers
  - Classify customers (VIP, frequent, new)
  - Search and filter

- **Customer Detail:**
  - Personal information
  - Detailed purchase history
  - Total spending
  - Purchase frequency

- **Analytics:**
  - Purchase behavior analysis
  - Favorite products
  - RFM Analysis (Recency, Frequency, Monetary)

- **Account Management:**
  - Lock / Unlock accounts (for policy violations)
  - Reset passwords

- **Marketing:**
  - Send bulk emails / notifications
  - Create customer segments
  - Send personalized vouchers

#### 🏭 Supplier Management
- **Full CRUD for Suppliers:**
  - Add new supplier:
    - Company name
    - Address
    - Phone number
    - Email
    - Contact person
    - Products supplied
    - Cooperation terms
  - Edit supplier information
  - Delete supplier (soft delete)

- **Transaction History:**
  - View import history from each supplier
  - Track outstanding payables
  - Evaluate supplier performance

#### 👔 Staff Management
- **Full CRUD for Staff:**
  - Add new staff account:
    - Personal information
    - Job title
    - Email
    - Username
    - Temporary password
  - Edit staff information
  - Delete / Deactivate account

- **Role & Permission Management:**
  - Assign Staff role
  - Customize granular permissions
  - Revoke permissions

- **Performance Monitoring:**
  - View staff activity history
  - Number of orders processed
  - Work performance metrics

#### 🏪 Warehouse & Inventory Management
- **Warehouse Overview:**
  - Inventory status dashboard
  - Total product count
  - Total inventory value
  - Stock import / export charts

- **Alerts:**
  - Low-stock products
  - Slow-moving products
  - Expired products (if applicable)

- **Physical Inventory (Stock Count):**
  - Manual stock quantity adjustments
  - Create inventory count sheets
  - Record discrepancies

- **History:**
  - View detailed import / export history
  - Export inventory reports

- **Approval:**
  - Approve goods receipt notes (GRN)
  - Approve stock issue vouchers

#### 📊 Reports & Analytics
- **Revenue Reports:**
  - By day / week / month / quarter / year
  - Custom date ranges
  - Comparison with previous periods
  - Visual charts

- **Product Statistics:**
  - Best-selling products
  - Least-selling products
  - Overstocked products
  - Out-of-stock products

- **Profit Reports:**
  - Calculation: Revenue – Cost
  - Profit by product
  - Profit by category
  - Margin analysis

- **Order Statistics:**
  - Order count by status
  - Order fulfillment rate
  - Order cancellation rate
  - Average Order Value (AOV)

- **Customer Analytics:**
  - New vs. returning customers
  - Customer Lifetime Value (CLV)
  - Retention rate
  - Churn rate

- **Report Export:**
  - Formats: Excel, PDF, CSV
  - Customizable templates
  - Scheduled automatic email delivery

#### ⚙️ System Configuration
- **Website Information:**
  - Website name
  - Logo
  - Favicon
  - Tagline / slogan
  - Contact information (address, phone, email)
  - Social media links

- **Content Management:**
  - Manage homepage banners
  - Slider / Carousel
  - Featured products
  - Blog / News (if applicable)

- **Payment Configuration:**
  - Configure COD
  - Integrate payment gateways:
    - VNPay
    - MoMo
    - ZaloPay
    - OnePay
    - PayPal
  - Set transaction fees

- **Shipping Configuration:**
  - Configure shipping partners:
    - Giao Hàng Nhanh (GHN)
    - Giao Hàng Tiết Kiệm (GHTK)
    - J&T Express
    - ViettelPost
  - Automatic shipping fee calculation
  - Set delivery zones
  - Estimated delivery time

- **Email Configuration:**
  - SMTP setup
  - Automated email templates:
    - Registration confirmation
    - Order confirmation
    - Order status update
    - Promotions
    - Newsletter

- **Policy Management:**
  - Return and refund policy
  - Privacy policy
  - Terms of service
  - Shopping guide
  - FAQ

- **SEO Configuration:**
  - Meta tags
  - Sitemap
  - Robots.txt
  - Analytics (Google Analytics, Facebook Pixel)

---

#### 1.4.2 Role Permission Comparison Matrix

| **Feature** | **Customer** | **Staff** | **Admin** |
|---|---|---|---|
| View Products | ✅ | ✅ | ✅ |
| Place Orders | ✅ | ❌ | ❌ |
| Track Own Orders | ✅ | ❌ | ❌ |
| Manage Personal Account | ✅ | ✅ | ✅ |
| Add / Edit Products | ❌ | ✅ | ✅ |
| Delete Products | ❌ | ❌ | ✅ |
| Approve Products | ❌ | ❌ | ✅ |
| Confirm Orders | ❌ | ✅ | ✅ |
| Cancel Orders | ✅ (unconfirmed only) | ✅ | ✅ (anytime) |
| Manage Inventory | ❌ | ✅ | ✅ |
| View Customer List | ❌ | ✅ | ✅ |
| Lock / Unlock Customers | ❌ | ❌ | ✅ |
| Manage Suppliers | ❌ | ❌ | ✅ |
| Manage Staff | ❌ | ❌ | ✅ |
| Manage Promotions | ❌ | ❌ | ✅ |
| View Reports / Analytics | ❌ | ❌ | ✅ |
| System Configuration | ❌ | ❌ | ✅ |

**Legend:**
- ✅ = Permission granted
- ❌ = Permission denied
- ✅ (condition) = Permission granted under specific conditions

---

## 2. System Features

### 2.1 Customer Features

#### 2.1.1 Account
- ✅ Register a new account
- ✅ Log in (Email / Password)
- ✅ Social login (Google, Facebook)
- ✅ Forgot password and recovery
- ✅ Change password
- ✅ Update personal information
- ✅ Manage shipping addresses

#### 2.1.2 Products
- ✅ Browse accessory categories
- ✅ Filter by: type, price, brand, color, material
- ✅ Sort by: newest, best selling, price, discount
- ✅ Product search (with autocomplete suggestions)
- ✅ View product detail:
  - Images (multiple, with zoom)
  - Detailed description
  - Technical specifications
  - Price and promotional pricing
  - Stock availability
  - Ratings and reviews
  - Related products

#### 2.1.3 Shopping Cart & Order
- ✅ **Shopping Cart:**
  - Add products
  - Remove products
  - Edit quantities
  - Persistent cart (saved across sessions)
  - Automatic total calculation

- ✅ **Order Placement:**
  - Enter / select shipping address
  - Apply promo code / voucher
  - Select shipping method
  - View shipping fee
  - Select payment method
  - Add order notes
  - Confirm order

- ✅ **Order Tracking:**
  - View order list
  - Real-time status tracking
  - View order details
  - Cancel order (if unconfirmed)
  - Request return / refund

- ✅ **Purchase History:**
  - View all orders
  - Filter by status
  - Search orders
  - Reorder from previous orders

#### 2.1.4 Reviews & Engagement
- ✅ Rate products (stars + comment + photos)
- ✅ View other users' reviews
- ✅ Wishlist / Favorites
- ✅ Product comparison
- ✅ Receive notifications (email, SMS, push notification)

---

### 2.2 Staff Features

#### 2.2.1 Order Management
- ✅ **View and Filter Orders:**
  - Order dashboard
  - Filter by status
  - Search orders

- ✅ **Order Processing:**
  - View order details
  - Check stock availability
  - Confirm order
  - Reject order (with reason)
  - Update delivery status
  - Add internal notes

- ✅ **Printing:**
  - Print invoices
  - Print delivery slips
  - Print shipping labels

- ✅ **Post-sale Handling:**
  - Process returns
  - Process exchanges
  - Handle complaints

#### 2.2.2 Inventory Management
- ✅ **Stock View:**
  - Product list with quantities
  - Search and filter
  - Low-stock alerts
  - Slow-moving product alerts

- ✅ **Stock Import / Export:**
  - Create goods receipt notes (GRN)
  - Record stock receipts
  - Auto stock deduction (by order)
  - View import / export history

#### 2.2.3 Product Management
- ✅ Add new products (pending Admin approval)
- ✅ Edit existing products
- ✅ Update product images
- ✅ Update pricing and stock levels

#### 2.2.4 Customer Management
- ✅ View customer list
- ✅ Search customers
- ✅ View purchase history
- ✅ View contact information

---

### 2.3 Core Business Features

#### 2.3.1 Customer
1. **Browse Products:**
   - View product category list
   - View products by category
   - View product details

2. **Search & Filter:**
   - Keyword search
   - Filter by criteria (price, brand, color, material)
   - Sort results

3. **Account Management:**
   - Register account
   - Log in / Log out
   - Edit personal information
   - Change password

4. **Purchase:**
   - Select products
   - Add to cart
   - Edit cart
   - Apply discount code
   - Place and pay for order

5. **Tracking:**
   - Track order status
   - View purchase history
   - Rate purchased products

#### 2.3.2 Store Staff
1. **Login:**
   - Log in to the admin panel with Staff-level access

2. **Product Management:**
   - Add new products
   - Edit product information
   - Update images and pricing

3. **Order Management:**
   - View new order list
   - View order details
   - Confirm orders
   - Update order status (Processing → Out for Delivery → Delivered)
   - Print invoices

4. **Inventory Management:**
   - Update stock quantities
   - Import / export stock
   - Check low-stock alerts

5. **Customer Support:**
   - View customer information
   - View customer purchase history

#### 2.3.3 Administrator
1. **Login:**
   - Log in to the admin panel with Administrator-level access

2. **Product Management (Full Authority):**
   - Add / Edit / Delete products
   - Approve products submitted by staff
   - Manage categories and brands
   - Set pricing and promotions

3. **Promotion Management:**
   - Create discount codes / vouchers
   - Configure application conditions
   - Create / Edit / Delete promotional campaigns

4. **Order Management (Highest Authority):**
   - View all orders
   - View details and status history
   - Confirm or cancel orders at any stage
   - Process refunds, returns, and complaints

5. **User Management:**
   - **Customers:** View list, purchase history, lock / unlock accounts
   - **Suppliers:** Add / Edit / Delete supplier information
   - **Staff:** Add / Edit / Delete staff accounts, assign / revoke roles

6. **Warehouse Management:**
   - View inventory overview
   - Handle alerts
   - Adjust stock (physical inventory)
   - Approve import / export vouchers

7. **Reports & Analytics:**
   - View revenue reports (daily / weekly / monthly / yearly)
   - Best-selling product statistics
   - Profit and loss reports
   - Customer analytics
   - Export reports (Excel / PDF)

8. **System Configuration:**
   - Configure website information
   - Configure payment and shipping settings
   - Manage content (banners, slider)
   - Configure email and notifications
   - Manage policies

---

## 3. Business Workflows

### 3.1 Customer Workflow

#### Complete Purchase Workflow:

**Step 1: Access the Website**
- Open browser and navigate to the URL
- View homepage with featured products

**Step 2: Search / Browse Products**
- Search by keyword
- Browse by category
- Apply filters (price, brand, color, etc.)
- Sort results

**Step 3: View Product Details**
- Click on a product of interest
- View images, description, pricing
- Read reviews from other customers
- Check stock availability

**Step 4: Add to Cart**
- Select quantity
- Click "Add to Cart"
- Continue shopping or proceed to cart

**Step 5: Review and Edit Cart**
- View all products in cart
- Adjust quantities if needed
- Remove unwanted items
- View estimated total

**Step 6: Place Order**
- Click "Proceed to Checkout"
- **Log in** (if not already) or **Register** (new customers)
- **Enter shipping information:**
  - Recipient's full name
  - Phone number
  - Detailed address
  - Order notes (optional)
- **Apply promo code** (if applicable)
- **Select shipping method:**
  - Standard delivery
  - Express delivery
  - View shipping fee
- **Select payment method:**
  - COD (Cash on Delivery)
  - Bank transfer
  - E-wallet (MoMo, ZaloPay, VNPay)
  - Credit / Debit card
- **Confirm order:**
  - Review all information
  - Click "Place Order"

**Step 7: Receive Confirmation**
- Order success notification displayed on website
- Receive confirmation email (order code, product details)
- Receive confirmation SMS (optional)

**Step 8: Track Order**
- Log in to account
- Go to "My Orders"
- View real-time order status:
  - ⏳ Pending Confirmation
  - ✅ Confirmed
  - 📦 Packing
  - 🚚 Out for Delivery
  - ✅ Delivered Successfully
- Receive email / SMS notifications on status changes

**Step 9: Receive Products**
- Receive package from delivery courier
- Inspect products (quantity, condition)
- Make payment (if COD)
- Sign delivery confirmation

**Step 10: Rate Product (Optional)**
- Log in to account
- Go to "My Orders" → Select delivered order
- Click "Write Review"
- Star rating (1–5 stars)
- Write review comment
- Upload real product photos (optional)
- Submit review

---

### 3.2 System Workflow

#### Automated Order Processing Workflow:

**Step 1: Receive Request**
- Receive order payload from frontend
- Validate data (ensure all required fields are present)

**Step 2: Persist Order to Database**
- Generate unique Order ID
- Save the following information:
  - Customer details
  - Products and quantities
  - Shipping address
  - Payment method
  - Shipping method
  - Total amount
  - Voucher code (if applied)
- Initial status: "Pending Confirmation"
- Log timestamp

**Step 3: Send Notifications**
- **Send confirmation email to customer:**
  - Order code
  - Product details
  - Total amount
  - Estimated delivery time
- **Send notification to staff / admin:**
  - New order notification on dashboard
  - Email notification (if configured)
  - Push notification (if mobile app exists)

**Step 4: Process Payment (for online payments)**
- Connect to payment gateway
- Process transaction
- Update payment status:
  - "Paid" or
  - "Payment Pending" (for deferred payment)

**Step 5: Update Inventory (Reserve Stock)**
- Check if sufficient stock is available
- Reserve stock quantity
- Trigger low-stock alert if applicable

**Step 6: Await Staff Confirmation**
- Order remains in "Pending Confirmation" status
- Awaiting staff review and confirmation

**Step 7: Status Updates Throughout the Process**
- **When staff confirms:**
  - Status → "Confirmed"
  - Send notification to customer
  - Deduct actual inventory (commit reserved stock)

- **During packing:**
  - Status → "Packing"
  - Send notification

- **Upon handover to shipping:**
  - Status → "Out for Delivery"
  - Update tracking number
  - Send notification with tracking link

- **Upon successful delivery:**
  - Status → "Delivered Successfully"
  - Send thank-you email and request review

**Step 8: Mark Order as Complete**
- Mark order as completed
- Update revenue records
- Update sales statistics
- Archive to order history

**Step 9: Post-sale Handling**
- **If customer requests a return:**
  - Create return request
  - Await approval
  - Process refund
  - Update inventory (restock)

- **If complaint is raised:**
  - Log the complaint
  - Escalate to customer service team
  - Handle and respond

**Step 10: Data Archiving & Reporting**
- Archive order data for long-term retention
- Update aggregated reports
- Use data for analysis and forecasting

---

### 3.3 Staff Workflow

#### Order Processing Workflow for Staff:

**Step 1: Log In to Admin Panel**
- Navigate to admin page
- Log in with Staff account

**Step 2: Review New Orders**
- Go to Order Dashboard
- View "Pending Confirmation" order list
- Sort by timestamp (newest first)
- View number of orders requiring action

**Step 3: View Order Details**
- Click on the order to process
- Review information:
  - Order code
  - Customer information (name, phone, address)
  - Product list and quantities
  - Total amount
  - Payment method
  - Customer notes
  - Order timestamp

**Step 4: Check Stock Availability**
- Verify stock quantity for each product
- Compare against ordered quantities
- **If sufficient stock:**
  - Proceed to Step 5
- **If insufficient stock:**
  - Contact customer (call / email):
    - Inform about stock situation
    - Suggest alternative products
    - Await customer decision
  - **If customer agrees to change:**
    - Modify order accordingly
    - Continue processing
  - **If customer does not agree:**
    - Reject order with clear reason
    - Cancel order and send notification

**Step 5: Confirm Order**
- Click "Confirm Order"
- Add internal note (if needed)
- System automatically:
  - Updates status → "Confirmed"
  - Deducts inventory
  - Sends email / SMS notification to customer

**Step 6: Prepare and Pack Order**
- Print delivery slip / invoice
- Pick products from warehouse per item list
- Inspect product quality
- Pack securely
- Affix delivery slip to package
- Update status → "Packing"

**Step 7: Hand Over to Shipping**
- Contact shipping carrier (or internal courier)
- Hand over package and accompanying documents
- Receive tracking number
- Update in the system:
  - Enter tracking number
  - Update status → "Out for Delivery"
  - System automatically sends tracking notification to customer

**Step 8: Monitor Delivery Progress**
- Periodically check delivery progress
- Contact courier if issues arise
- Contact customer if needed (address change, preferred delivery time)

**Step 9: Update Final Status**
- **When courier confirms successful delivery:**
  - Update status → "Delivered Successfully"
  - Mark order as complete
  - System sends thank-you email and review request

- **If delivery failed:**
  - Update status → "Delivery Failed"
  - Record reason (customer unreachable, wrong address, refused delivery, etc.)
  - Contact customer:
    - Re-confirm information
    - Schedule re-delivery
    - Or cancel order if requested by customer

**Step 10: Handle Returns / Complaints (if applicable)**
- **If customer requests a return:**
  - Verify against return policy
  - Confirm product condition criteria
  - Create return voucher
  - Await returned goods
  - Inspect returned products
  - Process refund (if eligible)
  - Restock inventory

- **If complaint is raised:**
  - Log complaint details
  - Capture photo evidence (if applicable)
  - Report to supervisor / admin
  - Handle per guidelines
  - Respond to customer

**Step 11: Update Inventory**
- After order completion, verify final stock levels
- Update figures if necessary
- Record in stock import / export log

**Step 12: End-of-Day / End-of-Week Reporting**
- Summarize total orders processed
- Report any issues encountered
- Submit report to management

---

### 3.4 Administrator Workflow

#### Complete System Administration Workflow:

**Step 1: Log In to Admin Panel**
- Navigate to admin page
- Log in with Administrator account
- Access the overview dashboard

**Step 2: Review Overview Dashboard**
- Review key KPIs:
  - Revenue today / this week / this month
  - Number of new orders
  - Number of low-stock products
  - Number of new customers
  - Conversion rate
  - Top-selling products
- View visual charts and graphs
- Review critical alerts and notifications

---

#### A. PRODUCT MANAGEMENT

**Step 3.1: Add New Product**
- Navigate to "Product Management" → "Add Product"
- Enter product information:
  - Product name
  - Short description
  - Detailed description (WYSIWYG editor)
  - Select category
  - Select brand
  - Original price
  - Promotional price (if applicable)
  - SKU
  - Barcode
  - Initial stock quantity
  - Low-stock alert threshold
  - Weight (for shipping calculation)
  - Color
  - Material
  - Tags / SEO keywords
- Upload images:
  - Main image (thumbnail)
  - Detail images (multiple)
  - Optimize image dimensions
- SEO settings:
  - Meta title
  - Meta description
  - URL slug
- Select publication status:
  - Published
  - Draft
  - Scheduled publish
- Save product

**Step 3.2: Approve Staff-Submitted Products**
- Navigate to "Products Pending Approval"
- View list of pending products
- Review each product in detail
- Validate information:
  - Complete and accurate data
  - High-quality images
  - Clear description
  - Reasonable pricing
- **If requirements are met:**
  - Click "Approve"
  - Product is published
  - Notify staff
- **If requirements are not met:**
  - Click "Request Revision"
  - Specify revision notes
  - Return to staff for updates

**Step 3.3: Category Management**
- Navigate to "Product Categories"
- Add new category:
  - Category name
  - Description
  - Upload icon / thumbnail image
  - Parent category (if subcategory)
  - Display order
- Edit / Delete existing categories
- Reorder categories (drag & drop)

**Step 3.4: Brand Management**
- Similar to category management
- Add / Edit / Delete brands
- Upload brand logos

---

#### B. PROMOTION MANAGEMENT

**Step 4.1: Create Promotional Campaign**
- Navigate to "Promotions" → "Create New"
- Select promotion type:
  - Percentage discount
  - Fixed amount discount
  - Free shipping
  - Buy X Get Y
  - Bundle / Combo
- Enter information:
  - Campaign name
  - Promo code (e.g., SUMMER2026)
  - Discount value
  - Limited quantity
  - Application conditions:
    - Minimum order value
    - Applicable categories
    - Applicable products
    - Applicable customers (all / specific segments)
  - Validity period:
    - Start date
    - End date
  - Usage limits:
    - Total usage count
    - Uses per customer
- Upload promotional banner image
- Save campaign

**Step 4.2: Manage Vouchers**
- View all vouchers
- Filter by:
  - Active
  - Expiring soon
  - Expired
  - Usage limit reached
- Edit vouchers
- Deactivate / Reactivate
- Delete vouchers

**Step 4.3: View Performance Reports**
- Navigate to "Promotion Reports"
- View statistics:
  - Total usage count
  - Revenue attributed to vouchers
  - List of customers who redeemed
  - Effectiveness of each campaign
- Export report

---

#### C. ORDER MANAGEMENT

**Step 5.1: Monitor Orders**
- Navigate to "Order Management"
- View dashboard:
  - Total orders
  - Pending confirmation
  - Out for delivery
  - Successfully delivered
  - Cancelled
- Filter orders by:
  - Status
  - Order date
  - Customer
  - Processing staff
  - Order value

**Step 5.2: Intervene in Orders (when necessary)**
- View order details
- Review status change history
- Review activity logs
- **Intervene when needed:**
  - Cancel order (with reason)
  - Edit order information
  - Change order status
  - Override staff decisions (in exceptional cases)

**Step 5.3: Handle Complaints / Refunds**
- View complaint list
- Review complaint details:
  - Complaint description
  - Photo evidence
  - Communication history
- Make decision:
  - Approve refund
  - Process exchange
  - Reject (with reason)
  - Provide compensation (if applicable)
- Process refund:
  - Enter refund amount
  - Select refund method
  - Confirm transaction
- Send notification to customer
- Close complaint

---

#### D. CUSTOMER MANAGEMENT

**Step 6.1: Customer Analytics**
- Navigate to "Customer Management"
- View dashboard:
  - Total customers
  - New customers (this month)
  - VIP customers
  - Customer return rate
- Classify customers:
  - By total spending
  - By order count
  - By registration date
  - RFM (Recency, Frequency, Monetary)

**Step 6.2: View Customer Details**
- Click on a customer
- View information:
  - Personal information
  - Order history
  - Total amount spent
  - Purchase count
  - Favorite products
  - Written reviews
- Analyze purchasing behavior

**Step 6.3: Manage Customer Accounts**
- Lock account (for policy violations):
  - Select lock reason
  - Send notification
  - Log action
- Unlock account
- Reset customer password

**Step 6.4: Email Marketing**
- Create email campaign:
  - Select target customer segment (all / specific segment)
  - Compose email content
  - Attach voucher (if applicable)
  - Schedule send time
- Send promotional notifications
- Send newsletter

---

#### E. SUPPLIER MANAGEMENT

**Step 7.1: Add Supplier**
- Navigate to "Suppliers" → "Add New"
- Enter information:
  - Company name
  - Tax code
  - Address
  - Phone number
  - Email
  - Website
  - Contact person
  - Products supplied
  - Payment terms
  - Lead time
- Save

**Step 7.2: Manage Suppliers**
- View supplier list
- Search and filter
- Edit information
- Delete (soft delete)

**Step 7.3: Track Transactions**
- View import history from each supplier
- Track outstanding payables
- View supplier performance ratings (quality, on-time delivery, etc.)

---

#### F. STAFF MANAGEMENT

**Step 8.1: Add Staff Member**
- Navigate to "Staff" → "Add New"
- Enter information:
  - Full name
  - Email
  - Username
  - Temporary password
  - Phone number
  - Job title
  - Start date
- Assign permissions:
  - Select role: Staff
  - Or configure granular permissions
- Send account notification email
- Save

**Step 8.2: Manage Staff**
- View staff list
- Edit information
- Modify permissions
- Lock account (upon resignation)
- Revoke permissions

**Step 8.3: Monitor Performance**
- View activity history:
  - Number of orders processed
  - Average processing time
  - Success rate
  - Number of logins
- Evaluate work performance

---

#### G. WAREHOUSE MANAGEMENT

**Step 9.1: View Warehouse Overview**
- Navigate to "Warehouse Management"
- View dashboard:
  - Total product count
  - Total inventory value
  - Low-stock products (below threshold)
  - Slow-moving products
  - Import / export chart

**Step 9.2: Handle Alerts**
- View alert list:
  - Low-stock products → Plan restocking
  - Slow-moving products → Run promotions
  - Expired products → Liquidate
- Add notes and assign tasks

**Step 9.3: Physical Inventory (Stock Count)**
- Create stock count sheet
- Enter actual quantities
- Compare against system figures
- Record discrepancies (if any)
- Adjust inventory
- Log adjustments

**Step 9.4: Approve Import / Export Vouchers**
- View list of pending approval vouchers
- Review voucher details
- Validate accuracy
- Approve or reject

---

#### H. REPORTS & ANALYTICS

**Step 10.1: View Revenue Reports**
- Navigate to "Reports" → "Revenue"
- Select time range:
  - Today
  - This week
  - This month
  - This quarter
  - This year
  - Custom range (start date – end date)
- View charts:
  - Revenue by day
  - Comparison with previous period
  - Growth / decline trends
- View breakdown:
  - Revenue by category
  - Revenue by product
  - Revenue by region

**Step 10.2: Product Statistics**
- View top best-selling products
- View least-selling products
- View highest-margin products
- ABC analysis (products contributing 80% of revenue)

**Step 10.3: Profit & Loss Report**
- View P&L Report:
  - Total revenue
  - Cost of Goods Sold (COGS)
  - Gross profit
  - Operating expenses
  - Net profit
- Calculate margin (%) per product / category
- Compare against targets

**Step 10.4: Customer Analytics**
- Customer Lifetime Value (CLV)
- Retention rate
- Churn rate
- Average Order Value (AOV)
- Purchase frequency

**Step 10.5: Export Reports**
- Select report type
- Select format:
  - Excel (.xlsx)
  - PDF
  - CSV
- Customize columns to display
- Export file
- Or schedule automatic email delivery

---

#### I. SYSTEM CONFIGURATION

**Step 11.1: General Settings**
- Navigate to "Settings" → "General"
- Update:
  - Website name
  - Upload logo
  - Upload favicon
  - Tagline / slogan
  - Contact information
  - Social media links
- Save changes

**Step 11.2: Payment Configuration**
- Navigate to "Settings" → "Payment"
- Enable / Disable payment methods:
  - COD
  - Bank transfer
  - VNPay (enter API key)
  - MoMo (enter credentials)
  - ZaloPay
  - OnePay
- Configure transaction fees
- Test connection
- Save

**Step 11.3: Shipping Configuration**
- Navigate to "Settings" → "Shipping"
- Connect shipping partners:
  - Giao Hàng Nhanh (API integration)
  - Giao Hàng Tiết Kiệm
  - J&T Express
  - ViettelPost
- Configure settings:
  - Delivery zones
  - Shipping fee by distance
  - Shipping weight tiers
  - Estimated delivery time
- Test API connection
- Save

**Step 11.4: Email Configuration**
- Navigate to "Settings" → "Email"
- Configure SMTP:
  - SMTP host
  - Port
  - Username
  - Password
  - Encryption (SSL / TLS)
- Customize email templates:
  - Registration confirmation
  - Order confirmation
  - Order status update
  - Promotions
  - Newsletter
- Send test email
- Save

**Step 11.5: Content Management**
- Navigate to "Content"
- Manage homepage banners:
  - Upload banner
  - Destination link
  - Display order
  - Display duration
- Manage slider / carousel
- Manage featured products
- Manage blog / news (if applicable)

**Step 11.6: SEO Configuration**
- Navigate to "Settings" → "SEO"
- Configure:
  - Default meta title
  - Default meta description
  - Generate sitemap
  - Robots.txt
  - Google Analytics ID
  - Facebook Pixel ID
  - Google Tag Manager
- Schema markup
- Save

**Step 11.7: Policy Management**
- Navigate to "Policies"
- Compose / Update:
  - Return and refund policy
  - Privacy policy
  - Terms of service
  - Shopping guide
  - FAQ (Frequently Asked Questions)
- Publish

---

## 3.5 Analysis Class Diagram

This section defines the **16 business-domain classes** at the analysis level, describing the key attributes, methods, and relationships needed for the UML Analysis Class Diagram (Hình 3.5 in the report).

> **Note:** Infrastructure/technical classes (RefreshToken, AuditLog, SystemSetting, etc.) are excluded from the analysis class diagram. They appear only in the design-level ER model (Section 4.1).

---

### 3.5.1 Class Definitions

#### 1. NguoiDung (User)
**Attributes:**
- maNguoiDung: String (PK)
- email: String (UNIQUE)
- tenDangNhap: String (UNIQUE)
- matKhauHash: String
- ho: String
- ten: String
- soDienThoai: String
- vaiTro: VaiTro {KHACH_HANG, NHAN_VIEN, GIAM_DOC}
- trangThai: Boolean

**Methods:**
- dangKy()
- dangNhap()
- capNhatThongTin()
- doiMatKhau()

---

#### 2. DanhMuc (Category)
**Attributes:**
- maDanhMuc: String (PK)
- tenDanhMuc: String
- slug: String (UNIQUE)
- moTa: String
- hinhAnh: String
- maDanhMucCha: String (FK, nullable)
- thuTuHienThi: Int
- trangThai: Boolean

**Methods:**
- themDanhMuc()
- suaDanhMuc()
- xoaDanhMuc()
- layDanhSachCon()

---

#### 3. ChatLieu (Material)
**Attributes:**
- maChatLieu: String (PK)
- giaTri: String (UNIQUE)
- nhan: String
- mauHex: String
- thuTuHienThi: Int
- trangThai: Boolean

**Methods:**
- themChatLieu()
- suaChatLieu()
- xoaChatLieu()

---

#### 4. KichThuoc (Size)
**Attributes:**
- maKichThuoc: String (PK)
- maDanhMuc: String (FK)
- giaTri: String
- donVi: String
- thuTuHienThi: Int
- trangThai: Boolean

**Methods:**
- themKichThuoc()
- suaKichThuoc()
- xoaKichThuoc()

---

#### 5. SanPham (Product)
**Attributes:**
- maSanPham: String (PK)
- tenSanPham: String
- slug: String (UNIQUE)
- moTa: String
- maDanhMuc: String (FK)
- giaBan: Decimal
- giaKhuyenMai: Decimal
- giaNhap: Decimal
- maSKU: String (UNIQUE)
- soLuongTon: Int
- trangThaiDuyet: TrangThaiSP {NHAP, CHO_DUYET, HOAT_DONG, AN, DA_XOA}
- noiBat: Boolean
- coBienThe: Boolean

**Methods:**
- themSanPham()
- suaSanPham()
- xoaSanPham()
- duyetSanPham()
- timKiem()

---

#### 6. BienTheSanPham (ProductVariant)
**Attributes:**
- maBienThe: String (PK)
- maSanPham: String (FK)
- maSKU: String (UNIQUE)
- giaBan: Decimal
- giaKhuyenMai: Decimal
- soLuongTon: Int
- trangThai: Boolean

**Methods:**
- themBienThe()
- suaBienThe()
- xoaBienThe()
- kiemTraTonKho()

---

#### 7. GioHang (CartItem)
**Attributes:**
- maGioHang: String (PK)
- maNguoiDung: String (FK)
- maSanPham: String (FK)
- maBienThe: String (FK, nullable)
- soLuong: Int

**Methods:**
- themVaoGio()
- capNhatSoLuong()
- xoaKhoiGio()

---

#### 8. DonHang (Order)
**Attributes:**
- maDonHang: String (PK)
- maDon: String (UNIQUE)
- maNguoiDung: String (FK)
- tongTienHang: Decimal
- tienGiam: Decimal
- phiVanChuyen: Decimal
- tongThanhToan: Decimal
- maVoucher: String (FK, nullable)
- tenNguoiNhan: String
- soDienThoaiNhan: String
- diaChiGiao: String
- trangThai: TrangThaiDH {CHO_XAC_NHAN, DA_XAC_NHAN, DANG_DONG_GOI, DANG_GIAO, DA_GIAO, DA_HUY, YEU_CAU_TRA, DA_TRA}
- ghiChu: String
- maVanDon: String

**Methods:**
- taoDonHang()
- xacNhanDon()
- huyDon()
- capNhatTrangThai()
- inHoaDon()

---

#### 9. ChiTietDonHang (OrderItem)
**Attributes:**
- maChiTiet: String (PK)
- maDonHang: String (FK)
- maSanPham: String (FK)
- maBienThe: String (FK, nullable)
- tenSanPham: String (snapshot)
- soLuong: Int
- donGia: Decimal
- thanhTien: Decimal

**Methods:**
- tinhThanhTien()

---

#### 10. ThanhToan (Payment)
**Attributes:**
- maThanhToan: String (PK)
- maDonHang: String (FK, UNIQUE)
- phuongThuc: PhuongThucTT {COD, VNPAY, CHUYEN_KHOAN}
- trangThai: TrangThaiTT {CHO, DA_THANH_TOAN, THAT_BAI, HOAN_TIEN}
- soTien: Decimal
- maGiaoDich: String

**Methods:**
- xacNhanThanhToan()
- hoanTien()

---

#### 11. MaGiamGia (Voucher)
**Attributes:**
- maVoucher: String (PK)
- maCoupon: String (UNIQUE)
- loai: LoaiVoucher {PHAN_TRAM, SO_TIEN, MIEN_PHI_SHIP}
- giaTri: Decimal
- giaTriDonToiThieu: Decimal
- giamToiDa: Decimal
- gioiHanSuDung: Int
- gioiHanMoiNguoi: Int
- daSuDung: Int
- batDau: DateTime
- ketThuc: DateTime
- trangThai: Boolean

**Methods:**
- taoVoucher()
- kiemTraHopLe()
- apDung()
- voHieuHoa()

---

#### 12. DanhGia (Review)
**Attributes:**
- maDanhGia: String (PK)
- maSanPham: String (FK)
- maNguoiDung: String (FK)
- soSao: Int (1-5)
- binhLuan: String
- hinhAnh: String[]
- daMuaHang: Boolean
- biBaoCao: Boolean

**Methods:**
- taoDanhGia()
- suaDanhGia()
- xoaDanhGia()
- baoCao()

---

#### 13. NhaCungCap (Supplier)
**Attributes:**
- maNCC: String (PK)
- tenNCC: String
- maSoThue: String
- diaChi: String
- soDienThoai: String
- email: String
- nguoiLienHe: String
- dieuKhoanThanhToan: String
- trangThai: Boolean

**Methods:**
- themNCC()
- suaNCC()
- xoaNCC()
- xemLichSuNhap()

---

#### 14. PhieuNhapKho (GoodsReceiptNote)
**Attributes:**
- maPhieu: String (PK)
- maPhieuNhap: String (UNIQUE)
- maNCC: String (FK)
- maNhanVien: String (FK)
- trangThai: TrangThaiPN {NHAP, DA_XAC_NHAN}
- ngayNhap: DateTime
- ghiChu: String
- tongTien: Decimal

**Methods:**
- taoPhieuNhap()
- xacNhanPhieu()
- inPhieu()

---

#### 15. YeuCauDoiTra (ReturnRequest)
**Attributes:**
- maYeuCau: String (PK)
- maDonHang: String (FK)
- maNguoiDung: String (FK)
- lyDo: String
- bangChung: String[]
- trangThai: TrangThaiDoiTra {CHO, CHAP_NHAN, TU_CHOI, DANG_HOAN, HOAN_THANH}
- soTienHoan: Decimal
- phuongThucHoan: String

**Methods:**
- taoYeuCau()
- duyetYeuCau()
- tuChoiYeuCau()
- xacNhanHoanTien()

---

#### 16. DanhSachYeuThich (WishlistItem)
**Attributes:**
- maYeuThich: String (PK)
- maNguoiDung: String (FK)
- maSanPham: String (FK)

**Methods:**
- themYeuThich()
- xoaYeuThich()

---

### 3.5.2 Class Relationships

| # | From | To | Type | Cardinality | Description |
|---|------|----|------|-------------|-------------|
| 1 | DanhMuc | DanhMuc | Association (self) | 0..1 — 0..* | Category tree (parent-child) |
| 2 | DanhMuc | SanPham | Association | 1 — 0..* | Category contains products |
| 3 | DanhMuc | KichThuoc | Association | 1 — 0..* | Category defines available sizes |
| 4 | SanPham | BienTheSanPham | Composition | 1 — 0..* | Product has variants |
| 5 | SanPham | DanhGia | Association | 1 — 0..* | Product has reviews |
| 6 | NguoiDung | DonHang | Association | 1 — 0..* | Customer places orders |
| 7 | NguoiDung | GioHang | Association | 1 — 0..* | Customer has cart items |
| 8 | NguoiDung | DanhGia | Association | 1 — 0..* | Customer writes reviews |
| 9 | NguoiDung | DanhSachYeuThich | Association | 1 — 0..* | Customer has wishlist |
| 10 | NguoiDung | YeuCauDoiTra | Association | 1 — 0..* | Customer submits return requests |
| 11 | DonHang | ChiTietDonHang | Composition | 1 — 1..* | Order contains line items |
| 12 | DonHang | ThanhToan | Association | 1 — 1 | Order has one payment |
| 13 | DonHang | YeuCauDoiTra | Association | 1 — 0..* | Order may have return requests |
| 14 | DonHang | MaGiamGia | Association | 0..1 — 0..* | Order may use a voucher |
| 15 | NhaCungCap | PhieuNhapKho | Association | 1 — 0..* | Supplier supplies via GRNs |
| 16 | GioHang | SanPham | Association | 0..* — 1 | Cart item references a product |
| 17 | GioHang | BienTheSanPham | Association | 0..* — 0..1 | Cart item may reference a variant |

---

## 4. Supplementary Technical Requirements

### 4.1 Database Schema

**34 models** organized into **8 domain groups**, plus **11 enums**.

> Source of truth: `backend/prisma/schema.prisma`

---

#### 4.1.1 Enums

| Enum | Values | Description |
|------|--------|-------------|
| **Role** | `CUSTOMER`, `STAFF`, `ADMIN` | User role hierarchy (ADMIN > STAFF > CUSTOMER) |
| **OrderStatus** | `PENDING`, `CONFIRMED`, `PACKAGING`, `SHIPPING`, `DELIVERED`, `CANCELLED`, `RETURN_REQUESTED`, `RETURNED` | Order lifecycle states |
| **PaymentMethod** | `COD`, `VNPAY`, `BANK_TRANSFER` | Supported payment methods |
| **PaymentStatus** | `PENDING`, `PAID`, `FAILED`, `REFUNDED` | Payment transaction states |
| **ProductStatus** | `DRAFT`, `PENDING_APPROVAL`, `ACTIVE`, `INACTIVE`, `DELETED` | Product approval workflow |
| **VoucherType** | `PERCENTAGE`, `FIXED_AMOUNT`, `FREE_SHIPPING` | Voucher discount types |
| **InventoryType** | `IMPORT`, `EXPORT`, `ADJUSTMENT`, `ORDER_DEDUCT`, `RETURN_ADD` | Inventory transaction types |
| **NotificationType** | `ORDER_STATUS`, `NEW_ORDER`, `LOW_STOCK`, `PROMOTION`, `SYSTEM` | In-app notification types |
| **ReturnStatus** | `PENDING`, `APPROVED`, `REJECTED`, `REFUND_PROCESSING`, `COMPLETED` | Return request lifecycle |
| **GrnStatus** | `DRAFT`, `CONFIRMED` | Goods receipt note states |
| **BlogPostStatus** | `DRAFT`, `PUBLISHED` | Blog post publication states |

---

#### 4.1.2 Complete Table List

| # | Domain | Table | Model | Description |
|---|--------|-------|-------|-------------|
| 1 | Foundation | `categories` | Category | Product categories (tree structure via parentId) |
| 2 | Foundation | `materials` | Material | Material options (e.g., Gold, Silver, Rose Gold) |
| 3 | Foundation | `sizes` | Size | Size options per category (e.g., ring sizes, bracelet lengths) |
| 4 | Foundation | `suppliers` | Supplier | Supplier/vendor information |
| 5 | User & Auth | `users` | User | System users (customers, staff, admins) |
| 6 | User & Auth | `user_addresses` | UserAddress | Customer shipping addresses |
| 7 | User & Auth | `refresh_tokens` | RefreshToken | JWT refresh token storage |
| 8 | User & Auth | `password_reset_tokens` | PasswordResetToken | Password recovery tokens |
| 9 | User & Auth | `email_verification_tokens` | EmailVerificationToken | Email verification tokens |
| 10 | Product | `products` | Product | Product catalog with approval workflow |
| 11 | Product | `product_images` | ProductImage | Product image gallery |
| 12 | Product | `product_variants` | ProductVariant | Product variants (size/material combinations) |
| 13 | Product | `product_variant_attributes` | ProductVariantAttribute | Variant attribute key-value pairs |
| 14 | Cart | `cart_items` | CartItem | Shopping cart items (supports variants) |
| 15 | Order & Payment | `vouchers` | Voucher | Discount voucher/promo codes |
| 16 | Order & Payment | `voucher_usages` | VoucherUsage | Per-user voucher usage tracking |
| 17 | Order & Payment | `voucher_categories` | VoucherCategory | Voucher-to-category targeting (M:N) |
| 18 | Order & Payment | `voucher_products` | VoucherProduct | Voucher-to-product targeting (M:N) |
| 19 | Order & Payment | `orders` | Order | Customer orders |
| 20 | Order & Payment | `order_items` | OrderItem | Order line items with price snapshots |
| 21 | Order & Payment | `payments` | Payment | Payment transactions |
| 22 | Order & Payment | `order_status_history` | OrderStatusHistory | Order status change audit trail |
| 23 | Review & Wishlist | `reviews` | Review | Product ratings and reviews |
| 24 | Review & Wishlist | `wishlist_items` | WishlistItem | Customer wishlists/favorites |
| 25 | Inventory | `inventory_transactions` | InventoryTransaction | Stock import/export/adjustment log |
| 26 | Inventory | `goods_receipt_notes` | GoodsReceiptNote | Goods receipt notes (GRN) for supplier imports |
| 27 | Inventory | `goods_receipt_note_items` | GoodsReceiptNoteItem | GRN line items |
| 28 | System | `banners` | Banner | Homepage banner/slider management |
| 29 | System | `system_settings` | SystemSetting | Key-value system configuration |
| 30 | System | `audit_logs` | AuditLog | System-wide activity audit log |
| 31 | System | `notifications` | Notification | In-app notifications |
| 32 | System | `email_templates` | EmailTemplate | Customizable transactional email templates |
| 33 | System | `return_requests` | ReturnRequest | Customer return/refund requests |
| 34 | System | `blog_posts` | BlogPost | Blog/news content management |

---

#### 4.1.3 Table Definitions

##### Group 1: Foundation

**Category** (`categories`)
- id (PK, CUID)
- name (String)
- slug (String, UNIQUE)
- description (String, nullable)
- imageUrl (String, nullable)
- parentId (FK → categories.id, nullable) — self-referencing tree
- displayOrder (Int, default: 0)
- isActive (Boolean, default: true)
- createdAt, updatedAt

**Material** (`materials`)
- id (PK, CUID)
- value (String, UNIQUE) — machine key (e.g., "rose-gold")
- label (String) — display name (e.g., "Rose Gold")
- colorHex (String, nullable) — hex color for UI swatch
- displayOrder (Int, default: 0)
- isActive (Boolean, default: true)
- createdAt, updatedAt

**Size** (`sizes`)
- id (PK, CUID)
- categoryId (FK → categories.id)
- value (String) — size value (e.g., "7", "18cm")
- unit (String, default: "mm")
- displayOrder (Int, default: 0)
- isActive (Boolean, default: true)
- createdAt, updatedAt
- UNIQUE(categoryId, value)

**Supplier** (`suppliers`)
- id (PK, CUID)
- name (String)
- taxCode (String, nullable)
- address (String, nullable)
- phone (String, nullable)
- email (String, nullable)
- contactPerson (String, nullable)
- paymentTerms (String, nullable)
- isActive (Boolean, default: true)
- createdAt, updatedAt

##### Group 2: User & Auth

**User** (`users`)
- id (PK, CUID)
- email (String, UNIQUE)
- username (String, UNIQUE)
- passwordHash (String)
- firstName (String)
- lastName (String)
- phone (String, nullable)
- avatarUrl (String, nullable)
- avatarId (String, nullable)
- role (Role enum, default: CUSTOMER)
- isActive (Boolean, default: true)
- emailVerifiedAt (DateTime, nullable)
- createdAt, updatedAt

**UserAddress** (`user_addresses`)
- id (PK, CUID)
- userId (FK → users.id, CASCADE)
- recipientName (String)
- phone (String)
- province (String)
- district (String)
- ward (String)
- addressDetail (String)
- isDefault (Boolean, default: false)
- createdAt, updatedAt

**RefreshToken** (`refresh_tokens`)
- id (PK, CUID)
- token (String, UNIQUE)
- userId (FK → users.id, CASCADE)
- expiresAt (DateTime)
- createdAt

**PasswordResetToken** (`password_reset_tokens`)
- id (PK, CUID)
- token (String, UNIQUE)
- userId (FK → users.id, CASCADE)
- expiresAt (DateTime)
- usedAt (DateTime, nullable)
- createdAt

**EmailVerificationToken** (`email_verification_tokens`)
- id (PK, CUID)
- token (String, UNIQUE)
- userId (FK → users.id, CASCADE)
- expiresAt (DateTime)
- usedAt (DateTime, nullable)
- createdAt

##### Group 3: Product

**Product** (`products`)
- id (PK, CUID)
- name (String)
- slug (String, UNIQUE)
- description (String, nullable)
- shortDescription (String, nullable)
- categoryId (FK → categories.id)
- price (Decimal 12,2)
- discountPrice (Decimal 12,2, nullable)
- costPrice (Decimal 12,2, nullable) — import/purchase price
- sku (String, UNIQUE, nullable)
- barcode (String, nullable)
- stockQuantity (Int, default: 0)
- minStockLevel (Int, default: 5) — low-stock alert threshold
- weight (Decimal 8,2, nullable) — weight in grams
- color (String, nullable)
- material (String, nullable)
- status (ProductStatus enum, default: DRAFT)
- isFeatured (Boolean, default: false)
- hasVariants (Boolean, default: false) — true = uses ProductVariant for pricing/stock
- metaTitle (String, nullable)
- metaDescription (String, nullable)
- createdAt, updatedAt
- INDEX(categoryId), INDEX(status), INDEX(price)

**ProductImage** (`product_images`)
- id (PK, CUID)
- productId (FK → products.id, CASCADE)
- variantId (FK → product_variants.id, SET NULL, nullable)
- url (String)
- publicId (String, nullable) — cloud storage public ID
- altText (String, nullable)
- isPrimary (Boolean, default: false)
- displayOrder (Int, default: 0)
- createdAt

**ProductVariant** (`product_variants`)
- id (PK, CUID)
- productId (FK → products.id, CASCADE)
- sku (String, UNIQUE)
- barcode (String, nullable)
- price (Decimal 12,2)
- discountPrice (Decimal 12,2, nullable)
- costPrice (Decimal 12,2, nullable)
- stockQuantity (Int, default: 0)
- weight (Decimal 8,2, nullable)
- isActive (Boolean, default: true)
- createdAt, updatedAt
- INDEX(productId)

**ProductVariantAttribute** (`product_variant_attributes`)
- id (PK, CUID)
- variantId (FK → product_variants.id, CASCADE)
- name (String) — e.g., "Size", "Material"
- value (String) — e.g., "7", "Rose Gold"
- UNIQUE(variantId, name)

##### Group 4: Cart

**CartItem** (`cart_items`)
- id (PK, CUID)
- userId (FK → users.id, CASCADE)
- productId (FK → products.id)
- variantId (FK → product_variants.id, nullable)
- quantity (Int, default: 1)
- createdAt, updatedAt
- UNIQUE(userId, productId, variantId)

##### Group 5: Order & Payment

**Voucher** (`vouchers`)
- id (PK, CUID)
- code (String, UNIQUE)
- type (VoucherType enum)
- value (Decimal 12,2) — percentage value or fixed amount
- minOrderValue (Decimal 12,2, nullable)
- maxDiscount (Decimal 12,2, nullable) — cap for percentage discounts
- usageLimit (Int, nullable) — total redemption limit
- usageLimitPerUser (Int, nullable) — limit per individual customer
- usedCount (Int, default: 0)
- validFrom (DateTime)
- validTo (DateTime)
- isActive (Boolean, default: true)
- createdAt, updatedAt

**VoucherUsage** (`voucher_usages`)
- id (PK, CUID)
- voucherId (FK → vouchers.id)
- userId (FK → users.id)
- orderId (FK → orders.id, UNIQUE)
- usedAt (DateTime, default: now)
- INDEX(voucherId, userId)

**VoucherCategory** (`voucher_categories`)
- id (PK, CUID)
- voucherId (FK → vouchers.id, CASCADE)
- categoryId (FK → categories.id)
- UNIQUE(voucherId, categoryId)

**VoucherProduct** (`voucher_products`)
- id (PK, CUID)
- voucherId (FK → vouchers.id, CASCADE)
- productId (FK → products.id)
- UNIQUE(voucherId, productId)

**Order** (`orders`)
- id (PK, CUID)
- orderCode (String, UNIQUE) — e.g., ORD-20260222-001
- userId (FK → users.id)
- subtotal (Decimal 12,2)
- discountAmount (Decimal 12,2, default: 0)
- shippingFee (Decimal 12,2, default: 0)
- totalAmount (Decimal 12,2)
- voucherId (FK → vouchers.id, nullable)
- recipientName (String)
- recipientPhone (String)
- shippingProvince (String)
- shippingDistrict (String)
- shippingWard (String)
- shippingAddress (String)
- status (OrderStatus enum, default: PENDING)
- notes (String, nullable) — customer notes
- internalNotes (String, nullable) — staff/admin notes
- trackingNumber (String, nullable)
- createdAt, updatedAt
- INDEX(userId), INDEX(status), INDEX(createdAt)

**OrderItem** (`order_items`)
- id (PK, CUID)
- orderId (FK → orders.id, CASCADE)
- productId (FK → products.id)
- variantId (FK → product_variants.id, nullable)
- productName (String) — snapshot at time of purchase
- productImage (String, nullable) — snapshot
- variantAttributes (String, nullable) — JSON snapshot: {"Size":"7","Material":"Rose Gold"}
- quantity (Int)
- unitPrice (Decimal 12,2)
- totalPrice (Decimal 12,2)
- createdAt

**Payment** (`payments`)
- id (PK, CUID)
- orderId (FK → orders.id, UNIQUE) — 1:1 with Order
- method (PaymentMethod enum)
- status (PaymentStatus enum, default: PENDING)
- amount (Decimal 12,2)
- transactionId (String, nullable) — external payment gateway ID
- paidAt (DateTime, nullable)
- createdAt, updatedAt

**OrderStatusHistory** (`order_status_history`)
- id (PK, CUID)
- orderId (FK → orders.id, CASCADE)
- fromStatus (OrderStatus, nullable)
- toStatus (OrderStatus)
- note (String, nullable)
- changedBy (FK → users.id, nullable)
- createdAt

##### Group 6: Review & Wishlist

**Review** (`reviews`)
- id (PK, CUID)
- productId (FK → products.id)
- userId (FK → users.id)
- rating (Int, 1–5)
- comment (String, nullable)
- images (String[]) — array of image URLs
- isVerifiedPurchase (Boolean, default: false)
- isReported (Boolean, default: false)
- reportReason (String, nullable)
- reportDetails (String, nullable)
- reportedAt (DateTime, nullable)
- reportDismissed (Boolean, default: false)
- createdAt, updatedAt
- UNIQUE(productId, userId)

**WishlistItem** (`wishlist_items`)
- id (PK, CUID)
- userId (FK → users.id, CASCADE)
- productId (FK → products.id)
- createdAt
- UNIQUE(userId, productId)

##### Group 7: Inventory

**InventoryTransaction** (`inventory_transactions`)
- id (PK, CUID)
- productId (FK → products.id)
- variantId (FK → product_variants.id, nullable)
- type (InventoryType enum)
- quantity (Int) — positive = stock in, negative = stock out
- costPrice (Decimal 12,2, nullable)
- reason (String, nullable)
- supplierId (FK → suppliers.id, nullable)
- staffId (FK → users.id, nullable)
- grnId (FK → goods_receipt_notes.id, nullable)
- createdAt
- INDEX(productId), INDEX(type)

**GoodsReceiptNote** (`goods_receipt_notes`)
- id (PK, CUID)
- grnCode (String, UNIQUE)
- supplierId (FK → suppliers.id)
- staffId (FK → users.id)
- status (GrnStatus enum, default: DRAFT)
- receiptDate (DateTime)
- referenceNumber (String, nullable)
- notes (String, nullable)
- totalCost (Decimal 12,2, default: 0)
- confirmedAt (DateTime, nullable)
- createdAt, updatedAt

**GoodsReceiptNoteItem** (`goods_receipt_note_items`)
- id (PK, CUID)
- grnId (FK → goods_receipt_notes.id, CASCADE)
- productId (FK → products.id)
- variantId (FK → product_variants.id, nullable)
- quantity (Int)
- unitCost (Decimal 12,2)

##### Group 8: System

**Banner** (`banners`)
- id (PK, CUID)
- title (String, nullable)
- imageUrl (String)
- linkUrl (String, nullable)
- displayOrder (Int, default: 0)
- isActive (Boolean, default: true)
- startDate (DateTime, nullable)
- endDate (DateTime, nullable)
- createdAt, updatedAt

**SystemSetting** (`system_settings`)
- id (PK, CUID)
- key (String, UNIQUE)
- value (String)

**AuditLog** (`audit_logs`)
- id (PK, CUID)
- userId (FK → users.id, nullable)
- action (String) — e.g., "CREATE_PRODUCT", "CONFIRM_ORDER"
- entity (String) — e.g., "Product", "Order"
- entityId (String, nullable)
- details (String, nullable) — JSON with additional context
- ipAddress (String, nullable)
- createdAt
- INDEX(userId), INDEX(entity), INDEX(createdAt)

**Notification** (`notifications`)
- id (PK, CUID)
- userId (FK → users.id, CASCADE)
- type (NotificationType enum)
- title (String)
- message (String)
- linkUrl (String, nullable) — deep link to related resource
- isRead (Boolean, default: false)
- createdAt
- INDEX(userId, isRead), INDEX(createdAt)

**EmailTemplate** (`email_templates`)
- id (PK, CUID)
- name (String) — human-readable name
- slug (String, UNIQUE) — lookup key (e.g., "order-confirmation")
- triggerEvent (String) — event that triggers this email
- subject (String) — supports {{variable}} placeholders
- body (String) — supports {{variable}} placeholders
- isActive (Boolean, default: true)
- createdAt, updatedAt

**ReturnRequest** (`return_requests`)
- id (PK, CUID)
- orderId (FK → orders.id)
- userId (FK → users.id)
- reason (String)
- evidence (String[]) — image URLs uploaded by customer
- status (ReturnStatus enum, default: PENDING)
- adminNotes (String, nullable)
- refundAmount (Decimal 12,2, nullable)
- refundMethod (String, nullable) — ORIGINAL, STORE_CREDIT, BANK_TRANSFER
- processedBy (String, nullable)
- processedAt (DateTime, nullable)
- createdAt, updatedAt
- INDEX(orderId), INDEX(userId), INDEX(status)

**BlogPost** (`blog_posts`)
- id (PK, CUID)
- title (String)
- slug (String, UNIQUE)
- excerpt (String, nullable)
- content (String) — rich text / HTML
- coverImage (String, nullable)
- category (String, nullable)
- authorId (FK → users.id)
- status (BlogPostStatus enum, default: DRAFT)
- publishedAt (DateTime, nullable)
- createdAt, updatedAt

---

#### 4.1.4 Relationships

##### 1:1 Relationships
| Parent | Child | FK Column | Description |
|--------|-------|-----------|-------------|
| Order | Payment | payment.orderId | Each order has exactly one payment record |
| Order | VoucherUsage | voucherUsage.orderId | Each order uses at most one voucher |

##### 1:N Relationships (Parent → Children)
| Parent | Child | FK Column |
|--------|-------|-----------|
| Category | Category | parentId (self-referencing tree) |
| Category | Product | categoryId |
| Category | Size | categoryId |
| Category | VoucherCategory | categoryId |
| User | UserAddress | userId |
| User | RefreshToken | userId |
| User | PasswordResetToken | userId |
| User | EmailVerificationToken | userId |
| User | Order | userId |
| User | Review | userId |
| User | WishlistItem | userId |
| User | CartItem | userId |
| User | InventoryTransaction | staffId |
| User | OrderStatusHistory | changedBy |
| User | AuditLog | userId |
| User | VoucherUsage | userId |
| User | Notification | userId |
| User | ReturnRequest | userId |
| User | GoodsReceiptNote | staffId |
| User | BlogPost | authorId |
| Product | ProductImage | productId |
| Product | ProductVariant | productId |
| Product | OrderItem | productId |
| Product | Review | productId |
| Product | WishlistItem | productId |
| Product | CartItem | productId |
| Product | InventoryTransaction | productId |
| Product | GoodsReceiptNoteItem | productId |
| Product | VoucherProduct | productId |
| ProductVariant | ProductVariantAttribute | variantId |
| ProductVariant | ProductImage | variantId (optional) |
| ProductVariant | CartItem | variantId (optional) |
| ProductVariant | OrderItem | variantId (optional) |
| ProductVariant | InventoryTransaction | variantId (optional) |
| ProductVariant | GoodsReceiptNoteItem | variantId (optional) |
| Voucher | Order | voucherId (optional) |
| Voucher | VoucherUsage | voucherId |
| Voucher | VoucherCategory | voucherId |
| Voucher | VoucherProduct | voucherId |
| Order | OrderItem | orderId |
| Order | OrderStatusHistory | orderId |
| Order | ReturnRequest | orderId |
| Supplier | InventoryTransaction | supplierId (optional) |
| Supplier | GoodsReceiptNote | supplierId |
| GoodsReceiptNote | GoodsReceiptNoteItem | grnId |
| GoodsReceiptNote | InventoryTransaction | grnId (optional) |

##### N:N Relationships (via junction tables)
| Entity A | Entity B | Junction Table |
|----------|----------|---------------|
| Voucher | Category | VoucherCategory |
| Voucher | Product | VoucherProduct |
| User | Product | Review (one review per user per product) |
| User | Product | WishlistItem (one wishlist entry per user per product) |
| User | Product+Variant | CartItem (one cart entry per user per product+variant) |

---

### 4.2 API Endpoints (Proposed)

#### Authentication
```
POST /api/auth/signup
POST /api/auth/signin
POST /api/auth/logout
POST /api/auth/refresh-token
POST /api/auth/forgot-password
POST /api/auth/reset-password
```

#### Products
```
GET    /api/products
GET    /api/products/{id}
POST   /api/products (Admin/Staff)
PUT    /api/products/{id} (Admin/Staff)
DELETE /api/products/{id} (Admin)
GET    /api/products/category/{categoryId}
GET    /api/products/search?q={keyword}
GET    /api/products/featured
```

#### Cart & Orders
```
GET    /api/cart
POST   /api/cart/add
PUT    /api/cart/update
DELETE /api/cart/{itemId}
POST   /api/orders
GET    /api/orders
GET    /api/orders/{id}
PUT    /api/orders/{id}/status (Staff/Admin)
DELETE /api/orders/{id}/cancel
```

#### Reviews
```
POST   /api/reviews
GET    /api/reviews/product/{productId}
PUT    /api/reviews/{id}
DELETE /api/reviews/{id}
```

#### Admin – Vouchers
```
GET    /api/admin/vouchers
POST   /api/admin/vouchers
PUT    /api/admin/vouchers/{id}
DELETE /api/admin/vouchers/{id}
```

#### Admin – Reports
```
GET    /api/admin/reports/revenue?from={date}&to={date}
GET    /api/admin/reports/top-products
GET    /api/admin/reports/customers
GET    /api/admin/reports/inventory
```

---

### 4.3 Frontend Component Structure (Proposed React Structure)

```
src/
├── components/
│   ├── common/
│   │   ├── Header.jsx
│   │   ├── Footer.jsx
│   │   ├── Navbar.jsx
│   │   ├── Breadcrumb.jsx
│   │   └── Pagination.jsx
│   ├── products/
│   │   ├── ProductCard.jsx
│   │   ├── ProductList.jsx
│   │   ├── ProductDetail.jsx
│   │   ├── ProductFilter.jsx
│   │   └── ProductSearch.jsx
│   ├── cart/
│   │   ├── CartItem.jsx
│   │   ├── CartSummary.jsx
│   │   └── Checkout.jsx
│   ├── user/
│   │   ├── Login.jsx
│   │   ├── Register.jsx
│   │   ├── Profile.jsx
│   │   └── OrderHistory.jsx
│   └── admin/
│       ├── Dashboard.jsx
│       ├── ProductManagement.jsx
│       ├── OrderManagement.jsx
│       ├── CustomerManagement.jsx
│       ├── VoucherManagement.jsx
│       └── Reports.jsx
├── pages/
│   ├── Home.jsx
│   ├── Shop.jsx
│   ├── ProductDetail.jsx
│   ├── Cart.jsx
│   ├── Checkout.jsx
│   ├── OrderTracking.jsx
│   └── Admin/
│       └── AdminLayout.jsx
├── services/
│   ├── api.js
│   ├── authService.js
│   ├── productService.js
│   ├── orderService.js
│   └── adminService.js
├── redux/
│   ├── store.js
│   ├── slices/
│   │   ├── authSlice.js
│   │   ├── cartSlice.js
│   │   └── productSlice.js
│   └── actions/
├── utils/
│   ├── constants.js
│   ├── helpers.js
│   └── validators.js
└── App.jsx
```

---

### 4.4 Security Requirements

- ✅ HTTPS (SSL Certificate)
- ✅ JWT Authentication with refresh tokens
- ✅ Password hashing (BCrypt)
- ✅ Input validation and sanitization
- ✅ SQL injection prevention (ORM / Parameterized queries)
- ✅ XSS protection
- ✅ CSRF protection
- ✅ Rate limiting
- ✅ Secure payment gateway integration
- ✅ Data encryption (sensitive data)
- ✅ Role-Based Access Control (RBAC)
- ✅ Audit logging

---

### 4.5 Performance Requirements

- ✅ Page load time < 3 seconds
- ✅ API response time < 500ms
- ✅ Image optimization (lazy loading, CDN)
- ✅ Database indexing
- ✅ Caching (Redis / Memcached)
- ✅ Asset minification (CSS / JS)
- ✅ Gzip compression
- ✅ CDN for static assets
- ✅ Database query optimization

---

### 4.6 Testing Requirements

- ✅ Unit testing (Jest for Frontend, xUnit for Backend)
- ✅ Integration testing
- ✅ End-to-End (E2E) testing (Cypress / Selenium)
- ✅ API testing (Postman / Newman)
- ✅ Performance testing (JMeter)
- ✅ Security testing (OWASP)
- ✅ Cross-browser testing
- ✅ Mobile responsiveness testing

---

## 5. Conclusion

This document provides a comprehensive system analysis for the women's jewelry accessories e-commerce website, covering:

1. ✅ **Complete system survey** with 3 actors (Customer, Staff, Administrator)
2. ✅ **Detailed functional analysis** for each user role
3. ✅ **Specific business workflows** with clear implementation steps
4. ✅ **Technical requirements** covering database schema, API endpoints, and frontend component structure
5. ✅ **Best practices** for security, performance, and testing

---

**Version:** 1.1  
**Last Updated:** 02/10/2026  
**Prepared by:** System Analyst Team  
**Status:** ✅ Ready for Development
