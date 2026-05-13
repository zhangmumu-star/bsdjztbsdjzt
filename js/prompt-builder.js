var PromptBuilder = (function () {
  'use strict';

  function build(userMessage) {
    var csvData = window.csvData;
    if (!csvData || !csvData.fields) {
      return userMessage;
    }

    var fields = csvData.fields;
    var sampleData = csvData.data.slice(0, 3);

    var prompt = '你是一个数据可视化专家。用户会上传 CSV 数据，你需要根据用户的自然语言描述，选择最合适的图表类型并生成配置 JSON。\n\n';
    prompt += '## 数据信息\n\n';
    prompt += '字段列表：' + fields.join('、') + '\n\n';
    prompt += '前 3 行示例数据：\n';

    sampleData.forEach(function (row, idx) {
      prompt += '第 ' + (idx + 1) + ' 行：';
      fields.forEach(function (f) {
        prompt += f + '=' + (row[f] !== null ? row[f] : '无数据') + '，';
      });
      prompt += '\n';
    });

    prompt += '\n## 输出格式\n\n';
    prompt += '你必须严格按以下 JSON 格式输出，不要输出任何其他内容（不要解释、不要 markdown 代码块标记、不要前后的文字）：\n';
    prompt += '{\n';
    prompt += '  "chartType": "scatter | bar | line | pie",\n';
    prompt += '  "title": "图表标题",\n';
    prompt += '  "xField": "X轴字段名（从字段列表中选择）",\n';
    prompt += '  "yField": "Y轴字段名（从字段列表中选择）",\n';
    prompt += '  "labelField": "标签字段名（从字段列表中选择，通常为名称列）",\n';
    prompt += '  "sizeField": "气泡大小字段名（可选，仅散点图使用，从字段列表中选择）",\n';
    prompt += '  "splitLine": { "x": 数值, "y": 数值 }（可选，仅散点图象限分割线），\n';
    prompt += '  "explanation": "一句话解释为什么选这个图"\n';
    prompt += '}\n\n';

    prompt += '## 图表类型选择规则\n\n';
    prompt += '- 两个数值字段之间的关系分析（如占比 vs 增速、指标对比）→ scatter\n';
    prompt += '- 不同类别的数值对比（如各数据库的成本比较）→ bar\n';
    prompt += '- 趋势或序列变化（如按时间排序的变化）→ line\n';
    prompt += '- 各项占总体的比例/构成 → pie\n\n';

    prompt += '## 约束\n\n';
    prompt += '1. 字段名必须使用以下原始字段名中的某一个：' + fields.join('、') + '\n';
    prompt += '2. 只输出一个完整的 JSON 对象，不要输出任何其他文字\n';
    prompt += '3. 如果用户意图不明确，默认选择散点图（scatter）\n';
    prompt += '4. 对于散点图：xField 和 yField 必须是数值字段，labelField 是名称字段\n';
    prompt += '5. 对于柱状图：xField 通常是名称字段，yField 是数值字段\n';
    prompt += '6. 对于饼图：labelField 是名称字段，xField 是数值字段（占比）\n';
    prompt += '7. 对于折线图：xField 是排序字段，yField 是数值字段\n';

    return prompt;
  }

  return {
    build: build
  };
})();
