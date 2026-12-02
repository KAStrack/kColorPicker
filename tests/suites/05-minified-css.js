/*
 * The minified stylesheet renders exactly like the source: the demo page is loaded once with each,
 * with every popover laid out, and the computed style of every picker element (and its ::before,
 * ::after and ::backdrop) is compared, in light and dark (and forced colors in Chromium).
 */
'use strict';

var fs = require('fs');
var path = require('path');

module.exports = {
  name: 'minified CSS',
  run: async function (t) {
    var source = fs.readFileSync(path.join(t.root, 'kColorPicker.css'), 'utf8');

    async function snapshot(useSource, scheme, forced) {
      var ctx = await t.browser.newContext({ viewport: { width: 1100, height: 900 }, colorScheme: scheme, forcedColors: forced });
      var page = await ctx.newPage();
      if (useSource) {
        await page.route('**/lib/kColorPicker.min.css', function (r) { r.fulfill({ status: 200, contentType: 'text/css; charset=utf-8', body: source }); });
      }
      await page.goto(t.base + '/docs/index.html');
      await page.evaluate(function () {
        try { localStorage.setItem('kcp-recent', JSON.stringify(['#ff0000', '#00ff0080', '#3366cc'])); } catch (e) {}
        // lay every popover out at once without opening it as a modal (only one modal can be used at a time)
        ['cw-color', 'both-color', 'oklch-color', 'theme-a', 'theme-b', 'po-color', 'range-color', 'empty-color', 'basic-color'].forEach(function (id) {
          var p = document.getElementById(id)._kcp;
          if (p.palSec.tagName === 'DETAILS') { p.palSec.open = true; }
          p.fine.open = true;
          if (p.genBtn && !p.tools.hidden) { p.genBtn.click(); }
          if (id === 'basic-color') { p.text.value = 'zzz'; p._applyText(); p.text.value = 'blu'; p._updateSuggestions(); p._setSugg(0); }
          p._buildRecent(); p._render();
          p.panel.setAttribute('open', ''); p.panel.style.top = '0px'; p.panel.style.left = '0px';
        });
        document.getElementById('api-color').disabled = true;
        // one real modal, to cover the :modal and ::backdrop rules
        var mp = document.getElementById('alpha-color')._kcp; mp.open(); mp.palSec.open = true;
      });
      await page.waitForTimeout(300);
      var data = await page.evaluate(function () {
        var out = {}, els = document.querySelectorAll('.kcp-panel, .kcp-panel *, .kcp-trigger, .kcp-trigger *, .kcp-sr');
        function grab(el, pseudo) {
          var cs = getComputedStyle(el, pseudo), o = {};
          if (pseudo && pseudo !== '::backdrop' && cs.content === 'none') { return null; }
          for (var i = 0; i < cs.length; i++) { o[cs[i]] = cs.getPropertyValue(cs[i]); }
          return o;
        }
        for (var i = 0; i < els.length; i++) {
          var key = i + ' ' + els[i].tagName + '.' + (typeof els[i].className === 'string' ? els[i].className : '');
          out[key] = grab(els[i], null);
          var b = grab(els[i], '::before'), a = grab(els[i], '::after');
          if (b) { out[key + '::before'] = b; }
          if (a) { out[key + '::after'] = a; }
          if (els[i].tagName === 'DIALOG') { out[key + '::backdrop'] = grab(els[i], '::backdrop'); }
        }
        return out;
      });
      await ctx.close();
      return data;
    }

    var modes = [['light', 'none'], ['dark', 'none']];
    if (t.bname === 'chromium') { modes.push(['light', 'active']); }
    for (var m = 0; m < modes.length; m++) {
      var label = modes[m][0] + (modes[m][1] === 'active' ? ' forced colors' : '');
      var a = await snapshot(false, modes[m][0], modes[m][1]), b = await snapshot(true, modes[m][0], modes[m][1]);
      var keys = Object.keys(a), diffs = [];
      if (keys.length !== Object.keys(b).length) { diffs.push('element count ' + keys.length + ' vs ' + Object.keys(b).length); }
      keys.forEach(function (k) {
        var x = a[k], y = b[k];
        if (!y) { diffs.push(k + ' missing with the source stylesheet'); return; }
        Object.keys(x).forEach(function (prop) {
          // custom property values keep their source whitespace; the minifier removes it
          var nx = prop.indexOf('--') === 0 ? String(x[prop]).replace(/\s+/g, '') : x[prop];
          var ny = prop.indexOf('--') === 0 ? String(y[prop]).replace(/\s+/g, '') : y[prop];
          if (nx !== ny) { diffs.push(k + ' | ' + prop + ': min=' + x[prop] + ' source=' + y[prop]); }
        });
      });
      t.check(label + ': ' + keys.length + ' elements render identically with the minified and source CSS', diffs.length === 0, diffs.slice(0, 8));
    }
  }
};
