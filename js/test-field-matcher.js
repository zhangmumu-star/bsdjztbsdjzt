function findMatch(input, csvFields) {
  if (!input) return null;
  var trimmed = input.trim();
  for (var i = 0; i < csvFields.length; i++) {
    if (csvFields[i] === trimmed) return csvFields[i];
  }
  var lowerInput = trimmed.toLowerCase();
  for (var j = 0; j < csvFields.length; j++) {
    if (csvFields[j].trim().toLowerCase() === lowerInput) return csvFields[j];
  }
  for (var m = 0; m < csvFields.length; m++) {
    var normalized = csvFields[m].replace(/\s+/g, '').toLowerCase();
    var normalizedInput = trimmed.replace(/\s+/g, '').toLowerCase();
    if (normalized === normalizedInput) return csvFields[m];
  }
  for (var n = 0; n < csvFields.length; n++) {
    if (csvFields[n].indexOf(trimmed) !== -1 || trimmed.indexOf(csvFields[n]) !== -1) return csvFields[n];
  }
  for (var p = 0; p < csvFields.length; p++) {
    var fieldLower = csvFields[p].toLowerCase();
    if (fieldLower.indexOf(lowerInput) !== -1 || lowerInput.indexOf(fieldLower) !== -1) return csvFields[p];
  }
  return null;
}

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
      return { success: false, reason: '无法识别字段: "' + value + '"' };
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

var passed = 0;
var failed = 0;

function assert(name, condition) {
  if (condition) {
    console.log('  PASS: ' + name);
    passed++;
  } else {
    console.log('  FAIL: ' + name);
    failed++;
  }
}

var fields = ['数据库', '使用量占比', '使用量增速', '平均成本'];

console.log('\n=== 字段匹配测试 ===\n');

console.log('--- 精确匹配 ---');
var r1 = matchFields({ xField: '使用量占比', yField: '使用量增速', labelField: '数据库' }, fields);
assert('精确匹配成功', r1.success === true);
assert('xField 正确', r1.config.xField === '使用量占比');
assert('yField 正确', r1.config.yField === '使用量增速');
assert('labelField 正确', r1.config.labelField === '数据库');

console.log('\n--- 去空格匹配 ---');
var r2 = matchFields({ xField: ' 使用量占比 ', yField: ' 使用量增速 ', labelField: ' 数据库 ' }, fields);
assert('去空格匹配成功', r2.success === true);
assert('xField 去空格后正确', r2.config.xField === '使用量占比');

console.log('\n--- 包含匹配（模糊） ---');
var r3 = matchFields({ xField: '占比', yField: '增速', labelField: '数据库' }, fields);
assert('"占比"匹配到"使用量占比"', r3.success === true && r3.config.xField === '使用量占比');
assert('"增速"匹配到"使用量增速"', r3.config.yField === '使用量增速');

console.log('\n--- 不匹配时失败 ---');
var r4 = matchFields({ xField: '不存在的字段', yField: '使用量增速', labelField: '数据库' }, fields);
assert('不匹配返回失败', r4.success === false);
assert('失败原因包含字段名', r4.reason.indexOf('不存在的字段') !== -1);

console.log('\n--- 空字段跳过 ---');
var r5 = matchFields({ xField: '使用量占比', yField: '使用量增速', labelField: '数据库', sizeField: null }, fields);
assert('sizeField 为 null 时跳过', r5.success === true);

console.log('\n--- 空参数边界 ---');
var r6 = matchFields(null, fields);
assert('config 为 null 时失败', r6.success === false);
var r7 = matchFields({ xField: '使用量占比' }, []);
assert('fields 为空数组时失败', r7.success === false);

console.log('\n=== 测试结果 ===');
console.log('通过: ' + passed + ', 失败: ' + failed);
process.exit(failed > 0 ? 1 : 0);
