// AIMS - Settings Management System
class SettingsManager {
    constructor() {
        this.init();
    }

    // Initialize settings manager
    init() {
        if (this.isOnSettingsPage()) {
            this.loadSettings();
            this.setupEventListeners();
            this.loadSystemInfo();
            this.loadUsers();
            this.loadBackups();
        }
    }

    // Check if on settings page
    isOnSettingsPage() {
        return window.location.pathname.includes('settings.html');
    }

    // Setup event listeners
    setupEventListeners() {
        // School settings form
        const schoolForm = document.getElementById('schoolSettingsForm');
        if (schoolForm) {
            schoolForm.addEventListener('submit', (e) => this.saveSchoolSettings(e));
        }

        // Fee settings form
        const feeForm = document.getElementById('feeSettingsForm');
        if (feeForm) {
            feeForm.addEventListener('submit', (e) => this.saveFeeSettings(e));
        }

        // Backup buttons
        const createBackupBtn = document.getElementById('createBackupBtn');
        const exportDataBtn = document.getElementById('exportDataBtn');
        const restoreDataBtn = document.getElementById('restoreDataBtn');
        const restoreFile = document.getElementById('restoreFile');

        if (createBackupBtn) {
            createBackupBtn.addEventListener('click', () => this.createBackup());
        }

        if (exportDataBtn) {
            exportDataBtn.addEventListener('click', () => this.exportData());
        }

        if (restoreDataBtn) {
            restoreDataBtn.addEventListener('click', () => this.restoreData());
        }

        if (restoreFile) {
            restoreFile.addEventListener('change', (e) => {
                restoreDataBtn.disabled = !e.target.files.length;
            });
        }

        // User management
        const addUserBtn = document.getElementById('addUserBtn');
        if (addUserBtn) {
            addUserBtn.addEventListener('click', () => this.showAddUserModal());
        }

        // Maintenance
        const clearCacheBtn = document.getElementById('clearCacheBtn');
        const resetDataBtn = document.getElementById('resetDataBtn');

        if (clearCacheBtn) {
            clearCacheBtn.addEventListener('click', () => this.clearCache());
        }

        if (resetDataBtn) {
            resetDataBtn.addEventListener('click', () => this.resetData());
        }
    }

    // Load settings
    loadSettings() {
        const settings = AIMSDB.getSettings();
        if (settings) {
            this.populateSchoolSettings(settings);
            this.populateFeeSettings(settings);
            this.populateNotificationSettings(settings);
        }
    }

    // Populate school settings
    populateSchoolSettings(settings) {
        const elements = {
            'schoolName': settings.schoolName,
            'academicYear': settings.academicYear,
            'currency': settings.currency,
            'dateFormat': settings.dateFormat,
            'schoolAddress': settings.schoolAddress,
            'contactEmail': settings.contactEmail,
            'phoneNumber': settings.phoneNumber
        };

        Object.entries(elements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element && value) {
                element.value = value;
            }
        });
    }

    // Populate fee settings
    populateFeeSettings(settings) {
        const elements = {
            'defaultMonthlyFee': settings.defaultMonthlyFee,
            'lateFeePenalty': settings.lateFeePenalty,
            'feeDueDate': settings.feeDueDate
        };

        Object.entries(elements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element && value !== undefined) {
                element.value = value;
            }
        });
    }

    // Populate notification settings
    populateNotificationSettings(settings) {
        const elements = {
            'feeReminders': settings.feeReminders,
            'lowBalanceAlerts': settings.lowBalanceAlerts,
            'backupReminders': settings.backupReminders,
            'reminderDays': settings.reminderDays || 7
        };

        Object.entries(elements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) {
                if (element.type === 'checkbox') {
                    element.checked = Boolean(value);
                } else {
                    element.value = value;
                }
            }
        });
    }

    // Save school settings
    async saveSchoolSettings(e) {
        e.preventDefault();
        
        const settings = {
            schoolName: document.getElementById('schoolName').value,
            academicYear: parseInt(document.getElementById('academicYear').value),
            currency: document.getElementById('currency').value,
            dateFormat: document.getElementById('dateFormat').value,
            schoolAddress: document.getElementById('schoolAddress').value,
            contactEmail: document.getElementById('contactEmail').value,
            phoneNumber: document.getElementById('phoneNumber').value
        };

        try {
            const success = AIMSDB.updateSettings(settings);
            if (success) {
                AIMSUtils.showNotification('School settings saved successfully!', 'success');
            } else {
                throw new Error('Failed to save settings');
            }
        } catch (error) {
            console.error('Error saving school settings:', error);
            AIMSUtils.showNotification('Error saving settings', 'error');
        }
    }

    // Save fee settings
    async saveFeeSettings(e) {
        e.preventDefault();
        
        const settings = {
            defaultMonthlyFee: parseFloat(document.getElementById('defaultMonthlyFee').value) || 0,
            lateFeePenalty: parseFloat(document.getElementById('lateFeePenalty').value) || 0,
            feeDueDate: parseInt(document.getElementById('feeDueDate').value) || 10
        };

        try {
            const success = AIMSDB.updateSettings(settings);
            if (success) {
                AIMSUtils.showNotification('Fee settings saved successfully!', 'success');
            } else {
                throw new Error('Failed to save settings');
            }
        } catch (error) {
            console.error('Error saving fee settings:', error);
            AIMSUtils.showNotification('Error saving settings', 'error');
        }
    }

    // Create backup
    async createBackup() {
        try {
            const backup = AIMSDB.createBackup();
            if (backup) {
                AIMSUtils.showNotification('Backup created successfully!', 'success');
                this.loadBackups();
            } else {
                throw new Error('Failed to create backup');
            }
        } catch (error) {
            console.error('Error creating backup:', error);
            AIMSUtils.showNotification('Error creating backup', 'error');
        }
    }

    // Export data
    async exportData() {
        try {
            const data = AIMSDB.exportDB();
            if (data) {
                const blob = new Blob([data], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `AIMS_Backup_${new Date().toISOString().split('T')[0]}.json`;
                a.click();
                URL.revokeObjectURL(url);
                AIMSUtils.showNotification('Data exported successfully!', 'success');
            }
        } catch (error) {
            console.error('Error exporting data:', error);
            AIMSUtils.showNotification('Error exporting data', 'error');
        }
    }

    // Restore data
    async restoreData() {
        const fileInput = document.getElementById('restoreFile');
        if (!fileInput.files.length) return;

        const confirmed = await AIMSUtils.confirmAction(
            'Are you sure you want to restore data? This will overwrite all current data.',
            'Yes, Restore',
            'Cancel'
        );

        if (!confirmed) return;

        const file = fileInput.files[0];
        const reader = new FileReader();

        reader.onload = (e) => {
            try {
                const success = AIMSDB.importDB(e.target.result);
                if (success) {
                    AIMSUtils.showNotification('Data restored successfully!', 'success');
                    setTimeout(() => {
                        window.location.reload();
                    }, 2000);
                } else {
                    throw new Error('Invalid backup file');
                }
            } catch (error) {
                console.error('Error restoring data:', error);
                AIMSUtils.showNotification('Error restoring data: ' + error.message, 'error');
            }
        };

        reader.onerror = () => {
            AIMSUtils.showNotification('Error reading file', 'error');
        };

        reader.readAsText(file);
    }

    // Load backups
    loadBackups() {
        const db = AIMSDB.getDB();
        const backupsList = document.getElementById('backupsList');
        
        if (backupsList && db && db.backups) {
            const recentBackups = db.backups.slice(-5).reverse();
            
            backupsList.innerHTML = recentBackups.map(backup => `
                <div class="backup-item d-flex justify-content-between align-items-center p-2 border rounded mb-2">
                    <div>
                        <div class="fw-bold">Backup ${AIMSUtils.formatDateTime(backup.createdAt)}</div>
                        <small class="text-muted">Size: ${this.formatFileSize(backup.size)}</small>
                    </div>
                    <button class="btn btn-sm btn-outline-primary restore-backup-btn" data-id="${backup.id}">
                        <i class="fas fa-undo"></i>
                    </button>
                </div>
            `).join('');

            // Attach event listeners to restore buttons
            backupsList.querySelectorAll('.restore-backup-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const backupId = e.target.closest('.restore-backup-btn').dataset.id;
                    this.restoreFromBackup(backupId);
                });
            });

            if (recentBackups.length === 0) {
                backupsList.innerHTML = '<div class="text-muted text-center">No backups found</div>';
            }
        }
    }

    // Restore from backup
    async restoreFromBackup(backupId) {
        const confirmed = await AIMSUtils.confirmAction(
            'Are you sure you want to restore from this backup? This will overwrite all current data.',
            'Yes, Restore',
            'Cancel'
        );

        if (confirmed) {
            try {
                const success = AIMSDB.restoreBackup(backupId);
                if (success) {
                    AIMSUtils.showNotification('Backup restored successfully!', 'success');
                    setTimeout(() => {
                        window.location.reload();
                    }, 2000);
                } else {
                    throw new Error('Failed to restore backup');
                }
            } catch (error) {
                console.error('Error restoring backup:', error);
                AIMSUtils.showNotification('Error restoring backup', 'error');
            }
        }
    }

    // Load users
    loadUsers() {
        const db = AIMSDB.getDB();
        const usersTable = document.getElementById('usersTableBody');
        
        if (usersTable && db && db.users) {
            usersTable.innerHTML = db.users.map(user => `
                <tr>
                    <td>${user.name}</td>
                    <td>${user.username}</td>
                    <td>
                        <span class="badge bg-${this.getRoleBadgeColor(user.role)}">
                            ${user.role}
                        </span>
                    </td>
                    <td>${user.lastLogin ? AIMSUtils.formatDateTime(user.lastLogin) : 'Never'}</td>
                    <td>
                        <span class="badge bg-${user.isActive ? 'success' : 'danger'}">
                            ${user.isActive ? 'Active' : 'Inactive'}
                        </span>
                    </td>
                    <td>
                        <div class="btn-group btn-group-sm">
                            <button class="btn btn-outline-primary edit-user" data-id="${user.id}">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-outline-danger delete-user" data-id="${user.id}">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `).join('');

            // Attach event listeners
            usersTable.querySelectorAll('.edit-user').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const userId = e.target.closest('.edit-user').dataset.id;
                    this.editUser(userId);
                });
            });

            usersTable.querySelectorAll('.delete-user').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const userId = e.target.closest('.delete-user').dataset.id;
                    this.deleteUser(userId);
                });
            });
        }
    }

    // Get role badge color
    getRoleBadgeColor(role) {
        const colors = {
            'admin': 'danger',
            'manager': 'warning',
            'user': 'info'
        };
        return colors[role] || 'secondary';
    }

    // Show add user modal
    showAddUserModal() {
        // Implementation for add user modal
        AIMSUtils.showNotification('Add user feature coming soon!', 'info');
    }

    // Edit user
    editUser(userId) {
        // Implementation for edit user
        AIMSUtils.showNotification('Edit user feature coming soon!', 'info');
    }

    // Delete user
    async deleteUser(userId) {
        const confirmed = await AIMSUtils.confirmAction(
            'Are you sure you want to delete this user?',
            'Yes, Delete',
            'Cancel'
        );

        if (confirmed) {
            AIMSUtils.showNotification('Delete user feature coming soon!', 'info');
        }
    }

    // Load system info
    loadSystemInfo() {
        const systemInfo = AIMSApp.getSystemInfo();
        const db = AIMSDB.getDB();

        const elements = {
            'systemVersion': systemInfo.version,
            'databaseSize': this.formatFileSize(systemInfo.databaseSize),
            'systemTotalStudents': systemInfo.totalStudents,
            'systemTotalUsers': systemInfo.totalUsers,
            'lastBackupTime': systemInfo.lastBackup ? 
                AIMSUtils.formatDateTime(systemInfo.lastBackup) : 'Never',
            'browserInfo': this.getBrowserInfo()
        };

        Object.entries(elements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = value;
            }
        });
    }

    // Get browser info
    getBrowserInfo() {
        const ua = navigator.userAgent;
        let browser = 'Unknown';
        
        if (ua.includes('Chrome')) browser = 'Chrome';
        else if (ua.includes('Firefox')) browser = 'Firefox';
        else if (ua.includes('Safari')) browser = 'Safari';
        else if (ua.includes('Edge')) browser = 'Edge';
        
        return browser;
    }

    // Clear cache
    async clearCache() {
        const confirmed = await AIMSUtils.confirmAction(
            'Are you sure you want to clear the cache? This will not delete your data.',
            'Yes, Clear Cache',
            'Cancel'
        );

        if (confirmed) {
            // Clear localStorage except for database
            const db = localStorage.getItem('AIMS_DB');
            localStorage.clear();
            if (db) {
                localStorage.setItem('AIMS_DB', db);
            }
            AIMSUtils.showNotification('Cache cleared successfully!', 'success');
            setTimeout(() => {
                window.location.reload();
            }, 1000);
        }
    }

    // Reset data
    async resetData() {
        const confirmed = await AIMSUtils.confirmAction(
            '⚠️ DANGER: This will delete ALL data including students, finances, and users. This action cannot be undone!',
            'I understand, Reset Everything',
            'Cancel'
        );

        if (confirmed) {
            localStorage.clear();
            AIMSUtils.showNotification('All data has been reset. Redirecting...', 'warning');
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);
        }
    }

    // Format file size
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
}

// Create global settings manager instance
const settingsManager = new SettingsManager();

// Make available globally
window.settingsManager = settingsManager;