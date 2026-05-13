function parseAIResponse(text) {
  try {
    return JSON.parse(text);
  } catch (e) {}
  var jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/);
  if (jsonMatch) {
    try {
      return JSON.parse(jsonMatch[1]);
    } catch (e) {}
  }
  var braceMatch = text.match(/\{[\s\S]*\}/);
  if (braceMatch) {
    try {
      return JSON.parse(braceMatch[0]);
    } catch (e) {}
  }
  return null;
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

console.log('\n=== JSON 容错解析测试 ===\n');

console.log('--- 纯 JSON ---');
var r1 = parseAIResponse('{"chartType":"scatter","title":"测试","xField":"占比","yField":"增速","labelField":"数据库","explanation":"散点图"}');
assert('纯 JSON 解析成功', r1 !== null);
assert('chartType 正确', r1 && r1.chartType === 'scatter');
assert('title 正确', r1 && r1.title === '测试');

console.log('\n--- ```json 包裹 ---');
var r2 = parseAIResponse('好的，以下是配置：\n```json\n{"chartType":"bar","title":"柱状图","xField":"数据库","yField":"成本","labelField":"数据库","explanation":"对比"}\n```\n希望对你有帮助。');
assert('```json 包裹解析成功', r2 !== null);
assert('chartType 为 bar', r2 && r2.chartType === 'bar');

console.log('\n--- 夹带文字的 JSON ---');
var r3 = parseAIResponse('根据你的需求，我选择了散点图：{"chartType":"scatter","title":"关系图","xField":"占比","yField":"增速","labelField":"数据库","explanation":"关系分析"}');
assert('夹带文字解析成功', r3 !== null);
assert('chartType 为 scatter', r3 && r3.chartType === 'scatter');

console.log('\n--- 完全非法输入 ---');
var r4 = parseAIResponse('这是一段完全不是 JSON 的文字');
assert('完全非法返回 null', r4 === null);

console.log('\n--- 空字符串 ---');
var r5 = parseAIResponse('');
assert('空字符串返回 null', r5 === null);

console.log('\n--- 带换行的 JSON ---');
var r6 = parseAIResponse('{\n  "chartType": "pie",\n  "title": "饼图",\n  "xField": "占比",\n  "yField": "",\n  "labelField": "数据库",\n  "explanation": "占比分析"\n}');
assert('带换行的 JSON 解析成功', r6 !== null);
assert('chartType 为 pie', r6 && r6.chartType === 'pie');

console.log('\n--- 多层嵌套 JSON ---');
var r7 = parseAIResponse('{"chartType":"scatter","title":"测试","xField":"占比","yField":"增速","labelField":"数据库","splitLine":{"x":50,"y":0},"explanation":"带分割线"}');
assert('嵌套 JSON 解析成功', r7 !== null);
assert('splitLine.x 为 50', r7 && r7.splitLine && r7.splitLine.x === 50);

console.log('\n=== 测试结果 ===');
console.log('通过: ' + passed + ', 失败: ' + failed);
process.exit(failed > 0 ? 1 : 0);
