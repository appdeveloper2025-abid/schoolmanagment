// AIMS - Authentication System
class AIMSAuth {
    constructor() {
        this.currentUser = null;
        this.isAuthenticated = false;
        this.init();
    }

    // Initialize authentication system
    init() {
        // Check if user is already logged in
        const savedUser = localStorage.getItem('AIMS_current_user');
        const authToken = localStorage.getItem('AIMS_auth_token');

        if (savedUser && authToken) {
            try {
                this.currentUser = JSON.parse(savedUser);
                this.isAuthenticated = true;
                this.setupAutoLogout();
            } catch (error) {
                this.logout();
            }
        }

        // Setup auth event listeners
        this.setupAuthListeners();
    }

    // Setup authentication event listeners
    setupAuthListeners() {
        // Logout button listener
        document.addEventListener('click', (e) => {
            if (e.target.id === 'logoutBtn' || e.target.closest('#logoutBtn')) {
                e.preventDefault();
                this.logout();
            }
        });

        // Protect routes
        this.protectRoutes();
    }

    // Protect authenticated routes
    protectRoutes() {
        const publicPages = ['login.html', 'signup.html', '404.html'];
        const currentPage = window.location.pathname.split('/').pop();

        // If not on public page and not authenticated, redirect to login
        if (!publicPages.includes(currentPage) && !this.isAuthenticated) {
            window.location.href = 'login.html';
            return;
        }

        // If on login/signup page and already authenticated, redirect to dashboard
        if ((currentPage === 'login.html' || currentPage === 'signup.html') && this.isAuthenticated) {
            window.location.href = 'index.html';
            return;
        }

        // Update UI based on authentication status
        this.updateAuthUI();
    }

    // Update UI based on authentication status
    updateAuthUI() {
        const authElements = document.querySelectorAll('.auth-only');
        const unauthElements = document.querySelectorAll('.unauth-only');

        if (this.isAuthenticated) {
            authElements.forEach(el => el.style.display = 'block');
            unauthElements.forEach(el => el.style.display = 'none');

            // Update user info in navbar
            const userNavElements = document.querySelectorAll('.user-name, .user-role');
            userNavElements.forEach(el => {
                if (el.classList.contains('user-name')) {
                    el.textContent = this.currentUser?.name || 'Admin';
                }
                if (el.classList.contains('user-role')) {
                    el.textContent = this.currentUser?.role || 'Administrator';
                }
            });
        } else {
            authElements.forEach(el => el.style.display = 'none');
            unauthElements.forEach(el => el.style.display = 'block');
        }
    }

    // Login user
    async login(username, password) {
        try {
            // Show loading state
            this.showAuthLoading(true);

            // Simulate API call delay
            await new Promise(resolve => setTimeout(resolve, 1000));

            const result = AIMSDB.authenticateUser(username, password);

            if (result.success) {
                this.currentUser = result.user;
                this.isAuthenticated = true;

                // Save auth state
                localStorage.setItem('AIMS_current_user', JSON.stringify(result.user));
                localStorage.setItem('AIMS_auth_token', this.generateAuthToken());

                // Setup auto logout
                this.setupAutoLogout();

                // Show success message
                this.showAuthMessage('Login successful! Redirecting...', 'success');

                // Redirect to dashboard after delay
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 1500);

                return { success: true };
            } else {
                this.showAuthMessage(result.message, 'error');
                return { success: false, message: result.message };
            }
        } catch (error) {
            console.error('Login error:', error);
            this.showAuthMessage('An error occurred during login', 'error');
            return { success: false, message: 'Login failed' };
        } finally {
            this.showAuthLoading(false);
        }
    }

    // Register new user
    async register(userData) {
        try {
            // Show loading state
            this.showAuthLoading(true);

            // Validate required fields
            if (!userData.name || !userData.username || !userData.password || !userData.email) {
                this.showAuthMessage('All fields are required', 'error');
                return { success: false, message: 'All fields are required' };
            }

            // Validate password strength
            if (!this.validatePassword(userData.password)) {
                this.showAuthMessage('Password must be at least 6 characters long', 'error');
                return { success: false, message: 'Weak password' };
            }

            // Simulate API call delay
            await new Promise(resolve => setTimeout(resolve, 1000));

            const result = AIMSDB.addUser(userData);

            if (result.success) {
                this.showAuthMessage('Registration successful! Please login.', 'success');

                // Redirect to login after delay
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 2000);

                return { success: true };
            } else {
                this.showAuthMessage(result.message, 'error');
                return { success: false, message: result.message };
            }
        } catch (error) {
            console.error('Registration error:', error);
            this.showAuthMessage('An error occurred during registration', 'error');
            return { success: false, message: 'Registration failed' };
        } finally {
            this.showAuthLoading(false);
        }
    }

    // Logout user
    logout() {
        this.currentUser = null;
        this.isAuthenticated = false;

        // Clear auth data
        localStorage.removeItem('AIMS_current_user');
        localStorage.removeItem('AIMS_auth_token');
        localStorage.removeItem('AIMS_auto_logout');

        // Clear any auto logout timer
        if (this.autoLogoutTimer) {
            clearTimeout(this.autoLogoutTimer);
        }

        // Redirect to login page
        window.location.href = 'login.html';
    }

    // Generate simple auth token (in real app, use JWT)
    generateAuthToken() {
        return 'AIMS_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    // Setup auto logout after 24 hours
    setupAutoLogout() {
        const logoutTime = 24 * 60 * 60 * 1000; // 24 hours

        // Clear existing timer
        if (this.autoLogoutTimer) {
            clearTimeout(this.autoLogoutTimer);
        }

        // Set new timer
        this.autoLogoutTimer = setTimeout(() => {
            this.showAuthMessage('Session expired. Please login again.', 'warning');
            this.logout();
        }, logoutTime);

        // Save logout time
        localStorage.setItem('AIMS_auto_logout', (Date.now() + logoutTime).toString());
    }

    // Validate password strength
    validatePassword(password) {
        return password && password.length >= 6;
    }

    // Show authentication loading state
    showAuthLoading(show) {
        const submitButtons = document.querySelectorAll('#loginBtn, #registerBtn');
        const loadingSpinners = document.querySelectorAll('.auth-loading');

        submitButtons.forEach(btn => {
            if (btn) {
                if (show) {
                    btn.disabled = true;
                    btn.innerHTML = '<span class="loading-spinner"></span> Processing...';
                } else {
                    btn.disabled = false;
                    if (btn.id === 'loginBtn') {
                        btn.textContent = 'Login';
                    } else if (btn.id === 'registerBtn') {
                        btn.textContent = 'Register';
                    }
                }
            }
        });

        loadingSpinners.forEach(spinner => {
            if (spinner) {
                spinner.style.display = show ? 'inline-block' : 'none';
            }
        });
    }

    // Show authentication messages
    showAuthMessage(message, type = 'info') {
        // Remove existing messages
        const existingMessages = document.querySelectorAll('.auth-message');
        existingMessages.forEach(msg => msg.remove());

        // Create new message element
        const messageEl = document.createElement('div');
        messageEl.className = `alert alert-${type} auth-message fade-in`;
        messageEl.innerHTML = `
            <div class="d-flex align-items-center">
                <i class="fas fa-${this.getMessageIcon(type)} me-2"></i>
                <span>${message}</span>
            </div>
        `;

        // Add styles for fade-in animation
        messageEl.style.animation = 'fadeIn 0.5s ease-in';

        // Find where to insert the message
        const authForm = document.querySelector('.auth-form') || document.querySelector('.auth-card');
        if (authForm) {
            authForm.insertBefore(messageEl, authForm.firstChild);
        } else {
            document.body.insertBefore(messageEl, document.body.firstChild);
        }

        // Auto remove after 5 seconds for success/info, 8 seconds for errors
        const removeTime = type === 'error' ? 8000 : 5000;
        setTimeout(() => {
            if (messageEl.parentNode) {
                messageEl.style.opacity = '0';
                messageEl.style.transition = 'opacity 0.5s';
                setTimeout(() => {
                    if (messageEl.parentNode) {
                        messageEl.parentNode.removeChild(messageEl);
                    }
                }, 500);
            }
        }, removeTime);
    }

    // Get icon for message type
    getMessageIcon(type) {
        const icons = {
            success: 'check-circle',
            error: 'exclamation-circle',
            warning: 'exclamation-triangle',
            info: 'info-circle'
        };
        return icons[type] || 'info-circle';
    }

    // Check if user has permission
    hasPermission(permission) {
        if (!this.isAuthenticated || !this.currentUser) return false;

        const userRole = this.currentUser.role || 'user';
        const permissions = {
            admin: ['all'],
            manager: ['read', 'write', 'delete'],
            user: ['read']
        };

        return permissions[userRole]?.includes('all') || 
               permissions[userRole]?.includes(permission) || 
               false;
    }

    // Get current user info
    getCurrentUser() {
        return this.currentUser;
    }

    // Check if user is authenticated
    getIsAuthenticated() {
        return this.isAuthenticated;
    }

    // Password strength checker
    checkPasswordStrength(password) {
        if (!password) return { strength: 0, text: '' };

        let strength = 0;
        let feedback = [];

        // Length check
        if (password.length >= 8) strength += 1;
        else feedback.push('at least 8 characters');

        // Lowercase check
        if (/[a-z]/.test(password)) strength += 1;
        else feedback.push('one lowercase letter');

        // Uppercase check
        if (/[A-Z]/.test(password)) strength += 1;
        else feedback.push('one uppercase letter');

        // Number check
        if (/[0-9]/.test(password)) strength += 1;
        else feedback.push('one number');

        // Special character check
        if (/[^A-Za-z0-9]/.test(password)) strength += 1;
        else feedback.push('one special character');

        const strengthText = strength <= 2 ? 'Weak' : 
                           strength <= 3 ? 'Fair' : 
                           strength <= 4 ? 'Good' : 'Strong';

        return {
            strength: (strength / 5) * 100,
            text: strengthText,
            feedback: feedback.length > 0 ? `Needs ${feedback.join(', ')}` : ''
        };
    }
}

// Create global auth instance
const AIMSAuth = new AIMSAuth();

// Initialize auth when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Setup login form if exists
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            const rememberMe = document.getElementById('rememberMe')?.checked || false;

            await AIMSAuth.login(username, password);
        });
    }

    // Setup registration form if exists
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const formData = {
                name: document.getElementById('fullName').value,
                username: document.getElementById('username').value,
                email: document.getElementById('email').value,
                password: document.getElementById('password').value,
                role: document.getElementById('role')?.value || 'manager'
            };

            await AIMSAuth.register(formData);
        });

        // Password strength indicator
        const passwordInput = document.getElementById('password');
        const strengthMeter = document.querySelector('.strength-meter-fill');
        const strengthText = document.querySelector('.strength-text');

        if (passwordInput && strengthMeter && strengthText) {
            passwordInput.addEventListener('input', function() {
                const strength = AIMSAuth.checkPasswordStrength(this.value);
                
                // Update strength meter
                strengthMeter.style.width = `${strength.strength}%`;
                strengthMeter.className = `strength-meter-fill strength-${strength.text.toLowerCase()}`;
                
                // Update strength text
                strengthText.textContent = strength.text;
                strengthText.className = `strength-text text-${strength.text.toLowerCase() === 'weak' ? 'danger' : 
                                       strength.text.toLowerCase() === 'fair' ? 'warning' : 
                                       strength.text.toLowerCase() === 'good' ? 'info' : 'success'}`;
            });
        }
    }

    // Add password toggle functionality
    const passwordToggles = document.querySelectorAll('.password-toggle');
    passwordToggles.forEach(toggle => {
        toggle.addEventListener('click', function() {
            const passwordInput = this.previousElementSibling;
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            this.innerHTML = type === 'password' ? 
                '<i class="fas fa-eye"></i>' : 
                '<i class="fas fa-eye-slash"></i>';
        });
    });
});