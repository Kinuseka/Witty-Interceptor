function readBuffer(b64) {
  var binary = atob(b64.replace(/\s/g, ''));
  var bytes = new Uint8Array(binary.length);
  for (var i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function finalizeBytes(data) {
  if (!data || data.length === 0) {
    return data;
  }
  var pad = data[data.length - 1];
  if (pad < 1 || pad > 16 || data.length < pad) {
    return data;
  }
  for (var i = data.length - pad; i < data.length; i++) {
    if (data[i] !== pad) {
      return data;
    }
  }
  return data.slice(0, data.length - pad);
}

function materialize(seed) {
  var enc = new TextEncoder();
  var iv = enc.encode(seed.slice(0, 16));
  return crypto.subtle.digest('SHA-256', enc.encode(seed)).then(function (keyHash) {
    return crypto.subtle.importKey('raw', keyHash, { name: 'AES-CBC' }, false, ['decrypt']).then(function (key) {
      return { key: key, iv: iv };
    });
  });
}

function expandBlock(cipherB64, seed) {
  var cipherBytes = readBuffer(cipherB64);
  return materialize(seed).then(function (cfg) {
    return crypto.subtle.decrypt({ name: 'AES-CBC', iv: cfg.iv }, cfg.key, cipherBytes);
  }).then(function (plainBuffer) {
    var plain = new Uint8Array(plainBuffer);
    return new TextDecoder().decode(finalizeBytes(plain));
  });
}

function toStructured(text) {
  try {
    return { ok: true, data: JSON.parse(text) };
  } catch (e) {
    return { ok: false, data: { _raw: text } };
  }
}

function normalizeBody(raw, lane) {
  if (!raw || typeof raw !== 'string' || raw.trim() === '') {
    return Promise.resolve({ ok: true, data: null });
  }

  var trimmed = raw.trim();

  if (lane === 'in') {
    var envelope;
    try {
      envelope = JSON.parse(trimmed);
    } catch (e) {
      return Promise.resolve({
        ok: false,
        error: 'Invalid JSON: ' + e.message,
        rawPreview: trimmed.slice(0, 200)
      });
    }
    if (!envelope || !envelope.encrypted) {
      return Promise.resolve({
        ok: false,
        error: 'Missing payload field',
        rawPreview: trimmed.slice(0, 200)
      });
    }
    return expandBlock(envelope.encrypted, CFG_A)
      .then(function (plain) {
        return toStructured(plain);
      })
      .then(function (result) {
        return { ok: true, data: result.data };
      })
      .catch(function (err) {
        return {
          ok: false,
          error: err.message,
          rawPreview: trimmed.slice(0, 200)
        };
      });
  }

  return expandBlock(trimmed, CFG_A)
    .then(function (plain) {
      return toStructured(plain);
    })
    .then(function (result) {
      return { ok: true, data: result.data };
    })
    .catch(function (err) {
      return {
        ok: false,
        error: err.message,
        rawPreview: trimmed.slice(0, 200)
      };
    });
}
