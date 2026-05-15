(function () {
  'use strict';

  var chatInput = document.getElementById('chat-input');
  var sendBtn = document.getElementById('send-btn');
  var chatMessages = document.getElementById('chat-messages');
  var lastFailedText = null;

  var STORAGE_KEY = 'ai_viz_settings';
  var DEFAULT_SETTINGS = {
    apiKey: '',
    baseURL: 'https://api.deepseek.com',
    model: 'deepseek-chat'
  };

  function loadSettings() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        var parsed = JSON.parse(saved);
        return {
          apiKey: parsed.apiKey || '',
          baseURL: parsed.baseURL || DEFAULT_SETTINGS.baseURL,
          model: parsed.model || DEFAULT_SETTINGS.model
        };
      }
    } catch (e) {
      // ignore
    }
    return Object.assign({}, DEFAULT_SETTINGS);
  }

  function saveSettings(settings) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }

  function initSettingsModal() {
    var settingsBtn = document.getElementById('settings-btn');
    var modal = document.getElementById('settings-modal');
    var closeBtn = document.getElementById('modal-close-btn');
    var cancelBtn = document.getElementById('settings-cancel-btn');
    var saveBtn = document.getElementById('settings-save-btn');
    var defaultBtn = document.getElementById('settings-default-btn');
    var apiKeyInput = document.getElementById('setting-api-key');
    var baseURLInput = document.getElementById('setting-base-url');
    var modelInput = document.getElementById('setting-model');

    function openModal() {
      var settings = loadSettings();
      apiKeyInput.value = settings.apiKey;
      baseURLInput.value = settings.baseURL;
      modelInput.value = settings.model;
      modal.classList.remove('hidden');
      apiKeyInput.focus();
    }

    function closeModal() {
      modal.classList.add('hidden');
    }

    settingsBtn.addEventListener('click', openModal);
    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);

    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
        closeModal();
      }
    });

    saveBtn.addEventListener('click', function () {
      saveSettings({
        apiKey: apiKeyInput.value.trim(),
        baseURL: baseURLInput.value.trim(),
        model: modelInput.value.trim()
      });
      closeModal();
      showToast('设置已保存', 'success');
    });

    defaultBtn.addEventListener('click', function () {
      baseURLInput.value = DEFAULT_SETTINGS.baseURL;
      modelInput.value = DEFAULT_SETTINGS.model;
    });
  }

  function init() {
    bindUploadEvents();
    bindChatEvents();
    initSettingsModal();
    window.addEventListener('resize', handleResize);
  }

  function bindUploadEvents() {
    var fileInput = document.getElementById('file-input');
    var dropZone = document.getElementById('drop-zone');

    if (fileInput) {
      fileInput.addEventListener('change', function (e) {
        if (e.target.files && e.target.files[0]) {
          handleFile(e.target.files[0]);
        }
      });
    }

    if (dropZone) {
      dropZone.addEventListener('dragover', function (e) {
        e.preventDefault();
        dropZone.classList.add('drag-over');
      });

      dropZone.addEventListener('dragleave', function () {
        dropZone.classList.remove('drag-over');
      });

      dropZone.addEventListener('drop', function (e) {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
          handleFile(e.dataTransfer.files[0]);
        }
      });
    }
  }

  function handleFile(file) {
    if (typeof CsvParser === 'undefined') {
      showToast('CSV 解析模块未加载', 'error');
      return;
    }
    CsvParser.parse(file);
  }

  function bindChatEvents() {
    if (sendBtn) {
      sendBtn.addEventListener('click', sendMessage);
    }

    if (chatInput) {
      chatInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          sendMessage();
        }
      });

      chatInput.addEventListener('input', function () {
        chatInput.style.height = 'auto';
        chatInput.style.height = Math.min(chatInput.scrollHeight, 120) + 'px';
      });
    }
  }

  function sendMessage() {
    var text = chatInput ? chatInput.value.trim() : '';
    if (!text) return;

    if (!window.csvData || !window.csvData.fields || window.csvData.fields.length === 0) {
      showToast('请先上传 CSV 数据', 'error');
      return;
    }

    var settings = loadSettings();
    if (!settings.apiKey) {
      showToast('请先在设置中配置 API Key', 'error');
      var modal = document.getElementById('settings-modal');
      if (modal) modal.classList.remove('hidden');
      return;
    }

    appendMessage('user', text);
    chatInput.value = '';
    chatInput.style.height = 'auto';
    lastFailedText = null;

    var loadingEl = appendStreamPlaceholder();
    requestAIDirect(text, loadingEl, 0);
  }

  function requestAIDirect(userText, streamEl, retryCount) {
    var settings = loadSettings();
    if (!settings.apiKey) {
      removeMessage(streamEl);
      requestAI(userText, appendLoading(), retryCount);
      return;
    }

    var systemPrompt = '';
    if (typeof PromptBuilder !== 'undefined') {
      systemPrompt = PromptBuilder.build(userText);
    }

    var history = [];
    if (typeof ChatHistory !== 'undefined') {
      history = ChatHistory.getRecent(10);
    }

    var messages = [{ role: 'system', content: systemPrompt }];
    for (var i = 0; i < history.length; i++) {
      messages.push(history[i]);
    }
    messages.push({ role: 'user', content: userText });

    var baseURL = settings.baseURL.replace(/\/+$/, '');

    var controller = new AbortController();
    var timeoutId = setTimeout(function () {
      controller.abort();
    }, 30000);

    var bubble = streamEl.querySelector('.msg-bubble');

    fetch(baseURL + '/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + settings.apiKey
      },
      body: JSON.stringify({
        model: settings.model,
        messages: messages,
        temperature: 0.3,
        max_tokens: 1024,
        stream: true
      }),
      signal: controller.signal
    })
      .then(function (res) {
        clearTimeout(timeoutId);
        if (!res.ok) {
          return res.json().then(function (errData) {
            var errMsg = 'API 请求失败: ' + res.status;
            if (errData && errData.error && errData.error.message) {
              errMsg = errData.error.message;
            }
            throw new Error(errMsg);
          }).catch(function (parseErr) {
            if (parseErr.message && parseErr.message.indexOf('API') !== -1) {
              throw parseErr;
            }
            throw new Error('API 请求失败: ' + res.status);
          });
        }

        var fullText = '';
        var decoder = new TextDecoder();
        var reader = res.body.getReader();
        streamEl.classList.remove('loading');

        function readChunk() {
          return reader.read().then(function (result) {
            if (result.done) {
              removeMessage(streamEl);
              handleAIReply(fullText, userText);
              return;
            }

            var chunk = decoder.decode(result.value, { stream: true });
            var lines = chunk.split('\n');

            for (var li = 0; li < lines.length; li++) {
              var line = lines[li].trim();
              if (!line || !line.startsWith('data:')) continue;
              var dataStr = line.substring(5).trim();
              if (dataStr === '[DONE]') continue;

              try {
                var parsed = JSON.parse(dataStr);
                if (parsed.choices && parsed.choices[0] && parsed.choices[0].delta && parsed.choices[0].delta.content) {
                  fullText += parsed.choices[0].delta.content;
                  bubble.textContent = fullText;
                  chatMessages.scrollTop = chatMessages.scrollHeight;
                }
              } catch (e) {
                // ignore partial JSON
              }
            }

            return readChunk();
          });
        }

        return readChunk();
      })
      .catch(function (err) {
        clearTimeout(timeoutId);
        removeMessage(streamEl);

        if (retryCount === 0) {
          var retryStreamEl = appendLoading();
          requestAIDirect(userText, retryStreamEl, 1);
          return;
        }

        lastFailedText = userText;
        var errorMsg = err.name === 'AbortError'
          ? '请求超时，请稍后再试'
          : err.message || '网络异常';

        var failEl = appendMessage('assistant', '');
        var failBubble = failEl.querySelector('.msg-bubble');
        failBubble.innerHTML = '<span>' + escapeHtml(errorMsg) + '</span><br><button class="retry-btn">重新发送</button>';
        failBubble.querySelector('.retry-btn').addEventListener('click', function () {
          removeMessage(failEl);
          if (lastFailedText) {
            var retryLoading2 = appendLoading();
            requestAIDirect(lastFailedText, retryLoading2, 0);
            lastFailedText = null;
          }
        });
      });
  }

  function requestAI(userText, loadingEl, retryCount) {
    var fields = window.csvData.fields || [];
    var sampleRows = window.csvData.data.slice(0, 5).map(function (row) {
      var obj = {};
      fields.forEach(function (f) { obj[f] = row[f]; });
      return obj;
    });

    var history = [];
    if (typeof ChatHistory !== 'undefined') {
      history = ChatHistory.getRecent(10);
    }

    var body = {
      message: userText,
      fields: fields,
      sampleData: sampleRows,
      history: history
    };

    fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })
      .then(function (res) {
        if (!res.ok) {
          return res.json().then(function (errData) {
            throw new Error(errData.error || '请求失败: ' + res.status);
          }).catch(function (parseErr) {
            if (parseErr.message.indexOf('请求失败') === 0 || parseErr.message.indexOf('API') !== -1) {
              throw parseErr;
            }
            throw new Error('请求失败: ' + res.status);
          });
        }
        return res.json();
      })
      .then(function (data) {
        removeMessage(loadingEl);
        handleAIReply(data.reply || '', userText);
      })
      .catch(function (err) {
        removeMessage(loadingEl);

        if (retryCount === 0) {
          var retryLoading = appendLoading();
          requestAI(userText, retryLoading, 1);
          return;
        }

        lastFailedText = userText;
        var errorMsg = err.name === 'AbortError'
          ? '请求超时，请稍后再试'
          : err.message || '网络异常';

        var failEl = appendMessage('assistant', '');
        var bubble = failEl.querySelector('.msg-bubble');
        bubble.innerHTML = '<span>' + escapeHtml(errorMsg) + '</span><br><button class="retry-btn">重新发送</button>';
        bubble.querySelector('.retry-btn').addEventListener('click', function () {
          removeMessage(failEl);
          if (lastFailedText) {
            var retryLoading2 = appendLoading();
            requestAI(lastFailedText, retryLoading2, 0);
            lastFailedText = null;
          }
        });
      });
  }

  var lastChartConfig = null;

  function handleAIReply(reply, userText) {
    var fields = window.csvData.fields || [];

    var config = parseAIResponse(reply);
    if (!config) {
      showParseFailure(userText, 'AI 返回了无法识别的格式，请重新描述需求。');
      return;
    }

    if (typeof ChatHistory !== 'undefined') {
      ChatHistory.add('user', userText);
      ChatHistory.add('assistant', JSON.stringify(config));
    }

    if (!config.chartType && config.explanation) {
      appendMessage('assistant', config.explanation);
      return;
    }

    if (!config.chartType) {
      showParseFailure(userText, 'AI 返回了无法识别的格式，请重新描述需求。');
      return;
    }

    if (typeof FieldMatcher !== 'undefined') {
      var matchResult = FieldMatcher.matchFields(config, fields);
      if (!matchResult.success) {
        showParseFailure(userText, 'AI 返回了无法识别的字段名，请重新描述需求。');
        return;
      }
      config = matchResult.config;
    }

    if (config.explanation) {
      appendMessage('assistant', config.explanation);
    }

    if (typeof ChartRenderer !== 'undefined') {
      if (lastChartConfig && lastChartConfig.chartType === config.chartType && isStyleOnlyUpdate(config)) {
        var merged = deepMerge(lastChartConfig, config);
        lastChartConfig = merged;
        window.lastChartConfig = merged;
        ChartRenderer.update(merged, window.csvData.data);
      } else {
        lastChartConfig = config;
        window.lastChartConfig = config;
        ChartRenderer.render(config, window.csvData.data);
      }
    }
  }

  function isStyleOnlyUpdate(config) {
    if (!lastChartConfig) return false;
    if (config.xField && config.xField !== lastChartConfig.xField) return false;
    if (config.yField && config.yField !== lastChartConfig.yField) return false;
    if (config.labelField && config.labelField !== lastChartConfig.labelField) return false;
    if (config.sizeField && config.sizeField !== lastChartConfig.sizeField) return false;
    if (config.title && config.title !== lastChartConfig.title) return false;
    return true;
  }

  function deepMerge(target, source) {
    var result = {};
    var keys = Object.keys(target).concat(Object.keys(source));
    var seen = {};
    keys.forEach(function (key) {
      if (seen[key]) return;
      seen[key] = true;
      if (source[key] !== undefined && typeof source[key] === 'object' && source[key] !== null && !Array.isArray(source[key])) {
        if (typeof target[key] === 'object' && target[key] !== null && !Array.isArray(target[key])) {
          result[key] = deepMerge(target[key], source[key]);
        } else {
          result[key] = source[key];
        }
      } else if (source[key] !== undefined) {
        result[key] = source[key];
      } else {
        result[key] = target[key];
      }
    });
    return result;
  }

  function showParseFailure(userText, message) {
    lastFailedText = userText;
    var failEl = appendMessage('assistant', '');
    var bubble = failEl.querySelector('.msg-bubble');
    bubble.innerHTML = '<span>' + escapeHtml(message) + '</span><br><button class="retry-btn">重新发送</button>';
    bubble.querySelector('.retry-btn').addEventListener('click', function () {
      removeMessage(failEl);
      if (lastFailedText) {
        var retryLoading = appendLoading();
        requestAIDirect(lastFailedText, retryLoading, 0);
        lastFailedText = null;
      }
    });
  }

  function parseAIResponse(text) {
    try {
      return JSON.parse(text);
    } catch (e) {
      // ignore
    }

    var jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[1]);
      } catch (e) {
        // ignore
      }
    }

    var braceMatch = text.match(/\{[\s\S]*\}/);
    if (braceMatch) {
      try {
        return JSON.parse(braceMatch[0]);
      } catch (e) {
        // ignore
      }
    }

    return null;
  }

  function appendMessage(role, text) {
    var msg = document.createElement('div');
    msg.className = 'chat-msg ' + role;

    var label = document.createElement('div');
    label.className = 'msg-label';
    label.textContent = role === 'user' ? '你' : 'AI';

    var bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    if (text) bubble.textContent = text;

    msg.appendChild(label);
    msg.appendChild(bubble);
    chatMessages.appendChild(msg);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    return msg;
  }

  function appendLoading() {
    var msg = document.createElement('div');
    msg.className = 'chat-msg assistant loading';

    var label = document.createElement('div');
    label.className = 'msg-label';
    label.textContent = 'AI';

    var bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    bubble.innerHTML = '<span class="loading-dots"><span>.</span><span>.</span><span>.</span></span> 思考中';

    msg.appendChild(label);
    msg.appendChild(bubble);
    chatMessages.appendChild(msg);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    return msg;
  }

  function appendStreamPlaceholder() {
    var msg = document.createElement('div');
    msg.className = 'chat-msg assistant loading';

    var label = document.createElement('div');
    label.className = 'msg-label';
    label.textContent = 'AI';

    var bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    bubble.innerHTML = '<span class="loading-dots"><span>.</span><span>.</span><span>.</span></span> 思考中';

    msg.appendChild(label);
    msg.appendChild(bubble);
    chatMessages.appendChild(msg);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    return msg;
  }

  function removeMessage(el) {
    if (el && el.parentNode) {
      el.parentNode.removeChild(el);
    }
  }

  function handleResize() {
    if (typeof ChartRenderer !== 'undefined') {
      ChartRenderer.resize();
    }
  }

  function escapeHtml(str) {
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function showToast(message, type) {
    var toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.className = type || '';
    toast.classList.remove('hidden');

    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(function () {
      toast.classList.add('hidden');
    }, 3000);
  }

  function enableChat() {
    if (sendBtn) sendBtn.disabled = false;
    if (chatInput) chatInput.placeholder = '描述你想要的分析图表...';
  }

  window.App = {
    init: init,
    appendMessage: appendMessage,
    showToast: showToast,
    enableChat: enableChat
  };

  document.addEventListener('DOMContentLoaded', init);
})();
