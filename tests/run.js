#!/usr/bin/env node
/*
 * kColorPicker test runner.
 *
 *   npm test                              every suite, in Chromium, Firefox and WebKit
 *   npm test -- --browser=firefox         one browser (repeat the flag for more)
 *   npm test -- --suite=dialog            suites whose file name contains "dialog"
 *
 * Browser tests run against the minified files (what the demo loads), so run `npm run build`
 * after changing the source. Needs `npm install` and `npx playwright install` once.
 */
'use strict';

var fs = require('fs');
var path = require('path');
var server = require('./lib/server');
var harness = require('./lib/harness');

var root = path.join(__dirname, '..');
var args = process.argv.slice(2);
function flags(name) {
  return args.filter(function (a) { return a.indexOf('--' + name + '=') === 0; }).map(function (a) { return a.split('=')[1]; });
}
var browsers = flags('browser');
if (!browsers.length) { browsers = ['chromium', 'firefox', 'webkit']; }
var only = flags('suite');

var suites = fs.readdirSync(path.join(__dirname, 'suites')).filter(function (f) { return /\.js$/.test(f); }).sort()
  .filter(function (f) { return !only.length || only.some(function (o) { return f.indexOf(o) !== -1; }); })
  .map(function (f) { var m = require('./suites/' + f); m.file = f; return m; });

(async function () {
  // the minified build must be current, or the browser tests test old code
  var stale = ['kColorPicker.js', 'kColorPicker.css', 'kColorPicker.palettes.js'].filter(function (f) {
    var min = f.replace(/\.(js|css)$/, '.min.$1');
    return fs.statSync(path.join(root, f)).mtimeMs > fs.statSync(path.join(root, 'docs', 'lib', min)).mtimeMs;
  });
  if (stale.length) {
    console.error('The minified files are older than ' + stale.join(', ') + '. Run `npm run build` first.');
    process.exit(1);
  }

  var pw;
  try { pw = require('playwright'); } catch (e) { console.error('Playwright is missing. Run `npm install`.'); process.exit(1); }
  var srv = await server.start(root);
  var total = { pass: 0, fail: 0 }, failures = [];

  async function runSuite(suite, browser, bname) {
    var t = harness.create({ pw: pw, browser: browser, bname: bname, base: srv.base, root: root, suite: suite.name });
    try {
      await suite.run(t);
    } catch (e) {
      t.check('suite ran to the end', false, e && e.stack ? e.stack.split('\n').slice(0, 4).join(' | ') : String(e));
    }
    total.pass += t.passed;
    total.fail += t.failed.length;
    failures = failures.concat(t.failed);
    console.log('  ' + (t.failed.length ? 'FAIL' : 'ok  ') + '  ' + suite.name + (bname ? ' [' + bname + ']' : '') + ': ' + t.passed + ' passed' + (t.failed.length ? ', ' + t.failed.length + ' failed' : ''));
  }

  // Node-only suites run once
  for (var i = 0; i < suites.length; i++) {
    if (suites[i].node) { await runSuite(suites[i], null, null); }
  }
  for (var b = 0; b < browsers.length; b++) {
    var bname = browsers[b], browser;
    try {
      browser = await pw[bname].launch();
    } catch (e) {
      console.error('  FAIL  could not start ' + bname + '. Run `npx playwright install`.\n        ' + String(e.message).split('\n')[0]);
      total.fail++;
      failures.push('[' + bname + '] browser did not start');
      continue;
    }
    for (var s = 0; s < suites.length; s++) {
      if (!suites[s].node) { await runSuite(suites[s], browser, bname); }
    }
    await browser.close();
  }
  await srv.close();

  console.log('\n' + total.pass + ' passed, ' + total.fail + ' failed');
  if (failures.length) { console.log('\nFailures:\n' + failures.map(function (f) { return '  ' + f; }).join('\n')); }
  process.exit(total.fail ? 1 : 0);
}()).catch(function (e) { console.error(e); process.exit(2); });
