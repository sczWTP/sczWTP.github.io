// 应用主程序
class CocoCompress {
    constructor() {
        this.currentLang = 'zh-CN';
        this.compressFiles = [];
        this.isProcessing = false;
        
        // 初始化应用
        this.init();
    }

    // 初始化
    init() {
        this.bindEvents();
        this.loadLanguage();
        this.updateUI();
    }

    // 绑定事件
    bindEvents() {
        // 语言切换
        document.querySelectorAll('.lang-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchLanguage(e.target.dataset.lang);
            });
        });

        // 压缩文件上传
        const compressUploadArea = document.getElementById('compress-upload-area');
        const compressFileInput = document.getElementById('compress-file-input');
        
        // 拖拽事件
        compressUploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            compressUploadArea.classList.add('dragover');
        });

        compressUploadArea.addEventListener('dragleave', () => {
            compressUploadArea.classList.remove('dragover');
        });

        compressUploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            compressUploadArea.classList.remove('dragover');
            this.handleFiles(e.dataTransfer.files);
        });

        // 文件选择
        compressFileInput.addEventListener('change', (e) => {
            this.handleFiles(e.target.files);
        });

        // 浏览按钮
        document.querySelectorAll('.browse-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.getElementById('compress-file-input').click();
            });
        });

        // 压缩按钮
        document.getElementById('compress-btn').addEventListener('click', () => {
            this.compressFilesAction();
        });

        // 清空按钮
        document.getElementById('clear-compress-btn').addEventListener('click', () => {
            this.clearFiles();
        });
    }

    // 切换语言
    switchLanguage(lang) {
        this.currentLang = lang;
        localStorage.setItem('coco-lang', lang);
        this.loadLanguage();
        this.updateUI();
    }

    // 加载语言设置
    loadLanguage() {
        const savedLang = localStorage.getItem('coco-lang');
        if (savedLang && locales[savedLang]) {
            this.currentLang = savedLang;
        }
        
        // 更新语言按钮状态
        document.querySelectorAll('.lang-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.lang === this.currentLang);
        });
    }

    // 更新UI文本
    updateUI() {
        const elements = document.querySelectorAll('[data-i18n]');
        elements.forEach(el => {
            const key = el.dataset.i18n;
            if (locales[this.currentLang][key]) {
                el.textContent = locales[this.currentLang][key];
            }
        });
        
        // 更新页面标题
        document.title = `${locales[this.currentLang].app_name} - ${locales[this.currentLang].app_name}`;
    }

    // 处理文件
    handleFiles(files) {
        this.addCompressFiles(files);
    }

    // 添加压缩文件
    addCompressFiles(files) {
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            // 检查文件大小（限制为100MB）
            if (file.size > 100 * 1024 * 1024) {
                this.showMessage(locales[this.currentLang].file_too_large, 'error');
                continue;
            }
            this.compressFiles.push(file);
        }
        this.renderFileList();
    }

    // 渲染文件列表
    renderFileList() {
        const fileList = document.getElementById('compress-file-list');
        
        if (this.compressFiles.length === 0) {
            fileList.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📁</div><p data-i18n="please_select_file">请选择文件</p></div>';
            this.updateUI();
            return;
        }
        
        let html = '';
        this.compressFiles.forEach((file, index) => {
            html += `
                <div class="file-item">
                    <div class="file-info">
                        <div class="file-icon">📄</div>
                        <div class="file-details">
                            <div class="file-name">${file.name}</div>
                            <div class="file-size">${this.formatFileSize(file.size)}</div>
                        </div>
                    </div>
                    <button class="remove-file" onclick="app.removeFile(${index})" title="${locales[this.currentLang].remove}">🗑️</button>
                </div>
            `;
        });
        
        fileList.innerHTML = html;
    }

    // 移除文件
    removeFile(index) {
        this.compressFiles.splice(index, 1);
        this.renderFileList();
    }

    // 清空文件
    clearFiles() {
        this.compressFiles = [];
        this.renderFileList();
    }

    // 格式化文件大小
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    // 压缩文件操作
    async compressFilesAction() {
        if (this.compressFiles.length === 0) {
            this.showMessage(locales[this.currentLang].please_select_file, 'error');
            return;
        }
        
        if (this.isProcessing) return;
        this.isProcessing = true;
        
        const format = document.getElementById('compress-format').value;
        const progressContainer = document.getElementById('compress-progress-container');
        const progressFill = document.getElementById('compress-progress-fill');
        const progressText = document.getElementById('compress-progress-text');
        
        // 显示进度条
        progressContainer.style.display = 'block';
        progressFill.style.width = '0%';
        progressText.textContent = '0%';
        
        try {
            this.showMessage(locales[this.currentLang].compressing, 'info');
            
            let resultBlob;
            let fileName;
            
            switch (format) {
                case 'zip':
                    resultBlob = await this.compressToZip();
                    fileName = `compressed_${Date.now()}.zip`;
                    break;
                case 'jar':
                    resultBlob = await this.compressToZip(); // JAR 本质上是 ZIP 格式
                    fileName = `compressed_${Date.now()}.jar`;
                    break;
                case 'tar':
                    resultBlob = await this.compressToTar();
                    fileName = `compressed_${Date.now()}.tar`;
                    break;
                case '7z':
                    resultBlob = await this.compressTo7z();
                    fileName = `compressed_${Date.now()}.7z`;
                    break;
                default:
                    throw new Error(locales[this.currentLang].unsupported_format);
            }
            
            // 完成进度
            progressFill.style.width = '100%';
            progressText.textContent = '100%';
            
            // 下载文件
            this.downloadFile(resultBlob, fileName);
            this.showMessage(locales[this.currentLang].compression_success, 'success');
            
        } catch (error) {
            this.showMessage(`${locales[this.currentLang].error_occurred} ${error.message}`, 'error');
        } finally {
            this.isProcessing = false;
            // 延迟隐藏进度条
            setTimeout(() => {
                progressContainer.style.display = 'none';
            }, 1000);
        }
    }

    // 压缩为 ZIP
    async compressToZip() {
        const zip = new JSZip();
        
        for (let i = 0; i < this.compressFiles.length; i++) {
            const file = this.compressFiles[i];
            const arrayBuffer = await this.readFileAsArrayBuffer(file);
            zip.file(file.name, arrayBuffer);
            
            // 更新进度
            const progress = Math.floor(((i + 1) / this.compressFiles.length) * 100);
            this.updateProgress(progress);
        }
        
        return await zip.generateAsync({ type: 'blob' });
    }

    // 压缩为 TAR
    async compressToTar() {
        // 使用 fflate 库创建 TAR
        const { Tar } = fflate;
        const tar = new Tar();
        
        for (let i = 0; i < this.compressFiles.length; i++) {
            const file = this.compressFiles[i];
            const arrayBuffer = await this.readFileAsArrayBuffer(file);
            tar.add(file.name, new Uint8Array(arrayBuffer));
            
            // 更新进度
            const progress = Math.floor(((i + 1) / this.compressFiles.length) * 100);
            this.updateProgress(progress);
        }
        
        const tarBuffer = tar.finish();
        return new Blob([tarBuffer], { type: 'application/x-tar' });
    }

    // 压缩为 7z
    async compressTo7z() {
        try {
            this.showMessage('7z format is not fully supported yet, using ZIP instead', 'info');
            // 目前直接使用 ZIP 格式，因为 7z-wasm 库需要完整的配置
            const zip = new JSZip();
            
            for (let i = 0; i < this.compressFiles.length; i++) {
                const file = this.compressFiles[i];
                const arrayBuffer = await this.readFileAsArrayBuffer(file);
                zip.file(file.name, arrayBuffer);
                
                // 更新进度
                const progress = Math.floor(((i + 1) / this.compressFiles.length) * 100);
                this.updateProgress(progress);
            }
            
            return await zip.generateAsync({ type: 'blob' });
        } catch (error) {
            console.warn('7z compression failed, falling back to ZIP', error);
            return this.compressToZip();
        }
    }

    // 读取文件为 ArrayBuffer
    readFileAsArrayBuffer(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = reject;
            reader.readAsArrayBuffer(file);
        });
    }

    // 更新进度
    updateProgress(percentage) {
        const progressFill = document.getElementById('compress-progress-fill');
        const progressText = document.getElementById('compress-progress-text');
        
        progressFill.style.width = `${percentage}%`;
        progressText.textContent = `${percentage}%`;
    }

    // 下载文件
    downloadFile(blob, fileName) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // 显示消息
    showMessage(message, type = 'info') {
        const statusMessage = document.getElementById('status-message');
        statusMessage.textContent = message;
        statusMessage.className = `status-message ${type} show`;
        
        setTimeout(() => {
            statusMessage.classList.remove('show');
        }, 3000);
    }
}

// 初始化应用
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new CocoCompress();
});