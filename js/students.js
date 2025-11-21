// AIMS - Student Management System
class StudentManager {
    constructor() {
        this.currentStudents = [];
        this.filteredStudents = [];
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.sortField = 'name';
        this.sortDirection = 'asc';
        this.init();
    }

    // Initialize student manager
    init() {
        if (this.isOnStudentsPage()) {
            this.setupEventListeners();
            this.loadStudents();
        }
    }

    // Check if on students page
    isOnStudentsPage() {
        return window.location.pathname.includes('view-students.html') || 
               window.location.pathname.includes('add-student.html');
    }

    // Setup event listeners
    setupEventListeners() {
        // Search input
        const searchInput = document.getElementById('studentSearch');
        if (searchInput) {
            searchInput.addEventListener('input', AIMSUtils.debounce((e) => {
                this.searchStudents(e.target.value);
            }, 300));
        }

        // Class filter
        const classFilter = document.getElementById('classFilter');
        if (classFilter) {
            classFilter.addEventListener('change', (e) => {
                this.filterByClass(e.target.value);
            });
        }

        // Fee status filter
        const feeFilter = document.getElementById('feeFilter');
        if (feeFilter) {
            feeFilter.addEventListener('change', (e) => {
                this.filterByFeeStatus(e.target.value);
            });
        }

        // Sort handlers
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('sortable')) {
                this.handleSort(e.target.dataset.sort);
            }
        });

        // Bulk actions
        this.setupBulkActions();

        // Print and export
        this.setupPrintExport();
    }

    // Load students
    loadStudents() {
        this.currentStudents = AIMSDB.getStudents();
        this.filteredStudents = [...this.currentStudents];
        this.renderStudents();
        this.updateStats();
    }

    // Search students
    searchStudents(query) {
        if (!query.trim()) {
            this.filteredStudents = [...this.currentStudents];
        } else {
            this.filteredStudents = AIMSDB.searchStudents(query);
        }
        this.currentPage = 1;
        this.renderStudents();
    }

    // Filter by class
    filterByClass(className) {
        if (!className) {
            this.filteredStudents = [...this.currentStudents];
        } else {
            this.filteredStudents = this.currentStudents.filter(
                student => student.class === className
            );
        }
        this.currentPage = 1;
        this.renderStudents();
    }

    // Filter by fee status
    filterByFeeStatus(status) {
        if (!status) {
            this.filteredStudents = [...this.currentStudents];
        } else {
            this.filteredStudents = this.currentStudents.filter(student => {
                if (status === 'paid') return student.remainingFees <= 0;
                if (status === 'pending') return student.remainingFees > 0;
                return true;
            });
        }
        this.currentPage = 1;
        this.renderStudents();
    }

    // Handle sorting
    handleSort(field) {
        if (this.sortField === field) {
            this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
        } else {
            this.sortField = field;
            this.sortDirection = 'asc';
        }
        this.sortStudents();
        this.renderStudents();
        this.updateSortIndicators();
    }

    // Sort students
    sortStudents() {
        this.filteredStudents.sort((a, b) => {
            let aValue = a[this.sortField];
            let bValue = b[this.sortField];

            // Handle numeric fields
            if (this.sortField === 'monthlyFee' || this.sortField === 'remainingFees') {
                aValue = parseFloat(aValue);
                bValue = parseFloat(bValue);
            }

            // Handle string fields
            if (typeof aValue === 'string') {
                aValue = aValue.toLowerCase();
                bValue = bValue.toLowerCase();
            }

            if (aValue < bValue) return this.sortDirection === 'asc' ? -1 : 1;
            if (aValue > bValue) return this.sortDirection === 'asc' ? 1 : -1;
            return 0;
        });
    }

    // Update sort indicators
    updateSortIndicators() {
        document.querySelectorAll('.sortable').forEach(header => {
            const icon = header.querySelector('.sort-icon');
            if (icon) {
                icon.className = 'sort-icon fas fa-sort';
                if (header.dataset.sort === this.sortField) {
                    icon.className = `sort-icon fas fa-sort-${this.sortDirection === 'asc' ? 'up' : 'down'}`;
                }
            }
        });
    }

    // Render students table
    renderStudents() {
        const tbody = document.getElementById('studentsTableBody');
        if (!tbody) return;

        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = startIndex + this.itemsPerPage;
        const studentsToShow = this.filteredStudents.slice(startIndex, endIndex);

        tbody.innerHTML = studentsToShow.map(student => this.renderStudentRow(student)).join('');

        this.updatePagination();
        this.updateEmptyState();

        // Re-attach event listeners for action buttons
        this.attachRowEventListeners();
    }

    // Render single student row
    renderStudentRow(student) {
        const feeStatus = student.remainingFees > 0 ? 'pending' : 'paid';
        const feeStatusClass = feeStatus === 'paid' ? 'success' : 'warning';
        
        return `
            <tr data-student-id="${student.id}">
                <td>
                    <div class="form-check">
                        <input class="form-check-input student-checkbox" type="checkbox" value="${student.id}">
                    </div>
                </td>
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
                <td>${student.id}</td>
                <td>${student.class}</td>
                <td>${AIMSUtils.formatCurrency(student.monthlyFee)}</td>
                <td>${AIMSUtils.formatCurrency(student.totalFeesSubmitted)}</td>
                <td>${AIMSUtils.formatCurrency(student.remainingFees)}</td>
                <td>
                    <span class="badge bg-${feeStatusClass}">${feeStatus === 'paid' ? 'Paid' : 'Pending'}</span>
                </td>
                <td>${AIMSUtils.formatDate(student.createdAt)}</td>
                <td>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-primary view-student" data-id="${student.id}" title="View">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-outline-secondary edit-student" data-id="${student.id}" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-outline-success fee-payment" data-id="${student.id}" title="Fee Payment">
                            <i class="fas fa-money-bill"></i>
                        </button>
                        <button class="btn btn-outline-danger delete-student" data-id="${student.id}" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }

    // Attach event listeners to row buttons
    attachRowEventListeners() {
        // View student
        document.querySelectorAll('.view-student').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const studentId = e.target.closest('.view-student').dataset.id;
                this.viewStudent(studentId);
            });
        });

        // Edit student
        document.querySelectorAll('.edit-student').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const studentId = e.target.closest('.edit-student').dataset.id;
                this.editStudent(studentId);
            });
        });

        // Fee payment
        document.querySelectorAll('.fee-payment').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const studentId = e.target.closest('.fee-payment').dataset.id;
                this.showFeePaymentModal(studentId);
            });
        });

        // Delete student
        document.querySelectorAll('.delete-student').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const studentId = e.target.closest('.delete-student').dataset.id;
                this.deleteStudent(studentId);
            });
        });
    }

    // View student details
    viewStudent(studentId) {
        const student = AIMSDB.getStudentById(studentId);
        if (student) {
            this.showStudentModal(student, 'view');
        }
    }

    // Edit student
    editStudent(studentId) {
        const student = AIMSDB.getStudentById(studentId);
        if (student) {
            // Redirect to edit page or show edit modal
            window.location.href = `add-student.html?edit=${studentId}`;
        }
    }

    // Show fee payment modal
    showFeePaymentModal(studentId) {
        const student = AIMSDB.getStudentById(studentId);
        if (!student) return;

        const modalHtml = `
            <div class="modal fade" id="feePaymentModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Fee Payment - ${student.name}</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="row mb-3">
                                <div class="col-6">
                                    <strong>Monthly Fee:</strong> ${AIMSUtils.formatCurrency(student.monthlyFee)}
                                </div>
                                <div class="col-6">
                                    <strong>Remaining:</strong> ${AIMSUtils.formatCurrency(student.remainingFees)}
                                </div>
                            </div>
                            <form id="feePaymentForm">
                                <div class="mb-3">
                                    <label class="form-label">Amount</label>
                                    <input type="number" class="form-control" name="amount" 
                                           max="${student.remainingFees}" 
                                           value="${student.remainingFees}" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Month</label>
                                    <select class="form-select" name="month" required>
                                        ${AIMSUtils.generateMonthOptions().map(month => 
                                            `<option value="${month}">${month}</option>`
                                        ).join('')}
                                    </select>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Year</label>
                                    <input type="number" class="form-control" name="year" 
                                           value="${new Date().getFullYear()}" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Payment Date</label>
                                    <input type="date" class="form-control" name="paymentDate" 
                                           value="${new Date().toISOString().split('T')[0]}" required>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                            <button type="button" class="btn btn-primary" id="submitFeePayment">Submit Payment</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remove existing modal
        const existingModal = document.getElementById('feePaymentModal');
        if (existingModal) existingModal.remove();

        // Add new modal
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        
        const modal = new bootstrap.Modal(document.getElementById('feePaymentModal'));
        modal.show();

        // Handle form submission
        document.getElementById('submitFeePayment').addEventListener('click', () => {
            this.submitFeePayment(studentId);
        });
    }

    // Submit fee payment
    async submitFeePayment(studentId) {
        const form = document.getElementById('feePaymentForm');
        const formData = new FormData(form);
        
        const paymentData = {
            amount: parseFloat(formData.get('amount')),
            month: formData.get('month'),
            year: parseInt(formData.get('year'))
        };

        if (paymentData.amount <= 0) {
            AIMSUtils.showNotification('Please enter a valid amount', 'error');
            return;
        }

        try {
            const success = AIMSDB.submitFee(studentId, paymentData.amount, paymentData.month, paymentData.year);
            
            if (success) {
                AIMSUtils.showNotification('Fee payment submitted successfully!', 'success');
                
                // Close modal
                const modal = bootstrap.Modal.getInstance(document.getElementById('feePaymentModal'));
                modal.hide();
                
                // Refresh data
                this.loadStudents();
            } else {
                throw new Error('Failed to submit fee payment');
            }
        } catch (error) {
            console.error('Error submitting fee payment:', error);
            AIMSUtils.showNotification('Error submitting fee payment', 'error');
        }
    }

    // Delete student
    async deleteStudent(studentId) {
        const student = AIMSDB.getStudentById(studentId);
        if (!student) return;

        const confirmed = await AIMSUtils.confirmAction(
            `Are you sure you want to delete student "${student.name}"? This action cannot be undone.`,
            'Yes, Delete',
            'Cancel'
        );

        if (confirmed) {
            try {
                const success = AIMSDB.deleteStudent(studentId);
                if (success) {
                    AIMSUtils.showNotification(`Student "${student.name}" deleted successfully`, 'success');
                    this.loadStudents();
                } else {
                    throw new Error('Failed to delete student');
                }
            } catch (error) {
                console.error('Error deleting student:', error);
                AIMSUtils.showNotification('Error deleting student', 'error');
            }
        }
    }

    // Show student modal
    showStudentModal(student, mode = 'view') {
        const modalHtml = `
            <div class="modal fade" id="studentModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Student Details - ${student.name}</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="row">
                                <div class="col-md-4 text-center">
                                    ${student.photo ? 
                                        `<img src="${student.photo}" alt="${student.name}" class="student-photo-lg mb-3">` : 
                                        `<div class="student-avatar-lg mb-3">${student.name.charAt(0)}</div>`
                                    }
                                    <h5>${student.name}</h5>
                                    <p class="text-muted">${student.fatherName}</p>
                                </div>
                                <div class="col-md-8">
                                    <div class="row">
                                        <div class="col-6 mb-2"><strong>Student ID:</strong> ${student.id}</div>
                                        <div class="col-6 mb-2"><strong>Class:</strong> ${student.class}</div>
                                        <div class="col-6 mb-2"><strong>Monthly Fee:</strong> ${AIMSUtils.formatCurrency(student.monthlyFee)}</div>
                                        <div class="col-6 mb-2"><strong>Fees Paid:</strong> ${AIMSUtils.formatCurrency(student.totalFeesSubmitted)}</div>
                                        <div class="col-6 mb-2"><strong>Remaining Fees:</strong> ${AIMSUtils.formatCurrency(student.remainingFees)}</div>
                                        <div class="col-6 mb-2"><strong>Status:</strong> 
                                            <span class="badge ${student.remainingFees > 0 ? 'bg-warning' : 'bg-success'}">
                                                ${student.remainingFees > 0 ? 'Pending' : 'Paid'}
                                            </span>
                                        </div>
                                        ${student.phone ? `<div class="col-6 mb-2"><strong>Phone:</strong> ${student.phone}</div>` : ''}
                                        ${student.email ? `<div class="col-6 mb-2"><strong>Email:</strong> ${student.email}</div>` : ''}
                                        ${student.dateOfBirth ? `<div class="col-6 mb-2"><strong>DOB:</strong> ${AIMSUtils.formatDate(student.dateOfBirth)}</div>` : ''}
                                        ${student.gender ? `<div class="col-6 mb-2"><strong>Gender:</strong> ${student.gender}</div>` : ''}
                                        ${student.address ? `<div class="col-12 mb-2"><strong>Address:</strong> ${student.address}</div>` : ''}
                                    </div>
                                </div>
                            </div>
                            
                            ${student.feeHistory && student.feeHistory.length > 0 ? `
                                <hr>
                                <h6>Fee History</h6>
                                <div class="table-responsive">
                                    <table class="table table-sm">
                                        <thead>
                                            <tr>
                                                <th>Date</th>
                                                <th>Month</th>
                                                <th>Amount</th>
                                                <th>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            ${student.feeHistory.map(fee => `
                                                <tr>
                                                    <td>${AIMSUtils.formatDate(fee.submittedAt)}</td>
                                                    <td>${fee.month} ${fee.year}</td>
                                                    <td>${AIMSUtils.formatCurrency(fee.amount)}</td>
                                                    <td><span class="badge bg-success">Paid</span></td>
                                                </tr>
                                            `).join('')}
                                        </tbody>
                                    </table>
                                </div>
                            ` : ''}
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                            ${mode === 'view' ? `
                                <button type="button" class="btn btn-primary" onclick="studentManager.editStudent('${student.id}')">Edit</button>
                            ` : ''}
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remove existing modal
        const existingModal = document.getElementById('studentModal');
        if (existingModal) existingModal.remove();

        // Add new modal
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        
        const modal = new bootstrap.Modal(document.getElementById('studentModal'));
        modal.show();
    }

    // Setup bulk actions
    setupBulkActions() {
        const bulkDeleteBtn = document.getElementById('bulkDelete');
        const bulkExportBtn = document.getElementById('bulkExport');
        const selectAllBtn = document.getElementById('selectAll');

        if (bulkDeleteBtn) {
            bulkDeleteBtn.addEventListener('click', () => this.bulkDelete());
        }

        if (bulkExportBtn) {
            bulkExportBtn.addEventListener('click', () => this.bulkExport());
        }

        if (selectAllBtn) {
            selectAllBtn.addEventListener('click', (e) => this.toggleSelectAll(e.target.checked));
        }
    }

    // Toggle select all
    toggleSelectAll(checked) {
        document.querySelectorAll('.student-checkbox').forEach(checkbox => {
            checkbox.checked = checked;
        });
        this.updateBulkActionsState();
    }

    // Update bulk actions state
    updateBulkActionsState() {
        const checkedBoxes = document.querySelectorAll('.student-checkbox:checked');
        const bulkActions = document.getElementById('bulkActions');
        
        if (bulkActions) {
            bulkActions.style.display = checkedBoxes.length > 0 ? 'block' : 'none';
        }
    }

    // Bulk delete
    async bulkDelete() {
        const checkedBoxes = document.querySelectorAll('.student-checkbox:checked');
        if (checkedBoxes.length === 0) return;

        const studentIds = Array.from(checkedBoxes).map(cb => cb.value);
        const studentNames = studentIds.map(id => {
            const student = AIMSDB.getStudentById(id);
            return student ? student.name : id;
        });

        const confirmed = await AIMSUtils.confirmAction(
            `Are you sure you want to delete ${studentIds.length} selected students? This action cannot be undone.`,
            `Delete ${studentIds.length} Students`,
            'Cancel'
        );

        if (confirmed) {
            try {
                let successCount = 0;
                studentIds.forEach(id => {
                    if (AIMSDB.deleteStudent(id)) {
                        successCount++;
                    }
                });

                AIMSUtils.showNotification(`Successfully deleted ${successCount} students`, 'success');
                this.loadStudents();
            } catch (error) {
                console.error('Error in bulk delete:', error);
                AIMSUtils.showNotification('Error deleting some students', 'error');
            }
        }
    }

    // Bulk export
    bulkExport() {
        const checkedBoxes = document.querySelectorAll('.student-checkbox:checked');
        if (checkedBoxes.length === 0) return;

        const studentIds = Array.from(checkedBoxes).map(cb => cb.value);
        const students = studentIds.map(id => AIMSDB.getStudentById(id)).filter(s => s);

        AIMSUtils.exportToCSV(students, 'AIMS_Students_Export');
        AIMSUtils.showNotification(`Exported ${students.length} students to CSV`, 'success');
    }

    // Setup print and export
    setupPrintExport() {
        // Event listeners are handled in app.js
    }

    // Update pagination
    updatePagination() {
        const pagination = document.getElementById('studentsPagination');
        if (!pagination) return;

        const totalPages = Math.ceil(this.filteredStudents.length / this.itemsPerPage);
        
        if (totalPages <= 1) {
            pagination.innerHTML = '';
            return;
        }

        let paginationHtml = '';
        
        // Previous button
        paginationHtml += `
            <li class="page-item ${this.currentPage === 1 ? 'disabled' : ''}">
                <a class="page-link" href="#" data-page="${this.currentPage - 1}">Previous</a>
            </li>
        `;

        // Page numbers
        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || (i >= this.currentPage - 2 && i <= this.currentPage + 2)) {
                paginationHtml += `
                    <li class="page-item ${i === this.currentPage ? 'active' : ''}">
                        <a class="page-link" href="#" data-page="${i}">${i}</a>
                    </li>
                `;
            } else if (i === this.currentPage - 3 || i === this.currentPage + 3) {
                paginationHtml += `<li class="page-item disabled"><span class="page-link">...</span></li>`;
            }
        }

        // Next button
        paginationHtml += `
            <li class="page-item ${this.currentPage === totalPages ? 'disabled' : ''}">
                <a class="page-link" href="#" data-page="${this.currentPage + 1}">Next</a>
            </li>
        `;

        pagination.innerHTML = paginationHtml;

        // Attach event listeners
        pagination.querySelectorAll('.page-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = parseInt(e.target.dataset.page);
                if (page && page !== this.currentPage) {
                    this.currentPage = page;
                    this.renderStudents();
                }
            });
        });
    }

    // Update empty state
    updateEmptyState() {
        const emptyState = document.getElementById('emptyState');
        if (emptyState) {
            emptyState.style.display = this.filteredStudents.length === 0 ? 'block' : 'none';
        }
    }

    // Update stats
    updateStats() {
        const totalStudents = this.currentStudents.length;
        const totalFees = this.currentStudents.reduce((sum, student) => sum + parseFloat(student.monthlyFee), 0);
        const pendingFees = this.currentStudents.reduce((sum, student) => sum + parseFloat(student.remainingFees), 0);

        const elements = {
            'totalStudentsCount': totalStudents,
            'totalFeesAmount': AIMSUtils.formatCurrency(totalFees),
            'pendingFeesAmount': AIMSUtils.formatCurrency(pendingFees)
        };

        Object.entries(elements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = value;
            }
        });
    }
}

// Create global student manager instance
const studentManager = new StudentManager();

// Make available globally
window.studentManager = studentManager;