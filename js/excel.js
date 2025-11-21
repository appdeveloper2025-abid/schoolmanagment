// AIMS - Excel Import/Export System
class ExcelManager {
    constructor() {
        this.init();
    }

    // Initialize Excel manager
    init() {
        if (this.isOnExcelPage()) {
            this.setupEventListeners();
        }
    }

    // Check if on Excel page
    isOnExcelPage() {
        return window.location.pathname.includes('upload-excel.html') || 
               window.location.pathname.includes('generate-excel.html');
    }

    // Setup event listeners
    setupEventListeners() {
        // Upload page events
        if (window.location.pathname.includes('upload-excel.html')) {
            this.setupUploadEvents();
        }

        // Generate page events
        if (window.location.pathname.includes('generate-excel.html')) {
            this.setupGenerateEvents();
        }
    }

    // Setup upload events
    setupUploadEvents() {
        const fileInput = document.getElementById('excelFile');
        const uploadForm = document.getElementById('uploadForm');
        const templateLink = document.getElementById('downloadTemplate');

        if (fileInput) {
            fileInput.addEventListener('change', (e) => {
                this.handleFileSelect(e.target.files[0]);
            });
        }

        if (uploadForm) {
            uploadForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleFileUpload();
            });
        }

        if (templateLink) {
            templateLink.addEventListener('click', (e) => {
                e.preventDefault();
                this.downloadTemplate();
            });
        }

        // Drag and drop
        this.setupDragAndDrop();
    }

    // Setup generate events
    setupGenerateEvents() {
        const generateForm = document.getElementById('generateForm');
        const exportType = document.getElementById('exportType');
        const dateRange = document.getElementById('dateRange');
        const classFilter = document.getElementById('classFilter');

        if (generateForm) {
            generateForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleExport();
            });
        }

        if (exportType) {
            exportType.addEventListener('change', (e) => {
                this.updateExportOptions(e.target.value);
            });
        }

        if (dateRange) {
            // Initialize date range picker if available
            this.initializeDateRange();
        }

        if (classFilter) {
            this.generateClassFilterOptions();
        }
    }

    // Handle file selection
    handleFileSelect(file) {
        if (!file) return;

        const fileName = document.getElementById('fileName');
        const fileSize = document.getElementById('fileSize');
        const preview = document.getElementById('filePreview');
        const uploadBtn = document.getElementById('uploadBtn');

        if (fileName) fileName.textContent = file.name;
        if (fileSize) fileSize.textContent = this.formatFileSize(file.size);
        
        if (preview) {
            preview.innerHTML = `
                <div class="alert alert-info">
                    <i class="fas fa-file-excel text-success me-2"></i>
                    <strong>${file.name}</strong> selected (${this.formatFileSize(file.size)})
                    <div class="mt-2">
                        <small class="text-muted">Ready for upload and processing</small>
                    </div>
                </div>
            `;
        }

        if (uploadBtn) {
            uploadBtn.disabled = false;
        }
    }

    // Handle file upload
    async handleFileUpload() {
        const fileInput = document.getElementById('excelFile');
        const file = fileInput.files[0];
        
        if (!file) {
            AIMSUtils.showNotification('Please select an Excel file', 'error');
            return;
        }

        if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
            AIMSUtils.showNotification('Please select a valid Excel file (.xlsx or .xls)', 'error');
            return;
        }

        try {
            // Show loading
            this.showUploadLoading(true);

            const data = await this.readExcelFile(file);
            const validation = this.validateExcelData(data);
            
            if (!validation.isValid) {
                AIMSUtils.showNotification(validation.errors[0], 'error');
                return;
            }

            const importResult = await this.importStudents(data);
            
            if (importResult.success) {
                AIMSUtils.showNotification(
                    `Successfully imported ${importResult.imported} students!`, 
                    'success'
                );
                
                // Reset form
                document.getElementById('uploadForm').reset();
                document.getElementById('filePreview').innerHTML = '';
                document.getElementById('uploadBtn').disabled = true;
                
            } else {
                throw new Error(importResult.message || 'Import failed');
            }

        } catch (error) {
            console.error('Error uploading file:', error);
            AIMSUtils.showNotification('Error processing Excel file: ' + error.message, 'error');
        } finally {
            this.showUploadLoading(false);
        }
    }

    // Read Excel file
    readExcelFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = function(e) {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: 'array' });
                    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
                    const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
                    
                    resolve(jsonData);
                } catch (error) {
                    reject(error);
                }
            };
            
            reader.onerror = function() {
                reject(new Error('Failed to read file'));
            };
            
            reader.readAsArrayBuffer(file);
        });
    }

    // Validate Excel data
    validateExcelData(data) {
        if (!data || data.length < 2) {
            return { isValid: false, errors: ['Excel file is empty or has no data'] };
        }

        const headers = data[0];
        const requiredHeaders = ['Name', 'Father Name', 'Class', 'Monthly Fee'];
        const missingHeaders = requiredHeaders.filter(header => 
            !headers.includes(header)
        );

        if (missingHeaders.length > 0) {
            return { 
                isValid: false, 
                errors: [`Missing required columns: ${missingHeaders.join(', ')}`] 
            };
        }

        // Validate data rows
        const errors = [];
        for (let i = 1; i < data.length; i++) {
            const row = data[i];
            if (row.length === 0) continue;

            if (!row[0] || row[0].toString().trim().length < 2) {
                errors.push(`Row ${i + 1}: Student name is required`);
            }
            
            if (!row[1] || row[1].toString().trim().length < 2) {
                errors.push(`Row ${i + 1}: Father name is required`);
            }
            
            if (!row[2] || row[2].toString().trim().length === 0) {
                errors.push(`Row ${i + 1}: Class is required`);
            }
            
            const fee = parseFloat(row[3]);
            if (isNaN(fee) || fee <= 0) {
                errors.push(`Row ${i + 1}: Valid monthly fee is required`);
            }
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }

    // Import students from Excel data
    async importStudents(data) {
        const headers = data[0];
        const rows = data.slice(1);
        let imported = 0;
        let errors = [];

        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            if (row.length === 0) continue;

            try {
                const studentData = {
                    name: row[headers.indexOf('Name')]?.toString().trim(),
                    fatherName: row[headers.indexOf('Father Name')]?.toString().trim(),
                    class: row[headers.indexOf('Class')]?.toString().trim(),
                    monthlyFee: parseFloat(row[headers.indexOf('Monthly Fee')]) || 0,
                    address: row[headers.indexOf('Address')]?.toString().trim(),
                    phone: row[headers.indexOf('Phone')]?.toString().trim(),
                    email: row[headers.indexOf('Email')]?.toString().trim(),
                    dateOfBirth: row[headers.indexOf('Date of Birth')]?.toString().trim(),
                    gender: row[headers.indexOf('Gender')]?.toString().trim()
                };

                // Validate student data
                const validation = AIMSDB.validateStudentData(studentData);
                if (!validation.isValid) {
                    errors.push(`Row ${i + 2}: ${validation.errors[0]}`);
                    continue;
                }

                // Add student to database
                const result = AIMSDB.addStudent(studentData);
                if (result) {
                    imported++;
                } else {
                    errors.push(`Row ${i + 2}: Failed to add student`);
                }

            } catch (error) {
                errors.push(`Row ${i + 2}: ${error.message}`);
            }
        }

        return {
            success: imported > 0,
            imported,
            total: rows.length,
            errors
        };
    }

    // Download template
    downloadTemplate() {
        const templateData = [
            ['Name', 'Father Name', 'Class', 'Monthly Fee', 'Address', 'Phone', 'Email', 'Date of Birth', 'Gender'],
            ['John Doe', 'Robert Doe', 'Class 5', '2000', '123 Main St', '9876543210', 'john@email.com', '2010-05-15', 'Male'],
            ['Jane Smith', 'Michael Smith', 'Class 6', '2200', '456 Oak Ave', '9876543211', 'jane@email.com', '2009-08-20', 'Female'],
            ['Sample Student', 'Sample Father', 'Class 1', '1500', 'Sample Address', '9876543212', 'sample@email.com', '2015-01-10', 'Male']
        ];

        const worksheet = XLSX.utils.aoa_to_sheet(templateData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Students Template');
        
        XLSX.writeFile(workbook, 'AIMS_Students_Template.xlsx');
        AIMSUtils.showNotification('Template downloaded successfully!', 'success');
    }

    // Setup drag and drop
    setupDragAndDrop() {
        const dropArea = document.getElementById('dropArea');
        if (!dropArea) return;

        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            dropArea.addEventListener(eventName, preventDefaults, false);
        });

        function preventDefaults(e) {
            e.preventDefault();
            e.stopPropagation();
        }

        ['dragenter', 'dragover'].forEach(eventName => {
            dropArea.addEventListener(eventName, highlight, false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            dropArea.addEventListener(eventName, unhighlight, false);
        });

        function highlight() {
            dropArea.classList.add('highlight');
        }

        function unhighlight() {
            dropArea.classList.remove('highlight');
        }

        dropArea.addEventListener('drop', handleDrop, false);

        function handleDrop(e) {
            const dt = e.dataTransfer;
            const files = dt.files;
            const fileInput = document.getElementById('excelFile');
            
            if (files.length > 0) {
                fileInput.files = files;
                excelManager.handleFileSelect(files[0]);
            }
        }
    }

    // Handle export
    async handleExport() {
        const exportType = document.getElementById('exportType')?.value;
        const dateRange = document.getElementById('dateRange')?.value;
        const classFilter = document.getElementById('classFilter')?.value;

        try {
            this.showExportLoading(true);

            let data;
            let filename;

            switch (exportType) {
                case 'students':
                    data = this.getStudentsExportData(classFilter);
                    filename = 'AIMS_Students';
                    break;
                case 'finance':
                    data = this.getFinanceExportData(dateRange);
                    filename = 'AIMS_Finance';
                    break;
                case 'fees':
                    data = this.getFeesExportData(dateRange, classFilter);
                    filename = 'AIMS_Fee_Report';
                    break;
                default:
                    throw new Error('Invalid export type');
            }

            await this.exportToExcel(data, filename);
            AIMSUtils.showNotification('Export completed successfully!', 'success');

        } catch (error) {
            console.error('Export error:', error);
            AIMSUtils.showNotification('Error during export: ' + error.message, 'error');
        } finally {
            this.showExportLoading(false);
        }
    }

    // Get students export data
    getStudentsExportData(classFilter) {
        let students = AIMSDB.getStudents();
        
        if (classFilter && classFilter !== 'all') {
            students = students.filter(student => student.class === classFilter);
        }

        const headers = [
            'Student ID', 'Name', 'Father Name', 'Class', 'Monthly Fee', 
            'Fees Submitted', 'Remaining Fees', 'Status', 'Join Date'
        ];

        const data = students.map(student => [
            student.id,
            student.name,
            student.fatherName,
            student.class,
            student.monthlyFee,
            student.totalFeesSubmitted,
            student.remainingFees,
            student.remainingFees > 0 ? 'Pending' : 'Paid',
            AIMSUtils.formatDate(student.createdAt)
        ]);

        return [headers, ...data];
    }

    // Get finance export data
    getFinanceExportData(dateRange) {
        const financialSummary = AIMSDB.getFinancialSummary();
        let transactions = [
            ...financialSummary.incomeRecords.map(t => ({ ...t, type: 'Income' })),
            ...financialSummary.expenseRecords.map(t => ({ ...t, type: 'Expense' }))
        ];

        // Filter by date range if specified
        if (dateRange && dateRange !== 'all') {
            // Date range filtering logic would go here
        }

        const headers = ['Date', 'Type', 'Description', 'Category', 'Amount', 'Notes'];
        
        const data = transactions.map(transaction => [
            AIMSUtils.formatDate(transaction.createdAt),
            transaction.type,
            transaction.description,
            transaction.category || 'General',
            transaction.amount,
            transaction.notes || ''
        ]);

        return [headers, ...data];
    }

    // Get fees export data
    getFeesExportData(dateRange, classFilter) {
        let students = AIMSDB.getStudents();
        
        if (classFilter && classFilter !== 'all') {
            students = students.filter(student => student.class === classFilter);
        }

        const headers = [
            'Student ID', 'Name', 'Class', 'Monthly Fee', 'Total Submitted', 
            'Remaining', 'Last Payment', 'Payment Count'
        ];

        const data = students.map(student => [
            student.id,
            student.name,
            student.class,
            student.monthlyFee,
            student.totalFeesSubmitted,
            student.remainingFees,
            student.feeHistory && student.feeHistory.length > 0 ? 
                AIMSUtils.formatDate(student.feeHistory[student.feeHistory.length - 1].submittedAt) : 'Never',
            student.feeHistory ? student.feeHistory.length : 0
        ]);

        return [headers, ...data];
    }

    // Export to Excel
    exportToExcel(data, filename) {
        const worksheet = XLSX.utils.aoa_to_sheet(data);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Export Data');
        
        XLSX.writeFile(workbook, `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`);
    }

    // Update export options
    updateExportOptions(exportType) {
        const dateRangeGroup = document.getElementById('dateRangeGroup');
        const classFilterGroup = document.getElementById('classFilterGroup');

        if (dateRangeGroup) {
            dateRangeGroup.style.display = exportType === 'finance' || exportType === 'fees' ? 'block' : 'none';
        }

        if (classFilterGroup) {
            classFilterGroup.style.display = exportType === 'students' || exportType === 'fees' ? 'block' : 'none';
        }
    }

    // Initialize date range
    initializeDateRange() {
        const dateRange = document.getElementById('dateRange');
        if (dateRange) {
            const currentYear = new Date().getFullYear();
            const options = [
                { value: 'all', text: 'All Time' },
                { value: 'current_month', text: 'Current Month' },
                { value: 'last_month', text: 'Last Month' },
                { value: 'current_year', text: 'Current Year' },
                { value: 'last_year', text: 'Last Year' }
            ];

            dateRange.innerHTML = options.map(option => 
                `<option value="${option.value}">${option.text}</option>`
            ).join('');
        }
    }

    // Generate class filter options
    generateClassFilterOptions() {
        const classFilter = document.getElementById('classFilter');
        if (classFilter) {
            const classes = AIMSUtils.generateClassOptions();
            classFilter.innerHTML = `
                <option value="all">All Classes</option>
                ${classes.map(cls => `<option value="${cls}">${cls}</option>`).join('')}
            `;
        }
    }

    // Show upload loading
    showUploadLoading(show) {
        const uploadBtn = document.getElementById('uploadBtn');
        if (uploadBtn) {
            if (show) {
                uploadBtn.innerHTML = '<span class="loading-spinner"></span> Processing...';
                uploadBtn.disabled = true;
            } else {
                uploadBtn.innerHTML = '<i class="fas fa-upload me-2"></i>Upload & Import';
                uploadBtn.disabled = false;
            }
        }
    }

    // Show export loading
    showExportLoading(show) {
        const exportBtn = document.getElementById('exportBtn');
        if (exportBtn) {
            if (show) {
                exportBtn.innerHTML = '<span class="loading-spinner"></span> Exporting...';
                exportBtn.disabled = true;
            } else {
                exportBtn.innerHTML = '<i class="fas fa-download me-2"></i>Generate Excel';
                exportBtn.disabled = false;
            }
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

// Create global Excel manager instance
const excelManager = new ExcelManager();

// Make available globally
window.excelManager = excelManager;