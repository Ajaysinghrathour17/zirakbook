import express from 'express';
import bcrypt from 'bcryptjs';
import { executeQuery } from '../config/database.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { 
  validateRequired, 
  validateEmail,
  validatePassword,
  validateOptionalPhone,
  handleValidationErrors,
  validatePagination,
  validateUUID
} from '../middleware/validation.js';

const router = express.Router();

// Get all users in company
router.get('/', authenticate, authorize('admin'), validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const search = req.query.search || '';

    let query = 'SELECT id, name, email, phone, role, status, img, last_login, created_at FROM users WHERE company_id = ?';
    let params = [companyId];

    if (search) {
      query += ' AND (name LIKE ? OR email LIKE ?)';
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const users = await executeQuery(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM users WHERE company_id = ?';
    let countParams = [companyId];

    if (search) {
      countQuery += ' AND (name LIKE ? OR email LIKE ?)';
      const searchParam = `%${search}%`;
      countParams.push(searchParam, searchParam);
    }

    const totalResult = await executeQuery(countQuery, countParams);
    const total = totalResult[0].total;

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get users'
    });
  }
});

// Get user by ID
router.get('/:id', authenticate, [
  validateUUID('id'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const userId = req.params.id;

    // Users can view their own profile or admin can view any user
    if (req.user.role !== 'admin' && req.user.id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const users = await executeQuery(
      'SELECT id, name, email, phone, role, status, img, last_login, created_at FROM users WHERE id = ? AND company_id = ?',
      [userId, companyId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: users[0]
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user'
    });
  }
});

// Create user
router.post('/', authenticate, authorize('admin'), [
  validateRequired('name'),
  validateEmail(),
  validatePassword(),
  validateOptionalPhone(),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const { name, email, password, phone, role } = req.body;

    // Check if user with email already exists in company
    const existingUsers = await executeQuery(
      'SELECT id FROM users WHERE email = ? AND company_id = ?',
      [email, companyId]
    );

    if (existingUsers.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists in company'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    const result = await executeQuery(
      'INSERT INTO users (company_id, name, email, password, phone, role) VALUES (?, ?, ?, ?, ?, ?)',
      [companyId, name, email, hashedPassword, phone, role || 'user']
    );

    // Update company user count
    await executeQuery(
      'UPDATE companies SET user_count = user_count + 1 WHERE id = ?',
      [companyId]
    );

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create user'
    });
  }
});

// Update user
router.put('/:id', authenticate, [
  validateUUID('id'),
  validateRequired('name'),
  validateOptionalPhone(),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const userId = req.params.id;
    const { name, phone, role, status } = req.body;

    // Users can update their own profile or admin can update any user
    if (req.user.role !== 'admin' && req.user.id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Only admin can change role and status
    let updateFields = 'name = ?, phone = ?';
    let params = [name, phone];

    if (req.user.role === 'admin') {
      updateFields += ', role = ?, status = ?';
      params.push(role || 'user', status || 'active');
    }

    params.push(userId, companyId);

    const result = await executeQuery(
      `UPDATE users SET ${updateFields} WHERE id = ? AND company_id = ?`,
      params
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'User updated successfully'
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user'
    });
  }
});

// Delete user
router.delete('/:id', authenticate, authorize('admin'), [
  validateUUID('id'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const userId = req.params.id;

    // Cannot delete self
    if (req.user.id === userId) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete your own account'
      });
    }

    const result = await executeQuery(
      'DELETE FROM users WHERE id = ? AND company_id = ?',
      [userId, companyId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Update company user count
    await executeQuery(
      'UPDATE companies SET user_count = user_count - 1 WHERE id = ?',
      [companyId]
    );

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete user'
    });
  }
});

export default router;