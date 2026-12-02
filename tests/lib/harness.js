/*
 * Shared helpers for the test suites: pass/fail checks, console-error watching, axe-core.
 */
'use strict';

var fs = require('fs');

var axeSource = null;
function axeSrc() {
  if (!axeSource) { axeSource = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'); }
  return axeSource;
}

// Browser messages that are not about kColorPicker:
// - WebKit logs "Refused to apply a stylesheet…" for every <select> on a page with a strict CSP,
//   even a page without the plugin.
// - Firefox warns about "scroll-linked positioning" on any page that repositions on scroll.
var NOISE = /Refused to apply a stylesheet because its hash|scroll-linked positioning/;

function create(o) {
  var t = {
    pw: o.pw, browser: o.browser, bname: o.bname, base: o.base, root: o.root,
    passed: 0, failed: []
  };
  var tag = o.bname ? '[' + o.bname + '] ' : '';
  var verbose = process.env.KCP_VERBOSE === '1';

  /** Record one check. detail is shown when it fails. */
  t.check = function (name, ok, detail) {
    if (ok) {
      t.passed++;
      if (verbose) { console.log('    pass ' + tag + o.suite + ': ' + name); }
    } else {
      var d = detail === undefined ? '' : ' :: ' + (typeof detail === 'string' ? detail : JSON.stringify(detail));
      t.failed.push(tag + o.suite + ': ' + name + d.slice(0, 900));
      console.log('    FAIL ' + tag + name + d.slice(0, 900));
    }
  };

  /** Collect console errors, warnings and page errors that aren't known browser noise. */
  t.watch = function (page) {
    var errs = [];
    page.on('console', function (m) {
      if ((m.type() === 'error' || m.type() === 'warning') && !NOISE.test(m.text())) { errs.push(m.type() + ': ' + m.text()); }
    });
    page.on('pageerror', function (e) { errs.push('pageerror: ' + e.message); });
    return errs;
  };

  /** Run axe-core (WCAG 2.0/2.1/2.2 A and AA, plus best practice) and check there are no violations. */
  t.axe = async function (page, label) {
    // under the strict CSP a <script> tag can't be added; evaluate the source instead
    await page.evaluate(axeSrc());
    var r = await page.evaluate(function () {
      return window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } }).then(function (res) {
        return res.violations.map(function (v) {
          return v.id + ' (' + v.impact + ') x' + v.nodes.length + ' e.g. ' + v.nodes[0].target.join(' ') + ' :: ' + (v.nodes[0].failureSummary || '').replace(/\s+/g, ' ').slice(0, 160);
        });
      });
    });
    t.check('axe: ' + label, r.length === 0, r);
  };

  return t;
}

module.exports = { create: create };
