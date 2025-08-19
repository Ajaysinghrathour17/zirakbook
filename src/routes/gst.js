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

// GST Returns Routes
router.get('/returns', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const type = req.query.type;

    let query = 'SELECT * FROM gst_returns WHERE company_id = ?';
    let params = [companyId];

    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const returns = await executeQuery(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM gst_returns WHERE company_id = ?';
    let countParams = [companyId];

    if (type) {
      countQuery += ' AND type = ?';
      countParams.push(type);
    }

    const totalResult = await executeQuery(countQuery, countParams);
    const total = totalResult[0].total;

    res.json({
      success: true,
      data: {
        returns,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get GST returns error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get GST returns'
    });
  }
});

router.post('/returns', authenticate, [
  validateRequired('period'),
  validateRequired('type'),
  validateDate('due_date'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const {
      period,
      type,
      due_date,
      value,
      igst,
      cgst,
      sgst
    } = req.body;

    // Validate GST return type
    const validTypes = ['GSTR1', 'GSTR2', 'GSTR3B', 'GSTR4', 'GSTR9'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid GST return type'
      });
    }

    const result = await executeQuery(
      `INSERT INTO gst_returns 
       (company_id, period, type, due_date, value, igst, cgst, sgst)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [companyId, period, type, due_date, value || 0, igst || 0, cgst || 0, sgst || 0]
    );

    res.status(201).json({
      success: true,
      message: 'GST return created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create GST return error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create GST return'
    });
  }
});

// Tax Reports Routes
router.get('/tax-reports', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const reportType = req.query.report_type;

    let query = 'SELECT * FROM tax_reports WHERE company_id = ?';
    let params = [companyId];

    if (reportType) {
      query += ' AND report_type = ?';
      params.push(reportType);
    }

    query += ' ORDER BY generated_date DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const reports = await executeQuery(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM tax_reports WHERE company_id = ?';
    let countParams = [companyId];

    if (reportType) {
      countQuery += ' AND report_type = ?';
      countParams.push(reportType);
    }

    const totalResult = await executeQuery(countQuery, countParams);
    const total = totalResult[0].total;

    res.json({
      success: true,
      data: {
        reports,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get tax reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get tax reports'
    });
  }
});

router.post('/tax-reports', authenticate, [
  validateRequired('report_type'),
  validateRequired('period'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const {
      report_type,
      period,
      taxable_amount,
      tax_amount
    } = req.body;

    // Validate report type
    const validTypes = ['GST', 'TDS', 'TCS'];
    if (!validTypes.includes(report_type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid report type'
      });
    }

    const result = await executeQuery(
      `INSERT INTO tax_reports 
       (company_id, report_type, period, taxable_amount, tax_amount)
       VALUES (?, ?, ?, ?, ?)`,
      [companyId, report_type, period, taxable_amount || 0, tax_amount || 0]
    );

    res.status(201).json({
      success: true,
      message: 'Tax report created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create tax report error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create tax report'
    });
  }
});

// E-Way Bills Routes
router.get('/eway-bills', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const ewayBills = await executeQuery(
      `SELECT eb.*, si.invoice_no
       FROM eway_bills eb
       LEFT JOIN sales_invoices si ON eb.invoice_id = si.id
       WHERE eb.company_id = ?
       ORDER BY eb.created_at DESC LIMIT ? OFFSET ?`,
      [companyId, limit, offset]
    );

    const totalResult = await executeQuery(
      'SELECT COUNT(*) as total FROM eway_bills WHERE company_id = ?',
      [companyId]
    );

    res.json({
      success: true,
      data: {
        ewayBills,
        pagination: {
          page,
          limit,
          total: totalResult[0].total,
          pages: Math.ceil(totalResult[0].total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get e-way bills error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get e-way bills'
    });
  }
});

router.post('/eway-bills', authenticate, [
  validateRequired('invoice_id'),
  validateRequired('eway_bill_no'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const {
      invoice_id,
      eway_bill_no,
      transport_mode,
      vehicle_no,
      distance
    } = req.body;

    const result = await executeQuery(
      `INSERT INTO eway_bills 
       (company_id, invoice_id, eway_bill_no, transport_mode, vehicle_no, distance)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [companyId, invoice_id, eway_bill_no, transport_mode || 'road', vehicle_no, distance]
    );

    res.status(201).json({
      success: true,
      message: 'E-way bill created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create e-way bill error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create e-way bill'
    });
  }
});

// TDS/TCS Routes
router.get('/tds-tcs', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const type = req.query.type;

    let query = `
      SELECT tt.*, t.voucher_no
      FROM tds_tcs tt
      JOIN transactions t ON tt.transaction_id = t.id
      WHERE tt.company_id = ?
    `;
    let params = [companyId];

    if (type) {
      query += ' AND tt.type = ?';
      params.push(type);
    }

    query += ' ORDER BY tt.created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const tdsTcs = await executeQuery(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM tds_tcs WHERE company_id = ?';
    let countParams = [companyId];

    if (type) {
      countQuery += ' AND type = ?';
      countParams.push(type);
    }

    const totalResult = await executeQuery(countQuery, countParams);
    const total = totalResult[0].total;

    res.json({
      success: true,
      data: {
        tdsTcs,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get TDS/TCS error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get TDS/TCS records'
    });
  }
});

router.post('/tds-tcs', authenticate, [
  validateRequired('transaction_id'),
  validateRequired('type'),
  validateAmount('amount'),
  validateAmount('rate'),
  validateDate('deduction_date'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const {
      transaction_id,
      type,
      amount,
      rate,
      deduction_date
    } = req.body;

    // Validate type
    if (!['TDS', 'TCS'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid type. Must be TDS or TCS'
      });
    }

    const result = await executeQuery(
      `INSERT INTO tds_tcs 
       (company_id, transaction_id, type, amount, rate, deduction_date)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [companyId, transaction_id, type, amount, rate, deduction_date]
    );

    res.status(201).json({
      success: true,
      message: 'TDS/TCS record created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create TDS/TCS error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create TDS/TCS record'
    });
  }
});

export default router;