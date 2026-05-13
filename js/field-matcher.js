var FieldMatcher = (function () {
  'use strict';

  function matchFields(config, csvFields) {
    if (!config || !csvFields || csvFields.length === 0) {
      return { success: false, reason: '缺少配置或字段信息' };
    }

    var fieldKeys = ['xField', 'yField', 'labelField', 'sizeField'];
    var result = {};

    for (var i = 0; i < fieldKeys.length; i++) {
      var key = fieldKeys[i];
      var value = config[key];

      if (!value) continue;

      var matched = findMatch(value, csvFields);
      if (!matched) {
        return {
          success: false,
          reason: '无法识别字段: "' + value + '"，可用字段: ' + csvFields.join('、')
        };
      }
      result[key] = matched;
    }

    var copy = {};
    for (var k in config) {
      if (config.hasOwnProperty(k)) {
        copy[k] = result[k] || config[k];
      }
    }

    return { success: true, config: copy };
  }

  function findMatch(input, csvFields) {
    if (!input) return null;

    var trimmed = input.trim();

    for (var i = 0; i < csvFields.length; i++) {
      if (csvFields[i] === trimmed) {
        return csvFields[i];
      }
    }

    var lowerInput = trimmed.toLowerCase();
    for (var j = 0; j < csvFields.length; j++) {
      if (csvFields[j].trim().toLowerCase() === lowerInput) {
        return csvFields[j];
      }
    }

    for (var m = 0; m < csvFields.length; m++) {
      var normalized = csvFields[m].replace(/\s+/g, '').toLowerCase();
      var normalizedInput = trimmed.replace(/\s+/g, '').toLowerCase();
      if (normalized === normalizedInput) {
        return csvFields[m];
      }
    }

    for (var n = 0; n < csvFields.length; n++) {
      if (csvFields[n].indexOf(trimmed) !== -1 || trimmed.indexOf(csvFields[n]) !== -1) {
        return csvFields[n];
      }
    }

    for (var p = 0; p < csvFields.length; p++) {
      var fieldLower = csvFields[p].toLowerCase();
      if (fieldLower.indexOf(lowerInput) !== -1 || lowerInput.indexOf(fieldLower) !== -1) {
        return csvFields[p];
      }
    }

    return null;
  }

  return {
    matchFields: matchFields
  };
})();
