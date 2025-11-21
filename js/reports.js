// AIMS - Reports and Analytics System
class ReportManager {
    constructor() {
        this.currentReport = 'overview';
        this.filters = {
            class: 'all',
            feeStatus: 'all',
            dateRange: 'all'
        };
        this.init();
    }

    // Initialize report manager
    init() {
        if (this.isOnReportsPage()) {
            this.setupEventListeners();
            this.loadReports();
            this.generateFilterOptions();
        }
    }

    // Check if on reports page
    isOnReportsPage() {
        return window.location.pathname.includes('student-report.html');
    }

    // Setup event listeners
    setupEventListeners() {
        // Report type tabs
        const reportTabs = document.querySelectorAll('[data-report]');
        reportTabs.forEach(tab => {
            tab.addEventListener('click', (e) => {
                e.preventDefault();
                const reportType = e.target.dataset.report;
                this.switchReport(reportType);
            });
        });

        // Filter controls
        const classFilter = document.getElementById('classFilter');
        const feeFilter = document.getElementById('feeFilter');
        const dateFilter = document.getElementById('dateFilter');

        if (classFilter) {
            classFilter.addEventListener('change', (e) => {
                this.filters.class = e.target.value;
                this.applyFilters();
            });
        }

        if (feeFilter) {
            feeFilter.addEventListener('change', (e) => {
                this.filters.feeStatus = e.target.value;
                this.applyFilters();
            });
        }

        if (dateFilter) {
            dateFilter.addEventListener('change', (e) => {
                this.filters.dateRange = e.target.value;
                this.applyFilters();
            });
        }

        // Search
        const searchInput = document.getElementById('reportSearch');
        if (searchInput) {
            searchInput.addEventListener('input', AIMSUtils.debounce((e) => {
                this.searchReports(e.target.value);
            }, 300));
        }

        // Refresh button
        const refreshBtn = document.getElementById('refreshReports');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                this.loadReports();
            });
        }
    }

    // Load reports
    loadReports() {
        this.loadOverviewReport();
        this.loadFeeReport();
        this.loadStudentReport();
        this.updateCharts();
    }

    // Switch report type
    switchReport(reportType) {
        this.currentReport = reportType;
        
        // Update active tab
        document.querySelectorAll('[data-report]').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelector(`[data-report="${reportType}"]`).classList.add('active');

        // Show/hide report sections
        document.querySelectorAll('.report-section').forEach(section => {
            section.style.display = 'none';
        });
        document.getElementById(`${reportType}Report`).style.display = 'block';

        // Update charts for the current report
        this.updateCharts();
    }

    // Load overview report
    loadOverviewReport() {
        const stats = AIMSDB.getDashboardStats();
        this.updateOverviewStats(stats);
        this.loadRecentActivities();
    }

    // Update overview statistics
    updateOverviewStats(stats) {
        const elements = {
            'totalStudentsOverview': stats?.totalStudents || 0,
            'totalRevenueOverview': AIMSUtils.formatCurrency(stats?.totalRevenue || 0),
            'pendingFeesOverview': AIMSUtils.formatCurrency(stats?.pendingFees || 0),
            'collectionRate': this.calculateCollectionRate(stats)
        };

        Object.entries(elements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = value;
            }
        });

        // Update progress bars
        this.updateProgressBars(stats);
    }

    // Calculate collection rate
    calculateCollectionRate(stats) {
        if (!stats || stats.totalMonthlyFees === 0) return '0%';
        const rate = (stats.totalFeesSubmitted / stats.totalMonthlyFees) * 100;
        return `${Math.round(rate)}%`;
    }

    // Update progress bars
    updateProgressBars(stats) {
        const collectionRate = stats ? (stats.totalFeesSubmitted / stats.totalMonthlyFees) * 100 : 0;
        const expenseRate = stats ? (stats.totalExpenses / stats.totalRevenue) * 100 : 0;

        this.updateProgressBar('collectionProgress', collectionRate, 'Fee Collection');
        this.updateProgressBar('expenseProgress', expenseRate, 'Expense Ratio');
    }

    // Update progress bar
    updateProgressBar(elementId, value, label) {
        const element = document.getElementById(elementId);
        if (element) {
            const progressBar = element.querySelector('.progress-bar');
            const progressText = element.querySelector('.progress-text');
            
            if (progressBar) {
                progressBar.style.width = `${Math.min(value, 100)}%`;
                progressBar.className = `progress-bar ${
                    value >= 80 ? 'bg-success' : 
                    value >= 60 ? 'bg-info' : 
                    value >= 40 ? 'bg-warning' : 'bg-danger'
                }`;
            }
            
            if (progressText) {
                progressText.textContent = `${label}: ${Math.round(value)}%`;
            }
        }
    }

    // Load recent activities
    loadRecentActivities() {
        const activities = this.getRecentActivities();
        const container = document.getElementById('recentActivities');
        
        if (container) {
            container.innerHTML = activities.map(activity => `
                <div class="activity-item ${activity.type}">
                    <div class="activity-icon">
                        <i class="fas fa-${activity.icon}"></i>
                    </div>
                    <div class="activity-content">
                        <div class="activity-title">${activity.title}</div>
                        <div class="activity-description">${activity.description}</div>
                        <div class="activity-time">${activity.time}</div>
                    </div>
                </div>
            `).join('');

            if (activities.length === 0) {
                container.innerHTML = `
                    <div class="text-center text-muted py-4">
                        <i class="fas fa-history fa-2x mb-2"></i>
                        <div>No recent activities</div>
                    </div>
                `;
            }
        }
    }

    // Get recent activities
    getRecentActivities() {
        const students = AIMSDB.getStudents();
        const finances = AIMSDB.getFinancialSummary();
        const activities = [];

        // Recent student additions
        const recentStudents = students
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 3);

        recentStudents.forEach(student => {
            activities.push({
                type: 'success',
                icon: 'user-plus',
                title: 'New Student Added',
                description: `${student.name} joined ${student.class}`,
                time: AIMSUtils.formatDateTime(student.createdAt)
            });
        });

        // Recent fee payments
        const allFeePayments = students.flatMap(student => 
            (student.feeHistory || []).map(fee => ({
                ...fee,
                studentName: student.name
            }))
        ).sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt))
         .slice(0, 3);

        allFeePayments.forEach(payment => {
            activities.push({
                type: 'info',
                icon: 'money-bill-wave',
                title: 'Fee Payment Received',
                description: `${payment.studentName} - ${AIMSUtils.formatCurrency(payment.amount)}`,
                time: AIMSUtils.formatDateTime(payment.submittedAt)
            });
        });

        // Recent financial transactions
        const recentTransactions = [
            ...finances.incomeRecords,
            ...finances.expenseRecords
        ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
         .slice(0, 2);

        recentTransactions.forEach(transaction => {
            const isIncome = finances.incomeRecords.includes(transaction);
            activities.push({
                type: isIncome ? 'success' : 'warning',
                icon: isIncome ? 'arrow-down' : 'arrow-up',
                title: isIncome ? 'Income Recorded' : 'Expense Recorded',
                description: `${transaction.description} - ${AIMSUtils.formatCurrency(transaction.amount)}`,
                time: AIMSUtils.formatDateTime(transaction.createdAt)
            });
        });

        return activities.sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 8);
    }

    // Load fee report
    loadFeeReport() {
        const feeData = this.getFeeReportData();
        this.renderFeeTable(feeData);
        this.updateFeeSummary(feeData);
    }

    // Get fee report data
    getFeeReportData() {
        let students = AIMSDB.getStudents();

        // Apply filters
        if (this.filters.class !== 'all') {
            students = students.filter(student => student.class === this.filters.class);
        }

        if (this.filters.feeStatus !== 'all') {
            if (this.filters.feeStatus === 'paid') {
                students = students.filter(student => student.remainingFees <= 0);
            } else if (this.filters.feeStatus === 'pending') {
                students = students.filter(student => student.remainingFees > 0);
            }
        }

        return students.map(student => ({
            id: student.id,
            name: student.name,
            class: student.class,
            monthlyFee: student.monthlyFee,
            submitted: student.totalFeesSubmitted,
            remaining: student.remainingFees,
            status: student.remainingFees > 0 ? 'Pending' : 'Paid',
            lastPayment: student.feeHistory && student.feeHistory.length > 0 ? 
                student.feeHistory[student.feeHistory.length - 1].submittedAt : null
        }));
    }

    // Render fee table
    renderFeeTable(data) {
        const tbody = document.getElementById('feeReportTableBody');
        if (!tbody) return;

        tbody.innerHTML = data.map(student => `
            <tr>
                <td>${student.id}</td>
                <td>${student.name}</td>
                <td>${student.class}</td>
                <td>${AIMSUtils.formatCurrency(student.monthlyFee)}</td>
                <td>${AIMSUtils.formatCurrency(student.submitted)}</td>
                <td>${AIMSUtils.formatCurrency(student.remaining)}</td>
                <td>
                    <span class="badge ${student.status === 'Paid' ? 'bg-success' : 'bg-warning'}">
                        ${student.status}
                    </span>
                </td>
                <td>${student.lastPayment ? AIMSUtils.formatDate(student.lastPayment) : 'Never'}</td>
            </tr>
        `).join('');

        this.updateFeeEmptyState(data.length === 0);
    }

    // Update fee summary
    updateFeeSummary(data) {
        const totalStudents = data.length;
        const totalMonthly = data.reduce((sum, student) => sum + parseFloat(student.monthlyFee), 0);
        const totalSubmitted = data.reduce((sum, student) => sum + parseFloat(student.submitted), 0);
        const totalRemaining = data.reduce((sum, student) => sum + parseFloat(student.remaining), 0);
        const paidCount = data.filter(student => student.status === 'Paid').length;

        const elements = {
            'feeTotalStudents': totalStudents,
            'feeTotalMonthly': AIMSUtils.formatCurrency(totalMonthly),
            'feeTotalSubmitted': AIMSUtils.formatCurrency(totalSubmitted),
            'feeTotalRemaining': AIMSUtils.formatCurrency(totalRemaining),
            'feePaidCount': paidCount,
            'feePendingCount': totalStudents - paidCount
        };

        Object.entries(elements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = value;
            }
        });
    }

    // Load student report
    loadStudentReport() {
        const studentData = this.getStudentReportData();
        this.renderStudentTable(studentData);
        this.updateStudentSummary(studentData);
    }

    // Get student report data
    getStudentReportData() {
        let students = AIMSDB.getStudents();

        // Apply filters
        if (this.filters.class !== 'all') {
            students = students.filter(student => student.class === this.filters.class);
        }

        return students.map(student => ({
            id: student.id,
            name: student.name,
            fatherName: student.fatherName,
            class: student.class,
            joinDate: student.createdAt,
            feeStatus: student.remainingFees > 0 ? 'Pending' : 'Paid',
            totalPayments: student.feeHistory ? student.feeHistory.length : 0,
            lastActivity: student.feeHistory && student.feeHistory.length > 0 ? 
                student.feeHistory[student.feeHistory.length - 1].submittedAt : student.createdAt
        }));
    }

    // Render student table
    renderStudentTable(data) {
        const tbody = document.getElementById('studentReportTableBody');
        if (!tbody) return;

        tbody.innerHTML = data.map(student => `
            <tr>
                <td>${student.id}</td>
                <td>${student.name}</td>
                <td>${student.fatherName}</td>
                <td>${student.class}</td>
                <td>${AIMSUtils.formatDate(student.joinDate)}</td>
                <td>
                    <span class="badge ${student.feeStatus === 'Paid' ? 'bg-success' : 'bg-warning'}">
                        ${student.feeStatus}
                    </span>
                </td>
                <td>${student.totalPayments}</td>
                <td>${AIMSUtils.formatDate(student.lastActivity)}</td>
            </tr>
        `).join('');

        this.updateStudentEmptyState(data.length === 0);
    }

    // Update student summary
    updateStudentSummary(data) {
        const totalStudents = data.length;
        const classDistribution = data.reduce((acc, student) => {
            acc[student.class] = (acc[student.class] || 0) + 1;
            return acc;
        }, {});

        const paidCount = data.filter(student => student.feeStatus === 'Paid').length;
        const paymentRate = totalStudents > 0 ? (paidCount / totalStudents) * 100 : 0;

        const elements = {
            'studentTotalCount': totalStudents,
            'studentPaidCount': paidCount,
            'studentPendingCount': totalStudents - paidCount,
            'studentPaymentRate': `${Math.round(paymentRate)}%`
        };

        Object.entries(elements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = value;
            }
        });

        // Update class distribution
        this.updateClassDistribution(classDistribution);
    }

    // Update class distribution
    updateClassDistribution(distribution) {
        const container = document.getElementById('classDistribution');
        if (container) {
            const total = Object.values(distribution).reduce((sum, count) => sum + count, 0);
            
            container.innerHTML = Object.entries(distribution).map(([className, count]) => {
                const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
                return `
                    <div class="class-distribution-item">
                        <div class="d-flex justify-content-between">
                            <span>${className}</span>
                            <span>${count} (${percentage}%)</span>
                        </div>
                        <div class="progress mt-1" style="height: 4px;">
                            <div class="progress-bar" style="width: ${percentage}%"></div>
                        </div>
                    </div>
                `;
            }).join('');

            if (Object.keys(distribution).length === 0) {
                container.innerHTML = '<div class="text-muted text-center">No data available</div>';
            }
        }
    }

    // Apply filters
    applyFilters() {
        switch (this.currentReport) {
            case 'fee':
                this.loadFeeReport();
                break;
            case 'student':
                this.loadStudentReport();
                break;
            default:
                this.loadOverviewReport();
        }
        this.updateCharts();
    }

    // Search reports
    searchReports(query) {
        // This would implement search across all report types
        // For now, we'll just show a notification
        if (query.trim()) {
            AIMSUtils.showNotification(`Searching for: ${query}`, 'info');
        }
    }

    // Generate filter options
    generateFilterOptions() {
        this.generateClassFilter();
        this.generateDateFilter();
    }

    // Generate class filter
    generateClassFilter() {
        const classFilter = document.getElementById('classFilter');
        if (classFilter) {
            const classes = AIMSUtils.generateClassOptions();
            classFilter.innerHTML = `
                <option value="all">All Classes</option>
                ${classes.map(cls => `<option value="${cls}">${cls}</option>`).join('')}
            `;
        }
    }

    // Generate date filter
    generateDateFilter() {
        const dateFilter = document.getElementById('dateFilter');
        if (dateFilter) {
            const options = [
                { value: 'all', text: 'All Time' },
                { value: 'today', text: 'Today' },
                { value: 'week', text: 'This Week' },
                { value: 'month', text: 'This Month' },
                { value: 'year', text: 'This Year' }
            ];

            dateFilter.innerHTML = options.map(option => 
                `<option value="${option.value}">${option.text}</option>`
            ).join('');
        }
    }

    // Update charts
    updateCharts() {
        if (typeof Charts !== 'undefined') {
            setTimeout(() => {
                Charts.initFeeStatusChart();
                Charts.initClassPerformanceChart();
            }, 500);
        }
    }

    // Update empty states
    updateFeeEmptyState(isEmpty) {
        const emptyState = document.getElementById('feeEmptyState');
        if (emptyState) {
            emptyState.style.display = isEmpty ? 'block' : 'none';
        }
    }

    updateStudentEmptyState(isEmpty) {
        const emptyState = document.getElementById('studentEmptyState');
        if (emptyState) {
            emptyState.style.display = isEmpty ? 'block' : 'none';
        }
    }

    // Get report data for export
    getReportData() {
        switch (this.currentReport) {
            case 'fee':
                return this.getFeeReportData();
            case 'student':
                return this.getStudentReportData();
            default:
                return [];
        }
    }
}

// Create global report manager instance
const reportManager = new ReportManager();

// Make available globally
window.reportManager = reportManager;