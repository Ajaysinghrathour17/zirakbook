import express from 'express';
import { executeQuery } from '../config/database.js';
import { authenticate } from '../middleware/auth.js';
import { 
  validateDate,
  handleValidationErrors
} from '../middleware/validation.js';

const router = express.Router();

// Balance Sheet Report
router.get('/balance-sheet', authenticate, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const { as_of_date } = req.query;
    const asOfDate = as_of_date || new Date().toISOString().split('T')[0];

    // Get Assets
    const assets = await executeQuery(
      `SELECT account_type, account_name, current_balance
       FROM accounts 
       WHERE company_id = ? AND account_type = 'asset' AND is_active = TRUE
       ORDER BY account_name`,
      [companyId]
    );

    // Get Liabilities
    const liabilities = await executeQuery(
      `SELECT account_type, account_name, current_balance
       FROM accounts 
       WHERE company_id = ? AND account_type = 'liability' AND is_active = TRUE
       ORDER BY account_name`,
      [companyId]
    );

    // Get Equity
    const equity = await executeQuery(
      `SELECT account_type, account_name, current_balance
       FROM accounts 
       WHERE company_id = ? AND account_type = 'equity' AND is_active = TRUE
       ORDER BY account_name`,
      [companyId]
    );

    const totalAssets = assets.reduce((sum, acc) => sum + parseFloat(acc.current_balance), 0);
    const totalLiabilities = liabilities.reduce((sum, acc) => sum + parseFloat(acc.current_balance), 0);
    const totalEquity = equity.reduce((sum, acc) => sum + parseFloat(acc.current_balance), 0);

    res.json({
      success: true,
      data: {
        as_of_date: asOfDate,
        assets: {
          accounts: assets,
          total: totalAssets
        },
        liabilities: {
          accounts: liabilities,
          total: totalLiabilities
        },
        equity: {
          accounts: equity,
          total: totalEquity
        },
        total_liabilities_equity: totalLiabilities + totalEquity
      }
    });
  } catch (error) {
    console.error('Balance sheet error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate balance sheet'
    });
  }
});

// Profit & Loss Report
router.get('/profit-loss', authenticate, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const { start_date, end_date } = req.query;
    const startDate = start_date || new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0];
    const endDate = end_date || new Date().toISOString().split('T')[0];

    // Get Income
    const income = await executeQuery(
      `SELECT account_name, current_balance
       FROM accounts 
       WHERE company_id = ? AND account_type = 'income' AND is_active = TRUE
       ORDER BY account_name`,
      [companyId]
    );

    // Get Expenses
    const expenses = await executeQuery(
      `SELECT account_name, current_balance
       FROM accounts 
       WHERE company_id = ? AND account_type = 'expense' AND is_active = TRUE
       ORDER BY account_name`,
      [companyId]
    );

    const totalIncome = income.reduce((sum, acc) => sum + parseFloat(acc.current_balance), 0);
    const totalExpenses = expenses.reduce((sum, acc) => sum + parseFloat(acc.current_balance), 0);
    const netProfit = totalIncome - totalExpenses;

    res.json({
      success: true,
      data: {
        period: {
          start_date: startDate,
          end_date: endDate
        },
        income: {
          accounts: income,
          total: totalIncome
        },
        expenses: {
          accounts: expenses,
          total: totalExpenses
        },
        net_profit: netProfit
      }
    });
  } catch (error) {
    console.error('Profit & Loss error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate profit & loss report'
    });
  }
});

// Trial Balance Report
router.get('/trial-balance', authenticate, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const { as_of_date } = req.query;
    const asOfDate = as_of_date || new Date().toISOString().split('T')[0];

    const accounts = await executeQuery(
      `SELECT 
         account_name,
         account_type,
         opening_balance,
         current_balance,
         CASE 
           WHEN account_type IN ('asset', 'expense') AND current_balance >= 0 THEN current_balance
           WHEN account_type IN ('asset', 'expense') AND current_balance < 0 THEN 0
           ELSE 0
         END as debit_balance,
         CASE 
           WHEN account_type IN ('liability', 'equity', 'income') AND current_balance >= 0 THEN current_balance
           WHEN account_type IN ('asset', 'expense') AND current_balance < 0 THEN ABS(current_balance)
           ELSE 0
         END as credit_balance
       FROM accounts 
       WHERE company_id = ? AND is_active = TRUE
       ORDER BY account_type, account_name`,
      [companyId]
    );

    const totalDebits = accounts.reduce((sum, acc) => sum + parseFloat(acc.debit_balance), 0);
    const totalCredits = accounts.reduce((sum, acc) => sum + parseFloat(acc.credit_balance), 0);

    res.json({
      success: true,
      data: {
        as_of_date: asOfDate,
        accounts,
        totals: {
          total_debits: totalDebits,
          total_credits: totalCredits,
          difference: totalDebits - totalCredits
        }
      }
    });
  } catch (error) {
    console.error('Trial balance error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate trial balance'
    });
  }
});

// Cash Flow Report
router.get('/cash-flow', authenticate, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const { start_date, end_date } = req.query;
    const startDate = start_date || new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0];
    const endDate = end_date || new Date().toISOString().split('T')[0];

    // Operating Activities (simplified)
    const operatingCashFlow = await executeQuery(
      `SELECT 
         SUM(CASE WHEN voucher_type = 'receipt' THEN credit_amount ELSE 0 END) as cash_receipts,
         SUM(CASE WHEN voucher_type = 'payment' THEN debit_amount ELSE 0 END) as cash_payments
       FROM transactions 
       WHERE company_id = ? AND transaction_date BETWEEN ? AND ?`,
      [companyId, startDate, endDate]
    );

    const netOperatingCashFlow = (operatingCashFlow[0].cash_receipts || 0) - (operatingCashFlow[0].cash_payments || 0);

    res.json({
      success: true,
      data: {
        period: {
          start_date: startDate,
          end_date: endDate
        },
        operating_activities: {
          cash_receipts: operatingCashFlow[0].cash_receipts || 0,
          cash_payments: operatingCashFlow[0].cash_payments || 0,
          net_cash_flow: netOperatingCashFlow
        },
        investing_activities: {
          net_cash_flow: 0 // Placeholder
        },
        financing_activities: {
          net_cash_flow: 0 // Placeholder
        },
        net_change_in_cash: netOperatingCashFlow
      }
    });
  } catch (error) {
    console.error('Cash flow error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate cash flow report'
    });
  }
});

// Day Book Report
router.get('/day-book', authenticate, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const { date } = req.query;
    const reportDate = date || new Date().toISOString().split('T')[0];

    const transactions = await executeQuery(
      `SELECT 
         t.*,
         c.name as customer_name,
         v.name as vendor_name,
         a.account_name
       FROM transactions t
       LEFT JOIN customers c ON t.customer_id = c.id
       LEFT JOIN vendors v ON t.vendor_id = v.id
       LEFT JOIN accounts a ON t.account_id = a.id
       WHERE t.company_id = ? AND DATE(t.transaction_date) = ?
       ORDER BY t.created_at`,
      [companyId, reportDate]
    );

    const totalDebits = transactions.reduce((sum, t) => sum + parseFloat(t.debit_amount), 0);
    const totalCredits = transactions.reduce((sum, t) => sum + parseFloat(t.credit_amount), 0);

    res.json({
      success: true,
      data: {
        date: reportDate,
        transactions,
        summary: {
          total_transactions: transactions.length,
          total_debits: totalDebits,
          total_credits: totalCredits
        }
      }
    });
  } catch (error) {
    console.error('Day book error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate day book report'
    });
  }
});

// Sales Report
router.get('/sales', authenticate, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const { start_date, end_date } = req.query;
    const startDate = start_date || new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0];
    const endDate = end_date || new Date().toISOString().split('T')[0];

    const salesData = await executeQuery(
      `SELECT 
         si.*,
         c.name as customer_name
       FROM sales_invoices si
       JOIN customers c ON si.customer_id = c.id
       WHERE si.company_id = ? AND si.invoice_date BETWEEN ? AND ?
       ORDER BY si.invoice_date DESC`,
      [companyId, startDate, endDate]
    );

    const summary = await executeQuery(
      `SELECT 
         COUNT(*) as total_invoices,
         SUM(total_amount) as total_sales,
         SUM(tax_amount) as total_tax,
         SUM(grand_total) as grand_total,
         AVG(grand_total) as average_invoice_value
       FROM sales_invoices 
       WHERE company_id = ? AND invoice_date BETWEEN ? AND ?`,
      [companyId, startDate, endDate]
    );

    res.json({
      success: true,
      data: {
        period: {
          start_date: startDate,
          end_date: endDate
        },
        invoices: salesData,
        summary: summary[0]
      }
    });
  } catch (error) {
    console.error('Sales report error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate sales report'
    });
  }
});

// Purchase Report
router.get('/purchases', authenticate, async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const { start_date, end_date } = req.query;
    const startDate = start_date || new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0];
    const endDate = end_date || new Date().toISOString().split('T')[0];

    const purchaseData = await executeQuery(
      `SELECT 
         pi.*,
         v.name as vendor_name
       FROM purchase_invoices pi
       JOIN vendors v ON pi.vendor_id = v.id
       WHERE pi.company_id = ? AND pi.invoice_date BETWEEN ? AND ?
       ORDER BY pi.invoice_date DESC`,
      [companyId, startDate, endDate]
    );

    const summary = await executeQuery(
      `SELECT 
         COUNT(*) as total_invoices,
         SUM(total_amount) as total_purchases,
         SUM(tax_amount) as total_tax,
         SUM(grand_total) as grand_total,
         AVG(grand_total) as average_invoice_value
       FROM purchase_invoices 
       WHERE company_id = ? AND invoice_date BETWEEN ? AND ?`,
      [companyId, startDate, endDate]
    );

    res.json({
      success: true,
      data: {
        period: {
          start_date: startDate,
          end_date: endDate
        },
        invoices: purchaseData,
        summary: summary[0]
      }
    });
  } catch (error) {
    console.error('Purchase report error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate purchase report'
    });
  }
});

export default router;