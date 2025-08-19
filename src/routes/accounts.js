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

// Get all accounts (Chart of Accounts)
router.get('/', authenticate, validatePagination, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const accountType = req.query.account_type;

    let query = 'SELECT * FROM accounts WHERE company_id = ?';
    let params = [companyId];

    if (accountType) {
      query += ' AND account_type = ?';
      params.push(accountType);
    }

    query += ' ORDER BY account_code LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const accounts = await executeQuery(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM accounts WHERE company_id = ?';
    let countParams = [companyId];

    if (accountType) {
      countQuery += ' AND account_type = ?';
      countParams.push(accountType);
    }

    const totalResult = await executeQuery(countQuery, countParams);
    const total = totalResult[0].total;

    res.json({
      success: true,
      data: {
        accounts,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get accounts error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get accounts'
    });
  }
});

// Get account by ID
router.get('/:id', authenticate, [
  validateUUID('id'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const accountId = req.params.id;

    const accounts = await executeQuery(
      'SELECT * FROM accounts WHERE id = ? AND company_id = ?',
      [accountId, companyId]
    );

    if (accounts.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Account not found'
      });
    }

    res.json({
      success: true,
      data: accounts[0]
    });
  } catch (error) {
    console.error('Get account error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get account'
    });
  }
});

// Create account
router.post('/', authenticate, [
  validateRequired('account_type'),
  validateRequired('account_name'),
  validateRequired('account_code'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const {
      account_type,
      account_name,
      account_code,
      opening_balance,
      parent_account
    } = req.body;

    // Validate account type
    const validTypes = ['asset', 'liability', 'equity', 'income', 'expense'];
    if (!validTypes.includes(account_type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid account type'
      });
    }

    const result = await executeQuery(
      `INSERT INTO accounts 
       (company_id, account_type, account_name, account_code, opening_balance, current_balance, parent_account)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        companyId, account_type, account_name, account_code, 
        opening_balance || 0, opening_balance || 0, parent_account
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create account error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create account'
    });
  }
});

// Update account
router.put('/:id', authenticate, [
  validateUUID('id'),
  validateRequired('account_name'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const accountId = req.params.id;
    const {
      account_name,
      opening_balance,
      parent_account,
      is_active
    } = req.body;

    const result = await executeQuery(
      `UPDATE accounts SET 
       account_name = ?, opening_balance = ?, parent_account = ?, is_active = ?
       WHERE id = ? AND company_id = ?`,
      [account_name, opening_balance, parent_account, is_active !== false, accountId, companyId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Account not found'
      });
    }

    res.json({
      success: true,
      message: 'Account updated successfully'
    });
  } catch (error) {
    console.error('Update account error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update account'
    });
  }
});

// Delete account
router.delete('/:id', authenticate, [
  validateUUID('id'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const accountId = req.params.id;

    // Check if account has transactions
    const transactions = await executeQuery(
      'SELECT COUNT(*) as count FROM transactions WHERE account_id = ? AND company_id = ?',
      [accountId, companyId]
    );

    if (transactions[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete account with existing transactions'
      });
    }

    const result = await executeQuery(
      'DELETE FROM accounts WHERE id = ? AND company_id = ?',
      [accountId, companyId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Account not found'
      });
    }

    res.json({
      success: true,
      message: 'Account deleted successfully'
    });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete account'
    });
  }
});

// Get account balance
router.get('/:id/balance', authenticate, [
  validateUUID('id'),
  handleValidationErrors
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const accountId = req.params.id;

    const result = await executeQuery(
      `SELECT 
         a.opening_balance,
         a.current_balance,
         COALESCE(SUM(t.debit_amount), 0) as total_debits,
         COALESCE(SUM(t.credit_amount), 0) as total_credits
       FROM accounts a
       LEFT JOIN transactions t ON a.id = t.account_id
       WHERE a.id = ? AND a.company_id = ?
       GROUP BY a.id`,
      [accountId, companyId]
    );

    if (result.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Account not found'
      });
    }

    const balance = result[0];
    balance.calculated_balance = parseFloat(balance.opening_balance) + 
                                parseFloat(balance.total_debits) - 
                                parseFloat(balance.total_credits);

    res.json({
      success: true,
      data: balance
    });
  } catch (error) {
    console.error('Get account balance error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get account balance'
    });
  }
});

export default router;