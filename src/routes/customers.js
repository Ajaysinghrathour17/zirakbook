import express from 'express';
import { executeQuery } from '../config/database.js';
import { authenticate } from '../middleware/auth.js';
import { 
  validateRequired, 
  validateOptionalEmail,
  validateOptionalPhone,
  handleValidationErrors,
  validatePagination,
  validateUUID
} from '../middleware/validation.js';

const router = express.Router();

// Get all customers
router.get('/', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const search = req.query.search || '';

    let query = 'SELECT * FROM customers WHERE company_id = ?';
    let params = [companyId];

    if (search) {
      query += ' AND (name LIKE ? OR email LIKE ? OR phone LIKE ?)';
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const customers = await executeQuery(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM customers WHERE company_id = ?';
    let countParams = [companyId];

    if (search) {
      countQuery += ' AND (name LIKE ? OR email LIKE ? OR phone LIKE ?)';
      const searchParam = `%${search}%`;
      countParams.push(searchParam, searchParam, searchParam);
    }

    const totalResult = await executeQuery(countQuery, countParams);
    const total = totalResult[0].total;

    res.json({
      success: true,
      data: {
        customers,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get customers error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get customers'
    });
  }
});

// Get customer by ID
router.get('/:id', authenticate, [
  validateUUID('id'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const customerId = req.params.id;

    const customers = await executeQuery(
      'SELECT * FROM customers WHERE id = ? AND company_id = ?',
      [customerId, companyId]
    );

    if (customers.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    res.json({
      success: true,
      data: customers[0]
    });
  } catch (error) {
    console.error('Get customer error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get customer'
    });
  }
});

// Create customer
router.post('/', authenticate, [
  validateRequired('name'),
  validateOptionalEmail(),
  validateOptionalPhone(),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const {
      name,
      email,
      phone,
      contact,
      balance,
      tax_number,
      account_type,
      credit_period,
      gstin,
      gst_type,
      tax_enabled,
      billing_address,
      shipping_address
    } = req.body;

    const result = await executeQuery(
      `INSERT INTO customers 
       (company_id, name, email, phone, contact, balance, tax_number, 
        account_type, credit_period, gstin, gst_type, tax_enabled, 
        billing_address, shipping_address)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        companyId, name, email, phone, contact, balance || 0,
        tax_number, account_type || 'debtor', credit_period || 0,
        gstin, gst_type || 'unregistered', tax_enabled || false,
        JSON.stringify(billing_address), JSON.stringify(shipping_address)
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Customer created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create customer error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create customer'
    });
  }
});

// Update customer
router.put('/:id', authenticate, [
  validateUUID('id'),
  validateRequired('name'),
  validateOptionalEmail(),
  validateOptionalPhone(),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const customerId = req.params.id;
    const {
      name,
      email,
      phone,
      contact,
      balance,
      tax_number,
      account_type,
      credit_period,
      gstin,
      gst_type,
      tax_enabled,
      billing_address,
      shipping_address
    } = req.body;

    const result = await executeQuery(
      `UPDATE customers SET 
       name = ?, email = ?, phone = ?, contact = ?, balance = ?, tax_number = ?,
       account_type = ?, credit_period = ?, gstin = ?, gst_type = ?, tax_enabled = ?,
       billing_address = ?, shipping_address = ?
       WHERE id = ? AND company_id = ?`,
      [
        name, email, phone, contact, balance || 0, tax_number,
        account_type || 'debtor', credit_period || 0, gstin,
        gst_type || 'unregistered', tax_enabled || false,
        JSON.stringify(billing_address), JSON.stringify(shipping_address),
        customerId, companyId
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    res.json({
      success: true,
      message: 'Customer updated successfully'
    });
  } catch (error) {
    console.error('Update customer error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update customer'
    });
  }
});

// Delete customer
router.delete('/:id', authenticate, [
  validateUUID('id'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const customerId = req.params.id;

    // Check if customer has related transactions
    const transactions = await executeQuery(
      'SELECT COUNT(*) as count FROM sales_invoices WHERE customer_id = ? AND company_id = ?',
      [customerId, companyId]
    );

    if (transactions[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete customer with existing transactions'
      });
    }

    const result = await executeQuery(
      'DELETE FROM customers WHERE id = ? AND company_id = ?',
      [customerId, companyId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    res.json({
      success: true,
      message: 'Customer deleted successfully'
    });
  } catch (error) {
    console.error('Delete customer error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete customer'
    });
  }
});

// Get customer balance
router.get('/:id/balance', authenticate, [
  validateUUID('id'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const customerId = req.params.id;

    const result = await executeQuery(
      `SELECT 
         c.balance as opening_balance,
         COALESCE(SUM(CASE WHEN si.status = 'paid' THEN si.grand_total ELSE 0 END), 0) as total_invoiced,
         COALESCE(SUM(CASE WHEN si.status != 'paid' THEN si.grand_total ELSE 0 END), 0) as outstanding
       FROM customers c
       LEFT JOIN sales_invoices si ON c.id = si.customer_id
       WHERE c.id = ? AND c.company_id = ?
       GROUP BY c.id`,
      [customerId, companyId]
    );

    if (result.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    const balance = result[0];
    balance.current_balance = parseFloat(balance.opening_balance) + parseFloat(balance.outstanding);

    res.json({
      success: true,
      data: balance
    });
  } catch (error) {
    console.error('Get customer balance error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get customer balance'
    });
  }
});

export default router;