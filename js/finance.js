// AIMS - Finance Management System
class FinanceManager {
    constructor() {
        this.currentYear = new Date().getFullYear();
        this.selectedMonth = new Date().getMonth() + 1;
        this.transactions = [];
        this.filteredTransactions = [];
        this.init();
    }

    // Initialize finance manager
    init() {
        if (this.isOnFinancePage()) {
            this.setupEventListeners();
            this.loadFinanceData();
            this.generateYearOptions();
            this.generateMonthOptions();
        }
    }

    // Check if on finance page
    isOnFinancePage() {
        return window.location.pathname.includes('finance.html');
    }

    // Setup event listeners
    setupEventListeners() {
        // Period filters
        const yearFilter = document.getElementById('yearFilter');
        const monthFilter = document.getElementById('monthFilter');
        const transactionType = document.getElementById('transactionType');

        if (yearFilter) {
            yearFilter.addEventListener('change', (e) => {
                this.currentYear = parseInt(e.target.value);
                this.filterTransactions();
            });
        }

        if (monthFilter) {
            monthFilter.addEventListener('change', (e) => {
                this.selectedMonth = e.target.value === 'all' ? 'all' : parseInt(e.target.value);
                this.filterTransactions();
            });
        }

        if (transactionType) {
            transactionType.addEventListener('change', (e) => {
                this.filterTransactions();
            });
        }

        // Search
        const searchInput = document.getElementById('transactionSearch');
        if (searchInput) {
            searchInput.addEventListener('input', AIMSUtils.debounce((e) => {
                this.searchTransactions(e.target.value);
            }, 300));
        }

        // Add transaction buttons
        const addIncomeBtn = document.getElementById('addIncomeBtn');
        const addExpenseBtn = document.getElementById('addExpenseBtn');

        if (addIncomeBtn) {
            addIncomeBtn.addEventListener('click', () => this.showAddIncomeModal());
        }

        if (addExpenseBtn) {
            addExpenseBtn.addEventListener('click', () => this.showAddExpenseModal());
        }

        // Export and print
        this.setupExportPrint();
    }

    // Load finance data
    loadFinanceData() {
        const financialSummary = AIMSDB.getFinancialSummary();
        this.transactions = [
            ...financialSummary.incomeRecords.map(t => ({ ...t, type: 'income' })),
            ...financialSummary.expenseRecords.map(t => ({ ...t, type: 'expense' }))
        ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        this.filteredTransactions = [...this.transactions];
        this.renderTransactions();
        this.updateFinancialSummary(financialSummary);
        this.updateCharts();
    }

    // Generate year options
    generateYearOptions() {
        const yearFilter = document.getElementById('yearFilter');
        if (yearFilter) {
            const currentYear = new Date().getFullYear();
            const years = [];
            for (let year = currentYear - 5; year <= currentYear + 1; year++) {
                years.push(year);
            }

            yearFilter.innerHTML = years.map(year => 
                `<option value="${year}" ${year === currentYear ? 'selected' : ''}>${year}</option>`
            ).join('');
        }
    }

    // Generate month options
    generateMonthOptions() {
        const monthFilter = document.getElementById('monthFilter');
        if (monthFilter) {
            const months = [
                { value: 'all', text: 'All Months' },
                ...AIMSUtils.generateMonthOptions().map((month, index) => ({
                    value: index + 1,
                    text: month
                }))
            ];

            monthFilter.innerHTML = months.map(month => 
                `<option value="${month.value}">${month.text}</option>`
            ).join('');
        }
    }

    // Filter transactions
    filterTransactions() {
        let filtered = [...this.transactions];

        // Filter by year
        filtered = filtered.filter(transaction => {
            const transactionDate = new Date(transaction.createdAt);
            return transactionDate.getFullYear() === this.currentYear;
        });

        // Filter by month
        if (this.selectedMonth !== 'all') {
            filtered = filtered.filter(transaction => {
                const transactionDate = new Date(transaction.createdAt);
                return transactionDate.getMonth() + 1 === this.selectedMonth;
            });
        }

        // Filter by type
        const typeFilter = document.getElementById('transactionType')?.value;
        if (typeFilter && typeFilter !== 'all') {
            filtered = filtered.filter(transaction => transaction.type === typeFilter);
        }

        this.filteredTransactions = filtered;
        this.renderTransactions();
        this.updateSummaryCards();
    }

    // Search transactions
    searchTransactions(query) {
        if (!query.trim()) {
            this.filteredTransactions = this.transactions.filter(transaction => {
                const transactionDate = new Date(transaction.createdAt);
                return transactionDate.getFullYear() === this.currentYear;
            });
        } else {
            const lowerQuery = query.toLowerCase();
            this.filteredTransactions = this.transactions.filter(transaction =>
                transaction.description.toLowerCase().includes(lowerQuery) ||
                transaction.amount.toString().includes(lowerQuery) ||
                transaction.type.toLowerCase().includes(lowerQuery)
            );
        }
        this.renderTransactions();
    }

    // Render transactions table
    renderTransactions() {
        const tbody = document.getElementById('transactionsTableBody');
        if (!tbody) return;

        tbody.innerHTML = this.filteredTransactions.map(transaction => 
            this.renderTransactionRow(transaction)
        ).join('');

        this.updateEmptyState();
        this.attachTransactionEventListeners();
    }

    // Render single transaction row
    renderTransactionRow(transaction) {
        const isIncome = transaction.type === 'income';
        const amountClass = isIncome ? 'text-success' : 'text-danger';
        const amountPrefix = isIncome ? '+' : '-';
        const typeBadge = isIncome ? 'success' : 'danger';
        const typeText = isIncome ? 'Income' : 'Expense';

        return `
            <tr data-transaction-id="${transaction.id}">
                <td>${AIMSUtils.formatDate(transaction.createdAt)}</td>
                <td>
                    <span class="badge bg-${typeBadge}">${typeText}</span>
                </td>
                <td>${transaction.description}</td>
                <td>${transaction.category || 'General'}</td>
                <td class="${amountClass} fw-bold">
                    ${amountPrefix}${AIMSUtils.formatCurrency(transaction.amount)}
                </td>
                <td>
                    <button class="btn btn-sm btn-outline-secondary view-transaction" data-id="${transaction.id}">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger delete-transaction" data-id="${transaction.id}">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }

    // Attach transaction event listeners
    attachTransactionEventListeners() {
        // View transaction
        document.querySelectorAll('.view-transaction').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const transactionId = e.target.closest('.view-transaction').dataset.id;
                this.viewTransaction(transactionId);
            });
        });

        // Delete transaction
        document.querySelectorAll('.delete-transaction').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const transactionId = e.target.closest('.delete-transaction').dataset.id;
                this.deleteTransaction(transactionId);
            });
        });
    }

    // Update financial summary
    updateFinancialSummary(summary) {
        const elements = {
            'totalIncome': AIMSUtils.formatCurrency(summary.totalIncome),
            'totalExpenses': AIMSUtils.formatCurrency(summary.totalExpenses),
            'balance': AIMSUtils.formatCurrency(summary.balance),
            'balanceStatus': summary.balance >= 0 ? 'positive' : 'negative'
        };

        Object.entries(elements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) {
                if (id === 'balanceStatus') {
                    element.className = `balance-status ${value}`;
                    element.textContent = summary.balance >= 0 ? 'Positive' : 'Negative';
                } else {
                    element.textContent = value;
                }
            }
        });

        this.updateSummaryCards();
    }

    // Update summary cards
    updateSummaryCards() {
        const monthlyData = this.getMonthlySummary();
        
        // Update monthly income
        const monthlyIncomeElement = document.getElementById('monthlyIncome');
        if (monthlyIncomeElement) {
            monthlyIncomeElement.textContent = AIMSUtils.formatCurrency(monthlyData.income);
        }

        // Update monthly expenses
        const monthlyExpensesElement = document.getElementById('monthlyExpenses');
        if (monthlyExpensesElement) {
            monthlyExpensesElement.textContent = AIMSUtils.formatCurrency(monthlyData.expenses);
        }

        // Update monthly balance
        const monthlyBalanceElement = document.getElementById('monthlyBalance');
        if (monthlyBalanceElement) {
            const balance = monthlyData.income - monthlyData.expenses;
            monthlyBalanceElement.textContent = AIMSUtils.formatCurrency(balance);
            monthlyBalanceElement.className = `h4 mb-0 font-weight-bold ${balance >= 0 ? 'text-success' : 'text-danger'}`;
        }
    }

    // Get monthly summary
    getMonthlySummary() {
        const currentMonth = this.selectedMonth === 'all' ? new Date().getMonth() + 1 : this.selectedMonth;
        
        const monthlyTransactions = this.transactions.filter(transaction => {
            const transactionDate = new Date(transaction.createdAt);
            return transactionDate.getFullYear() === this.currentYear && 
                   transactionDate.getMonth() + 1 === currentMonth;
        });

        const income = monthlyTransactions
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + parseFloat(t.amount), 0);

        const expenses = monthlyTransactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + parseFloat(t.amount), 0);

        return { income, expenses };
    }

    // Show add income modal
    showAddIncomeModal() {
        const modalHtml = `
            <div class="modal fade" id="addIncomeModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Add Income</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="incomeForm">
                                <div class="mb-3">
                                    <label class="form-label">Description</label>
                                    <input type="text" class="form-control" name="description" required 
                                           placeholder="e.g., Monthly Fees, Donation, etc.">
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Amount</label>
                                    <input type="number" class="form-control" name="amount" 
                                           min="0" step="0.01" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Category</label>
                                    <select class="form-select" name="category" required>
                                        <option value="fees">Student Fees</option>
                                        <option value="donation">Donation</option>
                                        <option value="grant">Grant</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Date</label>
                                    <input type="date" class="form-control" name="date" 
                                           value="${new Date().toISOString().split('T')[0]}" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Notes (Optional)</label>
                                    <textarea class="form-control" name="notes" rows="3" 
                                              placeholder="Additional notes..."></textarea>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                            <button type="button" class="btn btn-primary" id="submitIncome">Add Income</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.showTransactionModal(modalHtml, 'income');
    }

    // Show add expense modal
    showAddExpenseModal() {
        const modalHtml = `
            <div class="modal fade" id="addExpenseModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Add Expense</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="expenseForm">
                                <div class="mb-3">
                                    <label class="form-label">Description</label>
                                    <input type="text" class="form-control" name="description" required 
                                           placeholder="e.g., Salaries, Utilities, Supplies, etc.">
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Amount</label>
                                    <input type="number" class="form-control" name="amount" 
                                           min="0" step="0.01" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Category</label>
                                    <select class="form-select" name="category" required>
                                        <option value="salaries">Salaries</option>
                                        <option value="utilities">Utilities</option>
                                        <option value="supplies">Supplies</option>
                                        <option value="maintenance">Maintenance</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Date</label>
                                    <input type="date" class="form-control" name="date" 
                                           value="${new Date().toISOString().split('T')[0]}" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Notes (Optional)</label>
                                    <textarea class="form-control" name="notes" rows="3" 
                                              placeholder="Additional notes..."></textarea>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                            <button type="button" class="btn btn-primary" id="submitExpense">Add Expense</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.showTransactionModal(modalHtml, 'expense');
    }

    // Show transaction modal
    showTransactionModal(modalHtml, type) {
        // Remove existing modal
        const existingModal = document.getElementById(`add${type.charAt(0).toUpperCase() + type.slice(1)}Modal`);
        if (existingModal) existingModal.remove();

        // Add new modal
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        
        const modal = new bootstrap.Modal(document.getElementById(`add${type.charAt(0).toUpperCase() + type.slice(1)}Modal`));
        modal.show();

        // Handle form submission
        const submitBtn = document.getElementById(`submit${type.charAt(0).toUpperCase() + type.slice(1)}`);
        if (submitBtn) {
            submitBtn.addEventListener('click', () => {
                this.submitTransaction(type);
            });
        }
    }

    // Submit transaction
    async submitTransaction(type) {
        const form = document.getElementById(`${type}Form`);
        const formData = new FormData(form);
        
        const transactionData = {
            description: formData.get('description'),
            amount: parseFloat(formData.get('amount')),
            category: formData.get('category'),
            date: formData.get('date'),
            notes: formData.get('notes')
        };

        if (transactionData.amount <= 0) {
            AIMSUtils.showNotification('Please enter a valid amount', 'error');
            return;
        }

        try {
            let success = false;
            if (type === 'income') {
                success = AIMSDB.addIncome(transactionData);
            } else {
                success = AIMSDB.addExpense(transactionData);
            }

            if (success) {
                AIMSUtils.showNotification(`${type.charAt(0).toUpperCase() + type.slice(1)} added successfully!`, 'success');
                
                // Close modal
                const modal = bootstrap.Modal.getInstance(document.getElementById(`add${type.charAt(0).toUpperCase() + type.slice(1)}Modal`));
                modal.hide();
                
                // Refresh data
                this.loadFinanceData();
            } else {
                throw new Error(`Failed to add ${type}`);
            }
        } catch (error) {
            console.error(`Error adding ${type}:`, error);
            AIMSUtils.showNotification(`Error adding ${type}`, 'error');
        }
    }

    // View transaction details
    viewTransaction(transactionId) {
        const transaction = this.transactions.find(t => t.id === transactionId);
        if (!transaction) return;

        const modalHtml = `
            <div class="modal fade" id="transactionModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Transaction Details</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="row">
                                <div class="col-6 mb-2"><strong>Type:</strong> 
                                    <span class="badge ${transaction.type === 'income' ? 'bg-success' : 'bg-danger'}">
                                        ${transaction.type === 'income' ? 'Income' : 'Expense'}
                                    </span>
                                </div>
                                <div class="col-6 mb-2"><strong>Amount:</strong> 
                                    <span class="${transaction.type === 'income' ? 'text-success' : 'text-danger'} fw-bold">
                                        ${transaction.type === 'income' ? '+' : '-'}${AIMSUtils.formatCurrency(transaction.amount)}
                                    </span>
                                </div>
                                <div class="col-12 mb-2"><strong>Description:</strong> ${transaction.description}</div>
                                <div class="col-6 mb-2"><strong>Category:</strong> ${transaction.category || 'General'}</div>
                                <div class="col-6 mb-2"><strong>Date:</strong> ${AIMSUtils.formatDate(transaction.createdAt)}</div>
                                ${transaction.notes ? `<div class="col-12 mb-2"><strong>Notes:</strong> ${transaction.notes}</div>` : ''}
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remove existing modal
        const existingModal = document.getElementById('transactionModal');
        if (existingModal) existingModal.remove();

        // Add new modal
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        
        const modal = new bootstrap.Modal(document.getElementById('transactionModal'));
        modal.show();
    }

    // Delete transaction
    async deleteTransaction(transactionId) {
        // Note: This is a simplified implementation
        // In a real app, you'd need to implement proper transaction deletion
        // For now, we'll show a message that this feature is coming soon
        
        AIMSUtils.showNotification('Transaction deletion feature coming soon!', 'info');
        
        // Uncomment below when transaction deletion is implemented
        /*
        const transaction = this.transactions.find(t => t.id === transactionId);
        if (!transaction) return;

        const confirmed = await AIMSUtils.confirmAction(
            `Are you sure you want to delete this ${transaction.type} transaction?`,
            'Yes, Delete',
            'Cancel'
        );

        if (confirmed) {
            try {
                // Implementation for transaction deletion would go here
                // This would require updating the database structure
                AIMSUtils.showNotification('Transaction deleted successfully', 'success');
                this.loadFinanceData();
            } catch (error) {
                console.error('Error deleting transaction:', error);
                AIMSUtils.showNotification('Error deleting transaction', 'error');
            }
        }
        */
    }

    // Update charts
    updateCharts() {
        if (typeof Charts !== 'undefined') {
            setTimeout(() => {
                Charts.initFinanceChart();
                Charts.initIncomeExpenseChart();
            }, 500);
        }
    }

    // Setup export and print
    setupExportPrint() {
        // Event listeners are handled in app.js
    }

    // Update empty state
    updateEmptyState() {
        const emptyState = document.getElementById('transactionsEmptyState');
        if (emptyState) {
            emptyState.style.display = this.filteredTransactions.length === 0 ? 'block' : 'none';
        }
    }

    // Get financial analytics
    getFinancialAnalytics() {
        const currentYear = new Date().getFullYear();
        const monthlyData = Array.from({ length: 12 }, (_, i) => {
            const monthTransactions = this.transactions.filter(transaction => {
                const transactionDate = new Date(transaction.createdAt);
                return transactionDate.getFullYear() === currentYear && 
                       transactionDate.getMonth() === i;
            });

            const income = monthTransactions
                .filter(t => t.type === 'income')
                .reduce((sum, t) => sum + parseFloat(t.amount), 0);

            const expenses = monthTransactions
                .filter(t => t.type === 'expense')
                .reduce((sum, t) => sum + parseFloat(t.amount), 0);

            return {
                month: AIMSUtils.generateMonthOptions()[i],
                income,
                expenses,
                balance: income - expenses
            };
        });

        return monthlyData;
    }
}

// Create global finance manager instance
const financeManager = new FinanceManager();

// Make available globally
window.financeManager = financeManager;