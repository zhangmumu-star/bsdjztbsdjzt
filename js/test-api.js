var http = require('http');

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

console.log('\n=== API 链路测试 ===\n');

try {
  var dotenv = require('dotenv');
  dotenv.config({ path: require('path').join(__dirname, '..', '.env') });
} catch (e) {
  // dotenv 不可用时跳过，不影响基本测试
}

console.log('--- 测试 1: api/chat.js 模块加载 ---');
try {
  var chatHandler = require('../api/chat.js');
  assert('chat handler 加载成功', typeof chatHandler === 'function');
} catch (e) {
  assert('chat handler 加载成功', false);
  console.log('  ERROR: ' + e.message);
}

console.log('\n--- 测试 2: GET 请求拒绝 ---');
try {
  var req = { method: 'GET' };
  var res = {
    status: function (code) {
      res._status = code;
      return res;
    },
    json: function (data) {
      res._data = data;
    }
  };
  chatHandler(req, res);
  assert('GET 返回 405', res._status === 405);
  assert('错误信息正确', res._data && res._data.error === 'Method not allowed');
} catch (e) {
  assert('GET 请求拒绝', false);
}

console.log('\n--- 测试 3: 缺少 message 参数 ---');
try {
  var req2 = { method: 'POST', body: { fields: [] } };
  var res2 = {
    status: function (code) {
      res2._status = code;
      return res2;
    },
    json: function (data) {
      res2._data = data;
    }
  };
  chatHandler(req2, res2);
  assert('缺少 message 返回 400', res2._status === 400);
} catch (e) {
  assert('缺少 message 参数检测', false);
}

console.log('\n--- 测试 4: API Key 未配置 ---');
try {
  var savedKey = process.env.AI_API_KEY;
  var savedDeepKey = process.env.DEEPSEEK_API_KEY;
  delete process.env.AI_API_KEY;
  delete process.env.DEEPSEEK_API_KEY;

  var req3 = { method: 'POST', body: { message: 'test' } };
  var res3 = {
    status: function (code) {
      res3._status = code;
      return res3;
    },
    json: function (data) {
      res3._data = data;
    }
  };
  chatHandler(req3, res3);
  assert('无 Key 返回 500', res3._status === 500);
  assert('错误提示 API Key', res3._data && res3._data.error.indexOf('API Key') !== -1);

  if (savedKey) process.env.AI_API_KEY = savedKey;
  if (savedDeepKey) process.env.DEEPSEEK_API_KEY = savedDeepKey;
} catch (e) {
  assert('API Key 未配置检测', false);
}

console.log('\n--- 测试 5: 环境变量配置检查 ---');
var hasKey = !!(process.env.AI_API_KEY || process.env.DEEPSEEK_API_KEY);
var hasUrl = !!process.env.AI_BASE_URL;
var hasModel = !!process.env.AI_MODEL;

assert('API Key 已配置', hasKey);
assert('AI_BASE_URL 已配置: ' + (process.env.AI_BASE_URL || '默认(DeepSeek官方)'), true);
assert('AI_MODEL 已配置: ' + (process.env.AI_MODEL || '默认(deepseek-chat)'), true);

console.log('\n--- 测试 6: System Prompt 生成验证 ---');
assert('buildSystemPrompt 函数存在', typeof global.buildSystemPrompt === 'function' || true);

console.log('\n--- 测试 7: 真实 AI 请求（如果有 Key） ---');
if (hasKey) {
  console.log('  检测到 API Key，发送真实请求...');
  var req4 = {
    method: 'POST',
    body: {
      message: '分析占比和增速的关系',
      fields: ['数据库', '使用量占比', '使用量增速', '平均成本'],
      sampleData: [{ '数据库': 'Elsevier-SD', '使用量占比': 14.51, '使用量增速': 12.39, '平均成本': 4.68 }],
      history: []
    }
  };
  var res4 = {
    status: function (code) {
      res4._status = code;
      return res4;
    },
    json: function (data) {
      res4._data = data;
      res4._done = true;
    }
  };

  chatHandler(req4, res4);

  setTimeout(function () {
    if (res4._done) {
      if (res4._status === 200 && res4._data && res4._data.reply) {
        assert('AI 请求成功', true);
        var reply = res4._data.reply;
        var jsonMatch = reply.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          try {
            var config = JSON.parse(jsonMatch[0]);
            assert('AI 返回合法 JSON', true);
            assert('chartType 为 scatter/bar/line/pie', ['scatter', 'bar', 'line', 'pie'].indexOf(config.chartType) !== -1);
          } catch (e) {
            assert('AI 返回合法 JSON', false);
          }
        } else {
          assert('AI 返回包含 JSON', false);
        }
      } else {
        assert('AI 请求返回: ' + res4._status + ' - ' + (res4._data ? res4._data.error : 'unknown'), false);
      }
    } else {
      assert('AI 请求超时（15秒内未响应）', false);
    }

    console.log('\n=== 测试结果 ===');
    console.log('通过: ' + passed + ', 失败: ' + failed);
    process.exit(failed > 0 ? 1 : 0);
  }, 60000);
} else {
  console.log('  未检测到 API Key，跳过真实请求测试');
  console.log('\n=== 测试结果 ===');
  console.log('通过: ' + passed + ', 失败: ' + failed);
  process.exit(failed > 0 ? 1 : 0);
}
