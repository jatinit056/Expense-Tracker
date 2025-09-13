const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import database connection and models
const connectDB = require('./config/database');
const User = require('./models/User');
const Expense = require('./models/Expense');
const { authenticateToken } = require('./middleware/auth');
const memoryStorage = require('./storage/memory');

// Global variable to track database availability
let isMongoConnected = false;

// Connect to MongoDB
connectDB().then(connected => {
  isMongoConnected = connected;
  if (!connected) {
    console.log('📝 Using in-memory storage for development. Data will not persist between restarts.');
    console.log('🔗 To use persistent storage, provide a MongoDB Atlas connection string.');
  }
}).catch(err => {
  console.error('Database connection failed:', err);
  isMongoConnected = false;
});

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));

// Cache control headers to prevent caching issues
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

// Basic routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// API Routes for expenses
app.get('/api/expenses', authenticateToken, async (req, res) => {
  try {
    let expenses;
    if (isMongoConnected) {
      expenses = await Expense.find({ userId: req.user._id })
        .sort({ date: -1 })
        .limit(50);
    } else {
      expenses = await memoryStorage.findExpensesByUserId(req.user._id);
    }
    res.json(expenses);
  } catch (error) {
    console.error('Error fetching expenses:', error);
    res.status(500).json({ message: 'Failed to fetch expenses' });
  }
});

app.post('/api/expenses', authenticateToken, async (req, res) => {
  try {
    const { description, amount, category, date, paymentMethod } = req.body;
    
    const expenseData = {
      description,
      amount: parseFloat(amount),
      category,
      date: new Date(date),
      paymentMethod,
      userId: req.user._id
    };
    
    let expense;
    if (isMongoConnected) {
      expense = new Expense(expenseData);
      await expense.save();
    } else {
      expense = await memoryStorage.createExpense(expenseData);
    }
    
    res.status(201).json(expense);
  } catch (error) {
    console.error('Error adding expense:', error);
    res.status(400).json({ message: 'Failed to add expense', error: error.message });
  }
});

app.put('/api/expenses/:id', authenticateToken, async (req, res) => {
  try {
    const { description, amount, category, date, paymentMethod } = req.body;
    
    const updateData = {
      description,
      amount: parseFloat(amount),
      category,
      date: new Date(date),
      paymentMethod
    };
    
    let expense;
    if (isMongoConnected) {
      expense = await Expense.findOneAndUpdate(
        { _id: req.params.id, userId: req.user._id },
        updateData,
        { new: true }
      );
    } else {
      const existingExpense = await memoryStorage.findExpenseById(req.params.id);
      if (!existingExpense || existingExpense.userId !== req.user._id) {
        return res.status(404).json({ message: 'Expense not found' });
      }
      expense = await memoryStorage.updateExpense(req.params.id, updateData);
    }
    
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }
    
    res.json(expense);
  } catch (error) {
    console.error('Error updating expense:', error);
    res.status(400).json({ message: 'Failed to update expense', error: error.message });
  }
});

app.delete('/api/expenses/:id', authenticateToken, async (req, res) => {
  try {
    let expense;
    if (isMongoConnected) {
      expense = await Expense.findOneAndDelete({
        _id: req.params.id,
        userId: req.user._id
      });
    } else {
      const existingExpense = await memoryStorage.findExpenseById(req.params.id);
      if (!existingExpense || existingExpense.userId !== req.user._id) {
        return res.status(404).json({ message: 'Expense not found' });
      }
      expense = await memoryStorage.deleteExpense(req.params.id);
    }
    
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }
    
    res.json({ message: 'Expense deleted successfully' });
  } catch (error) {
    console.error('Error deleting expense:', error);
    res.status(500).json({ message: 'Failed to delete expense' });
  }
});

// Auth routes
app.post('/api/register', async (req, res) => {
  try {
    const { username, email, password, firstName, lastName } = req.body;
    
    let existingUser;
    if (isMongoConnected) {
      // Check if user already exists in MongoDB
      existingUser = await User.findOne({
        $or: [{ email }, { username }]
      });
    } else {
      // Check if user already exists in memory storage
      const userByEmail = await memoryStorage.findUserByEmail(email);
      const userByUsername = await memoryStorage.findUserByUsername(username);
      existingUser = userByEmail || userByUsername;
    }
    
    if (existingUser) {
      return res.status(400).json({ 
        message: 'User already exists with this email or username' 
      });
    }
    
    let user;
    if (isMongoConnected) {
      // Create new user in MongoDB
      user = new User({
        username,
        email,
        password,
        firstName,
        lastName
      });
      await user.save();
    } else {
      // Create new user in memory storage
      const hashedPassword = await bcrypt.hash(password, 10);
      user = await memoryStorage.createUser({
        username,
        email,
        password: hashedPassword,
        firstName,
        lastName
      });
    }
    
    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id },
      process.env.SESSION_SECRET,
      { expiresIn: '7d' }
    );
    
    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Failed to register user', error: error.message });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    let user;
    if (isMongoConnected) {
      // Find user by username or email in MongoDB
      user = await User.findOne({
        $or: [{ username }, { email: username }]
      });
    } else {
      // Find user by username or email in memory storage
      user = await memoryStorage.findUserByCredentials(username);
    }
    
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    // Check password
    let isValidPassword;
    if (isMongoConnected && user.comparePassword) {
      isValidPassword = await user.comparePassword(password);
    } else {
      isValidPassword = await bcrypt.compare(password, user.password);
    }
    
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id },
      process.env.SESSION_SECRET,
      { expiresIn: '7d' }
    );
    
    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Login failed', error: error.message });
  }
});

app.post('/api/logout', (req, res) => {
  // For JWT-based auth, logout is handled on client side by removing token
  res.json({ message: 'Logout successful' });
});

// Get current user info
app.get('/api/user', authenticateToken, async (req, res) => {
  try {
    res.json({
      id: req.user._id,
      username: req.user.username,
      email: req.user.email,
      firstName: req.user.firstName,
      lastName: req.user.lastName
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ message: 'Failed to fetch user info' });
  }
});

// Get expense statistics
app.get('/api/expenses/stats', authenticateToken, async (req, res) => {
  try {
    const stats = await Expense.aggregate([
      { $match: { userId: req.user._id } },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: '$amount' },
          totalExpenses: { $sum: 1 },
          avgAmount: { $avg: '$amount' }
        }
      }
    ]);
    
    const categoryStats = await Expense.aggregate([
      { $match: { userId: req.user._id } },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);
    
    res.json({
      summary: stats[0] || { totalAmount: 0, totalExpenses: 0, avgAmount: 0 },
      byCategory: categoryStats
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ message: 'Failed to fetch statistics' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Expense Tracker server running on port ${PORT}`);
});