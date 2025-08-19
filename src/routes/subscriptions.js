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

// Get all subscription plans (public route)
router.get('/plans', async (req, res) => {
  try {
    const plans = await executeQuery(
      'SELECT * FROM subscription_plans WHERE status = "active" ORDER BY base_price'
    );

    res.json({
      success: true,
      data: plans
    });
  } catch (error) {
    console.error('Get subscription plans error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get subscription plans'
    });
  }
});

// Get plan by ID (public route)
router.get('/plans/:id', [
  validateUUID('id'),
  handleValidationErrors
], async (req, res) => {
  try {
    const planId = req.params.id;

    const plans = await executeQuery(
      'SELECT * FROM subscription_plans WHERE id = ? AND status = "active"',
      [planId]
    );

    if (plans.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Subscription plan not found'
      });
    }

    res.json({
      success: true,
      data: plans[0]
    });
  } catch (error) {
    console.error('Get subscription plan error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get subscription plan'
    });
  }
});

// Get all plan modules (public route)
router.get('/modules', async (req, res) => {
  try {
    const modules = await executeQuery(
      'SELECT * FROM plan_modules ORDER BY name'
    );

    res.json({
      success: true,
      data: modules
    });
  } catch (error) {
    console.error('Get plan modules error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get plan modules'
    });
  }
});

// Create plan request
router.post('/requests', authenticate, [
  validateRequired('plan_id'),
  validateRequired('company'),
  validateRequired('email'),
  validateRequired('plan'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const {
      plan_id,
      company,
      email,
      plan,
      billing
    } = req.body;

    // Check if plan exists
    const plans = await executeQuery(
      'SELECT id FROM subscription_plans WHERE id = ? AND status = "active"',
      [plan_id]
    );

    if (plans.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Subscription plan not found'
      });
    }

    const result = await executeQuery(
      `INSERT INTO plan_requests 
       (company_id, plan_id, company, email, plan, billing)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [companyId, plan_id, company, email, plan, billing || 'monthly']
    );

    res.status(201).json({
      success: true,
      message: 'Plan request submitted successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create plan request error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create plan request'
    });
  }
});

// Get company's plan requests
router.get('/requests', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const requests = await executeQuery(
      `SELECT pr.*, sp.name as plan_name
       FROM plan_requests pr
       JOIN subscription_plans sp ON pr.plan_id = sp.id
       WHERE pr.company_id = ?
       ORDER BY pr.request_date DESC LIMIT ? OFFSET ?`,
      [companyId, limit, offset]
    );

    const totalResult = await executeQuery(
      'SELECT COUNT(*) as total FROM plan_requests WHERE company_id = ?',
      [companyId]
    );

    res.json({
      success: true,
      data: {
        requests,
        pagination: {
          page,
          limit,
          total: totalResult[0].total,
          pages: Math.ceil(totalResult[0].total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get plan requests error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get plan requests'
    });
  }
});

// Admin routes (require admin role)

// Create subscription plan (admin only)
router.post('/plans', authenticate, [
  validateRequired('name'),
  validateAmount('base_price'),
  handleValidationErrors
], async (req, res) => {
  try {
    // This would typically require super admin role
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin role required.'
      });
    }

    const {
      name,
      base_price,
      billing,
      descriptions,
      selected_modules,
      invoice_limit,
      additional_invoice_price,
      user_limit,
      storage_capacity
    } = req.body;

    const result = await executeQuery(
      `INSERT INTO subscription_plans 
       (name, base_price, billing, descriptions, selected_modules, invoice_limit, 
        additional_invoice_price, user_limit, storage_capacity)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name, base_price, billing || 'monthly', JSON.stringify(descriptions),
        JSON.stringify(selected_modules), invoice_limit || 100,
        additional_invoice_price || 0, user_limit || 1, storage_capacity || '1GB'
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Subscription plan created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create subscription plan error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create subscription plan'
    });
  }
});

// Create plan module (admin only)
router.post('/modules', authenticate, [
  validateRequired('name'),
  handleValidationErrors
], async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin role required.'
      });
    }

    const { name, default_price } = req.body;

    const result = await executeQuery(
      'INSERT INTO plan_modules (name, default_price) VALUES (?, ?)',
      [name, default_price || 0]
    );

    res.status(201).json({
      success: true,
      message: 'Plan module created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create plan module error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create plan module'
    });
  }
});

// Update plan request status (admin only)
router.put('/requests/:id/status', authenticate, [
  validateUUID('id'),
  validateRequired('status'),
  handleValidationErrors
], async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin role required.'
      });
    }

    const requestId = req.params.id;
    const { status } = req.body;

    if (!['pending', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    const result = await executeQuery(
      'UPDATE plan_requests SET status = ? WHERE id = ?',
      [status, requestId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Plan request not found'
      });
    }

    res.json({
      success: true,
      message: 'Plan request status updated successfully'
    });
  } catch (error) {
    console.error('Update plan request status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update plan request status'
    });
  }
});

export default router;