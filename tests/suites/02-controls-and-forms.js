/*
 * Fine-tune sliders, typed values, recent colours, inline pickers, forms, disabled inputs,
 * Tab order and palettes. Most checks here guard a bug that was found and fixed.
 */
'use strict';

module.exports = {
  name: 'controls and forms',
  run: async function (t) {
    var ctx = await t.browser.newContext({ viewport: { width: 1000, height: 900 } });
    var page = await ctx.newPage();
    var errs = t.watch(page);
    await page.goto(t.base + '/_t/basics.html');
    var E = function (fn, arg) { return page.evaluate(fn, arg); };
    await E(function () { try { localStorage.clear(); sessionStorage.clear(); } catch (e) {} });

    /* ---------- fine-tune sliders ---------- */
    var shifted = await E(function () {
      var p = window.p1 = new kColorPicker('#t1', { slidersOpen: true });
      p.open();
      var shift = { hsl: 0, oklch: 0, rgb: 0 }, seed = 7;
      function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
      ['hsl', 'oklch', 'rgb'].forEach(function (m) {
        p.modelSel.value = m; p.modelSel.dispatchEvent(new Event('change', { bubbles: true }));
        for (var i = 0; i < 200; i++) {
          var hex = '#' + ('00000' + Math.floor(rnd() * 16777216).toString(16)).slice(-6);
          p.setValue(hex);
          var ch = p._chans[p._chans.length - 1];
          ch.range.value = 40; ch.range.dispatchEvent(new Event('input', { bubbles: true }));
          if (p.getColor().hex !== hex) { shift[m]++; }
        }
      });
      p.modelSel.value = 'hsl'; p.modelSel.dispatchEvent(new Event('change', { bubbles: true }));
      return shift;
    });
    t.check('the Opacity slider never changes the colour itself, in any channel model', shifted.hsl + shifted.oklch + shifted.rgb === 0, shifted);

    var pid = await E(function () { return p1.id; });
    var nums = page.locator('#' + pid + '-panel .kcp-num'), ranges = page.locator('#' + pid + '-panel .kcp-range');
    async function chans() { return E(function () { return { hex: p1.getColor().hex8, ranges: p1._chans.map(function (c) { return c.range.value; }), nums: p1._chans.map(function (c) { return c.number.value; }) }; }); }
    await E(function () { p1.setValue('#3367cd'); });
    await nums.nth(0).click(); await nums.nth(0).fill('999'); await page.keyboard.press('Enter');
    var c1 = await chans();
    t.check('a number typed out of range shows the value applied (hue 999 becomes 360)', c1.nums[0] === '360' && c1.ranges[0] === '360', c1);
    await E(function () { p1.modelSel.value = 'rgb'; p1.modelSel.dispatchEvent(new Event('change', { bubbles: true })); p1.setValue('#3367cd'); });
    await nums.nth(0).click(); await nums.nth(0).fill('999'); await page.keyboard.press('Tab');
    var c2 = await chans();
    t.check('red typed as 999 then Tab: 255 applied and shown', c2.hex === '#ff67cdff' && c2.nums[0] === '255' && c2.ranges[0] === '255', c2);
    await nums.nth(2).click(); await nums.nth(2).fill(''); await page.keyboard.press('Enter');
    var c3 = await chans();
    t.check('a cleared number field goes back to the current value', c3.nums[2] === '205' && c3.hex === '#ff67cdff', c3);

    await E(function () { p1.modelSel.value = 'hsl'; p1.modelSel.dispatchEvent(new Event('change', { bubbles: true })); });
    for (var col of ['#f4f5f6', '#050403', '#3367cd']) {
      await E(function (c) { p1.setValue(c); }, col);
      var stuck = [];
      for (var i = 0; i < 3; i++) {
        await ranges.nth(i).focus();
        var before = +(await ranges.nth(i).inputValue());
        for (var n = 0; n < 6; n++) { await page.keyboard.press('ArrowRight'); }
        var after = +(await ranges.nth(i).inputValue());
        if (after <= before && before < 100) { stuck.push('HSL'[i] + ' ' + before + '->' + after); }
      }
      t.check('arrow keys move every HSL slider for ' + col + ' (none get stuck)', stuck.length === 0, stuck);
    }
    await E(function () { p1.setValue('#3367cd'); });
    await ranges.nth(3).focus();
    for (var k = 0; k < 30; k++) { await page.keyboard.press('ArrowLeft'); }
    var c4 = await chans();
    t.check('30 presses on the Opacity slider change only opacity', c4.hex === '#3367cdb3' && c4.nums[3] === '70', c4);
    await E(function () { p1.modelSel.value = 'oklch'; p1.modelSel.dispatchEvent(new Event('change', { bubbles: true })); p1.setValue('#3367cd'); });
    await nums.nth(1).click(); await nums.nth(1).fill('0.37'); await page.keyboard.press('Enter');
    var c5 = await chans();
    t.check('OKLCH chroma beyond the screen gamut is reduced, and the field shows what was applied', c5.nums[1] === '0.249' && c5.ranges[1] === '0.249', c5);
    await E(function () { p1.modelSel.value = 'hsl'; p1.modelSel.dispatchEvent(new Event('change', { bubbles: true })); p1.setRestrictions({ lightness: [0.3, 0.7], enforce: true }); p1.setValue('#3367cd'); });
    await nums.nth(2).click(); await nums.nth(2).fill('100'); await page.keyboard.press('Enter');
    var c6 = await chans();
    t.check('an enforced lightness rule stops a typed value at the limit, and the field shows it', c6.nums[2] === '68' && c6.hex === '#7c9edfff', c6);
    await E(function () { p1.setRestrictions(null); p1.close(); });

    /* ---------- announcements, hue ends ---------- */
    await E(function () { p1.setValue('#3366cc'); p1.open(); p1.area.focus(); });
    var anns = [];
    for (var a = 0; a < 3; a++) {
      await page.keyboard.press('ArrowRight'); await page.waitForTimeout(600);
      anns.push(await E(function () { var s = p1.liveIn.textContent; p1.liveIn.textContent = ''; return s; }));
    }
    t.check('arrow keys on the colour area are not announced as "selected" (no rule state changed)', anns.join('') === '', anns);
    var hue = await E(function () {
      p1.setValue('#ff0000'); p1.hue.focus();
      p1.hue.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      var left = p1.getValue();
      p1.hue.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
      return { left: left, end: p1.getValue(), aria: p1.hue.getAttribute('aria-valuenow') };
    });
    t.check('hue strip stops at both ends', hue.left === '#ff0000' && hue.end === '#ff0000' && hue.aria === '360', hue);
    await E(function () { p1.close(); });

    /* ---------- typing in the attached input ---------- */
    await E(function () { p1.setValue('#ff0000'); });
    await page.locator('#t1').fill('red'); await page.locator('#t1').press('Tab');
    t.check('the same colour typed another way is rewritten in the output format', (await page.locator('#t1').inputValue()) === '#ff0000', await page.locator('#t1').inputValue());
    var typed = await E(function () {
      var changes = [];
      var p = window.p4 = new kColorPicker('#t4', { restrict: { contrast: { against: '#fff', wcag: 'AA', enforce: true } }, onChange: function (c) { changes.push(c.value); } });
      var el = document.getElementById('t4');
      el.value = '#000'; el.dispatchEvent(new Event('input', { bubbles: true }));
      el.value = '#ffff00'; el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return { host: el.value, value: p.getValue(), changes: changes };
    });
    t.check('a blocked typed value leaves the last chosen colour, not a half-typed preview', typed.host === '#3366cc' && typed.value === '#3366cc' && typed.changes.length === 0, typed);
    var empty = await E(function () { new kColorPicker('#t2'); return document.getElementById('t2').value; });
    t.check('without allowEmpty an empty input is filled with black', empty === '#000000', empty);

    /* ---------- recent, inline ---------- */
    var recent = await E(function () {
      localStorage.setItem('kcp-recent', JSON.stringify(['#ff000080', '#ff0000', '#00ff00', '#00ff0040']));
      var p = new kColorPicker('#t3', { alpha: false });
      p.open();
      var out = [].map.call(p.recentList.querySelectorAll('[role=option]'), function (o) { return o.getAttribute('data-key'); });
      p.close(); localStorage.removeItem('kcp-recent');
      return out;
    });
    t.check('with alpha off, a colour saved at two opacities shows once in Recent', recent.join() === '#ff0000,#00ff00', recent);
    var inl = await E(function () {
      return new Promise(function (resolve) {
        var p = new kColorPicker('#inl', { value: '#3366cc' });
        setTimeout(function () {
          document.getElementById('hidden-box').className = '';
          setTimeout(function () { resolve({ canvas: [p.areaCanvas.width, p.areaCanvas.height], css: [p.area.clientWidth, p.area.clientHeight], dpr: window.devicePixelRatio }); }, 300);
        }, 100);
      });
    });
    t.check('an inline picker built while hidden draws its colour area once shown', inl.canvas[0] === Math.round(inl.css[0] * inl.dpr) && inl.canvas[1] === Math.round(inl.css[1] * inl.dpr), inl);
    t.check('no console errors on the basics page', errs.length === 0, errs);
    await ctx.close();

    /* ---------- forms, disabled, Tab order, repeated palette colours ---------- */
    var ctx2 = await t.browser.newContext({ viewport: { width: 1000, height: 900 } });
    var pg = await ctx2.newPage();
    var errs2 = t.watch(pg);
    await pg.goto(t.base + '/_t/forms.html');
    await pg.evaluate(function () {
      window.P = {};
      ['a1', 'a2', 'a3', 'a4', 'a5'].forEach(function (id) { P[id] = new kColorPicker('#' + id); });
      P.a6 = new kColorPicker('#a6', { palette: 'tailwind', paletteOpen: true });
      P.a1.setValue('#ff0000', { emit: true }); P.a2.setValue('#00ff00', { emit: true });
    });
    await pg.locator('#rst').click(); await pg.waitForTimeout(100);
    var reset = await pg.evaluate(function () { return [P.a1.getValue(), P.a1.triggerSwatch.style.backgroundColor, P.a2.getValue(), P.a2.triggerSwatch.style.backgroundColor]; });
    t.check('a form reset returns text and native pickers to the reset value', reset.join('|') === '#3366cc|rgb(51, 102, 204)|#e03131|rgb(224, 49, 49)', reset);
    for (var id of ['a3', 'a4']) {
      var trig = pg.locator('#' + id + ' + .kcp-trigger');
      var dis = await trig.isDisabled();
      await pg.evaluate(function (i) { P[i].open(); }, id);
      var st = await pg.evaluate(function (i) { return { open: P[i].isOpen, value: document.getElementById(i).value }; }, id);
      t.check((id === 'a3' ? 'disabled' : 'read-only') + ' input: swatch button disabled and the picker will not open', dis && !st.open && st.value === '#00aa00', { disabled: dis, st: st });
    }
    await pg.evaluate(function () { document.getElementById('a3').disabled = false; });
    await pg.waitForTimeout(50);
    t.check('re-enabling the input re-enables the swatch button', !(await pg.locator('#a3 + .kcp-trigger').isDisabled()));
    await pg.evaluate(function () { P.a5.open(); P.a5.doneBtn.focus(); });
    await pg.keyboard.press('Tab');
    t.check('Tab out of the popover skips a next control that cannot take focus', await pg.evaluate(function () { return document.activeElement.id === 'real' && !P.a5.isOpen; }), await pg.evaluate(function () { return document.activeElement.id || document.activeElement.className; }));
    await pg.evaluate(function () { P.a6.open(); });
    await pg.locator('dialog.kcp-popover[open] [aria-label^="Neutral 50,"]').click();
    var sel = await pg.locator('dialog.kcp-popover[open] .kcp-palette [aria-selected=true]').evaluateAll(function (els) { return els.map(function (e) { return e.getAttribute('aria-label'); }); });
    t.check('when a palette repeats a colour, the swatch picked is the one marked selected', sel.length === 1 && /^Neutral 50/.test(sel[0]), sel);
    t.check('no console errors on the forms page', errs2.length === 0, errs2);
    await ctx2.close();
  }
};
