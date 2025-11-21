// AIMS - Database Management System (LocalStorage) - FIXED VERSION
class AIMSDatabase {
    constructor() {
        this.dbName = 'AIMS_DB';
        this.init();
    }

    // Initialize database structure - FIXED
    init() {
        const existingDB = this.getDB();
        if (!existingDB) {
            console.log('🔄 Initializing new database...');
            const initialDB = {
                version: '1.0',
                lastUpdated: new Date().toISOString(),
                students: [],
                finances: {
                    income: [],
                    expenses: [],
                    totalIncome: 0,
                    totalExpenses: 0
                },
                users: [
                    {
                        id: 'USER' + Date.now(),
                        name: 'Administrator',
                        username: 'admin',
                        password: 'admin123', // Change this in production!
                        email: 'admin@school.com',
                        role: 'admin',
                        createdAt: new Date().toISOString(),
                        isActive: true,
                        lastLogin: null
                    }
                ],
                settings: {
                    schoolName: 'My School',
                    currency: '₹',
                    academicYear: new Date().getFullYear(),
                    feeReminderDays: 7,
                    defaultMonthlyFee: 2000,
                    lateFeePenalty: 5,
                    feeDueDate: 10
                },
                backups: []
            };
            this.setDB(initialDB);
            console.log('✅ Database initialized with default admin user');
        } else {
            console.log('✅ Database loaded successfully');
        }
    }

    // Get entire database
    getDB() {
        try {
            const db = localStorage.getItem(this.dbName);
            return db ? JSON.parse(db) : null;
        } catch (error) {
            console.error('Error reading database:', error);
            return null;
        }
    }

    // Save entire database
    setDB(data) {
        try {
            data.lastUpdated = new Date().toISOString();
            localStorage.setItem(this.dbName, JSON.stringify(data));
            console.log('💾 Database saved successfully');
            return true;
        } catch (error) {
            console.error('Error saving database:', error);
            return false;
        }
    }

    // Update database partially
    updateDB(updates) {
        const db = this.getDB();
        if (db) {
            const updatedDB = { ...db, ...updates };
            return this.setDB(updatedDB);
        }
        return false;
    }

    // STUDENT OPERATIONS

    // Generate unique student ID
    generateStudentId() {
        const db = this.getDB();
        const year = new Date().getFullYear().toString().slice(-2);
        const lastId = db.students.length > 0 ? 
            Math.max(...db.students.map(s => {
                const idNum = parseInt(s.id.slice(-4));
                return isNaN(idNum) ? 0 : idNum;
            })) : 0;
        const nextId = (lastId + 1).toString().padStart(4, '0');
        return `STU${year}${nextId}`;
    }

    // Add new student - FIXED with better error handling
    addStudent(studentData) {
        try {
            const db = this.getDB();
            if (!db) {
                console.error('❌ Database not available');
                return null;
            }

            const newStudent = {
                id: this.generateStudentId(),
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                ...studentData,
                feeHistory: [],
                totalFeesSubmitted: 0,
                remainingFees: parseFloat(studentData.monthlyFee) || 0
            };

            console.log('👨‍🎓 Adding new student:', newStudent);

            db.students.push(newStudent);
            const success = this.setDB(db);
            
            if (success) {
                console.log('✅ Student added successfully:', newStudent.id);
                return newStudent;
            } else {
                console.error('❌ Failed to save student');
                return null;
            }
        } catch (error) {
            console.error('❌ Error adding student:', error);
            return null;
        }
    }

    // Get all students
    getStudents() {
        const db = this.getDB();
        return db ? db.students : [];
    }

    // Get student by ID
    getStudentById(id) {
        const db = this.getDB();
        return db ? db.students.find(student => student.id === id) : null;
    }

    // Update student
    updateStudent(id, updates) {
        const db = this.getDB();
        if (db) {
            const index = db.students.findIndex(student => student.id === id);
            if (index !== -1) {
                db.students[index] = {
                    ...db.students[index],
                    ...updates,
                    updatedAt: new Date().toISOString()
                };
                return this.setDB(db);
            }
        }
        return false;
    }

    // Delete student
    deleteStudent(id) {
        const db = this.getDB();
        if (db) {
            db.students = db.students.filter(student => student.id !== id);
            return this.setDB(db);
        }
        return false;
    }

    // Search students
    searchStudents(query) {
        const students = this.getStudents();
        if (!query) return students;

        const lowerQuery = query.toLowerCase();
        return students.filter(student => 
            student.name.toLowerCase().includes(lowerQuery) ||
            (student.fatherName && student.fatherName.toLowerCase().includes(lowerQuery)) ||
            student.class.toLowerCase().includes(lowerQuery) ||
            student.id.toLowerCase().includes(lowerQuery)
        );
    }

    // FEE MANAGEMENT

    // Submit fee payment
    submitFee(studentId, amount, month, year = new Date().getFullYear()) {
        const db = this.getDB();
        if (db) {
            const student = db.students.find(s => s.id === studentId);
            if (student) {
                const feeRecord = {
                    id: `FEE${Date.now()}`,
                    studentId,
                    amount: parseFloat(amount),
                    month,
                    year,
                    submittedAt: new Date().toISOString(),
                    status: 'paid'
                };

                // Initialize feeHistory if it doesn't exist
                if (!student.feeHistory) {
                    student.feeHistory = [];
                }

                student.feeHistory.push(feeRecord);
                student.totalFeesSubmitted = (student.totalFeesSubmitted || 0) + parseFloat(amount);
                student.remainingFees = Math.max(0, (student.monthlyFee || 0) - student.totalFeesSubmitted);
                student.updatedAt = new Date().toISOString();

                // Update finance records
                const incomeRecord = {
                    ...feeRecord,
                    type: 'fee',
                    description: `Fee payment - ${student.name} (${studentId})`
                };

                if (!db.finances.income) {
                    db.finances.income = [];
                }
                db.finances.income.push(incomeRecord);
                db.finances.totalIncome = (db.finances.totalIncome || 0) + parseFloat(amount);

                return this.setDB(db);
            }
        }
        return false;
    }

    // FINANCE OPERATIONS

    // Add income record
    addIncome(incomeData) {
        const db = this.getDB();
        if (db) {
            const incomeRecord = {
                id: `INC${Date.now()}`,
                ...incomeData,
                createdAt: new Date().toISOString(),
                type: incomeData.type || 'other'
            };

            if (!db.finances.income) {
                db.finances.income = [];
            }

            db.finances.income.push(incomeRecord);
            db.finances.totalIncome = (db.finances.totalIncome || 0) + parseFloat(incomeData.amount);
            return this.setDB(db);
        }
        return false;
    }

    // Add expense record
    addExpense(expenseData) {
        const db = this.getDB();
        if (db) {
            const expenseRecord = {
                id: `EXP${Date.now()}`,
                ...expenseData,
                createdAt: new Date().toISOString(),
                type: expenseData.type || 'other'
            };

            if (!db.finances.expenses) {
                db.finances.expenses = [];
            }

            db.finances.expenses.push(expenseRecord);
            db.finances.totalExpenses = (db.finances.totalExpenses || 0) + parseFloat(expenseData.amount);
            return this.setDB(db);
        }
        return false;
    }

    // Get financial summary
    getFinancialSummary() {
        const db = this.getDB();
        if (db) {
            return {
                totalIncome: db.finances.totalIncome || 0,
                totalExpenses: db.finances.totalExpenses || 0,
                balance: (db.finances.totalIncome || 0) - (db.finances.totalExpenses || 0),
                incomeRecords: db.finances.income || [],
                expenseRecords: db.finances.expenses || []
            };
        }
        return {
            totalIncome: 0,
            totalExpenses: 0,
            balance: 0,
            incomeRecords: [],
            expenseRecords: []
        };
    }

    // USER MANAGEMENT

    // Add user (admin/manager)
    addUser(userData) {
        const db = this.getDB();
        if (db) {
            // Check if user already exists
            const existingUser = db.users.find(user => user.username === userData.username);
            if (existingUser) {
                return { success: false, message: 'Username already exists' };
            }

            const newUser = {
                id: `USER${Date.now()}`,
                ...userData,
                createdAt: new Date().toISOString(),
                isActive: true,
                lastLogin: null
            };

            if (!db.users) {
                db.users = [];
            }

            db.users.push(newUser);
            return this.setDB(db) ? 
                { success: true, user: newUser } : 
                { success: false, message: 'Failed to create user' };
        }
        return { success: false, message: 'Database error' };
    }

    // Authenticate user
    authenticateUser(username, password) {
        const db = this.getDB();
        if (db && db.users) {
            const user = db.users.find(u => 
                u.username === username && u.isActive === true
            );

            if (user) {
                // In a real app, you'd use proper password hashing
                // For demo purposes, we're using simple comparison
                if (user.password === password) {
                    // Update last login
                    user.lastLogin = new Date().toISOString();
                    this.setDB(db);
                    
                    return { 
                        success: true, 
                        user: { 
                            id: user.id,
                            name: user.name,
                            username: user.username,
                            email: user.email,
                            role: user.role,
                            lastLogin: user.lastLogin
                        } 
                    };
                }
            }
        }
        return { success: false, message: 'Invalid username or password' };
    }

    // SETTINGS MANAGEMENT

    // Update settings
    updateSettings(newSettings) {
        const db = this.getDB();
        if (db) {
            db.settings = { ...db.settings, ...newSettings };
            return this.setDB(db);
        }
        return false;
    }

    // Get settings
    getSettings() {
        const db = this.getDB();
        return db ? db.settings : null;
    }

    // BACKUP & RESTORE

    // Create backup
    createBackup() {
        const db = this.getDB();
        if (db) {
            const backup = {
                id: `BACKUP${Date.now()}`,
                data: JSON.parse(JSON.stringify(db)), // Deep clone
                createdAt: new Date().toISOString(),
                size: JSON.stringify(db).length
            };

            if (!db.backups) {
                db.backups = [];
            }

            db.backups.push(backup);
            this.setDB(db);
            return backup;
        }
        return null;
    }

    // Restore from backup
    restoreBackup(backupId) {
        const db = this.getDB();
        if (db && db.backups) {
            const backup = db.backups.find(b => b.id === backupId);
            if (backup) {
                localStorage.setItem(this.dbName, JSON.stringify(backup.data));
                return true;
            }
        }
        return false;
    }

    // Export database
    exportDB() {
        const db = this.getDB();
        return db ? JSON.stringify(db, null, 2) : null;
    }

    // Import database
    importDB(jsonData) {
        try {
            const data = JSON.parse(jsonData);
            if (data && data.students !== undefined) {
                return this.setDB(data);
            }
            return false;
        } catch (error) {
            console.error('Error importing database:', error);
            return false;
        }
    }

    // STATISTICS

    // Get dashboard statistics
    getDashboardStats() {
        const db = this.getDB();
        if (db) {
            const students = db.students || [];
            const finances = db.finances || {};
            const currentMonth = new Date().getMonth();
            const currentYear = new Date().getFullYear();

            // Monthly income
            const monthlyIncome = (finances.income || [])
                .filter(inc => {
                    try {
                        const date = new Date(inc.createdAt);
                        return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
                    } catch {
                        return false;
                    }
                })
                .reduce((sum, inc) => sum + parseFloat(inc.amount || 0), 0);

            // Students by class
            const studentsByClass = students.reduce((acc, student) => {
                const className = student.class || 'Unknown';
                acc[className] = (acc[className] || 0) + 1;
                return acc;
            }, {});

            // Fee statistics
            const totalMonthlyFees = students.reduce((sum, student) => sum + parseFloat(student.monthlyFee || 0), 0);
            const totalFeesSubmitted = students.reduce((sum, student) => sum + parseFloat(student.totalFeesSubmitted || 0), 0);
            const totalPendingFees = totalMonthlyFees - totalFeesSubmitted;

            return {
                totalStudents: students.length,
                totalRevenue: finances.totalIncome || 0,
                pendingFees: totalPendingFees,
                monthIncome: monthlyIncome,
                studentsByClass,
                totalMonthlyFees,
                totalFeesSubmitted
            };
        }
        return {
            totalStudents: 0,
            totalRevenue: 0,
            pendingFees: 0,
            monthIncome: 0,
            studentsByClass: {},
            totalMonthlyFees: 0,
            totalFeesSubmitted: 0
        };
    }

    // DATA VALIDATION

    // Validate student data
    validateStudentData(data) {
        const errors = [];

        if (!data.name || data.name.trim().length < 2) {
            errors.push('Name is required and must be at least 2 characters long');
        }

        if (!data.fatherName || data.fatherName.trim().length < 2) {
            errors.push('Father name is required');
        }

        if (!data.class || data.class.trim().length === 0) {
            errors.push('Class is required');
        }

        if (!data.monthlyFee || isNaN(data.monthlyFee) || parseFloat(data.monthlyFee) <= 0) {
            errors.push('Valid monthly fee is required');
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }

    // Cleanup old backups (keep only last 10)
    cleanupBackups() {
        const db = this.getDB();
        if (db && db.backups && db.backups.length > 10) {
            db.backups = db.backups.slice(-10);
            this.setDB(db);
        }
    }

    // TESTING METHOD - Remove in production
    testDatabase() {
        console.log('🧪 Testing Database...');
        const db = this.getDB();
        console.log('Database exists:', db ? 'YES' : 'NO');
        console.log('Total students:', db?.students?.length || 0);
        console.log('Total users:', db?.users?.length || 0);
        console.log('Database structure:', db);
        return db;
    }
}

// Create global database instance
const AIMSDB = new AIMSDatabase();

// Test database on load
console.log('🚀 AIMS Database initialized');
AIMSDB.testDatabase();