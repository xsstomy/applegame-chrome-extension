class ExcelGenerator {
  constructor() {
    // SheetJS 库现在通过 manifest.json 预加载，直接使用全局对象
    this.XLSX = window.XLSX;
    this.validateLibrary();
  }
  
  validateLibrary() {
    if (!this.XLSX) {
      console.error('XLSX库未找到，请确保已正确加载');
      throw new Error('XLSX库未加载');
    }
    
    if (!this.XLSX.utils) {
      console.error('XLSX.utils未找到，库可能不完整');
      throw new Error('XLSX库不完整');
    }
    
    console.log('XLSX库验证成功，版本:', this.XLSX.version || '未知');
  }
  
  async generateExcelFile(appList, includeIcons = true) {
    try {
      console.log('开始生成Excel文件, 应用数量:', appList.length);
      
      // 使用预加载的 XLSX 库
      const wb = this.XLSX.utils.book_new();
      const wsData = this.prepareWorksheetData(appList, includeIcons);
      const ws = this.XLSX.utils.aoa_to_sheet(wsData);
    
      this.formatWorksheet(ws, appList.length, includeIcons);
      
      if (includeIcons) {
        await this.insertIcons(ws, appList);
      }
      
      this.XLSX.utils.book_append_sheet(wb, ws, 'App购买记录');
      
      console.log('工作簿创建完成, 开始生成Excel缓冲区');
      
      const excelBuffer = this.XLSX.write(wb, {
        bookType: 'xlsx',
        type: 'array',
        compression: true
      });
      
      console.log('Excel文件生成成功, 缓冲区大小:', excelBuffer.length);
      return excelBuffer;
      
    } catch (error) {
      console.error('Excel文件生成失败:', error);
      throw new Error('Excel生成失败: ' + error.message);
    }
  }
  
  prepareWorksheetData(appList, includeIcons) {
    const headers = includeIcons 
      ? ['购买日期', '订单号', '应用名称', '开发商', '价格', '图标', '总金额']
      : ['购买日期', '订单号', '应用名称', '开发商', '价格', '总金额'];
    
    const data = [headers];
    
    appList.forEach(app => {
      const row = [
        app.date,
        app.orderId,
        app.appName,
        app.publisher,
        app.price,
        ...(includeIcons ? [''] : []),
        app.totalAmount
      ];
      data.push(row);
    });
    
    return data;
  }
  
  formatWorksheet(ws, dataRowCount, includeIcons) {
    const range = this.XLSX.utils.decode_range(ws['!ref']);
    
    ws['!cols'] = includeIcons ? [
      { width: 12 },  // 购买日期
      { width: 18 },  // 订单号
      { width: 25 },  // 应用名称
      { width: 20 },  // 开发商
      { width: 10 },  // 价格
      { width: 10 },  // 图标
      { width: 12 }   // 总金额
    ] : [
      { width: 12 },  // 购买日期
      { width: 18 },  // 订单号
      { width: 25 },  // 应用名称
      { width: 20 },  // 开发商
      { width: 10 },  // 价格
      { width: 12 }   // 总金额
    ];
    
    if (includeIcons) {
      ws['!rows'] = [];
      for (let i = 0; i <= dataRowCount; i++) {
        ws['!rows'].push({ hpx: i === 0 ? 20 : 60 });
      }
    }
    
    for (let C = range.s.c; C <= range.e.c; C++) {
      const headerCell = this.XLSX.utils.encode_cell({ r: 0, c: C });
      if (ws[headerCell]) {
        ws[headerCell].s = {
          font: { bold: true },
          fill: { fgColor: { rgb: '4472C4' } },
          color: { rgb: 'FFFFFF' },
          alignment: { horizontal: 'center', vertical: 'center' }
        };
      }
    }
  }
  
  async insertIcons(ws, appList) {
    const iconColumnIndex = 5;
    
    for (let i = 0; i < appList.length; i++) {
      const app = appList[i];
      if (app.iconData) {
        try {
          const cellAddress = this.XLSX.utils.encode_cell({ r: i + 1, c: iconColumnIndex });
          
          ws[cellAddress] = {
            t: 's',
            v: '图标',
            s: {
              alignment: { horizontal: 'center', vertical: 'center' }
            }
          };
          
        } catch (error) {
          console.error('插入图标失败:', app.appName, error);
        }
      }
    }
  }
  
  createDownloadLink(buffer, filename) {
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    
    return { url, link };
  }
  
  generateFilename() {
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-');
    return `Apple购买记录_${dateStr}_${timeStr}.xlsx`;
  }
  
  // 调试方法：检查库是否正确加载
  checkLibraryStatus() {
    console.log('ExcelGenerator状态:');
    console.log('- XLSX:', !!this.XLSX);
    console.log('- window.XLSX:', !!window.XLSX);
    console.log('- XLSX === window.XLSX:', this.XLSX === window.XLSX);
    if (this.XLSX) {
      console.log('- XLSX.utils:', !!this.XLSX.utils);
      console.log('- XLSX.version:', this.XLSX.version || '未知');
      console.log('- XLSX.write:', typeof this.XLSX.write);
      console.log('- XLSX.utils.book_new:', typeof this.XLSX.utils.book_new);
      console.log('- XLSX.utils.aoa_to_sheet:', typeof this.XLSX.utils.aoa_to_sheet);
    }
  }
}

window.ExcelGenerator = ExcelGenerator;