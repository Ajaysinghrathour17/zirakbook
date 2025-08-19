import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { executeQuery } from '../config/database.js';
import { 
  validateEmail, 
  validatePassword, 
  validateRequired,
  handleValidationErrors, 
  validateOptionalPhone
} from '../middleware/validation.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Register company and admin user
router.post('/register', [
  validateRequired('companyName'),
  validateEmail(),
  validatePassword(),
  validateRequired('name'),
  handleValidationErrors
], async (req, res) => {
  try {
    const { companyName, email, password, name, phone } = req.body;

    // Check if company email already exists
    const existingCompany = await executeQuery(
      'SELECT id FROM companies WHERE email = ?',
      [email]
    );

    if (existingCompany.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Company with this email already exists'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Start transaction
    const connection = await executeQuery.pool.getConnection();
    await connection.beginTransaction();

    try {
      // Create company
      const [companyResult] = await connection.execute(
        'INSERT INTO companies (name, email) VALUES (?, ?)',
        [companyName, email]
      );

      const companyId = companyResult.insertId || companyResult[0]?.insertId;

      // Create admin user
      await connection.execute(
        'INSERT INTO users (company_id, name, email, password, phone, role) VALUES (?, ?, ?, ?, ?, ?)',
        [companyId, name, email, hashedPassword, phone || null, 'admin']
      );

      // Update company user count
      await connection.execute(
        'UPDATE companies SET user_count = 1 WHERE id = ?',
        [companyId]
      );

      await connection.commit();
      connection.release();

      res.status(201).json({
        success: true,
        message: 'Company and admin user created successfully'
      });
    } catch (error) {
      await connection.rollback();
      connection.release();
      throw error;
    }
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Registration failed'
    });
  }
});

// Login
router.post('/login', [
  validateEmail(),
  validateRequired('password'),
  handleValidationErrors
], async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user with company details
    const users = await executeQuery(
      `SELECT u.*, c.name as company_name, c.status as company_status 
       FROM users u 
       JOIN companies c ON u.company_id = c.id 
       WHERE u.email = ? AND u.status = 'active'`,
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    const user = users[0];

    // Check if company is active
    if (user.company_status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Company account is suspended or inactive'
      });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Update last login
    await executeQuery(
      'UPDATE users SET last_login = NOW() WHERE id = ?',
      [user.id]
    );

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, companyId: user.company_id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    // Remove password from response
    delete user.password;

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user,
        token
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed'
    });
  }
});

// Get current user profile
router.get('/profile', authenticate, async (req, res) => {
  try {
    const user = { ...req.user };
    delete user.password;

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get profile'
    });
  }
});

// Update profile
router.put('/profile', authenticate, [
  validateRequired('name'),
  validateOptionalPhone(),
  handleValidationErrors
], async (req, res) => {
  try {
    const { name, phone } = req.body;
    const userId = req.user.id;

    await executeQuery(
      'UPDATE users SET name = ?, phone = ? WHERE id = ?',
      [name, phone || null, userId]
    );

    res.json({
      success: true,
      message: 'Profile updated successfully'
    });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile'
    });
  }
});

// Change password
router.put('/change-password', authenticate, [
  validateRequired('currentPassword'),
  validatePassword(),
  handleValidationErrors
], async (req, res) => {
  try {
    const { currentPassword, password } = req.body;
    const userId = req.user.id;

    // Get current password
    const users = await executeQuery(
      'SELECT password FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Verify current password
    const isValidPassword = await bcrypt.compare(currentPassword, users[0].password);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Update password
    await executeQuery(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedPassword, userId]
    );

    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to change password'
    });
  }
});

export default router;