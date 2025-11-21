// AIMS - System Testing Script
class AIMSTester {
    constructor() {
        this.testResults = [];
    }

    async runAllTests() {
        console.log('🧪 Starting AIMS Comprehensive Tests...');
        
        await this.testDatabase();
        await this.testAuthentication();
        await this.testStudentOperations();
        await this.testFinanceOperations();
        
        this.printResults();
    }

    async testDatabase() {
        console.log('\n📊 Testing Database...');
        
        // Test 1: Database initialization
        const db = AIMSDB.getDB();
        this.addResult('Database Initialization', !!db, 'Database should be initialized');
        
        // Test 2: Default admin user
        const users = db?.users || [];
        const hasAdmin = users.some(u => u.username === 'admin');
        this.addResult('Default Admin User', hasAdmin, 'Should have default admin user');
        
        // Test 3: Database structure
        const hasStudents = Array.isArray(db?.students);
        const hasFinances = !!db?.finances;
        const hasSettings = !!db?.settings;
        this.addResult('Database Structure', hasStudents && hasFinances && hasSettings, 'Should have proper structure');
    }

    async testAuthentication() {
        console.log('\n🔐 Testing Authentication...');
        
        // Test 1: Login with default admin
        const loginResult = AIMSDB.authenticateUser('admin', 'admin123');
        this.addResult('Admin Login', loginResult.success, 'Should login with default admin');
        
        // Test 2: Invalid login
        const invalidLogin = AIMSDB.authenticateUser('admin', 'wrongpassword');
        this.addResult('Invalid Login', !invalidLogin.success, 'Should reject wrong password');
    }

    async testStudentOperations() {
        console.log('\n👨‍🎓 Testing Student Operations...');
        
        const initialCount = AIMSDB.getStudents().length;
        
        // Test 1: Add student
        const testStudent = {
            name: 'Test Student',
            fatherName: 'Test Father',
            class: 'Class 1',
            monthlyFee: 1500,
            address: 'Test Address',
            phone: '1234567890',
            email: 'test@school.com'
        };
        
        const newStudent = AIMSDB.addStudent(testStudent);
        this.addResult('Add Student', !!newStudent, 'Should add student successfully');
        
        // Test 2: Student count increased
        const newCount = AIMSDB.getStudents().length;
        this.addResult('Student Count', newCount === initialCount + 1, 'Student count should increase');
        
        // Test 3: Get student by ID
        const retrievedStudent = AIMSDB.getStudentById(newStudent.id);
        this.addResult('Get Student by ID', !!retrievedStudent, 'Should retrieve student by ID');
        
        // Test 4: Search students
        const searchResults = AIMSDB.searchStudents('Test');
        this.addResult('Search Students', searchResults.length > 0, 'Should find students by search');
    }

    async testFinanceOperations() {
        console.log('\n💰 Testing Finance Operations...');
        
        // Test 1: Add income
        const incomeData = {
            description: 'Test Income',
            amount: 5000,
            category: 'test',
            date: new Date().toISOString().split('T')[0]
        };
        
        const incomeResult = AIMSDB.addIncome(incomeData);
        this.addResult('Add Income', incomeResult, 'Should add income record');
        
        // Test 2: Add expense
        const expenseData = {
            description: 'Test Expense',
            amount: 2000,
            category: 'test',
            date: new Date().toISOString().split('T')[0]
        };
        
        const expenseResult = AIMSDB.addExpense(expenseData);
        this.addResult('Add Expense', expenseResult, 'Should add expense record');
        
        // Test 3: Financial summary
        const summary = AIMSDB.getFinancialSummary();
        this.addResult('Financial Summary', summary.totalIncome > 0, 'Should have financial data');
    }

    addResult(testName, passed, description) {
        this.testResults.push({
            test: testName,
            passed: passed,
            description: description
        });
        
        const status = passed ? '✅ PASS' : '❌ FAIL';
        console.log(`  ${status}: ${testName} - ${description}`);
    }

    printResults() {
        console.log('\n📈 TEST RESULTS SUMMARY');
        console.log('=' .repeat(50));
        
        const passed = this.testResults.filter(r => r.passed).length;
        const total = this.testResults.length;
        
        console.log(`Total Tests: ${total}`);
        console.log(`Passed: ${passed}`);
        console.log(`Failed: ${total - passed}`);
        console.log(`Success Rate: ${Math.round((passed / total) * 100)}%`);
        
        // Show failed tests
        const failedTests = this.testResults.filter(r => !r.passed);
        if (failedTests.length > 0) {
            console.log('\n❌ FAILED TESTS:');
            failedTests.forEach(test => {
                console.log(`  - ${test.test}: ${test.description}`);
            });
        }
        
        if (passed === total) {
            console.log('\n🎉 ALL TESTS PASSED! System is working correctly.');
        } else {
            console.log('\n⚠️ Some tests failed. Please check the implementation.');
        }
    }
}

// Run tests when loaded
document.addEventListener('DOMContentLoaded', function() {
    // Add test button to pages for easy testing
    if (document.getElementById('navbarNav')) {
        const testButton = document.createElement('button');
        testButton.className = 'btn btn-sm btn-warning ms-2';
        testButton.innerHTML = '<i class="fas fa-vial me-1"></i>Test System';
        testButton.onclick = () => {
            const tester = new AIMSTester();
            tester.runAllTests();
        };
        
        const navbar = document.getElementById('navbarNav');
        if (navbar) {
            const nav = navbar.querySelector('.navbar-nav');
            if (nav) {
                const li = document.createElement('li');
                li.className = 'nav-item';
                li.appendChild(testButton);
                nav.appendChild(li);
            }
        }
    }
});

// Make tester globally available
window.AIMSTester = AIMSTester;