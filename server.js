import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import 'express-async-errors';

// Import routes
import authRoutes from './src/routes/auth.js';
import companyRoutes from './src/routes/companies.js';
import userRoutes from './src/routes/users.js';
import customerRoutes from './src/routes/customers.js';
import vendorRoutes from './src/routes/vendors.js';
import productRoutes from './src/routes/products.js';
import salesRoutes from './src/routes/sales.js';
import purchaseRoutes from './src/routes/purchases.js';
import inventoryRoutes from './src/routes/inventory.js';
import accountRoutes from './src/routes/accounts.js';
import transactionRoutes from './src/routes/transactions.js';
import gstRoutes from './src/routes/gst.js';
import posRoutes from './src/routes/pos.js';
import reportRoutes from './src/routes/reports.js';
import subscriptionRoutes from './src/routes/subscriptions.js';

// Import middleware
import { errorHandler } from './src/middleware/errorHandler.js';
import { authenticate } from './src/middleware/auth.js';

// Import database
import { initializeDatabase } from './src/config/database.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs
  message: 'Too many requests from this IP, please try again later'
});
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Other middleware
app.use(compression());
app.use(morgan('combined'));

// Health check route
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    message: 'ZirakBooks API is running',
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/users', authenticate, userRoutes);
app.use('/api/customers', authenticate, customerRoutes);
app.use('/api/vendors', authenticate, vendorRoutes);
app.use('/api/products', authenticate, productRoutes);
app.use('/api/sales', authenticate, salesRoutes);
app.use('/api/purchases', authenticate, purchaseRoutes);
app.use('/api/inventory', authenticate, inventoryRoutes);
app.use('/api/accounts', authenticate, accountRoutes);
app.use('/api/transactions', authenticate, transactionRoutes);
app.use('/api/gst', authenticate, gstRoutes);
app.use('/api/pos', authenticate, posRoutes);
app.use('/api/reports', authenticate, reportRoutes);
app.use('/api/subscriptions', subscriptionRoutes);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
});

// Global error handler
app.use(errorHandler);

// Initialize database and start server
const startServer = async () => {
  try {
    await initializeDatabase();
    console.log('✅ Database initialized successfully');
    
    app.listen(PORT, () => {
      console.log(`🚀 ${process.env.DB_NAME} ZirakBooks API server running on port ${PORT}`);
      console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export default app;