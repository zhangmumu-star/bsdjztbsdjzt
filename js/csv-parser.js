var CsvParser = (function () {
  'use strict';

  var STORAGE_KEY = 'session_csvData';

  function parse(file) {
    var reader = new FileReader();
    reader.onload = function (e) {
      var buffer = e.target.result;
      var uint8 = new Uint8Array(buffer);
      var text;

      try {
        text = new TextDecoder('utf-8', { fatal: true }).decode(uint8);
      } catch (err) {
        text = new TextDecoder('gbk').decode(uint8);
      }

      processCSV(text, file);
    };
    reader.readAsArrayBuffer(file);
  }

  function processCSV(text, file) {
    var result = Papa.parse(text, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: false
    });

    if (result.errors.length > 0 && result.data.length === 0) {
      App.showToast('CSV 解析失败: ' + result.errors[0].message, 'error');
      return;
    }

    var fields = result.meta.fields || [];
    if (fields.length === 0) {
      App.showToast('CSV 文件没有检测到表头字段', 'error');
      return;
    }

    var data = result.data.map(function (row) {
      return cleanRow(row, fields);
    });

    if (data.length === 0) {
      App.showToast('CSV 文件没有数据行（只有表头）', 'error');
      return;
    }

    window.csvData = {
      fields: fields,
      data: data,
      rowCount: data.length,
      fileName: file.name
    };

    persistData(window.csvData);
    updateUI(file.name, fields, data.length);
    App.enableChat();
    App.showToast('CSV 解析成功，共 ' + data.length + ' 行数据', 'success');
  }

  function cleanRow(row, fields) {
    var cleaned = {};
    fields.forEach(function (field) {
      var val = row[field];
      if (val === undefined || val === null) {
        cleaned[field] = null;
        return;
      }

      val = String(val).trim();

      if (val === '/' || val === '') {
        cleaned[field] = null;
        return;
      }

      if (val.charAt(val.length - 1) === '%') {
        var num = parseFloat(val.slice(0, -1).replace(/,/g, ''));
        cleaned[field] = isNaN(num) ? null : num;
        return;
      }

      var numVal = parseFloat(val.replace(/,/g, ''));
      if (!isNaN(numVal) && isFinite(numVal)) {
        cleaned[field] = numVal;
        return;
      }

      cleaned[field] = val;
    });
    return cleaned;
  }

  function updateUI(fileName, fields, rowCount) {
    var dropZone = document.getElementById('drop-zone');
    var fileInfo = document.getElementById('file-info');
    var fieldList = document.getElementById('field-list');
    var fileNameEl = document.getElementById('file-name');
    var fileRowsEl = document.getElementById('file-rows');
    var fieldsEl = document.getElementById('fields');

    if (dropZone) dropZone.style.display = 'none';
    if (fileInfo) {
      fileInfo.classList.remove('hidden');
      if (fileNameEl) fileNameEl.textContent = fileName;
      if (fileRowsEl) fileRowsEl.textContent = '共 ' + rowCount + ' 行数据';
    }

    if (fieldList && fieldsEl) {
      fieldList.classList.remove('hidden');
      fieldsEl.innerHTML = '';
      fields.forEach(function (f) {
        var li = document.createElement('li');
        li.textContent = f;
        fieldsEl.appendChild(li);
      });
    }
  }

  function persistData(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      if (typeof App !== 'undefined') {
        App.showToast('数据量较大，会话无法自动保存，请使用导出功能', 'warning');
      }
    }
  }

  function setData(csvData) {
    window.csvData = csvData;
    persistData(csvData);
    updateUI(csvData.fileName, csvData.fields, csvData.rowCount);
  }

  function restoreFromStorage() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        var csvData = JSON.parse(saved);
        if (csvData && csvData.fields && csvData.data) {
          window.csvData = csvData;
          updateUI(csvData.fileName, csvData.fields, csvData.rowCount);
          return true;
        }
      }
    } catch (e) {}
    return false;
  }

  return {
    parse: parse,
    persistData: persistData,
    setData: setData,
    restoreFromStorage: restoreFromStorage
  };
})();
