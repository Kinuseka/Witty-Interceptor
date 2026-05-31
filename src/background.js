var STORE_KEY = 'wti_buf';
var panelWindowId = null;
var PANEL_URL = 'src/panel/panel.html';
var PANEL_WIDTH = 520;
var PANEL_HEIGHT = 720;

function readBuf(callback) {
  chrome.storage.local.get(STORE_KEY, function (result) {
    callback(result[STORE_KEY] || []);
  });
}

function writeBuf(rows, callback) {
  var data = {};
  data[STORE_KEY] = rows;
  chrome.storage.local.set(data, callback || function () {});
}

function ingestRow(message, sendResponse) {
  var id = String(message.timestamp) + '-' + Math.random().toString(36).slice(2, 8);

  Promise.all([
    normalizeBody(message.inBlob, 'in'),
    normalizeBody(message.outBlob, 'out')
  ]).then(function (results) {
    var entry = {
      id: id,
      url: message.url,
      method: message.method,
      timestamp: message.timestamp,
      status: message.status,
      inPart: results[0],
      outPart: results[1]
    };

    readBuf(function (rows) {
      rows.unshift(entry);
      if (rows.length > BUF_LIMIT) {
        rows = rows.slice(0, BUF_LIMIT);
      }
      writeBuf(rows, function () {
        chrome.browserAction.setBadgeText({ text: '!' });
        chrome.browserAction.setBadgeBackgroundColor({ color: '#2563eb' });
        sendResponse({ ok: true });
      });
    });
  }).catch(function (err) {
    sendResponse({ ok: false, error: err.message });
  });

  return true;
}

function openDetachedPanel(sendResponse) {
  if (panelWindowId !== null) {
    chrome.windows.get(panelWindowId, function (win) {
      if (chrome.runtime.lastError || !win) {
        panelWindowId = null;
        createDetachedPanel(sendResponse);
      } else {
        chrome.windows.update(panelWindowId, { focused: true });
        if (sendResponse) {
          sendResponse({ ok: true, focused: true });
        }
      }
    });
    return;
  }
  createDetachedPanel(sendResponse);
}

function createDetachedPanel(sendResponse) {
  chrome.windows.create({
    url: chrome.runtime.getURL(PANEL_URL),
    type: 'popup',
    width: PANEL_WIDTH,
    height: PANEL_HEIGHT,
    focused: true
  }, function (win) {
    if (win && win.id) {
      panelWindowId = win.id;
    }
    if (sendResponse) {
      sendResponse({ ok: true, windowId: panelWindowId });
    }
  });
}

chrome.windows.onRemoved.addListener(function (windowId) {
  if (windowId === panelWindowId) {
    panelWindowId = null;
  }
});

chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
  if (message.type === 'WTI_EVT') {
    return ingestRow(message, sendResponse);
  }

  if (message.type === 'WTI_PANEL') {
    openDetachedPanel(sendResponse);
    return true;
  }

  if (message.type === 'WTI_LIST') {
    readBuf(function (rows) {
      sendResponse({ rows: rows });
    });
    return true;
  }

  if (message.type === 'WTI_RESET') {
    writeBuf([], function () {
      chrome.browserAction.setBadgeText({ text: '' });
      sendResponse({ ok: true });
    });
    return true;
  }

  if (message.type === 'WTI_BADGE') {
    chrome.browserAction.setBadgeText({ text: '' });
    sendResponse({ ok: true });
    return true;
  }
});
