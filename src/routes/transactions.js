import express from 'express';
import { executeQuery } from '../config/database.js';
import { authenticate } from '../middleware/auth.js';
import { 
  validateRequired, 
  validateAmount,
  validateDate,
  handleValidationErrors,
  validatePagination,
  validateUUID
} from '../middleware/validation.js';

const router = express.Router();

// Get all transactions
router.get('/', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const voucherType = req.query.voucher_type;

    let query = `
      SELECT t.*, c.name as customer_name, v.name as vendor_name, a.account_name
      FROM transactions t
      LEFT JOIN customers c ON t.customer_id = c.id
      LEFT JOIN vendors v ON t.vendor_id = v.id
      LEFT JOIN accounts a ON t.account_id = a.id
      WHERE t.company_id = ?
    `;
    let params = [companyId];

    if (voucherType) {
      query += ' AND t.voucher_type = ?';
      params.push(voucherType);
    }

    query += ' ORDER BY t.created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const transactions = await executeQuery(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM transactions WHERE company_id = ?';
    let countParams = [companyId];

    if (voucherType) {
      countQuery += ' AND voucher_type = ?';
      countParams.push(voucherType);
    }

    const totalResult = await executeQuery(countQuery, countParams);
    const total = totalResult[0].total;

    res.json({
      success: true,
      data: {
        transactions,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get transactions'
    });
  }
});

// Create transaction
router.post('/', authenticate, [
  validateDate('transaction_date'),
  validateRequired('voucher_no'),
  validateRequired('voucher_type'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const {
      customer_id,
      vendor_id,
      account_id,
      transaction_date,
      voucher_no,
      voucher_type,
      debit_amount,
      credit_amount,
      reference,
      description,
      debit_account,
      credit_account
    } = req.body;

    // Validate voucher type
    const validTypes = ['payment', 'receipt', 'journal', 'contra'];
    if (!validTypes.includes(voucher_type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid voucher type'
      });
    }

    const result = await executeQuery(
      `INSERT INTO transactions 
       (company_id, customer_id, vendor_id, account_id, transaction_date, voucher_no, 
        voucher_type, debit_amount, credit_amount, reference, description, debit_account, credit_account)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        companyId, customer_id, vendor_id, account_id, transaction_date, voucher_no,
        voucher_type, debit_amount || 0, credit_amount || 0, reference, description,
        JSON.stringify(debit_account), JSON.stringify(credit_account)
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Transaction created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create transaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create transaction'
    });
  }
});

// Payment Entries Routes
router.get('/payments', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const payments = await executeQuery(
      `SELECT pe.*, a.account_name
       FROM payment_entries pe
       JOIN accounts a ON pe.account_id = a.id
       WHERE pe.company_id = ?
       ORDER BY pe.created_at DESC LIMIT ? OFFSET ?`,
      [companyId, limit, offset]
    );

    const totalResult = await executeQuery(
      'SELECT COUNT(*) as total FROM payment_entries WHERE company_id = ?',
      [companyId]
    );

    res.json({
      success: true,
      data: {
        payments,
        pagination: {
          page,
          limit,
          total: totalResult[0].total,
          pages: Math.ceil(totalResult[0].total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get payment entries error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get payment entries'
    });
  }
});

router.post('/payments', authenticate, [
  validateRequired('party_id'),
  validateRequired('account_id'),
  validateDate('payment_date'),
  validateAmount('amount'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const {
      party_id,
      account_id,
      payment_date,
      amount,
      payment_mode,
      reference,
      description
    } = req.body;

    const result = await executeQuery(
      `INSERT INTO payment_entries 
       (company_id, party_id, account_id, payment_date, amount, payment_mode, reference, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [companyId, party_id, account_id, payment_date, amount, payment_mode || 'cash', reference, description]
    );

    res.status(201).json({
      success: true,
      message: 'Payment entry created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create payment entry error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create payment entry'
    });
  }
});

// Receipt Entries Routes
router.get('/receipts', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const receipts = await executeQuery(
      `SELECT re.*, a.account_name
       FROM receipt_entries re
       JOIN accounts a ON re.account_id = a.id
       WHERE re.company_id = ?
       ORDER BY re.created_at DESC LIMIT ? OFFSET ?`,
      [companyId, limit, offset]
    );

    const totalResult = await executeQuery(
      'SELECT COUNT(*) as total FROM receipt_entries WHERE company_id = ?',
      [companyId]
    );

    res.json({
      success: true,
      data: {
        receipts,
        pagination: {
          page,
          limit,
          total: totalResult[0].total,
          pages: Math.ceil(totalResult[0].total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get receipt entries error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get receipt entries'
    });
  }
});

router.post('/receipts', authenticate, [
  validateRequired('party_id'),
  validateRequired('account_id'),
  validateDate('receipt_date'),
  validateAmount('amount'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const {
      party_id,
      account_id,
      receipt_date,
      amount,
      receipt_mode,
      reference,
      description
    } = req.body;

    const result = await executeQuery(
      `INSERT INTO receipt_entries 
       (company_id, party_id, account_id, receipt_date, amount, receipt_mode, reference, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [companyId, party_id, account_id, receipt_date, amount, receipt_mode || 'cash', reference, description]
    );

    res.status(201).json({
      success: true,
      message: 'Receipt entry created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create receipt entry error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create receipt entry'
    });
  }
});

// Journal Entries Routes
router.get('/journal', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const entries = await executeQuery(
      'SELECT * FROM journal_entries WHERE company_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [companyId, limit, offset]
    );

    const totalResult = await executeQuery(
      'SELECT COUNT(*) as total FROM journal_entries WHERE company_id = ?',
      [companyId]
    );

    res.json({
      success: true,
      data: {
        entries,
        pagination: {
          page,
          limit,
          total: totalResult[0].total,
          pages: Math.ceil(totalResult[0].total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get journal entries error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get journal entries'
    });
  }
});

router.post('/journal', authenticate, [
  validateRequired('entry_no'),
  validateDate('entry_date'),
  validateAmount('total_debit'),
  validateAmount('total_credit'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const {
      entry_no,
      entry_date,
      description,
      line_items,
      total_debit,
      total_credit
    } = req.body;

    // Validate that debits equal credits
    if (parseFloat(total_debit) !== parseFloat(total_credit)) {
      return res.status(400).json({
        success: false,
        message: 'Total debits must equal total credits'
      });
    }

    const result = await executeQuery(
      `INSERT INTO journal_entries 
       (company_id, entry_no, entry_date, description, line_items, total_debit, total_credit)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [companyId, entry_no, entry_date, description, JSON.stringify(line_items), total_debit, total_credit]
    );

    res.status(201).json({
      success: true,
      message: 'Journal entry created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create journal entry error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create journal entry'
    });
  }
});

export default router;