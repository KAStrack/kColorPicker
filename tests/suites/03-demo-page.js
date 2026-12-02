/*
 * The demo and documentation pages: every demo runs, axe-core finds no violations in light and
 * dark (with each popover open), and a keyboard-only and pointer pass through the main features.
 */
'use strict';

module.exports = {
  name: 'demo page',
  run: async function (t) {
    var base = t.base;
    for (var theme of ['light', 'dark']) {
      // WebKit reports a transparent body background under an emulated dark scheme (the page still paints
      // dark), which misleads axe, so there the page's own Dark button is used instead.
      var viaButton = t.bname === 'webkit' && theme === 'dark';
      var ctx = await t.browser.newContext({ viewport: { width: 1100, height: 900 }, colorScheme: viaButton ? 'light' : theme });
      var page = await ctx.newPage();
      var errs = t.watch(page);
      var reqs = [];
      page.on('request', function (r) { reqs.push(r.url().replace(base, '')); });
      await page.goto(base + '/docs/index.html');
      if (viaButton) { await page.locator('[data-theme-set=dark]').click(); }
      await page.waitForTimeout(300);
      if (theme === 'light') {
        t.check('demo loads the minified files from docs/lib (works when docs/ is published alone)', reqs.indexOf('/docs/lib/kColorPicker.min.js') !== -1 && reqs.indexOf('/docs/lib/kColorPicker.min.css') !== -1 && reqs.indexOf('/docs/lib/kColorPicker.palettes.min.js') !== -1 && reqs.filter(function (r) { return /^\/kColorPicker|\.\.\//.test(r); }).length === 0, reqs);
        t.check('demo reports the version in kColorPicker.js', (await page.evaluate(function () { return kColorPicker.version; })) === require(require('path').join(t.root, 'kColorPicker.js')).version);
        t.check('no demo errors', (await page.locator('.demo-error').count()) === 0);
        t.check('17 demos ran', (await page.locator('.source-toggle').count()) === 17, await page.locator('.source-toggle').count());
        t.check('View source shows readable code', /new kColorPicker\('#basic-color'\);/.test(await page.locator('#demo-basic .tab-panel code').first().textContent()));
      }
      await t.axe(page, theme + ' demo page at rest');

      // open several popovers in turn, with palette / sliders / suggestions showing
      var ids = ['basic-color', 'native-color', 'oklch-color', 'cw-color', 'both-color', 'po-color', 'range-color', 'val-color', 'theme-a', 'theme-b', 'alpha-color', 'empty-color'];
      for (var id of ids) {
        await page.evaluate(function (i) { var p = document.getElementById(i)._kcp; p.open(); if (p.palSec && p.palSec.tagName === 'DETAILS') { p.palSec.open = true; } p.fine.open = true; }, id);
        await page.waitForTimeout(120);
        if (id === 'basic-color') { await page.keyboard.type('blu'); await page.waitForTimeout(80); await page.keyboard.press('ArrowDown'); }
        if (id === 'cw-color') { await page.evaluate(function () { document.getElementById('cw-color')._kcp.genBtn.click(); }); await page.waitForTimeout(80); }
        await t.axe(page, theme + ' popover ' + id);
        await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
        await page.evaluate(function (i) { document.getElementById(i)._kcp.close(); }, id);
      }
      // inline pickers on the page were covered by the at-rest run; docs page
      await page.goto(base + '/docs/docs.html'); await page.waitForTimeout(200);
      await t.axe(page, theme + ' docs page');
      t.check(theme + ' console + CSP clean', errs.length === 0, errs);
      await ctx.close();
    }

    /* ---------- keyboard-only pass ---------- */
    var ctx2 = await t.browser.newContext({ viewport: { width: 1100, height: 900 } });
    var page2 = await ctx2.newPage();
    var errs2 = t.watch(page2);
    await page2.goto(base + '/docs/index.html');
    await page2.evaluate(function () {
      try { localStorage.removeItem('kcp-recent'); sessionStorage.removeItem('kcp-recent'); } catch (e) {}
      window.__ev = [];
      var el = document.getElementById('basic-color');
      el.addEventListener('input', function () { __ev.push('input ' + el.value); });
      el.addEventListener('change', function () { __ev.push('change ' + el.value); });
    });
    var active = function () { return page2.evaluate(function () { var a = document.activeElement; return a.getAttribute('aria-label') || a.id || a.className || a.tagName; }); };
    var P = function (fn, arg) { return page2.evaluate(fn, arg); };
    await page2.locator('#basic-color').focus();
    await page2.keyboard.press('Tab');
    t.check('Tab reaches the swatch button', /kcp-trigger/.test(await P(function () { return document.activeElement.className; })));
    await page2.keyboard.press('Enter');
    t.check('Enter opens, focus in value box', (await P(function () { var p = document.getElementById('basic-color')._kcp; return p.isOpen && document.activeElement === p.text; })));
    await page2.keyboard.type('tom'); await page2.waitForTimeout(60);
    t.check('suggestions open', await P(function () { var p = document.getElementById('basic-color')._kcp; return !p.sugg.hidden && p.text.getAttribute('aria-expanded') === 'true'; }));
    await page2.keyboard.press('ArrowDown'); await page2.keyboard.press('Enter');
    t.check('suggestion picks tomato', (await page2.locator('#basic-color').inputValue()) === '#ff6347', await page2.locator('#basic-color').inputValue());
    await page2.keyboard.type('zzz'); await page2.keyboard.press('Enter');
    t.check('unreadable value shows a message', await P(function () { var p = document.getElementById('basic-color')._kcp; return p.msg.classList.contains('kcp-msg--show') && p.text.getAttribute('aria-invalid') === 'true'; }));
    await page2.keyboard.press('ControlOrMeta+A'); await page2.keyboard.type('rgb(0 128 128)'); await page2.keyboard.press('Enter');
    t.check('typed rgb() accepted', (await page2.locator('#basic-color').inputValue()) === '#008080', await page2.locator('#basic-color').inputValue());
    await page2.keyboard.press('Tab');
    t.check('Tab to Palette heading', (await P(function () { return document.activeElement.tagName; })) === 'SUMMARY');
    await page2.keyboard.press('Enter'); await page2.waitForTimeout(80);
    await page2.keyboard.press('Tab');
    t.check('Tab into palette list', (await P(function () { return document.activeElement.getAttribute('role'); })) === 'option', await active());
    var first = await active();
    await page2.keyboard.press('ArrowRight'); await page2.keyboard.press('ArrowDown');
    var moved = await active();
    t.check('arrows move through swatches', moved !== first && /Orange|orange/.test(moved), first + ' -> ' + moved);
    await page2.keyboard.press('Enter');
    t.check('Enter picks the swatch', (await page2.locator('#basic-color').inputValue()) === '#c85d00', await page2.locator('#basic-color').inputValue());
    await page2.keyboard.press('End'); await page2.keyboard.press('Home');
    t.check('Home goes to first swatch', (await active()) === first, await active());
    // on to the colour area (one Tab stop per list; recent list now exists)
    for (var i = 0; i < 6; i++) { await page2.keyboard.press('Tab'); if ((await P(function () { return document.activeElement.className; })) === 'kcp-area') { break; } }
    t.check('Tab reaches the colour area', (await P(function () { return document.activeElement.className; })) === 'kcp-area', await active());
    var v0 = await page2.locator('#basic-color').inputValue();
    await page2.keyboard.press('ArrowLeft'); await page2.keyboard.press('Shift+ArrowDown');
    var v1 = await page2.locator('#basic-color').inputValue();
    t.check('area arrows change the colour', v1 !== v0, v0 + ' -> ' + v1);
    await page2.keyboard.press('Tab'); await page2.keyboard.press('ArrowRight'); await page2.keyboard.press('PageUp');
    t.check('hue strip keys change the colour', (await page2.locator('#basic-color').inputValue()) !== v1);
    await page2.keyboard.press('Tab'); await page2.keyboard.press('Home'); await page2.keyboard.press('Shift+ArrowRight');
    t.check('opacity strip keys give 8-digit hex', /^#[0-9a-f]{8}$/.test(await page2.locator('#basic-color').inputValue()), await page2.locator('#basic-color').inputValue());
    await page2.keyboard.press('End');
    await page2.keyboard.press('Escape');
    t.check('Esc closes and returns focus to the button', await P(function () { var p = document.getElementById('basic-color')._kcp; return !p.isOpen && document.activeElement === p.trigger; }));
    await page2.waitForTimeout(450);
    var ev = await P(function () { return __ev; });
    t.check('native input and change events fired, last is change with the field value', ev.length > 6 && /^change /.test(ev[ev.length - 1]) && ev[ev.length - 1] === 'change ' + (await page2.locator('#basic-color').inputValue()), ev.slice(-4));
    // Shift+Tab from first control, Tab from last control
    await page2.keyboard.press('Enter');
    await page2.keyboard.press('Shift+Tab');
    t.check('Shift+Tab from the first control closes to the button', await P(function () { var p = document.getElementById('basic-color')._kcp; return !p.isOpen && document.activeElement === p.trigger; }));
    await page2.keyboard.press('Enter');
    await P(function () { document.getElementById('basic-color')._kcp.doneBtn.focus(); });
    await page2.keyboard.press('Tab');
    t.check('Tab from Done moves to the next page control', await P(function () { var p = document.getElementById('basic-color')._kcp; return !p.isOpen && document.activeElement.tagName === 'SUMMARY' && !p.panel.contains(document.activeElement); }), await active());
    // enforced clamping + nearest allowed
    var r = await P(function () {
      var p = document.getElementById('both-color')._kcp; p.open(); p.area.focus();
      for (var i = 0; i < 60; i++) { p.area.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', shiftKey: true, bubbles: true })); }
      var up = p.getColor();
      for (i = 0; i < 60; i++) { p.area.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true, bubbles: true })); }
      var down = p.getColor();
      p.text.focus(); p.text.value = '#ffffff'; p.text.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      var msg = p.msg.textContent, btn = p.msg.querySelector('[data-nearest]');
      if (btn) { btn.click(); }
      var after = p.getColor(); p.close();
      return { up: up.valid, down: down.valid, upHex: up.hex, downHex: down.hex, msg: msg, hadBtn: !!btn, after: after.hex, afterValid: after.valid };
    });
    t.check('enforced rule stops area keys at the allowed edge', r.up && r.down && r.upHex !== '#ffffff' && r.downHex !== '#000000', r);
    t.check('blocked typed value offers nearest allowed, which works', /Not allowed/.test(r.msg) && r.hadBtn && r.afterValid && r.after !== '#ffffff', r);
    // paletteOnly
    var po = await P(function () {
      var p = document.getElementById('po-color')._kcp; p.open();
      var o = { areaHidden: p.areaWrap.hidden, toolsHidden: p.tools.hidden, palOpen: p.palSec.open };
      p.text.value = '#123456'; p.text.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      o.rejected = p.getValue() !== '#123456' && /palette/.test(p.msg.textContent); p.close(); return o;
    });
    t.check('paletteOnly hides the area and rejects other values', po.areaHidden && po.toolsHidden && po.palOpen && po.rejected, po);
    // API: destroy / recreate
    await page2.locator('#api-set').click();
    t.check('setValue button', (await page2.locator('#api-color').inputValue()) === '#e11d48');
    await page2.locator('#api-destroy').click();
    t.check('destroy removes the trigger', (await page2.locator('#api-color + .kcp-trigger').count()) === 0 && (await P(function () { return !document.getElementById('api-color')._kcp; })));
    await page2.locator('#api-destroy').click();
    t.check('re-create adds it back', (await page2.locator('#api-color + .kcp-trigger').count()) === 1);
    // pointer: one click sets a position, drag commits once
    await P(function () { window.__ch = 0; var el = document.getElementById('ev-color'); el.addEventListener('change', function () { __ch++; }); el._kcp.open(); });
    var box = await page2.locator('dialog.kcp-popover[open] .kcp-area').boundingBox();
    var c0 = await page2.locator('#ev-color').inputValue();
    await page2.mouse.click(box.x + box.width * 0.25, box.y + box.height * 0.25);
    var c1 = await page2.locator('#ev-color').inputValue();
    await page2.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5); await page2.mouse.down();
    await page2.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.6, { steps: 5 }); await page2.mouse.up();
    var c2 = await page2.locator('#ev-color').inputValue();
    t.check('single click sets the colour; a drag commits once', c1 !== c0 && c2 !== c1 && (await P(function () { return __ch; })) === 2, { c0: c0, c1: c1, c2: c2, changes: await P(function () { return __ch; }) });
    await page2.mouse.click(5, 5);
    t.check('click outside closes', await P(function () { return !document.getElementById('ev-color')._kcp.isOpen; }));
    t.check('keyboard pass: no console errors', errs2.length === 0, errs2);
    await ctx2.close();

    /* ---------- 320px wide screen (with forced colors in Chromium) ---------- */
    var ctx3 = await t.browser.newContext({ viewport: { width: 320, height: 700 }, forcedColors: t.bname === 'chromium' ? 'active' : 'none' });
    var page3 = await ctx3.newPage();
    await page3.goto(base + '/docs/index.html');
    await page3.evaluate(function () { var p = document.getElementById('cw-color')._kcp; p.open(); p.palSec.open = true; });
    await page3.waitForTimeout(200);
    var fit = await page3.evaluate(function () { var p = document.getElementById('cw-color')._kcp, r = p.panel.getBoundingClientRect(); return { left: r.left, right: r.right, vw: document.documentElement.clientWidth, scrollW: document.documentElement.scrollWidth }; });
    t.check('320px: popover fits the screen with no sideways scroll', fit.left >= 0 && fit.right <= fit.vw && fit.scrollW <= fit.vw, fit);
    await ctx3.close();
  }
};
