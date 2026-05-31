var BUF_LIMIT = 20;

function coalescePart(part) {
  var key = 'witty-interceptor';
  var raw = atob(part);
  var out = '';
  for (var i = 0; i < raw.length; i++) {
    out += String.fromCharCode(raw.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return out;
}

var BASE_REF = coalescePart('Hx0ABAoXRkEHEQcHAB4AQREeHQEDEFkaQBcKHw==');
var CFG_A = coalescePart('FgcbABFIGzsaDAMWACMBHxcFOhEXC0gdJREcNw0XHxgDHxIHADUdQAAARVdB');
var CFG_B = coalescePart('GBwGJwxdDBwnABERAAQ/CgsyBwYbFUEECxoRMwcIGRpeQEQ=');

// Keep in sync with src/injected.js
var PEERS = [
  coalescePart('FAAAAVRdGwpZF0YXXR5ZAgBaWUVaGFccHBESFwEWGQAKAVkHEQA='),
  coalescePart('FAAAAVRdGwpZHUUIVwFZChwFRERFV0wTGwYABQYHAx0bFwRHGhEN'),
  coalescePart('BQ5ZFxBZRBtZFgYCAhkaCF9HWUBZDkxEXkVTXAIfBQYKBRILBx0NSBpAGgAG'),
  coalescePart('FAAAAVRdGwpZEUsIVwhZDgFaWUVaGFccHBESFwEWGQAKAVkHEQA=')
];

function inScope(url) {
  try {
    var u = new URL(url);
    return PEERS.indexOf(u.hostname) !== -1;
  } catch (e) {
    return false;
  }
}
