// AIMS - Navigation and Routing System
class AIMSNavigation {
    constructor() {
        this.routes = {
            'dashboard': 'index.html',
            'add-student': 'add-student.html',
            'view-students': 'view-students.html',
            'reports': 'student-report.html',
            'finance': 'finance.html',
            'upload-excel': 'upload-excel.html',
            'generate-excel': 'generate-excel.html',
            'settings': 'settings.html',
            'login': 'login.html',
            'signup': 'signup.html'
        };
        this.init();
    }

    init() {
        this.setupGlobalNavigation();
        this.setupButtonHandlers();
        this.setupFormSubmissions();
    }

    // Setup global navigation handlers
    setupGlobalNavigation() {
        // Handle all internal links
        document.addEventListener('click', (e) => {
            const link = e.target.closest('a');
            if (link && link.href) {
                const href = link.getAttribute('href');
                
                // Handle internal navigation
                if (this.isInternalLink(href)) {
                    e.preventDefault();
                    this.navigateTo(href);
                }
            }
        });

        // Handle browser back/forward
        window.addEventListener('popstate', (e) => {
            this.handlePopState(e);
        });
    }

    // Setup button handlers across all pages
    setupButtonHandlers() {
        // Refresh buttons
        document.addEventListener('click', (e) => {
            if (e.target.matches('[data-action="refresh"]') || 
                e.target.closest('[data-action="refresh"]')) {
                window.location.reload();
            }
        });

        // Export buttons
        document.addEventListener('click', (e) => {
            const exportBtn = e.target.closest('.export-btn');
            if (exportBtn) {
                this.handleExport(exportBtn);
            }
        });

        // Print buttons
        document.addEventListener('click', (e) => {
            const printBtn = e.target.closest('.print-btn');
            if (printBtn) {
                this.handlePrint(printBtn);
            }
        });
    }

    // Setup form submissions
    setupFormSubmissions() {
        document.addEventListener('submit', (e) => {
            const form = e.target;
            
            // Student form
            if (form.id === 'studentForm') {
                e.preventDefault();
                this.handleStudentForm(form);
            }
            
            // Login form
            if (form.id === 'loginForm') {
                e.preventDefault();
                this.handleLoginForm(form);
            }
            
            // Register form
            if (form.id === 'registerForm') {
                e.preventDefault();
                this.handleRegisterForm(form);
            }
        });
    }

    // Navigation methods
    navigateTo(url, data = {}) {
        console.log(`🧭 Navigating to: ${url}`);
        
        // Add to browser history
        window.history.pushState(data, '', url);
        
        // Load the page
        window.location.href = url;
    }

    isInternalLink(href) {
        return href && !href.startsWith('http') && !href.startsWith('#') && href !== 'javascript:void(0)';
    }

    handlePopState(e) {
        console.log('🔙 Handling pop state:', e.state);
        // You can add specific logic for back/forward navigation
    }

    // Button handlers
    handleExport(button) {
        const format = button.dataset.format || 'csv';
        const target = button.dataset.exportTarget || 'data';
        
        AIMSUtils.showNotification(`Exporting ${target} as ${format.toUpperCase()}...`, 'info');
        
        // Actual export logic would go here
        setTimeout(() => {
            AIMSUtils.showNotification(`Exported ${target} successfully!`, 'success');
        }, 1000);
    }

    handlePrint(button) {
        const target = button.dataset.printTarget;
        if (target) {
            AIMSUtils.generatePDF(target, 'report');
        } else {
            window.print();
        }
    }

    // Form handlers
    async handleStudentForm(form) {
        const formData = new FormData(form);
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
            photo: document.getElementById('photoPreviewData')?.value || ''
        };

        // Validate
        const validation = AIMSDB.validateStudentData(studentData);
        if (!validation.isValid) {
            AIMSUtils.showNotification(validation.errors[0], 'error');
            return;
        }

        // Save student
        const newStudent = AIMSDB.addStudent(studentData);
        if (newStudent) {
            AIMSUtils.showNotification(`Student ${newStudent.name} added successfully!`, 'success');
            form.reset();
            
            // Redirect to view students after delay
            setTimeout(() => {
                this.navigateTo('view-students.html');
            }, 1500);
        } else {
            AIMSUtils.showNotification('Failed to add student', 'error');
        }
    }

    async handleLoginForm(form) {
        const formData = new FormData(form);
        const username = formData.get('username');
        const password = formData.get('password');

        const result = await AIMSAuth.login(username, password);
        if (result.success) {
            AIMSUtils.showNotification('Login successful!', 'success');
            this.navigateTo('index.html');
        }
    }

    async handleRegisterForm(form) {
        const formData = new FormData(form);
        const userData = {
            name: formData.get('fullName'),
            username: formData.get('username'),
            email: formData.get('email'),
            password: formData.get('password'),
            role: formData.get('role') || 'manager'
        };

        const result = await AIMSAuth.register(userData);
        if (result.success) {
            AIMSUtils.showNotification('Registration successful!', 'success');
            this.navigateTo('login.html');
        }
    }

    // Quick navigation methods
    goToDashboard() { this.navigateTo('index.html'); }
    goToAddStudent() { this.navigateTo('add-student.html'); }
    goToViewStudents() { this.navigateTo('view-students.html'); }
    goToReports() { this.navigateTo('student-report.html'); }
    goToFinance() { this.navigateTo('finance.html'); }
    goToSettings() { this.navigateTo('settings.html'); }
    goToLogin() { this.navigateTo('login.html'); }
    goToSignup() { this.navigateTo('signup.html'); }
}

// Create global navigation instance
const AIMSNavigation = new AIMSNavigation();

// Make navigation available globally
window.goToDashboard = () => AIMSNavigation.goToDashboard();
window.goToAddStudent = () => AIMSNavigation.goToAddStudent();
window.goToViewStudents = () => AIMSNavigation.goToViewStudents();