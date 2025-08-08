class ContentScriptController {
  constructor() {
    this.dataExtractor = new AppleDataExtractor();
    this.excelGenerator = new ExcelGenerator();
    this.setupMessageListener();
  }
  
  setupMessageListener() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      switch (message.action) {
        case 'checkPage':
          this.handleCheckPage(sendResponse);
          break;
        case 'startExtraction':
          this.handleStartExtraction(message.config, sendResponse);
          break;
        case 'generateExcel':
          this.handleGenerateExcel(message.data, message.includeIcons, sendResponse);
          break;
      }
      
      return true;
    });
  }
  
  handleCheckPage(sendResponse) {
    try {
      const isValidPage = this.dataExtractor.isValidApplePage();
      const recordsCount = isValidPage ? this.dataExtractor.getCurrentRecordsCount() : 0;
      
      sendResponse({
        isValidPage: isValidPage,
        recordsCount: recordsCount
      });
    } catch (error) {
      console.error('检查页面失败:', error);
      sendResponse({
        isValidPage: false,
        recordsCount: 0,
        error: error.message
      });
    }
  }
  
  async handleStartExtraction(config, sendResponse) {
    try {
      sendResponse({ success: true, message: '开始提取数据' });
      
      const progressCallback = (percentage, text) => {
        chrome.runtime.sendMessage({
          action: 'updateProgress',
          percentage: percentage,
          text: text
        });
      };
      
      const extractedData = await this.dataExtractor.extractAllData(config, progressCallback);
      
      chrome.runtime.sendMessage({
        action: 'extractionComplete',
        data: extractedData
      });
      
    } catch (error) {
      console.error('数据提取失败:', error);
      chrome.runtime.sendMessage({
        action: 'extractionError',
        error: error.message
      });
    }
  }
  
  async handleGenerateExcel(data, includeIcons, sendResponse) {
    try {
      const buffer = await this.excelGenerator.generateExcelFile(data, includeIcons);
      
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      
      const url = URL.createObjectURL(blob);
      
      sendResponse({
        success: true,
        downloadUrl: url
      });
      
    } catch (error) {
      console.error('生成Excel失败:', error);
      sendResponse({
        success: false,
        error: error.message
      });
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.contentController = new ContentScriptController();
  });
} else {
  window.contentController = new ContentScriptController();
}