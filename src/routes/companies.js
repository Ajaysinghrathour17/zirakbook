import express from 'express';
import { executeQuery } from '../config/database.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { 
  validateRequired, 
  handleValidationErrors,
  validatePagination 
} from '../middleware/validation.js';

const router = express.Router();

// Get company details
router.get('/', authenticate, async (req, res) => {
  try {
    const companyId = req.user.company_id;

    const companies = await executeQuery(
      'SELECT * FROM companies WHERE id = ?',
      [companyId]
    );

    if (companies.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Company not found'
      });
    }

    res.json({
      success: true,
      data: companies[0]
    });
  } catch (error) {
    console.error('Get company error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get company details'
    });
  }
});

// Update company details
router.put('/', authenticate, authorize('admin'), [
  validateRequired('name'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const {
      name,
      gstin,
      pan,
      address_line1,
      address_line2,
      city,
      state,
      pincode,
      country,
      phone
    } = req.body;

    await executeQuery(
      `UPDATE companies SET 
       name = ?, gstin = ?, pan = ?, address_line1 = ?, address_line2 = ?, 
       city = ?, state = ?, pincode = ?, country = ?, phone = ?
       WHERE id = ?`,
      [name, gstin, pan, address_line1, address_line2, city, state, pincode, country, phone, companyId]
    );

    res.json({
      success: true,
      message: 'Company updated successfully'
    });
  } catch (error) {
    console.error('Update company error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update company'
    });
  }
});

// Get company statistics
router.get('/stats', authenticate, async (req, res) => {
  try {
    const companyId = req.user.company_id;

    const stats = await Promise.all([
      executeQuery('SELECT COUNT(*) as count FROM customers WHERE company_id = ?', [companyId]),
      executeQuery('SELECT COUNT(*) as count FROM vendors WHERE company_id = ?', [companyId]),
      executeQuery('SELECT COUNT(*) as count FROM products WHERE company_id = ?', [companyId]),
      executeQuery('SELECT COUNT(*) as count FROM sales_invoices WHERE company_id = ?', [companyId]),
      executeQuery('SELECT COUNT(*) as count FROM purchase_invoices WHERE company_id = ?', [companyId]),
      executeQuery('SELECT SUM(grand_total) as total FROM sales_invoices WHERE company_id = ? AND status = "paid"', [companyId]),
      executeQuery('SELECT SUM(grand_total) as total FROM purchase_invoices WHERE company_id = ? AND status = "paid"', [companyId])
    ]);

    res.json({
      success: true,
      data: {
        customers: stats[0][0].count,
        vendors: stats[1][0].count,
        products: stats[2][0].count,
        salesInvoices: stats[3][0].count,
        purchaseInvoices: stats[4][0].count,
        totalSales: stats[5][0].total || 0,
        totalPurchases: stats[6][0].total || 0
      }
    });
  } catch (error) {
    console.error('Get company stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get company statistics'
    });
  }
});

export default router;