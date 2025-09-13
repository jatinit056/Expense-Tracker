const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
require('dotenv').config();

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
app.get('/api/expenses', (req, res) => {
  res.json({ message: 'Get all expenses - will be implemented with database' });
});

app.post('/api/expenses', (req, res) => {
  res.json({ message: 'Add new expense - will be implemented with database' });
});

app.put('/api/expenses/:id', (req, res) => {
  res.json({ message: 'Update expense - will be implemented with database' });
});

app.delete('/api/expenses/:id', (req, res) => {
  res.json({ message: 'Delete expense - will be implemented with database' });
});

// Auth routes (placeholder)
app.post('/api/login', (req, res) => {
  res.json({ message: 'Login route - will be implemented with auth' });
});

app.post('/api/logout', (req, res) => {
  res.json({ message: 'Logout route - will be implemented with auth' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Expense Tracker server running on port ${PORT}`);
});