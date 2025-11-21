// AIMS - Main Application Controller
class AIMSApp {
    constructor() {
        this.currentPage = '';
        this.init();
    }

    // Initialize application
    init() {
        console.log('🚀 AIMS Application Initializing...');
        
        // Wait for DOM to be fully loaded
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.setupApp());
        } else {
            this.setupApp();
        }
    }

    // Setup application
    setupApp() {
        this.currentPage = this.getCurrentPage();
        
        // Initialize components based on current page
        this.initializePageComponents();
        
        // Setup global event listeners
        this.setupGlobalListeners();
        
        // Load initial data
        this.loadInitialData();
        
        console.log('✅ AIMS Application Ready on:', this.currentPage);
    }

    // Get current page name
    getCurrentPage() {
        const path = window.location.pathname;
        return path.split('/').pop() || 'index.html';
    }

    // Initialize page-specific components
    initializePageComponents() {
        const pageHandlers = {
            'index.html': () => this.initDashboard(),
            'add-student.html': () => this.initAddStudent(),
            'view-students.html': () => this.initViewStudents(),
            'student-report.html': () => this.initStudentReports(),
            'finance.html': () => this.initFinance(),
            'upload-excel.html': () => this.initExcelUpload(),
            'generate-excel.html': () => this.initExcelGenerate(),
            'settings.html': () => this.initSettings(),
            'login.html': () => this.initLogin(),
            'signup.html': () => this.initSignup()
        };

        const handler = pageHandlers[this.currentPage];
        if (handler) {
            handler();
        }
    }

    // Setup global event listeners
    setupGlobalListeners() {
        // Search functionality
        this.setupSearch();
        
        // Print functionality
        this.setupPrint();
        
        // Export functionality
        this.setupExport();
        
        // Responsive sidebar toggle
        this.setupSidebar();
        
        // Auto-save indicators
        this.setupAutoSave();
    }

    // Setup search functionality
    setupSearch() {
        const searchInput = document.getElementById('globalSearch');
        if (searchInput) {
            searchInput.addEventListener('input', AIMSUtils.debounce((e) => {
                this.handleGlobalSearch(e.target.value);
            }, 300));
        }
    }

    // Handle global search
    handleGlobalSearch(query) {
        const searchHandlers = {
            'view-students.html': () => window.studentManager?.searchStudents(query),
            'finance.html': () => window.financeManager?.searchTransactions(query),
            'student-report.html': () => window.reportManager?.searchReports(query)
        };

        const handler = searchHandlers[this.currentPage];
        if (handler) {
            handler();
        }
    }

    // Setup print functionality
    setupPrint() {
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('print-btn') || e.target.closest('.print-btn')) {
                e.preventDefault();
                const target = e.target.dataset.printTarget || e.target.closest('.print-btn').dataset.printTarget;
                this.handlePrint(target);
            }
        });
    }

    // Handle print
    handlePrint(target) {
        if (target) {
            AIMSUtils.generatePDF(target, `AIMS_Report_${new Date().toISOString().split('T')[0]}`);
        } else {
            window.print();
        }
    }

    // Setup export functionality
    setupExport() {
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('export-btn') || e.target.closest('.export-btn')) {
                e.preventDefault();
                const format = e.target.dataset.format || e.target.closest('.export-btn').dataset.format;
                const target = e.target.dataset.exportTarget || e.target.closest('.export-btn').dataset.exportTarget;
                this.handleExport(format, target);
            }
        });
    }

    // Handle export
    handleExport(format, target) {
        const exportHandlers = {
            'csv': (data) => AIMSUtils.exportToCSV(data, target),
            'pdf': (elementId) => AIMSUtils.generatePDF(elementId, target)
        };

        // Page-specific export data
        const exportData = {
            'view-students.html': () => AIMSDB.getStudents(),
            'finance.html': () => {
                const finance = AIMSDB.getFinancialSummary();
                return [...finance.incomeRecords, ...finance.expenseRecords];
            },
            'student-report.html': () => window.reportManager?.getReportData() || []
        };

        const dataGetter = exportData[this.currentPage];
        if (dataGetter && exportHandlers[format]) {
            const data = dataGetter();
            exportHandlers[format](data);
        }
    }

    // Setup responsive sidebar
    setupSidebar() {
        const sidebarToggle = document.querySelector('[data-bs-toggle="collapse"]');
        const sidebar = document.getElementById('sidebar');
        
        if (sidebarToggle && sidebar) {
            // Handle sidebar collapse on mobile
            sidebarToggle.addEventListener('click', () => {
                if (window.innerWidth < 768) {
                    sidebar.classList.toggle('show');
                }
            });

            // Close sidebar when clicking on a link (mobile)
            sidebar.addEventListener('click', (e) => {
                if (e.target.tagName === 'A' && window.innerWidth < 768) {
                    sidebar.classList.remove('show');
                }
            });
        }
    }

    // Setup auto-save indicators
    setupAutoSave() {
        // Show last saved time
        this.updateLastSavedTime();
        
        // Update every minute
        setInterval(() => this.updateLastSavedTime(), 60000);
    }

    // Update last saved time display
    updateLastSavedTime() {
        const db = AIMSDB.getDB();
        if (db && db.lastUpdated) {
            const lastSavedElements = document.querySelectorAll('.last-saved-time');
            lastSavedElements.forEach(element => {
                element.textContent = `Last saved: ${AIMSUtils.formatDateTime(db.lastUpdated)}`;
            });
        }
    }

    // Load initial data for current page
    loadInitialData() {
        const dataLoaders = {
            'index.html': () => this.loadDashboardData(),
            'view-students.html': () => window.studentManager?.loadStudents(),
            'finance.html': () => window.financeManager?.loadFinanceData(),
            'student-report.html': () => window.reportManager?.loadReports()
        };

        const loader = dataLoaders[this.currentPage];
        if (loader) {
            loader();
        }
    }

    // PAGE-SPECIFIC INITIALIZERS

    // Dashboard initialization
    initDashboard() {
        console.log('📊 Initializing Dashboard...');
        this.loadDashboardData();
        
        // Initialize charts if Chart.js is available
        if (typeof Charts !== 'undefined') {
            setTimeout(() => {
                Charts.initFeeChart();
                Charts.initClassChart();
            }, 1000);
        }
    }

    // Load dashboard data
    async loadDashboardData() {
        try {
            const stats = AIMSDB.getDashboardStats();
            
            // Update stats cards
            this.updateStatsCards(stats);
            
            // Load recent students
            this.loadRecentStudents();
            
            // Update welcome message
            this.updateWelcomeMessage();
            
        } catch (error) {
            console.error('Error loading dashboard data:', error);
            AIMSUtils.showNotification('Error loading dashboard data', 'error');
        }
    }

    // Update stats cards
    updateStatsCards(stats) {
        const elements = {
            'totalStudents': stats?.totalStudents || 0,
            'totalRevenue': AIMSUtils.formatCurrency(stats?.totalRevenue || 0),
            'pendingFees': AIMSUtils.formatCurrency(stats?.pendingFees || 0),
            'monthIncome': AIMSUtils.formatCurrency(stats?.monthIncome || 0)
        };

        Object.entries(elements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = value;
            }
        });
    }

    // Load recent students
    loadRecentStudents() {
        const students = AIMSDB.getStudents();
        const recentStudents = students
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 5);

        const tbody = document.querySelector('#recentStudentsTable tbody');
        if (tbody) {
            tbody.innerHTML = recentStudents.map(student => `
                <tr>
                    <td>${student.id}</td>
                    <td>
                        <div class="d-flex align-items-center">
                            ${student.photo ? 
                                `<img src="${student.photo}" alt="${student.name}" class="student-photo-sm me-2">` : 
                                `<div class="student-avatar-sm me-2">${student.name.charAt(0)}</div>`
                            }
                            <div>
                                <div class="fw-bold">${student.name}</div>
                                <small class="text-muted">${student.fatherName}</small>
                            </div>
                        </div>
                    </td>
                    <td>${student.class}</td>
                    <td>${AIMSUtils.formatCurrency(student.monthlyFee)}</td>
                    <td>
                        <span class="badge ${student.remainingFees > 0 ? 'bg-warning' : 'bg-success'}">
                            ${student.remainingFees > 0 ? 'Pending' : 'Paid'}
                        </span>
                    </td>
                </tr>
            `).join('');

            if (recentStudents.length === 0) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="5" class="text-center text-muted py-4">
                            <i class="fas fa-users fa-2x mb-2"></i>
                            <div>No students found</div>
                            <small><a href="add-student.html" class="text-primary">Add your first student</a></small>
                        </td>
                    </tr>
                `;
            }
        }
    }

    // Update welcome message
    updateWelcomeMessage() {
        const welcomeElement = document.getElementById('welcomeMessage');
        if (welcomeElement) {
            const user = AIMSAuth.getCurrentUser();
            const settings = AIMSDB.getSettings();
            const time = new Date().getHours();
            const greeting = time < 12 ? 'Good morning' : time < 18 ? 'Good afternoon' : 'Good evening';
            
            welcomeElement.innerHTML = `
                <h1 class="display-6">${greeting}, ${user?.name || 'Admin'}! 👋</h1>
                <p class="lead mb-0">Welcome to ${settings?.schoolName || 'Your School'} Management System</p>
            `;
        }
    }

    // Add Student page initialization
    initAddStudent() {
        console.log('👨‍🎓 Initializing Add Student page...');
        this.setupStudentForm();
    }

    // Setup student form
    setupStudentForm() {
        const form = document.getElementById('studentForm');
        if (form) {
            form.addEventListener('submit', (e) => this.handleStudentSubmit(e));
            
            // Setup photo upload
            this.setupPhotoUpload();
            
            // Generate class options
            this.generateClassOptions();
            
            // Setup fee calculation
            this.setupFeeCalculation();
        }
    }

    // Handle student form submission
    async handleStudentSubmit(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const studentData = {
            name: formData.get('name').trim(),
            fatherName: formData.get('fatherName').trim(),
            class: formData.get('class'),
            monthlyFee: parseFloat(formData.get('monthlyFee')) || 0,
            address: formData.get('address').trim(),
            phone: formData.get('phone').trim(),
            email: formData.get('email').trim(),
            dateOfBirth: formData.get('dateOfBirth'),
            gender: formData.get('gender'),
            photo: formData.get('photoPreview') || ''
        };

        // Validate student data
        const validation = AIMSDB.validateStudentData(studentData);
        if (!validation.isValid) {
            AIMSUtils.showNotification(validation.errors[0], 'error');
            return;
        }

        try {
            // Show loading
            const submitBtn = e.target.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerHTML;
            submitBtn.innerHTML = '<span class="loading-spinner"></span> Adding Student...';
            submitBtn.disabled = true;

            // Add student to database
            const newStudent = AIMSDB.addStudent(studentData);
            
            if (newStudent) {
                AIMSUtils.showNotification(`Student ${newStudent.name} added successfully!`, 'success');
                
                // Reset form
                e.target.reset();
                document.getElementById('photoPreview').style.display = 'none';
                document.getElementById('uploadArea').style.display = 'block';
                
                // Redirect to view students after delay
                setTimeout(() => {
                    window.location.href = 'view-students.html';
                }, 2000);
            } else {
                throw new Error('Failed to add student');
            }
            
        } catch (error) {
            console.error('Error adding student:', error);
            AIMSUtils.showNotification('Error adding student. Please try again.', 'error');
        } finally {
            // Reset button
            const submitBtn = e.target.querySelector('button[type="submit"]');
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    }

    // Setup photo upload
    setupPhotoUpload() {
        const photoInput = document.getElementById('photo');
        const uploadArea = document.getElementById('uploadArea');
        const preview = document.getElementById('photoPreview');

        if (photoInput && uploadArea && preview) {
            // Drag and drop
            uploadArea.addEventListener('dragover', (e) => {
                e.preventDefault();
                uploadArea.classList.add('dragover');
            });

            uploadArea.addEventListener('dragleave', () => {
                uploadArea.classList.remove('dragover');
            });

            uploadArea.addEventListener('drop', (e) => {
                e.preventDefault();
                uploadArea.classList.remove('dragover');
                const file = e.dataTransfer.files[0];
                if (file && file.type.startsWith('image/')) {
                    this.handleImageUpload(file);
                }
            });

            // File input change
            photoInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (file) {
                    this.handleImageUpload(file);
                }
            });

            // Click to upload
            uploadArea.addEventListener('click', () => {
                photoInput.click();
            });
        }
    }

    // Handle image upload
    async handleImageUpload(file) {
        try {
            const compressedBlob = await AIMSUtils.compressImage(file);
            const reader = new FileReader();
            
            reader.onload = (e) => {
                const preview = document.getElementById('photoPreview');
                const uploadArea = document.getElementById('uploadArea');
                const hiddenInput = document.getElementById('photoPreviewData');
                
                preview.src = e.target.result;
                preview.style.display = 'block';
                uploadArea.style.display = 'none';
                
                if (hiddenInput) {
                    hiddenInput.value = e.target.result;
                }
            };
            
            reader.readAsDataURL(compressedBlob);
            
        } catch (error) {
            console.error('Error processing image:', error);
            AIMSUtils.showNotification('Error processing image. Please try another file.', 'error');
        }
    }

    // Generate class options
    generateClassOptions() {
        const classSelect = document.getElementById('class');
        if (classSelect) {
            const classes = AIMSUtils.generateClassOptions();
            classSelect.innerHTML = classes.map(cls => 
                `<option value="${cls}">${cls}</option>`
            ).join('');
        }
    }

    // Setup fee calculation
    setupFeeCalculation() {
        const feeInput = document.getElementById('monthlyFee');
        if (feeInput) {
            feeInput.addEventListener('input', (e) => {
                const value = parseFloat(e.target.value) || 0;
                const formatted = AIMSUtils.formatCurrency(value);
                // You can add real-time calculation display here
            });
        }
    }

    // Other page initializers will be implemented in their respective managers
    initViewStudents() {
        console.log('📋 Initializing View Students page...');
        // Student manager will handle this
    }

    initStudentReports() {
        console.log('📈 Initializing Student Reports page...');
        // Report manager will handle this
    }

    initFinance() {
        console.log('💰 Initializing Finance page...');
        // Finance manager will handle this
    }

    initExcelUpload() {
        console.log('📤 Initializing Excel Upload page...');
        // Excel manager will handle this
    }

    initExcelGenerate() {
        console.log('📥 Initializing Excel Generate page...');
        // Excel manager will handle this
    }

    initSettings() {
        console.log('⚙️ Initializing Settings page...');
        // Settings manager will handle this
    }

    initLogin() {
        console.log('🔐 Initializing Login page...');
        // Auth system handles this
    }

    initSignup() {
        console.log('👤 Initializing Signup page...');
        // Auth system handles this
    }

    // Utility methods for the entire app
    refreshData() {
        this.loadInitialData();
        AIMSUtils.showNotification('Data refreshed', 'success');
    }

    // Get application version
    getVersion() {
        return '1.0.0';
    }

    // Get system info
    getSystemInfo() {
        const db = AIMSDB.getDB();
        return {
            version: this.getVersion(),
            totalStudents: db?.students.length || 0,
            totalUsers: db?.users.length || 0,
            databaseSize: JSON.stringify(db).length,
            lastBackup: db?.backups[db.backups.length - 1]?.createdAt,
            schoolName: db?.settings.schoolName
        };
    }
}

// Create global app instance
const AIMSApp = new AIMSApp();

// Make available globally for debugging
window.AIMSApp = AIMSApp;

// AIMS - Enhanced Navigation and Linkage System
class AIMSApp {
    constructor() {
        this.currentPage = '';
        this.init();
    }

    // Initialize application
    init() {
        console.log('🚀 AIMS Application Initializing...');
        
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.setupApp());
        } else {
            this.setupApp();
        }
    }

    // Setup application with enhanced navigation
    setupApp() {
        this.currentPage = this.getCurrentPage();
        
        // Initialize components based on current page
        this.initializePageComponents();
        
        // Setup global event listeners
        this.setupGlobalListeners();
        
        // Setup navigation active states
        this.setupNavigationActiveStates();
        
        // Load initial data
        this.loadInitialData();
        
        console.log('✅ AIMS Application Ready on:', this.currentPage);
    }

    // Setup navigation active states
    setupNavigationActiveStates() {
        // Update navbar active states
        const navLinks = document.querySelectorAll('.navbar-nav .nav-link');
        navLinks.forEach(link => {
            const href = link.getAttribute('href');
            if (href === this.currentPage) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });

        // Update sidebar active states
        const sidebarLinks = document.querySelectorAll('#sidebar .nav-link');
        sidebarLinks.forEach(link => {
            const href = link.getAttribute('href');
            if (href === this.currentPage) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
    }

    // Enhanced page component initialization
    initializePageComponents() {
        const pageHandlers = {
            'index.html': () => this.initDashboard(),
            'add-student.html': () => this.initAddStudent(),
            'view-students.html': () => this.initViewStudents(),
            'student-report.html': () => this.initStudentReports(),
            'finance.html': () => this.initFinance(),
            'upload-excel.html': () => this.initExcelUpload(),
            'generate-excel.html': () => this.initExcelGenerate(),
            'settings.html': () => this.initSettings(),
            'login.html': () => this.initLogin(),
            'signup.html': () => this.initSignup(),
            '404.html': () => this.init404()
        };

        const handler = pageHandlers[this.currentPage];
        if (handler) {
            console.log(`🎯 Initializing page: ${this.currentPage}`);
            handler();
        } else {
            console.warn(`⚠️ No handler for page: ${this.currentPage}`);
        }
    }

    // Enhanced global event listeners
    setupGlobalListeners() {
        // Navigation protection
        this.setupNavigationProtection();
        
        // Search functionality
        this.setupSearch();
        
        // Print functionality
        this.setupPrint();
        
        // Export functionality
        this.setupExport();
        
        // Responsive sidebar toggle
        this.setupSidebar();
        
        // Auto-save indicators
        this.setupAutoSave();

        // Link click tracking
        this.setupLinkTracking();
    }

    // Setup navigation protection
    setupNavigationProtection() {
        // Protect authenticated routes
        if (!AIMSAuth.getIsAuthenticated() && !this.isPublicPage()) {
            console.log('🔒 Redirecting to login...');
            window.location.href = 'login.html';
            return;
        }

        // Redirect authenticated users away from login/signup
        if (AIMSAuth.getIsAuthenticated() && this.isAuthPage()) {
            console.log('🔒 Redirecting to dashboard...');
            window.location.href = 'index.html';
            return;
        }
    }

    // Check if current page is public
    isPublicPage() {
        const publicPages = ['login.html', 'signup.html', '404.html'];
        return publicPages.includes(this.currentPage);
    }

    // Check if current page is auth page
    isAuthPage() {
        const authPages = ['login.html', 'signup.html'];
        return authPages.includes(this.currentPage);
    }

    // Setup link tracking
    setupLinkTracking() {
        document.addEventListener('click', (e) => {
            const link = e.target.closest('a');
            if (link && link.href) {
                console.log(`🔗 Navigation: ${link.getAttribute('href')}`);
            }
        });
    }

    // Enhanced page initializers with error handling
    initDashboard() {
        console.log('📊 Initializing Dashboard...');
        try {
            this.loadDashboardData();
            
            // Initialize charts with delay
            setTimeout(() => {
                if (typeof Charts !== 'undefined') {
                    Charts.initFeeChart();
                    Charts.initClassChart();
                }
            }, 500);
        } catch (error) {
            console.error('❌ Dashboard initialization failed:', error);
        }
    }

    initViewStudents() {
        console.log('📋 Initializing View Students...');
        try {
            if (typeof studentManager !== 'undefined') {
                studentManager.loadStudents();
            } else {
                console.warn('⚠️ Student manager not available');
            }
        } catch (error) {
            console.error('❌ View Students initialization failed:', error);
        }
    }

    // Add other page initializers with similar error handling...

    // Utility method to check if all JS files are loaded
    checkDependencies() {
        const dependencies = {
            'AIMSDB': typeof AIMSDB !== 'undefined',
            'AIMSAuth': typeof AIMSAuth !== 'undefined',
            'AIMSUtils': typeof AIMSUtils !== 'undefined',
            'Charts': typeof Charts !== 'undefined'
        };

        console.log('📦 Checking dependencies:', dependencies);
        return Object.values(dependencies).every(Boolean);
    }
}

// Create global app instance
const AIMSApp = new AIMSApp();