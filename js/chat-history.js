var ChatHistory = (function () {
  'use strict';

  var messages = [];
  var MAX_ROUNDS = 10;
  var STORAGE_KEY = 'session_chatHistory';

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch (e) {}
  }

  function add(role, content) {
    messages.push({ role: role, content: content });

    while (messages.length > MAX_ROUNDS * 2) {
      messages.shift();
    }

    persist();
  }

  function getRecent(rounds) {
    var n = (rounds || MAX_ROUNDS) * 2;
    if (messages.length <= n) {
      return messages.slice();
    }
    return messages.slice(messages.length - n);
  }

  function getAll() {
    return messages.slice();
  }

  function clear() {
    messages = [];
    localStorage.removeItem(STORAGE_KEY);
  }

  function count() {
    return messages.length;
  }

  function restore(msgs) {
    messages = msgs.slice();
    persist();
  }

  function load() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        messages = JSON.parse(saved);
      }
    } catch (e) {}
  }

  return {
    add: add,
    getRecent: getRecent,
    getAll: getAll,
    clear: clear,
    count: count,
    restore: restore,
    load: load
  };
})();
