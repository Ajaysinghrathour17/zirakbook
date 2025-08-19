import express from 'express';
import { executeQuery } from '../config/database.js';
import { authenticate } from '../middleware/auth.js';
import { 
  validateRequired, 
  validateAmount,
  handleValidationErrors,
  validatePagination,
  validateUUID
} from '../middleware/validation.js';

const router = express.Router();

// Get all POS transactions
router.get('/transactions', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const transactions = await executeQuery(
      `SELECT pt.*, c.name as customer_name
       FROM pos_transactions pt
       LEFT JOIN customers c ON pt.customer_id = c.id
       WHERE pt.company_id = ?
       ORDER BY pt.created_at DESC LIMIT ? OFFSET ?`,
      [companyId, limit, offset]
    );

    const totalResult = await executeQuery(
      'SELECT COUNT(*) as total FROM pos_transactions WHERE company_id = ?',
      [companyId]
    );

    res.json({
      success: true,
      data: {
        transactions,
        pagination: {
          page,
          limit,
          total: totalResult[0].total,
          pages: Math.ceil(totalResult[0].total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get POS transactions error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get POS transactions'
    });
  }
});

// Get POS transaction by ID
router.get('/transactions/:id', authenticate, [
  validateUUID('id'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const transactionId = req.params.id;

    const transactions = await executeQuery(
      `SELECT pt.*, c.name as customer_name
       FROM pos_transactions pt
       LEFT JOIN customers c ON pt.customer_id = c.id
       WHERE pt.id = ? AND pt.company_id = ?`,
      [transactionId, companyId]
    );

    if (transactions.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'POS transaction not found'
      });
    }

    res.json({
      success: true,
      data: transactions[0]
    });
  } catch (error) {
    console.error('Get POS transaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get POS transaction'
    });
  }
});

// Create POS transaction
router.post('/transactions', authenticate, [
  validateRequired('transaction_no'),
  validateAmount('subtotal'),
  validateAmount('total'),
  validateAmount('amount_paid'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const {
      customer_id,
      transaction_no,
      subtotal,
      tax_amount,
      total,
      payment_method,
      amount_paid,
      amount_due,
      items
    } = req.body;

    const result = await executeQuery(
      `INSERT INTO pos_transactions 
       (company_id, customer_id, transaction_no, subtotal, tax_amount, total, 
        payment_method, amount_paid, amount_due, items)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        companyId, customer_id, transaction_no, subtotal, tax_amount || 0, total,
        payment_method || 'cash', amount_paid, amount_due || 0, JSON.stringify(items)
      ]
    );

    res.status(201).json({
      success: true,
      message: 'POS transaction created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create POS transaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create POS transaction'
    });
  }
});

// Update POS transaction status
router.put('/transactions/:id/status', authenticate, [
  validateUUID('id'),
  validateRequired('status'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const transactionId = req.params.id;
    const { status } = req.body;

    if (!['completed', 'pending', 'cancelled'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    const result = await executeQuery(
      'UPDATE pos_transactions SET status = ? WHERE id = ? AND company_id = ?',
      [status, transactionId, companyId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'POS transaction not found'
      });
    }

    res.json({
      success: true,
      message: 'POS transaction status updated successfully'
    });
  } catch (error) {
    console.error('Update POS transaction status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update POS transaction status'
    });
  }
});

// Get all POS invoices
router.get('/invoices', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const invoices = await executeQuery(
      `SELECT pi.*, pt.transaction_no
       FROM pos_invoices pi
       JOIN pos_transactions pt ON pi.pos_transaction_id = pt.id
       WHERE pi.company_id = ?
       ORDER BY pi.created_at DESC LIMIT ? OFFSET ?`,
      [companyId, limit, offset]
    );

    const totalResult = await executeQuery(
      'SELECT COUNT(*) as total FROM pos_invoices WHERE company_id = ?',
      [companyId]
    );

    res.json({
      success: true,
      data: {
        invoices,
        pagination: {
          page,
          limit,
          total: totalResult[0].total,
          pages: Math.ceil(totalResult[0].total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get POS invoices error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get POS invoices'
    });
  }
});

// Create POS invoice
router.post('/invoices', authenticate, [
  validateRequired('pos_transaction_id'),
  validateRequired('invoice_no'),
  validateAmount('amount'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const {
      pos_transaction_id,
      invoice_no,
      amount
    } = req.body;

    // Verify that the POS transaction exists and belongs to the company
    const transactions = await executeQuery(
      'SELECT id FROM pos_transactions WHERE id = ? AND company_id = ?',
      [pos_transaction_id, companyId]
    );

    if (transactions.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'POS transaction not found'
      });
    }

    const result = await executeQuery(
      `INSERT INTO pos_invoices 
       (company_id, pos_transaction_id, invoice_no, amount)
       VALUES (?, ?, ?, ?)`,
      [companyId, pos_transaction_id, invoice_no, amount]
    );

    res.status(201).json({
      success: true,
      message: 'POS invoice created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create POS invoice error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create POS invoice'
    });
  }
});

// Get POS sales summary
router.get('/summary', authenticate, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const { start_date, end_date } = req.query;

    let query = `
      SELECT 
        COUNT(*) as total_transactions,
        SUM(total) as total_sales,
        SUM(tax_amount) as total_tax,
        AVG(total) as average_sale,
        COUNT(CASE WHEN payment_method = 'cash' THEN 1 END) as cash_transactions,
        COUNT(CASE WHEN payment_method = 'card' THEN 1 END) as card_transactions,
        COUNT(CASE WHEN payment_method = 'upi' THEN 1 END) as upi_transactions,
        SUM(CASE WHEN payment_method = 'cash' THEN total ELSE 0 END) as cash_sales,
        SUM(CASE WHEN payment_method = 'card' THEN total ELSE 0 END) as card_sales,
        SUM(CASE WHEN payment_method = 'upi' THEN total ELSE 0 END) as upi_sales
      FROM pos_transactions 
      WHERE company_id = ? AND status = 'completed'
    `;
    let params = [companyId];

    if (start_date && end_date) {
      query += ' AND DATE(transaction_date) BETWEEN ? AND ?';
      params.push(start_date, end_date);
    }

    const summary = await executeQuery(query, params);

    res.json({
      success: true,
      data: summary[0]
    });
  } catch (error) {
    console.error('Get POS summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get POS summary'
    });
  }
});

export default router;