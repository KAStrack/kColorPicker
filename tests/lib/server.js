/*
 * Static server for the tests. Every response carries the strict Content Security Policy the
 * plugin promises to work under, so a CSP violation shows up as a console error in the tests.
 *
 *   /            the repository root (the plugin files and docs/)
 *   /_t/...      tests/fixtures/ (test-only pages)
 */
'use strict';

var http = require('http');
var fs = require('fs');
var path = require('path');

var CSP = "default-src 'self'; script-src 'self'; style-src 'self'";
var TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};

/** Start on a free port. Resolves to { base, close }. */
function start(root) {
  root = path.resolve(root);
  var fixtures = path.join(__dirname, '..', 'fixtures');
  var server = http.createServer(function (req, res) {
    var u = decodeURIComponent(req.url.split('?')[0]);
    if (u.slice(-1) === '/') { u += 'index.html'; }
    var base = root, rel = u;
    if (u.indexOf('/_t/') === 0) { base = fixtures; rel = u.slice(4); }
    var f = path.join(base, rel);
    if (f.indexOf(base) !== 0) { res.writeHead(403); res.end(); return; }
    fs.readFile(f, function (err, buf) {
      if (err) { res.writeHead(404); res.end('not found'); return; }
      res.writeHead(200, {
        'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream',
        'Content-Security-Policy': CSP,
        'Cache-Control': 'no-store'
      });
      res.end(buf);
    });
  });
  return new Promise(function (resolve, reject) {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', function () {
      resolve({
        base: 'http://127.0.0.1:' + server.address().port,
        close: function () { return new Promise(function (r) { server.close(r); }); }
      });
    });
  });
}

module.exports = { start: start, CSP: CSP };
