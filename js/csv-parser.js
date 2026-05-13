var CsvParser = (function () {
  'use strict';

  function parse(file) {
    var reader = new FileReader();
    reader.onload = function (e) {
      var buffer = e.target.result;
      var encoding = detectEncoding(buffer);

      if (encoding !== 'UTF8' && encoding !== 'ASCII') {
        var uint8 = new Uint8Array(buffer);
        var converted = Encoding.convert(uint8, {
          to: 'UNICODE',
          from: encoding,
          type: 'string'
        });
        processCSV(converted, file);
      } else {
        var text = new TextDecoder('utf-8').decode(buffer);
        processCSV(text, file);
      }
    };
    reader.readAsArrayBuffer(file);
  }

  function detectEncoding(buffer) {
    var uint8 = new Uint8Array(buffer);
    var detected = Encoding.detect(uint8);
    return detected || 'UTF8';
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

    updateUI(file, fields, data.length);
    App.enableChat();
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

  function updateUI(file, fields, rowCount) {
    var dropZone = document.getElementById('drop-zone');
    var fileInfo = document.getElementById('file-info');
    var fieldList = document.getElementById('field-list');
    var fileNameEl = document.getElementById('file-name');
    var fileRowsEl = document.getElementById('file-rows');
    var fieldsEl = document.getElementById('fields');

    if (dropZone) dropZone.style.display = 'none';
    if (fileInfo) {
      fileInfo.classList.remove('hidden');
      if (fileNameEl) fileNameEl.textContent = file.name;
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

    App.showToast('CSV 解析成功，共 ' + rowCount + ' 行数据', 'success');
  }

  return {
    parse: parse
  };
})();
