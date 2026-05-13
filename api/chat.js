module.exports = function (req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  var apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'API Key 未配置' });
  }

  var body = req.body;
  if (!body || !body.message) {
    return res.status(400).json({ error: '缺少 message 参数' });
  }

  var fields = body.fields || [];
  var history = body.history || [];

  var systemPrompt = buildSystemPrompt(fields);

  var messages = [{ role: 'system', content: systemPrompt }];

  for (var i = 0; i < history.length; i++) {
    messages.push(history[i]);
  }

  messages.push({ role: 'user', content: body.message });

  var controller = new AbortController();
  var timeout = setTimeout(function () {
    controller.abort();
  }, 60000);

  fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + apiKey
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: messages,
      temperature: 0.3,
      max_tokens: 1024
    }),
    signal: controller.signal
  })
    .then(function (response) {
      clearTimeout(timeout);
      if (!response.ok) {
        return response.json().then(function (err) {
          throw new Error('DeepSeek API 错误: ' + (err.error ? err.error.message : response.status));
        });
      }
      return response.json();
    })
    .then(function (data) {
      var reply = '';
      if (data.choices && data.choices[0] && data.choices[0].message) {
        reply = data.choices[0].message.content;
      }
      res.status(200).json({ reply: reply });
    })
    .catch(function (err) {
      clearTimeout(timeout);
      if (err.name === 'AbortError') {
        res.status(504).json({ error: 'DeepSeek API 请求超时' });
      } else {
        res.status(500).json({ error: err.message });
      }
    });
};

function buildSystemPrompt(fields) {
  var fieldList = fields.length > 0 ? fields.join('、') : '未知';

  return '你是一个数据可视化专家。用户会上传 CSV 数据，你需要根据用户的自然语言描述，选择最合适的图表类型并生成 ECharts 配置 JSON。\n\n' +
    '数据字段：' + fieldList + '\n\n' +
    '你必须严格按以下 JSON 格式输出，不要输出任何其他内容（不要解释、不要代码块标记）：\n' +
    '{\n' +
    '  "chartType": "scatter | bar | line | pie",\n' +
    '  "title": "图表标题",\n' +
    '  "xField": "X轴字段名",\n' +
    '  "yField": "Y轴字段名",\n' +
    '  "labelField": "标签字段名",\n' +
    '  "sizeField": "气泡大小字段名（可选，散点图用）",\n' +
    '  "splitLine": { "x": 数值, "y": 数值 }（可选，散点图象限分割线）,\n' +
    '  "explanation": "一句话解释为什么选这个图"\n' +
    '}\n\n' +
    '图表类型选择规则：\n' +
    '- 关系分析（如占比 vs 增速、两个指标之间的关系）→ scatter（散点图）\n' +
    '- 对比分析（如各数据库的成本比较）→ bar（柱状图）\n' +
    '- 趋势分析（如时间序列变化）→ line（折线图）\n' +
    '- 占比/构成分析（如各项占总体的比例）→ pie（饼图）\n\n' +
    '字段名必须使用用户数据中的原始字段名：' + fieldList + '\n' +
    '只输出 JSON，不要输出任何其他文字。';
}
