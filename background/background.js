class BackgroundController {
  constructor() {
    this.setupMessageListener();
  }
  
  setupMessageListener() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      switch (message.action) {
        case 'exportToExcel':
          this.handleExportToExcel(message.data, message.includeIcons, sendResponse);
          break;
        case 'updateProgress':
        case 'extractionComplete':
        case 'extractionError':
          this.forwardMessageToPopup(message);
          break;
      }
      
      return true;
    });
  }
  
  async handleExportToExcel(appData, includeIcons, sendResponse) {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const tab = tabs[0];
      
      const result = await chrome.tabs.sendMessage(tab.id, {
        action: 'generateExcel',
        data: appData,
        includeIcons: includeIcons
      });
      
      if (result.success) {
        const filename = this.generateFilename();
        
        const downloadId = await chrome.downloads.download({
          url: result.downloadUrl,
          filename: filename,
          saveAs: true
        });
        
        sendResponse({
          success: true,
          downloadId: downloadId,
          filename: filename
        });
      } else {
        throw new Error(result.error);
      }
      
    } catch (error) {
      console.error('导出Excel失败:', error);
      sendResponse({
        success: false,
        error: error.message
      });
    }
  }
  
  forwardMessageToPopup(message) {
    chrome.runtime.sendMessage(message).catch(() => {
      console.log('Popup已关闭，无法转发消息');
    });
  }
  
  generateFilename() {
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-');
    return `Apple购买记录_${dateStr}_${timeStr}.xlsx`;
  }
}

const backgroundController = new BackgroundController();