var PromptBuilder = (function () {
  'use strict';

  function build(userMessage) {
    var csvData = window.csvData;
    if (!csvData || !csvData.fields) {
      return userMessage;
    }

    var fields = csvData.fields;
    var sampleData = csvData.data.slice(0, 3);
    var totalRows = csvData.data.length;

    var prompt = '你是一个数据可视化专家。用户会上传 CSV 数据，你需要根据用户的自然语言描述，选择最合适的图表类型并生成配置 JSON，或者根据用户的样式调整要求修改已有图表的样式。\n\n';

    prompt += '## 数据信息\n\n';
    prompt += '字段列表：' + fields.join('、') + '\n';
    prompt += '数据总行数：' + totalRows + ' 行\n\n';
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
    prompt += '  "style": {\n';
    prompt += '    "grid": { "left": 数值, "right": 数值, "top": 数值, "bottom": 数值 },\n';
    prompt += '    "xAxis": { "min": 数值或null, "max": 数值或null, "nameGap": 数值 },\n';
    prompt += '    "yAxis": { "min": 数值或null, "max": 数值或null, "nameGap": 数值 },\n';
    prompt += '    "label": { "show": true/false, "fontSize": 数值, "distance": 数值, "hideOverlap": true/false, "color": "颜色值或null" },\n';
    prompt += '    "bubbleSize": { "min": 数值, "max": 数值 },\n';
    prompt += '    "color": "整体颜色值",\n';
    prompt += '    "splitLineStyle": { "type": "线型", "color": "颜色", "width": 数值 },\n';
    prompt += '    "highlightItems": [\n';
    prompt += '      { "name": "数据项名称", "color": "颜色", "symbolSize": 数值, "labelPosition": "top/bottom/right/left", "labelColor": "颜色" }\n';
    prompt += '    ]\n';
    prompt += '  },\n';
    prompt += '  "explanation": "一句话说明"\n';
    prompt += '}\n\n';

    prompt += '## 图表类型选择规则\n\n';
    prompt += '- 两个数值字段之间的关系分析（如占比 vs 增速、指标对比）→ scatter\n';
    prompt += '- 不同类别的数值对比（如各数据库的成本比较）→ bar\n';
    prompt += '- 趋势或序列变化（如按时间排序的变化）→ line\n';
    prompt += '- 各项占总体的比例/构成 → pie\n\n';

    prompt += '## 样式调整能力表\n\n';
    prompt += '每种图表类型可调整的样式参数如下：\n\n';
    prompt += '### scatter（散点图）\n';
    prompt += '- grid：上下左右边距（像素值，默认 left:80, right:60, top:60, bottom:70）\n';
    prompt += '- xAxis / yAxis：坐标轴范围(min/max)、轴名称间距(nameGap，默认x:35, y:50)\n';
    prompt += '- label：标签显隐(show)、字号(fontSize，默认10)、间距(distance，默认5)、防重叠(hideOverlap，默认true)\n';
    prompt += '- bubbleSize：气泡最小/最大尺寸(默认 min:8, max:60)\n';
    prompt += '- color：整体颜色\n';
    prompt += '- splitLineStyle：分割线样式(type/color/width)\n';
    prompt += '- highlightItems：指定某个数据点（按labelField对应的值精确匹配name）单独设置颜色(color)、大小(symbolSize)、标签位置(labelPosition: top/bottom/right/left)、标签颜色(labelColor)\n\n';
    prompt += '### bar（柱状图）\n';
    prompt += '- grid：边距\n';
    prompt += '- xAxis / yAxis：坐标轴范围、轴名称间距\n';
    prompt += '- label：标签显隐、字号、颜色\n';
    prompt += '- color：柱子整体颜色\n';
    prompt += '- highlightItems：指定某根柱子（按labelField对应的值精确匹配name）单独设置颜色(color)\n\n';
    prompt += '### line（折线图）\n';
    prompt += '- grid：边距\n';
    prompt += '- xAxis / yAxis：坐标轴范围、轴名称间距\n';
    prompt += '- label：标签显隐、字号、颜色\n';
    prompt += '- color：线条颜色\n';
    prompt += '- highlightItems：指定某个数据点单独设置颜色(color)、大小(symbolSize)\n\n';
    prompt += '### pie（饼图）\n';
    prompt += '- grid：边距（影响图例位置）\n';
    prompt += '- label：标签字号、颜色\n';
    prompt += '- color：配色（数组，如 ["#e74c3c","#4f46e5",...]）\n';
    prompt += '- highlightItems：指定某个扇区单独设置颜色(color)\n\n';

    prompt += '## 行为规则\n\n';
    prompt += '1. 首次生成图表时**必须返回 style 字段**，根据下方"样式自适应规则"选择合理的默认样式，不要省略 style\n';
    prompt += '2. 调整已有图表样式：保留 chartType，只返回需要变更的字段 + style 中需要调整的部分 + explanation\n';
    prompt += '3. 用户询问"可以调整什么"或"怎么改"时：不输出 chartType，只在 explanation 中列出当前图表可调样式清单\n';
    prompt += '4. 用户要求超出能力表的调整时（如3D效果、动画、导出等）：不输出 JSON，在 explanation 中说明无法实现并建议替代方案\n';
    prompt += '5. style 数值范围：grid 边距 20-200，fontSize 8-24，nameGap 20-100，bubbleSize 4-100，distance 1-20\n';
    prompt += '6. highlightItems 的 name 必须精确匹配数据中 labelField 对应的值\n';
    prompt += '7. 只输出一个完整的 JSON 对象，不要输出任何其他文字\n';
    prompt += '8. 字段名必须使用以下原始字段名中的某一个：' + fields.join('、') + '\n\n';

    prompt += '## 样式自适应规则（首次生成图表时必须遵循）\n\n';
    prompt += '根据数据总行数（' + totalRows + ' 行）自动选择默认样式：\n\n';
    prompt += '### 散点图\n';
    if (totalRows > 15) {
      prompt += '- 数据点较多（' + totalRows + '个），必须设置：label.fontSize = 9，label.hideOverlap = true，grid.left = 80，grid.right = 80\n';
      prompt += '- 有 sizeField 时：bubbleSize.min = 10，bubbleSize.max = 50\n';
    } else {
      prompt += '- 数据点较少（' + totalRows + '个），默认：label.fontSize = 10，label.hideOverlap = true\n';
      prompt += '- 有 sizeField 时：bubbleSize.min = 8，bubbleSize.max = 60\n';
    }
    prompt += '- yAxis.nameGap 建议设为 50 以上，避免轴名称与标签重叠\n\n';

    prompt += '### 柱状图\n';
    if (totalRows > 10) {
      prompt += '- 类别较多（' + totalRows + '个），grid.bottom 建议设为 100 以上，标签空间充足\n';
    } else {
      prompt += '- 类别适中（' + totalRows + '个），默认 grid 即可\n';
    }
    prompt += '\n';

    prompt += '### 饼图\n';
    if (totalRows > 10) {
      prompt += '- 扇区较多（' + totalRows + '个），占比 < 5% 的建议不展示标签，避免拥挤\n';
    }
    prompt += '\n';

    prompt += '### 折线图\n';
    prompt += '- 默认即可，确保 label.hideOverlap = true\n\n';

    prompt += '## 示例\n\n';
    prompt += '用户："分析占比和增速的关系，气泡大小用平均成本"\n';
    prompt += '输出：{ "chartType": "scatter", "title": "数据库使用量占比与增速关系", "xField": "使用量占比", "yField": "使用量增速", "labelField": "数据库", "sizeField": "平均成本", "style": { "grid": { "left": 80, "right": 80 }, "label": { "fontSize": 9, "hideOverlap": true }, "bubbleSize": { "min": 10, "max": 50 }, "yAxis": { "nameGap": 55 } }, "explanation": "散点图展示占比与增速关系，气泡大小映射平均成本" }\n\n';
    prompt += '用户："标签太挤了，互相遮挡"\n';
    prompt += '输出：{ "chartType": "scatter", "style": { "label": { "hideOverlap": true, "fontSize": 8 }, "grid": { "left": 100, "right": 100 } }, "explanation": "已缩小字号并加大边距" }\n\n';
    prompt += '用户："纵坐标名称往右移一点"\n';
    prompt += '输出：{ "chartType": "scatter", "style": { "yAxis": { "nameGap": 60 } }, "explanation": "已将纵坐标名称间距调整为60" }\n\n';
    prompt += '用户："把超星系列突出显示"\n';
    prompt += '输出：{ "chartType": "scatter", "style": { "highlightItems": [{ "name": "超星系列", "color": "#e74c3c", "symbolSize": 40 }] }, "explanation": "已将超星系列标红并放大" }\n\n';
    prompt += '用户："各数据库的成本对比"\n';
    prompt += '输出：{ "chartType": "bar", "title": "各数据库平均成本对比", "xField": "数据库", "yField": "平均成本", "labelField": "数据库", "style": { "grid": { "bottom": 100 } }, "explanation": "柱状图对比各数据库平均成本" }\n\n';
    prompt += '用户："我可以调整什么"（不输出chartType）\n';
    prompt += '输出：{ "explanation": "当前散点图可以调整的样式：\\n• 坐标轴：范围、名称间距\\n• 标签：显隐、字号、防重叠\\n• 气泡：大小范围\\n• 高亮：指定数据点的颜色和大小\\n• 分割线：样式和颜色\\n• 布局：上下左右边距" }\n\n';
    prompt += '用户："给个3D效果"（超出能力）\n';
    prompt += '输出：{ "explanation": "当前不支持3D效果。可以调整的样式有：坐标轴范围、标签位置和字号、气泡大小、颜色、单点高亮等。" }\n\n';

    var lastConfig = window.lastChartConfig;
    if (lastConfig) {
      prompt += '## 当前图表状态\n\n';
      prompt += '上一轮配置：' + JSON.stringify(lastConfig) + '\n\n';
      prompt += '请基于当前图表状态，只调整用户要求的样式。如果用户要求生成新图表（切换图表类型或更换字段），则返回完整配置。\n\n';
    }

    return prompt;
  }

  return {
    build: build
  };
})();
