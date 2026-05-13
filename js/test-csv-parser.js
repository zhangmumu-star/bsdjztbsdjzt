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

console.log('\n=== CSV 数据清洗测试 ===\n');

console.log('--- 百分比清洗 ---');
var r1 = cleanRow({ '数据库': 'Elsevier-SD', '使用量占比': '14.51%', '使用量增速': '12.39%', '平均成本': '4.68' }, fields);
assert('"14.51%" → 14.51', r1['使用量占比'] === 14.51);
assert('"12.39%" → 12.39', r1['使用量增速'] === 12.39);

console.log('\n--- 负数百分比 ---');
var r2 = cleanRow({ '数据库': 'IEEE', '使用量占比': '6.05%', '使用量增速': '-49.69%', '平均成本': '1.21' }, fields);
assert('"-49.69%" → -49.69', r2['使用量增速'] === -49.69);

console.log('\n--- 斜杠空值 ---');
var r3 = cleanRow({ '数据库': '测试A', '使用量占比': '0.33%', '使用量增速': '0.58%', '平均成本': '/' }, fields);
assert('"/" → null', r3['平均成本'] === null);

console.log('\n--- 空字符串 ---');
var r4 = cleanRow({ '数据库': '测试B', '使用量占比': '0.5%', '使用量增速': '', '平均成本': '1.0' }, fields);
assert('空字符串 → null', r4['使用量增速'] === null);

console.log('\n--- 逗号数字 ---');
var r5 = cleanRow({ '数据库': '测试C', '使用量占比': '1,234.56%', '使用量增速': '5%', '平均成本': '1,000' }, fields);
assert('"1,234.56%" → 1234.56', r5['使用量占比'] === 1234.56);
assert('"1,000" → 1000', r5['平均成本'] === 1000);

console.log('\n--- 纯文本不转换 ---');
var r6 = cleanRow({ '数据库': 'Elsevier-SD', '使用量占比': '14.51%', '使用量增速': '12.39%', '平均成本': '4.68' }, fields);
assert('数据库名保持文本', r6['数据库'] === 'Elsevier-SD');

console.log('\n--- undefined 字段 ---');
var r7 = cleanRow({ '数据库': '测试D' }, fields);
assert('undefined → null（使用量占比）', r7['使用量占比'] === null);
assert('undefined → null（使用量增速）', r7['使用量增速'] === null);

console.log('\n--- 百分比带逗号和负号 ---');
var r8 = cleanRow({ '数据库': '测试E', '使用量占比': '-1,234.56%', '使用量增速': '0.07%', '平均成本': '54.51' }, fields);
assert('"-1,234.56%" → -1234.56', r8['使用量占比'] === -1234.56);

console.log('\n--- 纯数值不变 ---');
var r9 = cleanRow({ '数据库': '测试F', '使用量占比': '0.93%', '使用量增速': '0.18%', '平均成本': '1.78' }, fields);
assert('"1.78" 保持数值', r9['平均成本'] === 1.78);

console.log('\n=== 测试结果 ===');
console.log('通过: ' + passed + ', 失败: ' + failed);
process.exit(failed > 0 ? 1 : 0);
