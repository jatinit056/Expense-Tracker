// In-memory storage for expenses when MongoDB is not available
class InMemoryStorage {
  constructor() {
    this.users = new Map();
    this.expenses = new Map();
    this.userCounter = 1;
    this.expenseCounter = 1;
  }

  // User methods
  async createUser(userData) {
    const userId = this.userCounter++;
    const user = {
      _id: userId.toString(),
      ...userData,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.users.set(userId.toString(), user);
    return user;
  }

  async findUserByEmail(email) {
    for (const user of this.users.values()) {
      if (user.email === email) {
        return user;
      }
    }
    return null;
  }

  async findUserByUsername(username) {
    for (const user of this.users.values()) {
      if (user.username === username) {
        return user;
      }
    }
    return null;
  }

  async findUserByCredentials(username) {
    for (const user of this.users.values()) {
      if (user.username === username || user.email === username) {
        return user;
      }
    }
    return null;
  }

  async findUserById(id) {
    return this.users.get(id);
  }

  // Expense methods
  async createExpense(expenseData) {
    const expenseId = this.expenseCounter++;
    const expense = {
      _id: expenseId.toString(),
      ...expenseData,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.expenses.set(expenseId.toString(), expense);
    return expense;
  }

  async findExpensesByUserId(userId) {
    const userExpenses = [];
    for (const expense of this.expenses.values()) {
      if (expense.userId === userId) {
        userExpenses.push(expense);
      }
    }
    // Sort by date, newest first
    return userExpenses.sort((a, b) => new Date(b.date) - new Date(a.date));
  }

  async findExpenseById(id) {
    return this.expenses.get(id);
  }

  async updateExpense(id, updateData) {
    const expense = this.expenses.get(id);
    if (!expense) return null;
    
    const updatedExpense = {
      ...expense,
      ...updateData,
      updatedAt: new Date()
    };
    this.expenses.set(id, updatedExpense);
    return updatedExpense;
  }

  async deleteExpense(id) {
    const expense = this.expenses.get(id);
    if (!expense) return null;
    
    this.expenses.delete(id);
    return expense;
  }

  // Get expense statistics
  async getExpenseStats(userId) {
    const userExpenses = await this.findExpensesByUserId(userId);
    
    if (userExpenses.length === 0) {
      return {
        totalAmount: 0,
        totalExpenses: 0,
        avgAmount: 0
      };
    }

    const totalAmount = userExpenses.reduce((sum, expense) => sum + expense.amount, 0);
    const avgAmount = totalAmount / userExpenses.length;

    return {
      totalAmount,
      totalExpenses: userExpenses.length,
      avgAmount
    };
  }

  async getExpensesByCategory(userId) {
    const userExpenses = await this.findExpensesByUserId(userId);
    const categoryStats = {};

    userExpenses.forEach(expense => {
      if (!categoryStats[expense.category]) {
        categoryStats[expense.category] = {
          _id: expense.category,
          total: 0,
          count: 0
        };
      }
      categoryStats[expense.category].total += expense.amount;
      categoryStats[expense.category].count += 1;
    });

    return Object.values(categoryStats);
  }
}

module.exports = new InMemoryStorage();