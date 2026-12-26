// 文件处理模块

// 预览分页：每页显示行数（与后端一致，后续分页请求按此页大小）
const PREVIEW_PAGE_SIZE = 50;

// Excel分页状态管理
let excelCurrentPage = 1;
let excelTotalPages = 1;
let excelTotalRows = 0;
let currentSheetName = null;

// 显示Excel预览
function displayExcelPreview(excelData) {
    const uploadPrompt = document.getElementById('upload-prompt');
    const excelPreview = document.getElementById('excel-preview');
    const excelFileName = document.getElementById('excel-file-name');
    const sheetTabs = document.getElementById('sheet-tabs');
    const excelTable = document.getElementById('excel-table');
    
    if (!uploadPrompt || !excelPreview || !excelFileName || !sheetTabs || !excelTable) {
        return;
    }
    
    // 隐藏上传提示，显示预览
    uploadPrompt.style.display = 'none';
    excelPreview.style.display = 'flex';
    
    // 更新文件名
    excelFileName.textContent = excelData.fileName || 'Excel文件';
    
    // 更新工作表标签
    sheetTabs.innerHTML = '';
    
    if (excelData.excelData && excelData.excelData.sheets) {
        excelData.excelData.sheets.forEach((sheet, index) => {
            const tab = document.createElement('button');
            tab.className = 'sheet-tab' + (index === 0 ? ' active' : '');
            tab.textContent = sheet.name || `Sheet${index + 1}`;
            tab.addEventListener('click', () => {
                // 切换工作表
                switchSheet(sheet, index);
                
                // 更新标签状态
                document.querySelectorAll('.sheet-tab').forEach(t => {
                    t.classList.remove('active');
                });
                tab.classList.add('active');
            });
            
            sheetTabs.appendChild(tab);
        });
        
        // 显示第一个工作表
        if (excelData.excelData.sheets.length > 0) {
            switchSheet(excelData.excelData.sheets[0], 0);
        }
    }
    
    // 更新文件状态
    if (typeof APP_STATE !== 'undefined' && APP_STATE) {
        APP_STATE.currentFile = {
            id: excelData.fileId,
            name: excelData.fileName,
            size: excelData.fileSize,
            data: excelData
        };
    }

    // 触发Excel文件加载完成事件
    document.dispatchEvent(new CustomEvent('excelFileLoaded', {
        detail: {
            fileId: excelData.fileId,
            fileName: excelData.fileName,
            sheetCount: excelData.excelData?.sheets?.length || 0
        }
    }));
}

// 切换工作表
function switchSheet(sheet, index) {
    const excelTable = document.getElementById('excel-table');
    if (!excelTable) return;
    
    // 更新当前工作表信息
    currentSheetName = sheet.name;
    excelCurrentPage = sheet.currentPage || 1;
    excelTotalPages = sheet.totalPages || 1;
    excelTotalRows = sheet.totalRows || 0;
    
    // 空工作表会提前返回，先刷新分页，避免沿用上个工作表的页码。
    displayExcelPagination();
    excelTable.innerHTML = '';
    
    if (!sheet.data || sheet.data.length === 0) {
        // 空工作表
        const row = document.createElement('tr');
        const cell = document.createElement('td');
        const colCount = sheet.colCount ?? sheet.columns ?? 1;
        cell.colSpan = Math.max(colCount, 1);
        cell.textContent = '空工作表';
        cell.style.textAlign = 'center';
        cell.style.color = '#6c757d';
        row.appendChild(cell);
        excelTable.appendChild(row);
        return;
    }
    
    // 创建表格结构（类似Excel的布局）
    const headerRow = document.createElement('tr');
    
    // 左上角空白单元格（类似Excel的A1位置）
    const cornerCell = document.createElement('th');
    cornerCell.className = 'corner-cell';
    cornerCell.textContent = '';
    headerRow.appendChild(cornerCell);
    
    // 创建列号表头（A, B, C, ...）
    const colCount = Math.max(sheet.colCount ?? sheet.columns?.length ?? 1, sheet.data[0] ? sheet.data[0].length : 1);
    for (let col = 0; col < colCount; col++) {
        const th = document.createElement('th');
        th.className = 'column-header';
        th.textContent = sheet.columns && sheet.columns[col] ? sheet.columns[col] : getColumnLetter(col);
        headerRow.appendChild(th);
    }
    excelTable.appendChild(headerRow);
    
    // 创建数据行（只显示当前页数据）
    const startRow = (excelCurrentPage - 1) * PREVIEW_PAGE_SIZE;
    for (let rowIndex = 0; rowIndex < sheet.data.length; rowIndex++) {
        const row = document.createElement('tr');
        
        // 添加行号单元格（显示实际行号，不是当前页的行号）
        const rowHeader = document.createElement('th');
        rowHeader.className = 'row-header';
        rowHeader.textContent = (startRow + rowIndex + 1).toString();
        row.appendChild(rowHeader);
        
        // 添加数据单元格
        if (sheet.data[rowIndex]) {
            sheet.data[rowIndex].forEach((cellData, colIndex) => {
                const td = document.createElement('td');
                td.textContent = cellData || '';
                
                // 限制单元格内容长度
                if (td.textContent.length > 100) {
                    td.textContent = td.textContent.substring(0, 100) + '...';
                    td.title = cellData;
                }
                
                row.appendChild(td);
            });
        }
        
        // 如果数据列数不足，补充空单元格
        const currentCols = sheet.data[rowIndex] ? sheet.data[rowIndex].length : 0;
        for (let col = currentCols; col < colCount; col++) {
            const td = document.createElement('td');
            td.textContent = '';
            row.appendChild(td);
        }
        
        excelTable.appendChild(row);
    }
}

// 显示Excel分页控件
function displayExcelPagination() {
    renderPreviewPagination('excel-pagination', excelCurrentPage, excelTotalPages, excelTotalRows, loadExcelPage);
}

// 加载Excel指定页数据
async function loadExcelPage(pageNumber) {
    if (!APP_STATE.currentFile || !APP_STATE.currentFile.id) {
        console.warn('没有当前文件');
        return;
    }
    
    try {
        showLoading('加载中...');
        
        const response = await FileAPI.previewExcel(APP_STATE.currentFile.id, pageNumber, PREVIEW_PAGE_SIZE);
        
        if (response.success && response.result && response.result.excelData && response.result.excelData.sheets) {
            // 找到当前工作表
            const sheets = response.result.excelData.sheets;
            const currentSheet = sheets.find(s => s.name === currentSheetName);
            
            if (currentSheet) {
                switchSheet(currentSheet, sheets.indexOf(currentSheet));
            }
        }
    } catch (error) {
        console.error('加载Excel页面失败:', error);
        showMessage('加载失败: ' + error.message, 'error');
    } finally {
        hideLoading();
    }
}

// 将列索引转换为Excel列号（A, B, C, ...）
function getColumnLetter(colIndex) {
    let result = '';
    let index = colIndex;
    
    while (index >= 0) {
        result = String.fromCharCode(65 + (index % 26)) + result;
        index = Math.floor(index / 26) - 1;
    }
    
    return result || 'A';
}

// 验证文件类型
function validateFileType(file) {
    const allowedTypes = CONFIG.UPLOAD.ALLOWED_TYPES || ['.xlsx'];
    const fileName = file.name.toLowerCase();
    return allowedTypes.some(type => fileName.endsWith(type));
}

// 验证文件大小
function validateFileSize(file) {
    const maxSize = CONFIG.UPLOAD.MAX_FILE_SIZE || 10 * 1024 * 1024; // 默认10MB
    return file.size <= maxSize;
}

// 格式化文件大小
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// 处理文件上传
async function handleFileUpload(file) {
    // 验证文件类型
    if (!validateFileType(file)) {
        showMessage('仅支持.xlsx格式的Excel文件', 'error');
        return;
    }
    
    // 验证文件大小
    if (!validateFileSize(file)) {
        showMessage(`文件大小不能超过${formatFileSize(CONFIG.UPLOAD.MAX_FILE_SIZE)}`, 'error');
        return;
    }
    
    if (APP_STATE.ui.isUploading || document.getElementById('upload-btn').disabled) return;
    APP_STATE.ui.isUploading = true;
    updateUploadButtonState();
    try {
        // 选中合法文件后才创建会话，取消文件选择不会留下空会话。
        if (!APP_STATE.currentSession?.id) {
            if (!document.getElementById('model-select').value) {
                showMessage('暂无可用模型，请检查模型配置', 'warning');
                return;
            }
            await window.createNewSession();
            if (!APP_STATE.currentSession?.id) return;
        }
        const session = APP_STATE.currentSession;
        showLoading('上传文件中...');
        
        // 1. 上传文件信息
        const fileInfo = {
            filename: file.name,
            fileSize: file.size,
            fileExt: 'xlsx'
        };
        
        const fileInfoResponse = await FileAPI.uploadFileInfo(fileInfo);
        
        if (!fileInfoResponse.success) {
            throw new Error(fileInfoResponse.message || '上传文件信息失败');
        }
        
        const fileId = fileInfoResponse.result.fileId;
        
        // 2. 上传文件数据
        const uploadResponse = await FileAPI.uploadFile(file, fileId);
        
        if (!uploadResponse.success) {
            throw new Error(uploadResponse.message || '上传文件数据失败');
        }
        
        // 预览不可用时仍保留已上传的文件名，不沿用上一个文件的表格。
        const previewResponse = await FileAPI.previewExcel(fileId).catch(() => null);
        if (session !== APP_STATE.currentSession) return;
        const preview = previewResponse?.success && previewResponse.result;
        displayExcelPreview({
            ...preview,
            fileId,
            fileName: preview?.fileName || file.name,
            fileSize: preview?.fileSize || file.size
        });
        switchTab('file-preview');
        if (!preview) {
            document.getElementById('excel-table').textContent = '暂时无法预览此工作簿';
            document.getElementById('excel-pagination').replaceChildren();
        }

        const mapping = await FileAPI.handleFileChatSessionMap(fileId, session.id);
        if (mapping?.success) {
            session.fileId = fileId;
            if (preview) showMessage('文件上传成功', 'success');
            else showMessage('已上传文件，暂时无法预览', 'warning');
        } else {
            showMessage('文件已上传，但未能关联会话，请重试', 'warning');
        }
    } catch (error) {
        console.error('文件上传失败:', error);
        showMessage(`文件上传失败: ${error.message}`, 'error');
    } finally {
        APP_STATE.ui.isUploading = false;
        updateUploadButtonState();
        hideLoading();
    }
}

// 处理上传按钮点击
function handleUploadButtonClick(e) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }
    
    const fileInput = document.getElementById('file-upload');
    if (!fileInput) {
        return;
    }
    
    // 如果文件输入框已经有文件，先清空
    if (fileInput.value) {
        fileInput.value = '';
    }
    
    // 直接触发文件选择对话框
    fileInput.click();
}

// 处理文件输入变化
function handleFileInputChange(e) {
    const file = e.target.files[0];
    if (!file) {
        return;
    }
    
    // 立即清空文件输入，防止重复触发
    e.target.value = '';
    
    // 直接处理文件上传，不需要setTimeout
    handleFileUpload(file);
}

// 每个会话只关联一个文件，模型、发送和会话创建仍由原有模块控制。
function updateUploadButtonState() {
    const button = document.getElementById('upload-btn');
    const linked = Boolean(APP_STATE.currentSession?.fileId);
    if (!APP_STATE.currentSession?.isDatabase && APP_STATE.currentSession?.sessionType !== 'database') {
        APP_STATE.excelSession = APP_STATE.currentSession;
    }
    button.disabled = APP_STATE.ui.isUploading || linked;
    button.title = linked ? '新建会话后可以上传其他文件' : '上传 .xlsx 文件，最大 10 MB';
}

// 使用同一入口处理拖放和选择文件。初始化可能由页面和应用各触发一次。
function initFileFunctions() {
    const button = document.getElementById('upload-btn');
    const zone = document.getElementById('chat-page');
    if (zone.dataset.uploadReady) return;
    zone.dataset.uploadReady = 'true';
    button.addEventListener('click', handleUploadButtonClick);
    document.getElementById('file-upload').addEventListener('change', handleFileInputChange);
    updateUploadButtonState();
    zone.addEventListener('dragover', event => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        zone.classList.toggle('dragging', !button.disabled);
    });
    zone.addEventListener('dragleave', event => {
        if (!zone.contains(event.relatedTarget)) zone.classList.remove('dragging');
    });
    zone.addEventListener('drop', event => {
        event.preventDefault();
        zone.classList.remove('dragging');
        const file = event.dataTransfer.files[0];
        if (!file) return;
        if (button.disabled) showMessage(button.title, 'warning');
        else handleFileUpload(file);
    });
}

document.addEventListener('DOMContentLoaded', initFileFunctions);
