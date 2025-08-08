class PopupController {
  constructor() {
    this.extractedData = null;
    this.isExtracting = false;
    
    this.initializeElements();
    this.bindEvents();
    this.checkPageStatus();
  }
  
  initializeElements() {
    this.pageStatus = document.getElementById('page-status');
    this.recordsCount = document.getElementById('records-count');
    this.includeIcons = document.getElementById('include-icons');
    this.autoScroll = document.getElementById('auto-scroll');
    this.extractBtn = document.getElementById('extract-btn');
    this.exportBtn = document.getElementById('export-btn');
    this.progressSection = document.getElementById('progress-section');
    this.progressFill = document.getElementById('progress-fill');
    this.progressText = document.getElementById('progress-text');
    this.resultSection = document.getElementById('result-section');
    this.totalCount = document.getElementById('total-count');
    
    // 日期筛选相关元素
    this.dateButtons = document.querySelectorAll('.date-btn');
    this.customDaysInput = document.getElementById('custom-days');
    this.selectedDays = 1; // 默认选择1天
  }
  
  bindEvents() {
    this.extractBtn.addEventListener('click', () => this.startExtraction());
    this.exportBtn.addEventListener('click', () => this.exportToExcel());
    
    // 日期筛选按钮事件
    this.dateButtons.forEach(button => {
      button.addEventListener('click', () => this.handleDateButtonClick(button));
    });
    
    // 自定义天数输入事件
    this.customDaysInput.addEventListener('input', () => this.handleCustomDaysInput());
    this.customDaysInput.addEventListener('change', () => this.handleCustomDaysChange());
  }
  
  async checkPageStatus() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const tab = tabs[0];
      
      if (!tab.url.includes('reportaproblem.apple.com')) {
        this.updatePageStatus('error', '❌', '请在Apple报告问题页面使用此插件');
        return;
      }
      
      const response = await chrome.tabs.sendMessage(tab.id, {
        action: 'checkPage'
      });
      
      if (response && response.isValidPage) {
        this.updatePageStatus('success', '✅', '页面已识别: Apple报告问题');
        this.extractBtn.disabled = false;
        
        if (response.recordsCount > 0) {
          this.showRecordsCount(response.recordsCount);
        }
      } else {
        this.updatePageStatus('error', '⚠️', '未检测到购买记录页面');
      }
    } catch (error) {
      console.error('检查页面状态失败:', error);
      this.updatePageStatus('error', '❌', '页面检测失败，请刷新重试');
    }
  }
  
  updatePageStatus(type, icon, text) {
    this.pageStatus.className = `status-item ${type}`;
    this.pageStatus.querySelector('.status-icon').textContent = icon;
    this.pageStatus.querySelector('.status-text').textContent = text;
  }
  
  showRecordsCount(count) {
    this.recordsCount.classList.remove('hidden');
    this.recordsCount.querySelector('strong').textContent = count;
  }
  
  handleDateButtonClick(clickedButton) {
    // 移除所有按钮的active状态
    this.dateButtons.forEach(button => {
      button.classList.remove('active');
    });
    
    // 添加当前按钮的active状态
    clickedButton.classList.add('active');
    
    // 获取选择的天数
    const days = clickedButton.getAttribute('data-days');
    
    if (days === 'all') {
      this.selectedDays = 'all';
    } else {
      this.selectedDays = parseInt(days);
    }
    
    // 清空自定义输入框
    this.customDaysInput.value = '';
    
    console.log('选择日期范围:', this.selectedDays === 'all' ? '全部' : `${this.selectedDays}天`);
  }
  
  handleCustomDaysInput() {
    const value = parseInt(this.customDaysInput.value);
    
    if (value && value > 0) {
      // 移除所有按钮的active状态
      this.dateButtons.forEach(button => {
        button.classList.remove('active');
      });
    }
  }
  
  handleCustomDaysChange() {
    const value = parseInt(this.customDaysInput.value);
    
    if (value && value > 0 && value <= 365) {
      this.selectedDays = value;
      console.log('自定义日期范围:', this.selectedDays + '天');
    } else if (value > 365) {
      this.customDaysInput.value = 365;
      this.selectedDays = 365;
      alert('最大支持365天');
    }
  }
  
  async startExtraction() {
    if (this.isExtracting) return;
    
    this.isExtracting = true;
    this.extractBtn.disabled = true;
    this.extractBtn.textContent = '提取中...';
    this.showProgress(0, '开始提取数据...');
    
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const tab = tabs[0];
      
      const config = {
        includeIcons: this.includeIcons.checked,
        autoScroll: this.autoScroll.checked,
        maxScrollAttempts: 50,
        scrollDelay: 1000,
        imageTimeout: 10000,
        batchSize: 10,
        filterDays: this.selectedDays
      };
      
      chrome.tabs.sendMessage(tab.id, {
        action: 'startExtraction',
        config: config
      });
      
    } catch (error) {
      console.error('开始提取失败:', error);
      this.showError('提取失败: ' + error.message);
      this.resetExtractButton();
    }
  }
  
  async exportToExcel() {
    if (!this.extractedData) {
      alert('请先提取数据');
      return;
    }
    
    try {
      this.exportBtn.disabled = true;
      this.exportBtn.textContent = '导出中...';
      
      const response = await chrome.runtime.sendMessage({
        action: 'exportToExcel',
        data: this.extractedData,
        includeIcons: this.includeIcons.checked
      });
      
      if (response.success) {
        this.showSuccess('Excel文件已下载完成');
      } else {
        throw new Error(response.error);
      }
      
    } catch (error) {
      console.error('导出Excel失败:', error);
      this.showError('导出失败: ' + error.message);
    } finally {
      this.exportBtn.disabled = false;
      this.exportBtn.innerHTML = '<span class="btn-icon">📁</span>导出Excel';
    }
  }
  
  showProgress(percentage, text) {
    this.progressSection.classList.remove('hidden');
    this.progressFill.style.width = percentage + '%';
    this.progressText.textContent = text;
  }
  
  hideProgress() {
    this.progressSection.classList.add('hidden');
  }
  
  showSuccess(message) {
    this.hideProgress();
    this.resultSection.classList.remove('hidden');
    this.resultSection.querySelector('.result-item span').textContent = message;
    this.exportBtn.disabled = false;
  }
  
  showError(message) {
    this.hideProgress();
    this.updatePageStatus('error', '❌', message);
    this.resetExtractButton();
  }
  
  resetExtractButton() {
    this.isExtracting = false;
    this.extractBtn.disabled = false;
    this.extractBtn.innerHTML = '<span class="btn-icon">🔍</span>开始提取数据';
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'updateProgress') {
    if (window.popupController) {
      window.popupController.showProgress(message.percentage, message.text);
    }
  } else if (message.action === 'extractionComplete') {
    if (window.popupController) {
      window.popupController.extractedData = message.data;
      window.popupController.totalCount.textContent = message.data.length;
      window.popupController.showSuccess('✅ 数据提取完成!');
      window.popupController.resetExtractButton();
    }
  } else if (message.action === 'extractionError') {
    if (window.popupController) {
      window.popupController.showError(message.error);
    }
  }
});

document.addEventListener('DOMContentLoaded', () => {
  window.popupController = new PopupController();
});