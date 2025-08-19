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

// Get all products
router.get('/', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const search = req.query.search || '';

    let query = `
      SELECT p.*, c.name as category_name, u.name as unit_name, 
             w.name as warehouse_name, b.name as brand_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN units_of_measure u ON p.unit_id = u.id
      LEFT JOIN warehouses w ON p.warehouse_id = w.id
      LEFT JOIN brands b ON p.brand_id = b.id
      WHERE p.company_id = ?
    `;
    let params = [companyId];

    if (search) {
      query += ' AND (p.item_name LIKE ? OR p.hsn LIKE ? OR p.barcode LIKE ?)';
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam);
    }

    query += ' ORDER BY p.created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const products = await executeQuery(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM products WHERE company_id = ?';
    let countParams = [companyId];

    if (search) {
      countQuery += ' AND (item_name LIKE ? OR hsn LIKE ? OR barcode LIKE ?)';
      const searchParam = `%${search}%`;
      countParams.push(searchParam, searchParam, searchParam);
    }

    const totalResult = await executeQuery(countQuery, countParams);
    const total = totalResult[0].total;

    res.json({
      success: true,
      data: {
        products,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get products'
    });
  }
});

// Get product by ID
router.get('/:id', authenticate, [
  validateUUID('id'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const productId = req.params.id;

    const products = await executeQuery(
      `SELECT p.*, c.name as category_name, u.name as unit_name, 
              w.name as warehouse_name, b.name as brand_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       LEFT JOIN units_of_measure u ON p.unit_id = u.id
       LEFT JOIN warehouses w ON p.warehouse_id = w.id
       LEFT JOIN brands b ON p.brand_id = b.id
       WHERE p.id = ? AND p.company_id = ?`,
      [productId, companyId]
    );

    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    res.json({
      success: true,
      data: products[0]
    });
  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get product'
    });
  }
});

// Create product
router.post('/', authenticate, [
  validateRequired('item_name'),
  validateAmount('sale_price_exclusive'),
  validateAmount('purchase_price_exclusive'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const {
      category_id,
      unit_id,
      warehouse_id,
      brand_id,
      item_name,
      hsn,
      barcode,
      description,
      quantity,
      cost,
      min_qty,
      tax_account,
      purchase_price_exclusive,
      purchase_price_inclusive,
      sale_price_exclusive,
      sale_price_inclusive,
      discount,
      item_type,
      status,
      image
    } = req.body;

    // Calculate value
    const value = (quantity || 0) * (cost || 0);

    const result = await executeQuery(
      `INSERT INTO products 
       (company_id, category_id, unit_id, warehouse_id, brand_id, item_name, hsn, barcode,
        description, quantity, cost, value, min_qty, tax_account, purchase_price_exclusive,
        purchase_price_inclusive, sale_price_exclusive, sale_price_inclusive, discount,
        item_type, status, image)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        companyId, category_id, unit_id, warehouse_id, brand_id, item_name, hsn, barcode,
        description, quantity || 0, cost || 0, value, min_qty || 0, tax_account,
        purchase_price_exclusive, purchase_price_inclusive, sale_price_exclusive,
        sale_price_inclusive, discount || 0, item_type || 'product', status || 'active', image
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create product'
    });
  }
});

// Update product
router.put('/:id', authenticate, [
  validateUUID('id'),
  validateRequired('item_name'),
  validateAmount('sale_price_exclusive'),
  validateAmount('purchase_price_exclusive'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const productId = req.params.id;
    const {
      category_id,
      unit_id,
      warehouse_id,
      brand_id,
      item_name,
      hsn,
      barcode,
      description,
      quantity,
      cost,
      min_qty,
      tax_account,
      purchase_price_exclusive,
      purchase_price_inclusive,
      sale_price_exclusive,
      sale_price_inclusive,
      discount,
      item_type,
      status,
      image
    } = req.body;

    // Calculate value
    const value = (quantity || 0) * (cost || 0);

    const result = await executeQuery(
      `UPDATE products SET 
       category_id = ?, unit_id = ?, warehouse_id = ?, brand_id = ?, item_name = ?,
       hsn = ?, barcode = ?, description = ?, quantity = ?, cost = ?, value = ?,
       min_qty = ?, tax_account = ?, purchase_price_exclusive = ?, purchase_price_inclusive = ?,
       sale_price_exclusive = ?, sale_price_inclusive = ?, discount = ?, item_type = ?,
       status = ?, image = ?
       WHERE id = ? AND company_id = ?`,
      [
        category_id, unit_id, warehouse_id, brand_id, item_name, hsn, barcode,
        description, quantity || 0, cost || 0, value, min_qty || 0, tax_account,
        purchase_price_exclusive, purchase_price_inclusive, sale_price_exclusive,
        sale_price_inclusive, discount || 0, item_type || 'product', status || 'active',
        image, productId, companyId
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    res.json({
      success: true,
      message: 'Product updated successfully'
    });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update product'
    });
  }
});

// Delete product
router.delete('/:id', authenticate, [
  validateUUID('id'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const productId = req.params.id;

    const result = await executeQuery(
      'DELETE FROM products WHERE id = ? AND company_id = ?',
      [productId, companyId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    res.json({
      success: true,
      message: 'Product deleted successfully'
    });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete product'
    });
  }
});

// Get low stock products
router.get('/alerts/low-stock', authenticate, async (req, res) => {
  try {
    const companyId = req.user.company_id;

    const products = await executeQuery(
      'SELECT * FROM products WHERE company_id = ? AND quantity <= min_qty AND status = "active"',
      [companyId]
    );

    res.json({
      success: true,
      data: products
    });
  } catch (error) {
    console.error('Get low stock error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get low stock products'
    });
  }
});

export default router;