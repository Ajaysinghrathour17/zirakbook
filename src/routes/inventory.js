import express from 'express';
import { executeQuery } from '../config/database.js';
import { authenticate } from '../middleware/auth.js';
import { 
  validateRequired, 
  handleValidationErrors,
  validatePagination,
  validateUUID
} from '../middleware/validation.js';

const router = express.Router();

// Categories Routes
router.get('/categories', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const categories = await executeQuery(
      'SELECT * FROM categories WHERE company_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [companyId, limit, offset]
    );

    const totalResult = await executeQuery(
      'SELECT COUNT(*) as total FROM categories WHERE company_id = ?',
      [companyId]
    );

    res.json({
      success: true,
      data: {
        categories,
        pagination: {
          page,
          limit,
          total: totalResult[0].total,
          pages: Math.ceil(totalResult[0].total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get categories'
    });
  }
});

router.post('/categories', authenticate, [
  validateRequired('name'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const { name, description } = req.body;

    const result = await executeQuery(
      'INSERT INTO categories (company_id, name, description) VALUES (?, ?, ?)',
      [companyId, name, description]
    );

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create category'
    });
  }
});

// Units of Measure Routes
router.get('/units', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const units = await executeQuery(
      'SELECT * FROM units_of_measure WHERE company_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [companyId, limit, offset]
    );

    const totalResult = await executeQuery(
      'SELECT COUNT(*) as total FROM units_of_measure WHERE company_id = ?',
      [companyId]
    );

    res.json({
      success: true,
      data: {
        units,
        pagination: {
          page,
          limit,
          total: totalResult[0].total,
          pages: Math.ceil(totalResult[0].total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get units error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get units'
    });
  }
});

router.post('/units', authenticate, [
  validateRequired('name'),
  validateRequired('abbreviation'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const { name, abbreviation } = req.body;

    const result = await executeQuery(
      'INSERT INTO units_of_measure (company_id, name, abbreviation) VALUES (?, ?, ?)',
      [companyId, name, abbreviation]
    );

    res.status(201).json({
      success: true,
      message: 'Unit created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create unit error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create unit'
    });
  }
});

// Brands Routes
router.get('/brands', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const brands = await executeQuery(
      'SELECT * FROM brands WHERE company_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [companyId, limit, offset]
    );

    const totalResult = await executeQuery(
      'SELECT COUNT(*) as total FROM brands WHERE company_id = ?',
      [companyId]
    );

    res.json({
      success: true,
      data: {
        brands,
        pagination: {
          page,
          limit,
          total: totalResult[0].total,
          pages: Math.ceil(totalResult[0].total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get brands error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get brands'
    });
  }
});

router.post('/brands', authenticate, [
  validateRequired('name'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const { name, description } = req.body;

    const result = await executeQuery(
      'INSERT INTO brands (company_id, name, description) VALUES (?, ?, ?)',
      [companyId, name, description]
    );

    res.status(201).json({
      success: true,
      message: 'Brand created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create brand error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create brand'
    });
  }
});

// Warehouses Routes
router.get('/warehouses', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const warehouses = await executeQuery(
      'SELECT * FROM warehouses WHERE company_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [companyId, limit, offset]
    );

    const totalResult = await executeQuery(
      'SELECT COUNT(*) as total FROM warehouses WHERE company_id = ?',
      [companyId]
    );

    res.json({
      success: true,
      data: {
        warehouses,
        pagination: {
          page,
          limit,
          total: totalResult[0].total,
          pages: Math.ceil(totalResult[0].total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get warehouses error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get warehouses'
    });
  }
});

router.post('/warehouses', authenticate, [
  validateRequired('name'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const {
      name,
      location,
      address_line1,
      address_line2,
      city,
      state,
      pincode,
      country
    } = req.body;

    const result = await executeQuery(
      `INSERT INTO warehouses 
       (company_id, name, location, address_line1, address_line2, city, state, pincode, country)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [companyId, name, location, address_line1, address_line2, city, state, pincode, country || 'India']
    );

    res.status(201).json({
      success: true,
      message: 'Warehouse created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create warehouse error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create warehouse'
    });
  }
});

// Stock Transfers Routes
router.get('/stock-transfers', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const transfers = await executeQuery(
      `SELECT st.*, p.item_name, 
              wf.name as from_warehouse_name, wt.name as to_warehouse_name
       FROM stock_transfers st
       JOIN products p ON st.product_id = p.id
       JOIN warehouses wf ON st.from_warehouse_id = wf.id
       JOIN warehouses wt ON st.to_warehouse_id = wt.id
       WHERE st.company_id = ?
       ORDER BY st.created_at DESC LIMIT ? OFFSET ?`,
      [companyId, limit, offset]
    );

    const totalResult = await executeQuery(
      'SELECT COUNT(*) as total FROM stock_transfers WHERE company_id = ?',
      [companyId]
    );

    res.json({
      success: true,
      data: {
        transfers,
        pagination: {
          page,
          limit,
          total: totalResult[0].total,
          pages: Math.ceil(totalResult[0].total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get stock transfers error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get stock transfers'
    });
  }
});

router.post('/stock-transfers', authenticate, [
  validateRequired('product_id'),
  validateRequired('from_warehouse_id'),
  validateRequired('to_warehouse_id'),
  validateRequired('quantity'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const {
      product_id,
      from_warehouse_id,
      to_warehouse_id,
      quantity,
      remarks
    } = req.body;

    // Check if product has enough stock in source warehouse
    const productStock = await executeQuery(
      'SELECT quantity FROM products WHERE id = ? AND warehouse_id = ? AND company_id = ?',
      [product_id, from_warehouse_id, companyId]
    );

    if (productStock.length === 0 || productStock[0].quantity < quantity) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient stock in source warehouse'
      });
    }

    const result = await executeQuery(
      `INSERT INTO stock_transfers 
       (company_id, product_id, from_warehouse_id, to_warehouse_id, quantity, remarks)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [companyId, product_id, from_warehouse_id, to_warehouse_id, quantity, remarks]
    );

    res.status(201).json({
      success: true,
      message: 'Stock transfer created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create stock transfer error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create stock transfer'
    });
  }
});

// Update stock transfer status
router.put('/stock-transfers/:id/status', authenticate, [
  validateUUID('id'),
  validateRequired('status'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const transferId = req.params.id;
    const { status } = req.body;

    if (!['pending', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    const result = await executeQuery(
      'UPDATE stock_transfers SET status = ? WHERE id = ? AND company_id = ?',
      [status, transferId, companyId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Stock transfer not found'
      });
    }

    res.json({
      success: true,
      message: 'Stock transfer status updated successfully'
    });
  } catch (error) {
    console.error('Update stock transfer status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update stock transfer status'
    });
  }
});

export default router;