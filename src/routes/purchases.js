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

// Purchase Quotations Routes
router.get('/quotations', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const quotations = await executeQuery(
      `SELECT q.*, v.name as vendor_name 
       FROM quotations_purchase q
       JOIN vendors v ON q.vendor_id = v.id
       WHERE q.company_id = ?
       ORDER BY q.created_at DESC LIMIT ? OFFSET ?`,
      [companyId, limit, offset]
    );

    const totalResult = await executeQuery(
      'SELECT COUNT(*) as total FROM quotations_purchase WHERE company_id = ?',
      [companyId]
    );

    res.json({
      success: true,
      data: {
        quotations,
        pagination: {
          page,
          limit,
          total: totalResult[0].total,
          pages: Math.ceil(totalResult[0].total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get purchase quotations error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get purchase quotations'
    });
  }
});

router.post('/quotations', authenticate, [
  validateRequired('vendor_id'),
  validateRequired('quotation_no'),
  validateDate('quotation_date'),
  validateAmount('amount'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const {
      vendor_id,
      quotation_no,
      quotation_date,
      amount,
      valid_till,
      items,
      terms
    } = req.body;

    const result = await executeQuery(
      `INSERT INTO quotations_purchase 
       (company_id, vendor_id, quotation_no, quotation_date, amount, valid_till, items, terms)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [companyId, vendor_id, quotation_no, quotation_date, amount, valid_till, JSON.stringify(items), terms]
    );

    res.status(201).json({
      success: true,
      message: 'Purchase quotation created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create purchase quotation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create purchase quotation'
    });
  }
});

// Purchase Orders Routes
router.get('/orders', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const orders = await executeQuery(
      `SELECT po.*, v.name as vendor_name 
       FROM purchase_orders po
       JOIN vendors v ON po.vendor_id = v.id
       WHERE po.company_id = ?
       ORDER BY po.created_at DESC LIMIT ? OFFSET ?`,
      [companyId, limit, offset]
    );

    const totalResult = await executeQuery(
      'SELECT COUNT(*) as total FROM purchase_orders WHERE company_id = ?',
      [companyId]
    );

    res.json({
      success: true,
      data: {
        orders,
        pagination: {
          page,
          limit,
          total: totalResult[0].total,
          pages: Math.ceil(totalResult[0].total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get purchase orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get purchase orders'
    });
  }
});

router.post('/orders', authenticate, [
  validateRequired('vendor_id'),
  validateRequired('order_no'),
  validateDate('order_date'),
  validateAmount('amount'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const {
      vendor_id,
      quotation_id,
      order_no,
      order_date,
      amount,
      quotation,
      purchase_order,
      invoice,
      payment
    } = req.body;

    const result = await executeQuery(
      `INSERT INTO purchase_orders 
       (company_id, vendor_id, quotation_id, order_no, order_date, amount, quotation, purchase_order, invoice, payment)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        companyId, vendor_id, quotation_id, order_no, order_date, amount,
        JSON.stringify(quotation), JSON.stringify(purchase_order), 
        JSON.stringify(invoice), JSON.stringify(payment)
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Purchase order created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create purchase order error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create purchase order'
    });
  }
});

// Purchase Invoices Routes
router.get('/invoices', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const invoices = await executeQuery(
      `SELECT pi.*, v.name as vendor_name 
       FROM purchase_invoices pi
       JOIN vendors v ON pi.vendor_id = v.id
       WHERE pi.company_id = ?
       ORDER BY pi.created_at DESC LIMIT ? OFFSET ?`,
      [companyId, limit, offset]
    );

    const totalResult = await executeQuery(
      'SELECT COUNT(*) as total FROM purchase_invoices WHERE company_id = ?',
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
    console.error('Get purchase invoices error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get purchase invoices'
    });
  }
});

router.post('/invoices', authenticate, [
  validateRequired('vendor_id'),
  validateRequired('invoice_no'),
  validateDate('invoice_date'),
  validateAmount('total_amount'),
  validateAmount('grand_total'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const {
      vendor_id,
      purchase_order_id,
      invoice_no,
      invoice_date,
      total_amount,
      tax_amount,
      grand_total,
      items,
      terms,
      notes
    } = req.body;

    const result = await executeQuery(
      `INSERT INTO purchase_invoices 
       (company_id, vendor_id, purchase_order_id, invoice_no, invoice_date, 
        total_amount, tax_amount, grand_total, items, terms, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        companyId, vendor_id, purchase_order_id, invoice_no, invoice_date,
        total_amount, tax_amount || 0, grand_total, JSON.stringify(items), terms, notes
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Purchase invoice created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create purchase invoice error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create purchase invoice'
    });
  }
});

// Purchase Returns Routes
router.get('/returns', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const returns = await executeQuery(
      `SELECT pr.*, v.name as vendor_name, pi.invoice_no
       FROM purchase_returns pr
       JOIN vendors v ON pr.vendor_id = v.id
       JOIN purchase_invoices pi ON pr.invoice_id = pi.id
       WHERE pr.company_id = ?
       ORDER BY pr.created_at DESC LIMIT ? OFFSET ?`,
      [companyId, limit, offset]
    );

    const totalResult = await executeQuery(
      'SELECT COUNT(*) as total FROM purchase_returns WHERE company_id = ?',
      [companyId]
    );

    res.json({
      success: true,
      data: {
        returns,
        pagination: {
          page,
          limit,
          total: totalResult[0].total,
          pages: Math.ceil(totalResult[0].total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get purchase returns error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get purchase returns'
    });
  }
});

router.post('/returns', authenticate, [
  validateRequired('vendor_id'),
  validateRequired('invoice_id'),
  validateRequired('return_no'),
  validateDate('return_date'),
  validateAmount('amount'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const {
      vendor_id,
      invoice_id,
      return_no,
      return_date,
      amount,
      reason,
      description,
      warehouse
    } = req.body;

    const result = await executeQuery(
      `INSERT INTO purchase_returns 
       (company_id, vendor_id, invoice_id, return_no, return_date, amount, reason, description, warehouse)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [companyId, vendor_id, invoice_id, return_no, return_date, amount, reason, description, warehouse]
    );

    res.status(201).json({
      success: true,
      message: 'Purchase return created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create purchase return error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create purchase return'
    });
  }
});

export default router;