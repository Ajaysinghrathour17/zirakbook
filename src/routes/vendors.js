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

// Get all vendors
router.get('/', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const search = req.query.search || '';

    let query = 'SELECT * FROM vendors WHERE company_id = ?';
    let params = [companyId];

    if (search) {
      query += ' AND (name LIKE ? OR email LIKE ? OR phone LIKE ?)';
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const vendors = await executeQuery(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM vendors WHERE company_id = ?';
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
        vendors,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get vendors error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get vendors'
    });
  }
});

// Get vendor by ID
router.get('/:id', authenticate, [
  validateUUID('id'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const vendorId = req.params.id;

    const vendors = await executeQuery(
      'SELECT * FROM vendors WHERE id = ? AND company_id = ?',
      [vendorId, companyId]
    );

    if (vendors.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vendor not found'
      });
    }

    res.json({
      success: true,
      data: vendors[0]
    });
  } catch (error) {
    console.error('Get vendor error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get vendor'
    });
  }
});

// Create vendor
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
      payable,
      address,
      account_type,
      tax_number,
      credit_period,
      bank_details,
      gstin
    } = req.body;

    const result = await executeQuery(
      `INSERT INTO vendors 
       (company_id, name, email, phone, payable, address, account_type, 
        tax_number, credit_period, bank_details, gstin)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        companyId, name, email, phone, payable || 0, address,
        account_type || 'creditor', tax_number, credit_period || 0,
        JSON.stringify(bank_details), gstin
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Vendor created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create vendor error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create vendor'
    });
  }
});

// Update vendor
router.put('/:id', authenticate, [
  validateUUID('id'),
  validateRequired('name'),
  validateOptionalEmail(),
  validateOptionalPhone(),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const vendorId = req.params.id;
    const {
      name,
      email,
      phone,
      payable,
      address,
      account_type,
      tax_number,
      credit_period,
      bank_details,
      gstin
    } = req.body;

    const result = await executeQuery(
      `UPDATE vendors SET 
       name = ?, email = ?, phone = ?, payable = ?, address = ?, account_type = ?,
       tax_number = ?, credit_period = ?, bank_details = ?, gstin = ?
       WHERE id = ? AND company_id = ?`,
      [
        name, email, phone, payable || 0, address, account_type || 'creditor',
        tax_number, credit_period || 0, JSON.stringify(bank_details), gstin,
        vendorId, companyId
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vendor not found'
      });
    }

    res.json({
      success: true,
      message: 'Vendor updated successfully'
    });
  } catch (error) {
    console.error('Update vendor error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update vendor'
    });
  }
});

// Delete vendor
router.delete('/:id', authenticate, [
  validateUUID('id'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const vendorId = req.params.id;

    // Check if vendor has related transactions
    const transactions = await executeQuery(
      'SELECT COUNT(*) as count FROM purchase_invoices WHERE vendor_id = ? AND company_id = ?',
      [vendorId, companyId]
    );

    if (transactions[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete vendor with existing transactions'
      });
    }

    const result = await executeQuery(
      'DELETE FROM vendors WHERE id = ? AND company_id = ?',
      [vendorId, companyId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vendor not found'
      });
    }

    res.json({
      success: true,
      message: 'Vendor deleted successfully'
    });
  } catch (error) {
    console.error('Delete vendor error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete vendor'
    });
  }
});

export default router;