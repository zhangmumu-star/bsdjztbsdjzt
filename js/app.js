(function () {
  'use strict';

  var chatInput = document.getElementById('chat-input');
  var sendBtn = document.getElementById('send-btn');
  var chatMessages = document.getElementById('chat-messages');

  function init() {
    bindUploadEvents();
    bindChatEvents();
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

    appendMessage('user', text);
    chatInput.value = '';
    chatInput.style.height = 'auto';

    var loadingEl = appendMessage('assistant', '思考中...', true);

    requestAI(text, loadingEl);
  }

  function requestAI(userText, loadingEl) {
    var fields = window.csvData.fields || [];
    var history = [];

    if (typeof ChatHistory !== 'undefined') {
      history = ChatHistory.getRecent(10);
    }

    var sampleRows = window.csvData.data.slice(0, 5).map(function (row) {
      var obj = {};
      fields.forEach(function (f) { obj[f] = row[f]; });
      return obj;
    });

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
        if (!res.ok) throw new Error('请求失败: ' + res.status);
        return res.json();
      })
      .then(function (data) {
        removeMessage(loadingEl);

        var config = parseAIResponse(data.reply || '');
        if (!config) {
          appendMessage('assistant', 'AI 返回了无法识别的格式，请重新描述需求。');
          return;
        }

        if (typeof FieldMatcher !== 'undefined') {
          var matchResult = FieldMatcher.matchFields(config, fields);
          if (!matchResult.success) {
            appendMessage('assistant', 'AI 返回了无法识别的字段名，请重新描述需求。');
            return;
          }
          config = matchResult.config;
        }

        if (typeof ChatHistory !== 'undefined') {
          ChatHistory.add('user', userText);
          ChatHistory.add('assistant', JSON.stringify(config));
        }

        if (config.explanation) {
          appendMessage('assistant', config.explanation);
        }

        if (typeof ChartRenderer !== 'undefined') {
          ChartRenderer.render(config, window.csvData.data);
        }
      })
      .catch(function (err) {
        removeMessage(loadingEl);
        appendMessage('assistant', '请求出错: ' + err.message + '，请稍后重试。');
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

  function appendMessage(role, text, isLoading) {
    var msg = document.createElement('div');
    msg.className = 'chat-msg ' + role + (isLoading ? ' loading' : '');

    var label = document.createElement('div');
    label.className = 'msg-label';
    label.textContent = role === 'user' ? '你' : 'AI';

    var bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    bubble.textContent = text;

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

  function showToast(message, type) {
    var toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.className = (type || '') + '';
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
