// Global variables
let currentUser = null;
let authToken = null;

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    if (document.getElementById('date')) {
        document.getElementById('date').value = new Date().toISOString().split('T')[0];
    }
});

// Check authentication status
function checkAuth() {
    authToken = localStorage.getItem('authToken');
    const userData = localStorage.getItem('user');
    
    if (authToken && userData) {
        currentUser = JSON.parse(userData);
        showAuthenticatedUI();
        loadExpenses();
    } else {
        showUnauthenticatedUI();
    }
}

// Show UI for authenticated users
function showAuthenticatedUI() {
    const userInfo = document.getElementById('userInfo');
    const loginBtn = document.getElementById('loginBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    
    if (userInfo) {
        userInfo.innerHTML = `<span>Welcome, ${currentUser.firstName || currentUser.username}!</span>`;
    }
    if (loginBtn) loginBtn.style.display = 'none';
    if (logoutBtn) logoutBtn.style.display = 'inline-block';
    
    // Show main content
    const expenseForm = document.getElementById('expenseFormContainer');
    const expensesContainer = document.getElementById('expensesContainer');
    const totalSummary = document.getElementById('totalSummary');
    
    if (expenseForm) expenseForm.style.display = 'block';
    if (expensesContainer) expensesContainer.style.display = 'block';
    if (totalSummary) totalSummary.style.display = 'block';
}

// Show UI for unauthenticated users
function showUnauthenticatedUI() {
    const userInfo = document.getElementById('userInfo');
    const loginBtn = document.getElementById('loginBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    
    if (userInfo) {
        userInfo.innerHTML = '<span>Please log in to track your expenses</span>';
    }
    if (loginBtn) loginBtn.style.display = 'inline-block';
    if (logoutBtn) logoutBtn.style.display = 'none';
    
    // Hide main content
    const expenseForm = document.getElementById('expenseFormContainer');
    const expensesContainer = document.getElementById('expensesContainer');
    const totalSummary = document.getElementById('totalSummary');
    
    if (expenseForm) expenseForm.style.display = 'none';
    if (expensesContainer) expensesContainer.style.display = 'none';
    if (totalSummary) totalSummary.style.display = 'none';
}

// Navigate to login page
function goToLogin() {
    window.location.href = '/auth.html';
}

// Logout function
function logout() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    authToken = null;
    currentUser = null;
    showUnauthenticatedUI();
}

// API helper function
async function apiRequest(url, options = {}) {
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };
    
    if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
    }
    
    const response = await fetch(url, {
        ...options,
        headers
    });
    
    if (response.status === 401) {
        // Token expired or invalid
        logout();
        throw new Error('Authentication required');
    }
    
    return response;
}

// Form submission
function setupExpenseForm() {
    const expenseForm = document.getElementById('expenseForm');
    if (!expenseForm) return;
    
    expenseForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        if (!authToken) {
            alert('Please log in to add expenses');
            return;
        }
        
        const formData = new FormData(e.target);
        const expense = {
            description: formData.get('description'),
            amount: parseFloat(formData.get('amount')),
            category: formData.get('category'),
            date: formData.get('date'),
            paymentMethod: formData.get('paymentMethod')
        };
        
        try {
            const response = await apiRequest('/api/expenses', {
                method: 'POST',
                body: JSON.stringify(expense)
            });
            
            if (response.ok) {
                const result = await response.json();
                console.log('Expense added:', result);
                
                // Reset form
                e.target.reset();
                document.getElementById('date').value = new Date().toISOString().split('T')[0];
                
                // Reload expenses
                loadExpenses();
            } else {
                const error = await response.json();
                alert('Error adding expense: ' + error.message);
            }
        } catch (error) {
            console.error('Error adding expense:', error);
            alert('Error adding expense. Please try again.');
        }
    });
}

// Load expenses function
async function loadExpenses() {
    if (!authToken) return;
    
    try {
        const loadingMessage = document.getElementById('loadingMessage');
        if (loadingMessage) loadingMessage.style.display = 'block';
        
        const response = await apiRequest('/api/expenses');
        
        if (response.ok) {
            const expenses = await response.json();
            displayExpenses(expenses);
            updateTotalAmount(expenses);
        } else {
            console.error('Failed to load expenses');
        }
    } catch (error) {
        console.error('Error loading expenses:', error);
    } finally {
        const loadingMessage = document.getElementById('loadingMessage');
        if (loadingMessage) loadingMessage.style.display = 'none';
    }
}

// Display expenses in UI
function displayExpenses(expenses) {
    const expensesList = document.getElementById('expensesList');
    if (!expensesList) return;
    
    if (expenses.length === 0) {
        expensesList.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">No expenses found. Add your first expense above!</p>';
        return;
    }
    
    expensesList.innerHTML = expenses.map(expense => {
        const date = new Date(expense.date).toLocaleDateString();
        const categoryLabels = {
            food: 'Food & Dining',
            transport: 'Transportation',
            shopping: 'Shopping',
            entertainment: 'Entertainment',
            bills: 'Bills & Utilities',
            healthcare: 'Healthcare',
            education: 'Education',
            other: 'Other'
        };
        const paymentLabels = {
            cash: 'Cash',
            credit: 'Credit Card',
            debit: 'Debit Card',
            online: 'Online Payment'
        };
        
        return `
            <div class="expense-item">
                <div class="expense-details">
                    <h3>${expense.description}</h3>
                    <p>Category: ${categoryLabels[expense.category]} | Date: ${date} | Payment: ${paymentLabels[expense.paymentMethod]}</p>
                </div>
                <div class="expense-amount">$${expense.amount.toFixed(2)}</div>
                <div class="expense-actions">
                    <button class="btn btn-small btn-edit" onclick="editExpense('${expense._id}')">Edit</button>
                    <button class="btn btn-small btn-delete" onclick="deleteExpense('${expense._id}')">Delete</button>
                </div>
            </div>
        `;
    }).join('');
}

// Update total amount
function updateTotalAmount(expenses) {
    const totalElement = document.getElementById('totalAmount');
    if (!totalElement) return;
    
    const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    totalElement.textContent = total.toFixed(2);
}

// Delete expense
async function deleteExpense(expenseId) {
    if (!confirm('Are you sure you want to delete this expense?')) {
        return;
    }
    
    try {
        const response = await apiRequest(`/api/expenses/${expenseId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            loadExpenses(); // Reload the list
        } else {
            const error = await response.json();
            alert('Error deleting expense: ' + error.message);
        }
    } catch (error) {
        console.error('Error deleting expense:', error);
        alert('Error deleting expense. Please try again.');
    }
}

// Edit expense (placeholder)
function editExpense(expenseId) {
    alert('Edit functionality will be implemented in next version');
}

// Setup form when DOM is ready
document.addEventListener('DOMContentLoaded', setupExpenseForm);