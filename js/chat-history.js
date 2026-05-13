var ChatHistory = (function () {
  'use strict';

  var messages = [];
  var MAX_ROUNDS = 10;

  function add(role, content) {
    messages.push({ role: role, content: content });

    while (messages.length > MAX_ROUNDS * 2) {
      messages.shift();
    }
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
  }

  function count() {
    return messages.length;
  }

  return {
    add: add,
    getRecent: getRecent,
    getAll: getAll,
    clear: clear,
    count: count
  };
})();
