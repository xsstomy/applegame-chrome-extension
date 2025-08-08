class AppleDataExtractor {
  constructor() {
    this.SELECTORS = {
      container: '.purchases.empty',
      purchaseItem: '.purchase.loaded.collapsed, .purchase.loaded',
      date: '.invoice-date',
      orderId: '.second-element span',
      totalAmount: '.third-element .invoice-amount',
      appIcon: '.pli-artwork img',
      appName: '.pli-title div[aria-label]',
      publisher: '.pli-publisher',
      price: '.pli-price span'
    };
    
    this.extractedApps = [];
    this.isExtracting = false;
  }
  
  // 解析中文日期格式为Date对象
  parseChineseDate(dateString) {
    try {
      // 处理格式如 "2025年8月8日"
      const match = dateString.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
      if (match) {
        const year = parseInt(match[1]);
        const month = parseInt(match[2]) - 1; // 月份从0开始
        const day = parseInt(match[3]);
        return new Date(year, month, day);
      }
      
      // 如果匹配失败，尝试直接解析
      return new Date(dateString);
    } catch (error) {
      console.error('日期解析失败:', dateString, error);
      return null;
    }
  }
  
  // 检查日期是否在筛选范围内
  isDateInRange(dateString, filterDays) {
    if (filterDays === 'all') {
      return true;
    }
    
    const purchaseDate = this.parseChineseDate(dateString);
    if (!purchaseDate) {
      return true; // 如果解析失败，保留数据
    }
    
    const currentDate = new Date();
    const daysDifference = Math.ceil((currentDate - purchaseDate) / (1000 * 60 * 60 * 24));
    
    return daysDifference <= filterDays;
  }
  
  isValidApplePage() {
    const container = document.querySelector(this.SELECTORS.container);
    const purchaseItems = document.querySelectorAll(this.SELECTORS.purchaseItem);
    
    return container !== null && purchaseItems.length > 0;
  }
  
  getCurrentRecordsCount() {
    const purchaseItems = document.querySelectorAll(this.SELECTORS.purchaseItem);
    return purchaseItems.length;
  }
  
  async extractAllData(config, progressCallback) {
    if (this.isExtracting) {
      throw new Error('数据提取正在进行中');
    }
    
    this.isExtracting = true;
    this.extractedApps = [];
    
    try {
      if (config.autoScroll) {
        await this.loadAllRecords(config, progressCallback);
      }
      
      await this.extractAppsData(config, progressCallback);
      
      if (config.includeIcons) {
        await this.loadAppIcons(config, progressCallback);
      }
      
      return this.extractedApps;
    } finally {
      this.isExtracting = false;
    }
  }
  
  async loadAllRecords(config, progressCallback) {
    let previousCount = 0;
    let currentCount = this.getCurrentRecordsCount();
    let attemptCount = 0;
    
    progressCallback(5, '正在滚动加载所有购买记录...');
    
    while (attemptCount < config.maxScrollAttempts) {
      previousCount = currentCount;
      
      window.scrollTo(0, document.body.scrollHeight);
      
      await this.sleep(config.scrollDelay);
      
      currentCount = this.getCurrentRecordsCount();
      
      if (currentCount === previousCount) {
        attemptCount++;
      } else {
        attemptCount = 0;
      }
      
      const progress = Math.min(20, 5 + (attemptCount / config.maxScrollAttempts) * 15);
      progressCallback(progress, `加载中... 当前记录数: ${currentCount}`);
    }
    
    progressCallback(20, `加载完成，共找到 ${currentCount} 条记录`);
  }
  
  async extractAppsData(config, progressCallback) {
    const purchaseItems = document.querySelectorAll(this.SELECTORS.purchaseItem);
    const totalItems = purchaseItems.length;
    
    const filterText = config.filterDays === 'all' ? '全部' : `最近${config.filterDays}天`;
    progressCallback(25, `开始提取应用信息 (${filterText})...`);
    
    let filteredCount = 0;
    
    for (let i = 0; i < purchaseItems.length; i++) {
      const item = purchaseItems[i];
      
      try {
        const appData = this.extractAppFromItem(item);
        if (appData) {
          // 应用日期筛选
          if (this.isDateInRange(appData.date, config.filterDays)) {
            this.extractedApps.push(appData);
            filteredCount++;
          }
        }
      } catch (error) {
        console.error('提取应用数据失败:', error, item);
      }
      
      const progress = 25 + ((i + 1) / totalItems) * 25;
      progressCallback(progress, `提取应用信息: ${i + 1}/${totalItems} (已筛选: ${filteredCount})`);
      
      if (i % 10 === 0) {
        await this.sleep(100);
      }
    }
    
    const filterSummary = config.filterDays === 'all' ? 
      `应用信息提取完成，共 ${this.extractedApps.length} 个应用` :
      `应用信息提取完成，共 ${this.extractedApps.length} 个应用 (最近${config.filterDays}天)`;
    
    progressCallback(50, filterSummary);
    console.log('日期筛选结果:', filterSummary);
  }
  
  extractAppFromItem(item) {
    const getTextContent = (selector, defaultValue = '') => {
      const element = item.querySelector(selector);
      return element ? element.textContent.trim() : defaultValue;
    };
    
    const getAttributeValue = (selector, attribute, defaultValue = '') => {
      const element = item.querySelector(selector);
      return element ? element.getAttribute(attribute) || defaultValue : defaultValue;
    };
    
    const date = getTextContent(this.SELECTORS.date);
    const orderId = getTextContent(this.SELECTORS.orderId);
    const totalAmount = getTextContent(this.SELECTORS.totalAmount);
    const appName = getTextContent(this.SELECTORS.appName);
    const publisher = getTextContent(this.SELECTORS.publisher);
    const price = getTextContent(this.SELECTORS.price);
    const iconUrl = getAttributeValue(this.SELECTORS.appIcon, 'src');
    
    if (!appName) {
      return null;
    }
    
    return {
      date: date,
      orderId: orderId,
      appName: appName,
      publisher: publisher,
      price: price || '免费',
      totalAmount: totalAmount,
      iconUrl: iconUrl,
      iconData: null
    };
  }
  
  async loadAppIcons(config, progressCallback) {
    const totalApps = this.extractedApps.length;
    let loadedCount = 0;
    
    progressCallback(55, '开始下载应用图标...');
    
    const batches = this.chunkArray(this.extractedApps, config.batchSize);
    
    for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
      const batch = batches[batchIndex];
      
      const promises = batch.map(async (app) => {
        if (app.iconUrl) {
          try {
            app.iconData = await this.downloadAndConvertImage(app.iconUrl, config.imageTimeout);
            loadedCount++;
          } catch (error) {
            console.error('下载图标失败:', app.appName, error);
            loadedCount++;
          }
        } else {
          loadedCount++;
        }
      });
      
      await Promise.all(promises);
      
      const progress = 55 + ((loadedCount / totalApps) * 35);
      progressCallback(progress, `下载图标: ${loadedCount}/${totalApps}`);
      
      if (batchIndex < batches.length - 1) {
        await this.sleep(500);
      }
    }
    
    progressCallback(90, '图标下载完成');
  }
  
  async downloadAndConvertImage(imageUrl, timeout) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const timeoutId = setTimeout(() => {
        reject(new Error('图片下载超时'));
      }, timeout);
      
      img.onload = () => {
        clearTimeout(timeoutId);
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          
          canvas.width = 60;
          canvas.height = 60;
          
          ctx.drawImage(img, 0, 0, 60, 60);
          
          const base64Data = canvas.toDataURL('image/png');
          resolve(base64Data);
        } catch (error) {
          reject(error);
        }
      };
      
      img.onerror = () => {
        clearTimeout(timeoutId);
        reject(new Error('图片加载失败'));
      };
      
      img.crossOrigin = 'anonymous';
      img.src = imageUrl;
    });
  }
  
  chunkArray(array, chunkSize) {
    const chunks = [];
    for (let i = 0; i < array.length; i += chunkSize) {
      chunks.push(array.slice(i, i + chunkSize));
    }
    return chunks;
  }
  
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

window.AppleDataExtractor = AppleDataExtractor;