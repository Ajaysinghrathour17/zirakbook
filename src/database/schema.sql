-- ZirakBooks Complete Database Schema
-- MySQL Database Schema for Accounting Software

-- Drop existing tables if they exist (in reverse order of dependencies)
DROP TABLE IF EXISTS plan_requests;
DROP TABLE IF EXISTS subscription_plans;
DROP TABLE IF EXISTS plan_modules;
DROP TABLE IF EXISTS pos_invoices;
DROP TABLE IF EXISTS pos_transactions;
DROP TABLE IF EXISTS tds_tcs;
DROP TABLE IF EXISTS eway_bills;
DROP TABLE IF EXISTS tax_reports;
DROP TABLE IF EXISTS gst_returns;
DROP TABLE IF EXISTS journal_entries;
DROP TABLE IF EXISTS receipt_entries;
DROP TABLE IF EXISTS payment_entries;
DROP TABLE IF EXISTS transactions;
DROP TABLE IF EXISTS delivery_challans;
DROP TABLE IF EXISTS sales_returns;
DROP TABLE IF EXISTS purchase_returns;
DROP TABLE IF EXISTS sales_invoices;
DROP TABLE IF EXISTS purchase_invoices;
DROP TABLE IF EXISTS quotations_purchase;
DROP TABLE IF EXISTS quotations_sales;
DROP TABLE IF EXISTS purchase_orders;
DROP TABLE IF EXISTS sales_orders;
DROP TABLE IF EXISTS stock_transfers;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS brands;
DROP TABLE IF EXISTS warehouses;
DROP TABLE IF EXISTS units_of_measure;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS accounts;
DROP TABLE IF EXISTS vendors;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS roles;
DROP TABLE IF EXISTS companies;

-- Create Companies table
CREATE TABLE companies (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    plan VARCHAR(100) DEFAULT 'free',
    avatar TEXT,
    creation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expired_date DATE,
    user_count INT DEFAULT 0,
    status ENUM('active', 'inactive', 'suspended') DEFAULT 'active',
    gstin VARCHAR(15),
    pan VARCHAR(10),
    address_line1 TEXT,
    address_line2 TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    pincode VARCHAR(10),
    country VARCHAR(100) DEFAULT 'India',
    phone VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_companies_email (email),
    INDEX idx_companies_status (status)
);

-- Create Roles table
CREATE TABLE roles (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    name VARCHAR(100) NOT NULL,
    user_count INT DEFAULT 0,
    permissions JSON,
    last_modified TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    type ENUM('admin', 'user', 'manager', 'accountant') DEFAULT 'user',
    is_active BOOLEAN DEFAULT TRUE,
    module_permissions JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    INDEX idx_roles_company (company_id),
    INDEX idx_roles_type (type)
);

-- Create Users table
CREATE TABLE users (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    email VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'user', 'manager', 'accountant') DEFAULT 'user',
    status ENUM('active', 'inactive', 'suspended') DEFAULT 'active',
    img TEXT,
    last_login TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    UNIQUE KEY unique_email_company (email, company_id),
    INDEX idx_users_company (company_id),
    INDEX idx_users_email (email),
    INDEX idx_users_status (status)
);

-- Create Customers table
CREATE TABLE customers (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(20),
    contact VARCHAR(255),
    balance DECIMAL(15,2) DEFAULT 0.00,
    tax_number VARCHAR(50),
    account_type ENUM('debtor', 'creditor') DEFAULT 'debtor',
    credit_period INT DEFAULT 0,
    gstin VARCHAR(15),
    gst_type ENUM('registered', 'unregistered', 'composition') DEFAULT 'unregistered',
    tax_enabled BOOLEAN DEFAULT FALSE,
    billing_address JSON,
    shipping_address JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    INDEX idx_customers_company (company_id),
    INDEX idx_customers_email (email),
    INDEX idx_customers_gstin (gstin)
);

-- Create Vendors table
CREATE TABLE vendors (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(20),
    payable DECIMAL(15,2) DEFAULT 0.00,
    address TEXT,
    account_type ENUM('creditor', 'debtor') DEFAULT 'creditor',
    tax_number VARCHAR(50),
    credit_period INT DEFAULT 0,
    bank_details JSON,
    gstin VARCHAR(15),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    INDEX idx_vendors_company (company_id),
    INDEX idx_vendors_email (email),
    INDEX idx_vendors_gstin (gstin)
);

-- Create Accounts (Chart of Accounts) table
CREATE TABLE accounts (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    account_type ENUM('asset', 'liability', 'equity', 'income', 'expense') NOT NULL,
    account_name VARCHAR(255) NOT NULL,
    account_code VARCHAR(50) NOT NULL,
    opening_balance DECIMAL(15,2) DEFAULT 0.00,
    current_balance DECIMAL(15,2) DEFAULT 0.00,
    parent_account CHAR(36),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (parent_account) REFERENCES accounts(id) ON DELETE SET NULL,
    UNIQUE KEY unique_account_code_company (account_code, company_id),
    INDEX idx_accounts_company (company_id),
    INDEX idx_accounts_type (account_type),
    INDEX idx_accounts_code (account_code)
);

-- Create Categories table
CREATE TABLE categories (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    INDEX idx_categories_company (company_id)
);

-- Create Units of Measure table
CREATE TABLE units_of_measure (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    name VARCHAR(100) NOT NULL,
    abbreviation VARCHAR(10) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    INDEX idx_units_company (company_id)
);

-- Create Warehouses table
CREATE TABLE warehouses (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    location VARCHAR(255),
    address_line1 TEXT,
    address_line2 TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    pincode VARCHAR(10),
    country VARCHAR(100) DEFAULT 'India',
    total_stocks INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    INDEX idx_warehouses_company (company_id)
);

-- Create Brands table
CREATE TABLE brands (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    INDEX idx_brands_company (company_id)
);

-- Create Products table
CREATE TABLE products (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    category_id CHAR(36),
    unit_id CHAR(36),
    warehouse_id CHAR(36),
    brand_id CHAR(36),
    item_name VARCHAR(255) NOT NULL,
    hsn VARCHAR(20),
    barcode VARCHAR(100),
    description TEXT,
    quantity INT DEFAULT 0,
    cost DECIMAL(15,2) DEFAULT 0.00,
    value DECIMAL(15,2) DEFAULT 0.00,
    min_qty INT DEFAULT 0,
    tax_account VARCHAR(100),
    purchase_price_exclusive DECIMAL(15,2) DEFAULT 0.00,
    purchase_price_inclusive DECIMAL(15,2) DEFAULT 0.00,
    sale_price_exclusive DECIMAL(15,2) DEFAULT 0.00,
    sale_price_inclusive DECIMAL(15,2) DEFAULT 0.00,
    discount DECIMAL(5,2) DEFAULT 0.00,
    item_type ENUM('product', 'service') DEFAULT 'product',
    status ENUM('active', 'inactive') DEFAULT 'active',
    image TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
    FOREIGN KEY (unit_id) REFERENCES units_of_measure(id) ON DELETE SET NULL,
    FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE SET NULL,
    FOREIGN KEY (brand_id) REFERENCES brands(id) ON DELETE SET NULL,
    INDEX idx_products_company (company_id),
    INDEX idx_products_category (category_id),
    INDEX idx_products_hsn (hsn),
    INDEX idx_products_barcode (barcode),
    INDEX idx_products_status (status)
);

-- Create Stock Transfers table
CREATE TABLE stock_transfers (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    product_id CHAR(36) NOT NULL,
    from_warehouse_id CHAR(36) NOT NULL,
    to_warehouse_id CHAR(36) NOT NULL,
    quantity INT NOT NULL,
    transfer_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('pending', 'completed', 'cancelled') DEFAULT 'pending',
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (from_warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE,
    FOREIGN KEY (to_warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE,
    INDEX idx_stock_transfers_company (company_id),
    INDEX idx_stock_transfers_product (product_id),
    INDEX idx_stock_transfers_status (status)
);

-- Create Sales Orders table
CREATE TABLE sales_orders (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    customer_id CHAR(36) NOT NULL,
    quotation_id CHAR(36),
    order_no VARCHAR(100) NOT NULL,
    order_date DATE NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    status ENUM('draft', 'confirmed', 'delivered', 'cancelled') DEFAULT 'draft',
    quotation JSON,
    sales_order JSON,
    invoice JSON,
    payment JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
    UNIQUE KEY unique_order_no_company (order_no, company_id),
    INDEX idx_sales_orders_company (company_id),
    INDEX idx_sales_orders_customer (customer_id),
    INDEX idx_sales_orders_status (status)
);

-- Create Quotations Sales table
CREATE TABLE quotations_sales (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    customer_id CHAR(36) NOT NULL,
    quotation_no VARCHAR(100) NOT NULL,
    quotation_date DATE NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    status ENUM('draft', 'sent', 'accepted', 'rejected', 'expired') DEFAULT 'draft',
    valid_till DATE,
    items JSON,
    terms TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
    UNIQUE KEY unique_quotation_no_company (quotation_no, company_id),
    INDEX idx_quotations_sales_company (company_id),
    INDEX idx_quotations_sales_customer (customer_id),
    INDEX idx_quotations_sales_status (status)
);

-- Create Sales Invoices table
CREATE TABLE sales_invoices (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    customer_id CHAR(36) NOT NULL,
    sales_order_id CHAR(36),
    invoice_no VARCHAR(100) NOT NULL,
    invoice_date DATE NOT NULL,
    total_amount DECIMAL(15,2) NOT NULL,
    tax_amount DECIMAL(15,2) DEFAULT 0.00,
    grand_total DECIMAL(15,2) NOT NULL,
    status ENUM('draft', 'sent', 'paid', 'overdue', 'cancelled') DEFAULT 'draft',
    items JSON,
    terms TEXT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
    FOREIGN KEY (sales_order_id) REFERENCES sales_orders(id) ON DELETE SET NULL,
    UNIQUE KEY unique_invoice_no_company (invoice_no, company_id),
    INDEX idx_sales_invoices_company (company_id),
    INDEX idx_sales_invoices_customer (customer_id),
    INDEX idx_sales_invoices_status (status),
    INDEX idx_sales_invoices_date (invoice_date)
);

-- Create Purchase Orders table
CREATE TABLE purchase_orders (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    vendor_id CHAR(36) NOT NULL,
    quotation_id CHAR(36),
    order_no VARCHAR(100) NOT NULL,
    order_date DATE NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    status ENUM('draft', 'confirmed', 'received', 'cancelled') DEFAULT 'draft',
    quotation JSON,
    purchase_order JSON,
    invoice JSON,
    payment JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE,
    UNIQUE KEY unique_purchase_order_no_company (order_no, company_id),
    INDEX idx_purchase_orders_company (company_id),
    INDEX idx_purchase_orders_vendor (vendor_id),
    INDEX idx_purchase_orders_status (status)
);

-- Create Quotations Purchase table
CREATE TABLE quotations_purchase (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    vendor_id CHAR(36) NOT NULL,
    quotation_no VARCHAR(100) NOT NULL,
    quotation_date DATE NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    status ENUM('draft', 'sent', 'accepted', 'rejected', 'expired') DEFAULT 'draft',
    valid_till DATE,
    items JSON,
    terms TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE,
    UNIQUE KEY unique_purchase_quotation_no_company (quotation_no, company_id),
    INDEX idx_quotations_purchase_company (company_id),
    INDEX idx_quotations_purchase_vendor (vendor_id),
    INDEX idx_quotations_purchase_status (status)
);

-- Create Purchase Invoices table
CREATE TABLE purchase_invoices (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    vendor_id CHAR(36) NOT NULL,
    purchase_order_id CHAR(36),
    invoice_no VARCHAR(100) NOT NULL,
    invoice_date DATE NOT NULL,
    total_amount DECIMAL(15,2) NOT NULL,
    tax_amount DECIMAL(15,2) DEFAULT 0.00,
    grand_total DECIMAL(15,2) NOT NULL,
    status ENUM('draft', 'received', 'paid', 'overdue', 'cancelled') DEFAULT 'draft',
    items JSON,
    terms TEXT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE,
    FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders(id) ON DELETE SET NULL,
    UNIQUE KEY unique_purchase_invoice_no_company (invoice_no, company_id),
    INDEX idx_purchase_invoices_company (company_id),
    INDEX idx_purchase_invoices_vendor (vendor_id),
    INDEX idx_purchase_invoices_status (status),
    INDEX idx_purchase_invoices_date (invoice_date)
);

-- Create Sales Returns table
CREATE TABLE sales_returns (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    customer_id CHAR(36) NOT NULL,
    invoice_id CHAR(36) NOT NULL,
    return_no VARCHAR(100) NOT NULL,
    return_date DATE NOT NULL,
    items INT DEFAULT 0,
    amount DECIMAL(15,2) NOT NULL,
    status ENUM('draft', 'processed', 'refunded') DEFAULT 'draft',
    return_type ENUM('full', 'partial') DEFAULT 'partial',
    reason TEXT,
    warehouse VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
    FOREIGN KEY (invoice_id) REFERENCES sales_invoices(id) ON DELETE CASCADE,
    UNIQUE KEY unique_sales_return_no_company (return_no, company_id),
    INDEX idx_sales_returns_company (company_id),
    INDEX idx_sales_returns_customer (customer_id),
    INDEX idx_sales_returns_invoice (invoice_id)
);

-- Create Purchase Returns table
CREATE TABLE purchase_returns (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    vendor_id CHAR(36) NOT NULL,
    invoice_id CHAR(36) NOT NULL,
    return_no VARCHAR(100) NOT NULL,
    return_date DATE NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    status ENUM('draft', 'processed', 'refunded') DEFAULT 'draft',
    reason TEXT,
    description TEXT,
    warehouse VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE,
    FOREIGN KEY (invoice_id) REFERENCES purchase_invoices(id) ON DELETE CASCADE,
    UNIQUE KEY unique_purchase_return_no_company (return_no, company_id),
    INDEX idx_purchase_returns_company (company_id),
    INDEX idx_purchase_returns_vendor (vendor_id),
    INDEX idx_purchase_returns_invoice (invoice_id)
);

-- Create Delivery Challans table
CREATE TABLE delivery_challans (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    customer_id CHAR(36) NOT NULL,
    sales_order_id CHAR(36),
    challan_no VARCHAR(100) NOT NULL,
    delivery_date DATE NOT NULL,
    items INT DEFAULT 0,
    amount DECIMAL(15,2) NOT NULL,
    status ENUM('draft', 'delivered', 'cancelled') DEFAULT 'draft',
    delivery_address TEXT,
    contact_person VARCHAR(255),
    contact_phone VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
    FOREIGN KEY (sales_order_id) REFERENCES sales_orders(id) ON DELETE SET NULL,
    UNIQUE KEY unique_challan_no_company (challan_no, company_id),
    INDEX idx_delivery_challans_company (company_id),
    INDEX idx_delivery_challans_customer (customer_id)
);

-- Create Transactions table
CREATE TABLE transactions (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    customer_id CHAR(36),
    vendor_id CHAR(36),
    account_id CHAR(36),
    transaction_date DATE NOT NULL,
    voucher_no VARCHAR(100) NOT NULL,
    voucher_type ENUM('payment', 'receipt', 'journal', 'contra') NOT NULL,
    debit_amount DECIMAL(15,2) DEFAULT 0.00,
    credit_amount DECIMAL(15,2) DEFAULT 0.00,
    reference VARCHAR(255),
    description TEXT,
    debit_account JSON,
    credit_account JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
    FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE SET NULL,
    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE SET NULL,
    INDEX idx_transactions_company (company_id),
    INDEX idx_transactions_date (transaction_date),
    INDEX idx_transactions_voucher_type (voucher_type),
    INDEX idx_transactions_voucher_no (voucher_no)
);

-- Create Payment Entries table
CREATE TABLE payment_entries (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    party_id CHAR(36) NOT NULL,
    account_id CHAR(36) NOT NULL,
    payment_date DATE NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    payment_mode ENUM('cash', 'bank', 'card', 'upi', 'cheque') DEFAULT 'cash',
    reference VARCHAR(255),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE,
    INDEX idx_payment_entries_company (company_id),
    INDEX idx_payment_entries_date (payment_date),
    INDEX idx_payment_entries_mode (payment_mode)
);

-- Create Receipt Entries table
CREATE TABLE receipt_entries (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    party_id CHAR(36) NOT NULL,
    account_id CHAR(36) NOT NULL,
    receipt_date DATE NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    receipt_mode ENUM('cash', 'bank', 'card', 'upi', 'cheque') DEFAULT 'cash',
    reference VARCHAR(255),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE,
    INDEX idx_receipt_entries_company (company_id),
    INDEX idx_receipt_entries_date (receipt_date),
    INDEX idx_receipt_entries_mode (receipt_mode)
);

-- Create Journal Entries table
CREATE TABLE journal_entries (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    entry_no VARCHAR(100) NOT NULL,
    entry_date DATE NOT NULL,
    description TEXT,
    line_items JSON,
    total_debit DECIMAL(15,2) NOT NULL,
    total_credit DECIMAL(15,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    UNIQUE KEY unique_journal_entry_no_company (entry_no, company_id),
    INDEX idx_journal_entries_company (company_id),
    INDEX idx_journal_entries_date (entry_date)
);

-- Create GST Returns table
CREATE TABLE gst_returns (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    period VARCHAR(20) NOT NULL,
    type ENUM('GSTR1', 'GSTR2', 'GSTR3B', 'GSTR4', 'GSTR9') NOT NULL,
    due_date DATE NOT NULL,
    value DECIMAL(15,2) DEFAULT 0.00,
    igst DECIMAL(15,2) DEFAULT 0.00,
    cgst DECIMAL(15,2) DEFAULT 0.00,
    sgst DECIMAL(15,2) DEFAULT 0.00,
    status ENUM('draft', 'filed', 'pending') DEFAULT 'draft',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    INDEX idx_gst_returns_company (company_id),
    INDEX idx_gst_returns_period (period),
    INDEX idx_gst_returns_type (type)
);

-- Create Tax Reports table
CREATE TABLE tax_reports (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    report_type ENUM('GST', 'TDS', 'TCS') NOT NULL,
    period VARCHAR(20) NOT NULL,
    taxable_amount DECIMAL(15,2) DEFAULT 0.00,
    tax_amount DECIMAL(15,2) DEFAULT 0.00,
    generated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    INDEX idx_tax_reports_company (company_id),
    INDEX idx_tax_reports_type (report_type),
    INDEX idx_tax_reports_period (period)
);

-- Create E-Way Bills table
CREATE TABLE eway_bills (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    invoice_id CHAR(36) NOT NULL,
    eway_bill_no VARCHAR(50) NOT NULL,
    generated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('active', 'cancelled', 'expired') DEFAULT 'active',
    transport_mode ENUM('road', 'rail', 'air', 'ship') DEFAULT 'road',
    vehicle_no VARCHAR(20),
    distance INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (invoice_id) REFERENCES sales_invoices(id) ON DELETE CASCADE,
    UNIQUE KEY unique_eway_bill_no (eway_bill_no),
    INDEX idx_eway_bills_company (company_id),
    INDEX idx_eway_bills_invoice (invoice_id)
);

-- Create TDS/TCS table
CREATE TABLE tds_tcs (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    transaction_id CHAR(36) NOT NULL,
    type ENUM('TDS', 'TCS') NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    rate DECIMAL(5,2) NOT NULL,
    deduction_date DATE NOT NULL,
    status ENUM('deducted', 'deposited', 'pending') DEFAULT 'deducted',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE,
    INDEX idx_tds_tcs_company (company_id),
    INDEX idx_tds_tcs_type (type),
    INDEX idx_tds_tcs_date (deduction_date)
);

-- Create POS Transactions table
CREATE TABLE pos_transactions (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    customer_id CHAR(36),
    transaction_no VARCHAR(100) NOT NULL,
    transaction_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    subtotal DECIMAL(15,2) NOT NULL,
    tax_amount DECIMAL(15,2) DEFAULT 0.00,
    total DECIMAL(15,2) NOT NULL,
    payment_method ENUM('cash', 'card', 'upi', 'wallet') DEFAULT 'cash',
    amount_paid DECIMAL(15,2) NOT NULL,
    amount_due DECIMAL(15,2) DEFAULT 0.00,
    status ENUM('completed', 'pending', 'cancelled') DEFAULT 'completed',
    items JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
    UNIQUE KEY unique_pos_transaction_no_company (transaction_no, company_id),
    INDEX idx_pos_transactions_company (company_id),
    INDEX idx_pos_transactions_date (transaction_date),
    INDEX idx_pos_transactions_method (payment_method)
);

-- Create POS Invoices table
CREATE TABLE pos_invoices (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    pos_transaction_id CHAR(36) NOT NULL,
    invoice_no VARCHAR(100) NOT NULL,
    invoice_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    amount DECIMAL(15,2) NOT NULL,
    status ENUM('generated', 'printed', 'emailed') DEFAULT 'generated',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (pos_transaction_id) REFERENCES pos_transactions(id) ON DELETE CASCADE,
    UNIQUE KEY unique_pos_invoice_no_company (invoice_no, company_id),
    INDEX idx_pos_invoices_company (company_id),
    INDEX idx_pos_invoices_transaction (pos_transaction_id)
);

-- Create Plan Modules table
CREATE TABLE plan_modules (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    name VARCHAR(100) NOT NULL UNIQUE,
    default_price DECIMAL(10,2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create Subscription Plans table
CREATE TABLE subscription_plans (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    name VARCHAR(100) NOT NULL,
    base_price DECIMAL(10,2) NOT NULL,
    billing ENUM('monthly', 'yearly') DEFAULT 'monthly',
    status ENUM('active', 'inactive') DEFAULT 'active',
    subscribers INT DEFAULT 0,
    descriptions JSON,
    selected_modules JSON,
    invoice_limit INT DEFAULT 100,
    additional_invoice_price DECIMAL(10,2) DEFAULT 0.00,
    user_limit INT DEFAULT 1,
    storage_capacity VARCHAR(20) DEFAULT '1GB',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_subscription_plans_status (status)
);

-- Create Plan Requests table
CREATE TABLE plan_requests (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    company_id CHAR(36) NOT NULL,
    plan_id CHAR(36) NOT NULL,
    company VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    plan VARCHAR(100) NOT NULL,
    billing ENUM('monthly', 'yearly') DEFAULT 'monthly',
    request_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (plan_id) REFERENCES subscription_plans(id) ON DELETE CASCADE,
    INDEX idx_plan_requests_company (company_id),
    INDEX idx_plan_requests_plan (plan_id),
    INDEX idx_plan_requests_status (status)
);

-- Insert default plan modules
INSERT INTO plan_modules (name, default_price) VALUES
('Accounting', 0.00),
('Inventory Management', 10.00),
('Sales Management', 15.00),
('Purchase Management', 15.00),
('GST & Tax Management', 20.00),
('Reports & Analytics', 10.00),
('POS System', 25.00),
('Multi-User Access', 5.00),
('API Access', 30.00),
('Advanced Reports', 15.00);

-- Insert default subscription plans
INSERT INTO subscription_plans (name, base_price, billing, descriptions, selected_modules, invoice_limit, user_limit, storage_capacity) VALUES
('Free Plan', 0.00, 'monthly', 
 JSON_ARRAY('Basic accounting features', 'Up to 10 invoices per month', 'Single user access', '100MB storage'),
 JSON_ARRAY('Accounting'),
 10, 1, '100MB'),

('Starter Plan', 299.00, 'monthly',
 JSON_ARRAY('Complete accounting solution', 'Up to 100 invoices per month', 'Up to 3 users', '1GB storage', 'Basic inventory management'),
 JSON_ARRAY('Accounting', 'Inventory Management', 'Reports & Analytics'),
 100, 3, '1GB'),

('Professional Plan', 599.00, 'monthly',
 JSON_ARRAY('Advanced business features', 'Up to 500 invoices per month', 'Up to 10 users', '5GB storage', 'GST compliance', 'Sales & Purchase management'),
 JSON_ARRAY('Accounting', 'Inventory Management', 'Sales Management', 'Purchase Management', 'GST & Tax Management', 'Reports & Analytics', 'Multi-User Access'),
 500, 10, '5GB'),

('Enterprise Plan', 1299.00, 'monthly',
 JSON_ARRAY('Complete business solution', 'Unlimited invoices', 'Unlimited users', '50GB storage', 'POS system', 'API access', 'Advanced reports'),
 JSON_ARRAY('Accounting', 'Inventory Management', 'Sales Management', 'Purchase Management', 'GST & Tax Management', 'Reports & Analytics', 'POS System', 'Multi-User Access', 'API Access', 'Advanced Reports'),
 -1, -1, '50GB');

-- Create indexes for better performance
CREATE INDEX idx_companies_created_at ON companies(created_at);
CREATE INDEX idx_users_created_at ON users(created_at);
CREATE INDEX idx_customers_created_at ON customers(created_at);
CREATE INDEX idx_vendors_created_at ON vendors(created_at);
CREATE INDEX idx_products_created_at ON products(created_at);
CREATE INDEX idx_sales_invoices_created_at ON sales_invoices(created_at);
CREATE INDEX idx_purchase_invoices_created_at ON purchase_invoices(created_at);
CREATE INDEX idx_transactions_created_at ON transactions(created_at);
CREATE INDEX idx_pos_transactions_created_at ON pos_transactions(created_at);

-- Add some sample data for testing (optional)
-- You can uncomment these if you want sample data


-- Sample company
INSERT INTO companies (name, email, gstin, pan, city, state, country) VALUES
('Sample Company Ltd', 'admin@samplecompany.com', '27AAAAA0000A1Z5', 'AAAAA0000A', 'Mumbai', 'Maharashtra', 'India');

-- Sample admin user (password: 'password123')
INSERT INTO users (company_id, name, email, password, role) VALUES
((SELECT id FROM companies WHERE email = 'admin@samplecompany.com'), 
 'Admin User', 'admin@samplecompany.com', 
 '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VcSAg/9qm', 'admin');

-- Sample chart of accounts
INSERT INTO accounts (company_id, account_type, account_name, account_code, opening_balance) VALUES
((SELECT id FROM companies WHERE email = 'admin@samplecompany.com'), 'asset', 'Cash', '1001', 10000.00),
((SELECT id FROM companies WHERE email = 'admin@samplecompany.com'), 'asset', 'Bank Account', '1002', 50000.00),
((SELECT id FROM companies WHERE email = 'admin@samplecompany.com'), 'asset', 'Accounts Receivable', '1003', 0.00),
((SELECT id FROM companies WHERE email = 'admin@samplecompany.com'), 'liability', 'Accounts Payable', '2001', 0.00),
((SELECT id FROM companies WHERE email = 'admin@samplecompany.com'), 'equity', 'Owner Equity', '3001', 60000.00),
((SELECT id FROM companies WHERE email = 'admin@samplecompany.com'), 'income', 'Sales Revenue', '4001', 0.00),
((SELECT id FROM companies WHERE email = 'admin@samplecompany.com'), 'expense', 'Office Expenses', '5001', 0.00);
