const jwt = require('jsonwebtoken');
const User = require('../models/User');
const memoryStorage = require('../storage/memory');

const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ message: 'Access token required' });
    }

    const decoded = jwt.verify(token, process.env.SESSION_SECRET);
    
    // Check if MongoDB is connected by trying to use mongoose connection
    let user;
    try {
      if (require('mongoose').connection.readyState === 1) {
        user = await User.findById(decoded.userId).select('-password');
      } else {
        throw new Error('MongoDB not connected');
      }
    } catch (mongoError) {
      // Use memory storage as fallback
      user = await memoryStorage.findUserById(decoded.userId);
      if (user) {
        // Remove password from user object
        const { password, ...userWithoutPassword } = user;
        user = userWithoutPassword;
      }
    }
    
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(403).json({ message: 'Invalid or expired token' });
  }
};

module.exports = { authenticateToken };