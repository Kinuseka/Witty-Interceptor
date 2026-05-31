(function () {
  if (typeof BASE_REF === 'undefined' || window.location.origin !== new URL(BASE_REF).origin) {
    return;
  }

  var SOURCE = 'witty-interceptor';

  function getExtensionURL(path) {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) {
      return chrome.runtime.getURL(path);
    }
    if (typeof browser !== 'undefined' && browser.runtime && browser.runtime.getURL) {
      return browser.runtime.getURL(path);
    }
    return null;
  }

  var script = document.createElement('script');
  script.src = getExtensionURL('src/injected.js');
  script.async = false;
  (document.documentElement || document.head || document.body).appendChild(script);

  window.addEventListener('message', function (event) {
    if (event.source !== window || !event.data || event.data.source !== SOURCE) {
      return;
    }

    chrome.runtime.sendMessage({
      type: 'WTI_EVT',
      url: event.data.url,
      method: event.data.method,
      timestamp: event.data.timestamp,
      status: event.data.status,
      inBlob: event.data.inBlob,
      outBlob: event.data.outBlob
    });
  });
})();
