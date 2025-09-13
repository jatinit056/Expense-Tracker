const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    if (!process.env.MONGODB_URI || process.env.MONGODB_URI.includes('127.0.0.1')) {
      console.log('⚠️  Local MongoDB URI detected or missing. Please provide a MongoDB Atlas connection string.');
      console.log('   Example: mongodb+srv://username:password@cluster.mongodb.net/expense-tracker');
      console.log('   For now, the app will run without database persistence.');
      return false;
    }
    
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Connected Successfully');
    return true;
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    console.log('⚠️  Running without database persistence. Please check your MongoDB connection string.');
    return false;
  }
};

module.exports = connectDB;