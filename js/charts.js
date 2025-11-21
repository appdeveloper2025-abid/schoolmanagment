// AIMS - Data Visualization Charts
class AIMSCharts {
    constructor() {
        this.charts = new Map();
        this.init();
    }

    // Initialize charts
    init() {
        this.setupChartDefaults();
        
        // Initialize charts based on current page
        if (window.location.pathname.includes('index.html')) {
            this.initDashboardCharts();
        } else if (window.location.pathname.includes('finance.html')) {
            this.initFinanceCharts();
        } else if (window.location.pathname.includes('student-report.html')) {
            this.initReportCharts();
        }
    }

    // Setup Chart.js defaults
    setupChartDefaults() {
        Chart.defaults.font.family = "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif";
        Chart.defaults.color = '#6c757d';
        Chart.defaults.plugins.tooltip.backgroundColor = 'rgba(0, 0, 0, 0.8)';
        Chart.defaults.plugins.legend.labels.usePointStyle = true;
    }

    // Initialize dashboard charts
    initDashboardCharts() {
        this.initFeeChart();
        this.initClassChart();
    }

    // Initialize fee collection chart
    initFeeChart() {
        const ctx = document.getElementById('feeChart');
        if (!ctx) return;

        const stats = AIMSDB.getDashboardStats();
        const monthlyData = this.getMonthlyFeeData();

        // Destroy existing chart
        if (this.charts.has('feeChart')) {
            this.charts.get('feeChart').destroy();
        }

        const chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: monthlyData.map(d => d.month),
                datasets: [
                    {
                        label: 'Fees Collected',
                        data: monthlyData.map(d => d.collected),
                        borderColor: '#4e73df',
                        backgroundColor: 'rgba(78, 115, 223, 0.1)',
                        tension: 0.4,
                        fill: true
                    },
                    {
                        label: 'Fees Pending',
                        data: monthlyData.map(d => d.pending),
                        borderColor: '#f6c23e',
                        backgroundColor: 'rgba(246, 194, 62, 0.1)',
                        tension: 0.4,
                        fill: true
                    }
                ]
            },
            options: {
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Monthly Fee Collection Trend'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `${context.dataset.label}: ${AIMSUtils.formatCurrency(context.raw)}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return AIMSUtils.formatCurrency(value);
                            }
                        }
                    }
                }
            }
        });

        this.charts.set('feeChart', chart);
    }

    // Initialize class distribution chart
    initClassChart() {
        const ctx = document.getElementById('classChart');
        if (!ctx) return;

        const stats = AIMSDB.getDashboardStats();
        const classData = stats?.studentsByClass || {};

        // Destroy existing chart
        if (this.charts.has('classChart')) {
            this.charts.get('classChart').destroy();
        }

        const colors = Object.keys(classData).map((_, index) => 
            AIMSUtils.generateColor()
        );

        const chart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: Object.keys(classData),
                datasets: [{
                    data: Object.values(classData),
                    backgroundColor: colors,
                    borderColor: colors.map(color => color.replace('0.2', '1')),
                    borderWidth: 2
                }]
            },
            options: {
                maintainAspectRatio: false,
                cutout: '70%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = Math.round((context.raw / total) * 100);
                                return `${context.label}: ${context.raw} students (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });

        this.charts.set('classChart', chart);
    }

    // Initialize finance charts
    initFinanceCharts() {
        this.initFinanceChart();
        this.initIncomeExpenseChart();
    }

    // Initialize finance overview chart
    initFinanceChart() {
        const ctx = document.getElementById('financeChart');
        if (!ctx) return;

        const analytics = financeManager?.getFinancialAnalytics() || this.getDefaultFinancialData();

        // Destroy existing chart
        if (this.charts.has('financeChart')) {
            this.charts.get('financeChart').destroy();
        }

        const chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: analytics.map(d => d.month),
                datasets: [
                    {
                        label: 'Income',
                        data: analytics.map(d => d.income),
                        backgroundColor: 'rgba(28, 200, 138, 0.7)',
                        borderColor: '#1cc88a',
                        borderWidth: 1
                    },
                    {
                        label: 'Expenses',
                        data: analytics.map(d => d.expenses),
                        backgroundColor: 'rgba(231, 74, 59, 0.7)',
                        borderColor: '#e74a3b',
                        borderWidth: 1
                    }
                ]
            },
            options: {
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Monthly Income vs Expenses'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `${context.dataset.label}: ${AIMSUtils.formatCurrency(context.raw)}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return AIMSUtils.formatCurrency(value);
                            }
                        }
                    }
                }
            }
        });

        this.charts.set('financeChart', chart);
    }

    // Initialize income vs expense pie chart
    initIncomeExpenseChart() {
        const ctx = document.getElementById('incomeExpenseChart');
        if (!ctx) return;

        const financialSummary = AIMSDB.getFinancialSummary();
        const totalIncome = financialSummary?.totalIncome || 0;
        const totalExpenses = financialSummary?.totalExpenses || 0;

        // Destroy existing chart
        if (this.charts.has('incomeExpenseChart')) {
            this.charts.get('incomeExpenseChart').destroy();
        }

        const chart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: ['Income', 'Expenses'],
                datasets: [{
                    data: [totalIncome, totalExpenses],
                    backgroundColor: ['#1cc88a', '#e74a3b'],
                    borderColor: ['#1cc88a', '#e74a3b'],
                    borderWidth: 2
                }]
            },
            options: {
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = total > 0 ? Math.round((context.raw / total) * 100) : 0;
                                return `${context.label}: ${AIMSUtils.formatCurrency(context.raw)} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });

        this.charts.set('incomeExpenseChart', chart);
    }

    // Initialize report charts
    initReportCharts() {
        this.initFeeStatusChart();
        this.initClassPerformanceChart();
    }

    // Initialize fee status chart
    initFeeStatusChart() {
        const ctx = document.getElementById('feeStatusChart');
        if (!ctx) return;

        const students = AIMSDB.getStudents();
        const paidCount = students.filter(s => s.remainingFees <= 0).length;
        const pendingCount = students.filter(s => s.remainingFees > 0).length;

        // Destroy existing chart
        if (this.charts.has('feeStatusChart')) {
            this.charts.get('feeStatusChart').destroy();
        }

        const chart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Fees Paid', 'Fees Pending'],
                datasets: [{
                    data: [paidCount, pendingCount],
                    backgroundColor: ['#1cc88a', '#f6c23e'],
                    borderColor: ['#1cc88a', '#f6c23e'],
                    borderWidth: 2
                }]
            },
            options: {
                maintainAspectRatio: false,
                cutout: '60%',
                plugins: {
                    legend: {
                        position: 'bottom'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = Math.round((context.raw / total) * 100);
                                return `${context.label}: ${context.raw} students (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });

        this.charts.set('feeStatusChart', chart);
    }

    // Initialize class performance chart
    initClassPerformanceChart() {
        const ctx = document.getElementById('classPerformanceChart');
        if (!ctx) return;

        const classData = this.getClassFeeData();

        // Destroy existing chart
        if (this.charts.has('classPerformanceChart')) {
            this.charts.get('classPerformanceChart').destroy();
        }

        const chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: classData.map(d => d.class),
                datasets: [
                    {
                        label: 'Total Fees',
                        data: classData.map(d => d.totalFees),
                        backgroundColor: 'rgba(78, 115, 223, 0.7)',
                        borderColor: '#4e73df',
                        borderWidth: 1
                    },
                    {
                        label: 'Collected Fees',
                        data: classData.map(d => d.collectedFees),
                        backgroundColor: 'rgba(28, 200, 138, 0.7)',
                        borderColor: '#1cc88a',
                        borderWidth: 1
                    }
                ]
            },
            options: {
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Fee Collection by Class'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `${context.dataset.label}: ${AIMSUtils.formatCurrency(context.raw)}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return AIMSUtils.formatCurrency(value);
                            }
                        }
                    }
                }
            }
        });

        this.charts.set('classPerformanceChart', chart);
    }

    // Get monthly fee data
    getMonthlyFeeData() {
        const students = AIMSDB.getStudents();
        const currentYear = new Date().getFullYear();
        
        return Array.from({ length: 12 }, (_, i) => {
            const monthName = AIMSUtils.generateMonthOptions()[i];
            const monthFees = students.reduce((acc, student) => {
                const monthlyFee = parseFloat(student.monthlyFee) || 0;
                const paidThisMonth = student.feeHistory?.filter(fee => {
                    const feeDate = new Date(fee.submittedAt);
                    return feeDate.getFullYear() === currentYear && 
                           feeDate.getMonth() === i;
                }).reduce((sum, fee) => sum + parseFloat(fee.amount), 0) || 0;

                return {
                    collected: acc.collected + paidThisMonth,
                    pending: acc.pending + (monthlyFee - paidThisMonth)
                };
            }, { collected: 0, pending: 0 });

            return {
                month: monthName,
                collected: monthFees.collected,
                pending: monthFees.pending
            };
        });
    }

    // Get class fee data
    getClassFeeData() {
        const students = AIMSDB.getStudents();
        const classData = {};

        students.forEach(student => {
            if (!classData[student.class]) {
                classData[student.class] = {
                    totalFees: 0,
                    collectedFees: 0
                };
            }

            classData[student.class].totalFees += parseFloat(student.monthlyFee) || 0;
            classData[student.class].collectedFees += parseFloat(student.totalFeesSubmitted) || 0;
        });

        return Object.entries(classData).map(([className, data]) => ({
            class: className,
            totalFees: data.totalFees,
            collectedFees: data.collectedFees
        }));
    }

    // Get default financial data (for demo)
    getDefaultFinancialData() {
        return AIMSUtils.generateMonthOptions().map((month, index) => ({
            month: month,
            income: Math.random() * 100000 + 50000,
            expenses: Math.random() * 80000 + 40000,
            balance: 0
        }));
    }

    // Update all charts
    updateAllCharts() {
        this.charts.forEach((chart, id) => {
            chart.destroy();
        });
        this.charts.clear();
        this.init();
    }

    // Export chart as image
    exportChart(chartId, filename = 'chart') {
        const chart = this.charts.get(chartId);
        if (chart) {
            const link = document.createElement('a');
            link.download = `${filename}_${new Date().toISOString().split('T')[0]}.png`;
            link.href = chart.toBase64Image();
            link.click();
        }
    }

    // Responsive chart resizing
    handleResize() {
        this.charts.forEach(chart => {
            chart.resize();
        });
    }
}

// Create global charts instance
const Charts = new AIMSCharts();

// Make available globally
window.Charts = Charts;

// Handle window resize for charts
window.addEventListener('resize', () => {
    Charts.handleResize();
});