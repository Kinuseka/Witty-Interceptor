var WtiView = (function () {
  var refreshTimer = null;

  function sendMessage(msg, callback) {
    chrome.runtime.sendMessage(msg, callback);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatTime(ts) {
    var d = new Date(ts);
    return d.toLocaleTimeString() + ' ' + d.toLocaleDateString();
  }

  function shortPath(url) {
    try {
      var u = new URL(url);
      return u.pathname + (u.search || '');
    } catch (e) {
      return url;
    }
  }

  function formatPayload(section) {
    if (!section) {
      return '<span class="error-box">(empty)</span>';
    }
    if (section.ok === false) {
      var html = '<div class="error-box">' + escapeHtml(section.error || 'Parse failed') + '</div>';
      if (section.rawPreview) {
        html += '<pre class="json-block">' + escapeHtml(section.rawPreview) + '</pre>';
      }
      return html;
    }
    if (section.data === null || section.data === undefined) {
      return '<span class="error-box">(empty)</span>';
    }
    return '<pre class="json-block">' + escapeHtml(JSON.stringify(section.data, null, 2)) + '</pre>';
  }

  function init(options) {
    options = options || {};
    var listEl = document.getElementById('capture-list');
    var statusEl = document.getElementById('status');
    var autoRefreshEl = document.getElementById('auto-refresh');
    var openRowIds = {};

    function getRowEl(id) {
      return listEl.querySelector('.capture-item[data-capture-id="' + id + '"]');
    }

    function showEmptyState() {
      listEl.innerHTML = '<li class="empty-state">Waiting for activity…</li>';
      statusEl.textContent = 'No entries yet. Visit the student portal and use the site.';
    }

    function createRowElement(row) {
      var li = document.createElement('li');
      li.className = 'capture-item';
      li.setAttribute('data-capture-id', row.id);
      if (openRowIds[row.id]) {
        li.classList.add('open');
      }
      var statusClass = row.status >= 200 && row.status < 300 ? 'ok' : 'err';
      li.innerHTML =
        '<div class="capture-header">' +
          '<span>' +
            '<span class="capture-method">' + escapeHtml(row.method) + '</span>' +
            '<span class="capture-status ' + statusClass + '">' + row.status + '</span>' +
            '<span class="capture-path">' + escapeHtml(shortPath(row.url)) + '</span>' +
          '</span>' +
          '<span class="capture-meta">' + formatTime(row.timestamp) + '</span>' +
        '</div>' +
        '<div class="capture-body">' +
          '<div class="section-title">URL</div>' +
          '<pre class="json-block">' + escapeHtml(row.url) + '</pre>' +
          '<div class="section-title">Inbound</div>' +
          formatPayload(row.inPart) +
          '<div class="section-title">Outbound</div>' +
          formatPayload(row.outPart) +
        '</div>';
      li.querySelector('.capture-header').addEventListener('click', function () {
        li.classList.toggle('open');
        if (li.classList.contains('open')) {
          openRowIds[row.id] = true;
        } else {
          delete openRowIds[row.id];
        }
      });
      return li;
    }

    function syncRows(rows) {
      if (!rows || rows.length === 0) {
        openRowIds = {};
        showEmptyState();
        return;
      }

      var empty = listEl.querySelector('.empty-state');
      if (empty) {
        empty.remove();
      }

      var idSet = {};
      var i;
      for (i = 0; i < rows.length; i++) {
        idSet[rows[i].id] = true;
      }

      var items = listEl.querySelectorAll('.capture-item[data-capture-id]');
      for (i = items.length - 1; i >= 0; i--) {
        var staleId = items[i].getAttribute('data-capture-id');
        if (!idSet[staleId]) {
          delete openRowIds[staleId];
          items[i].remove();
        }
      }

      for (i = 0; i < rows.length; i++) {
        var row = rows[i];
        if (getRowEl(row.id)) {
          continue;
        }

        var li = createRowElement(row);
        var insertBefore = null;
        var k;
        for (k = i + 1; k < rows.length; k++) {
          var existing = getRowEl(rows[k].id);
          if (existing) {
            insertBefore = existing;
            break;
          }
        }
        if (insertBefore) {
          listEl.insertBefore(li, insertBefore);
        } else {
          listEl.appendChild(li);
        }
      }

      statusEl.textContent = rows.length + ' item(s)';
    }

    function loadRows(silent) {
      if (!silent) {
        statusEl.textContent = 'Loading…';
      }
      sendMessage({ type: 'WTI_LIST' }, function (res) {
        if (chrome.runtime.lastError) {
          statusEl.textContent = 'Error: ' + chrome.runtime.lastError.message;
          return;
        }
        syncRows(res && res.rows ? res.rows : []);
      });
    }

    function setAutoRefresh(on) {
      if (refreshTimer) {
        clearInterval(refreshTimer);
        refreshTimer = null;
      }
      if (on) {
        refreshTimer = setInterval(function () {
          loadRows(true);
        }, 1500);
      }
    }

    document.getElementById('btn-refresh').addEventListener('click', function () {
      loadRows(false);
    });
    document.getElementById('btn-clear').addEventListener('click', function () {
      sendMessage({ type: 'WTI_RESET' }, function () {
        loadRows(true);
      });
    });

    var detachBtn = document.getElementById('btn-detach');
    if (detachBtn) {
      detachBtn.addEventListener('click', function () {
        sendMessage({ type: 'WTI_PANEL' });
      });
    }

    if (autoRefreshEl) {
      autoRefreshEl.addEventListener('change', function () {
        setAutoRefresh(autoRefreshEl.checked);
      });
      if (options.autoRefreshDefault !== false) {
        autoRefreshEl.checked = true;
        setAutoRefresh(true);
      }
    }

    chrome.storage.onChanged.addListener(function (changes, area) {
      if (area === 'local' && changes.wti_buf && options.autoRefreshOnStorage !== false) {
        loadRows(true);
      }
    });

    if (options.clearBadge) {
      sendMessage({ type: 'WTI_BADGE' });
    }

    loadRows(false);
  }

  return { init: init };
})();
