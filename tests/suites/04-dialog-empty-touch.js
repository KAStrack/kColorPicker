/*
 * The popover as a native modal <dialog> (focus, outside clicks, Esc, Tab, scrolling, the sticky
 * Done bar, a field inside a modal dialog), the allowEmpty option, and opening by touch.
 */
'use strict';

module.exports = {
  name: 'dialog, allowEmpty and touch',
  run: async function (t) {
    var url = t.base + '/_t/dialog.html';
    var ctx = await t.browser.newContext({ viewport: { width: 900, height: 700 } });
    var page = await ctx.newPage();
    var errs = t.watch(page);
    await page.goto(url);
    var E = function (fn, arg) { return page.evaluate(fn, arg); };
    await E(function () {
      try { localStorage.removeItem('kcp-recent'); sessionStorage.removeItem('kcp-recent'); } catch (e) {}
      window.ev = [];
      window.pm = new kColorPicker('#mc');
      window.pp = new kColorPicker('#pc');
      window.pb = new kColorPicker('#bc');
      window.po = new kColorPicker('#oc', { allowEmpty: true, onInput: function (c) { ev.push('onInput ' + (c.empty ? 'EMPTY' : c.value)); }, onChange: function (c) { ev.push('onChange ' + (c.empty ? 'EMPTY' : c.value)); } });
      var oc = document.getElementById('oc');
      oc.addEventListener('input', function () { ev.push('input "' + oc.value + '"'); });
      oc.addEventListener('change', function () { ev.push('change "' + oc.value + '"'); });
      window.nextClicks = 0; document.getElementById('nextb').addEventListener('click', function () { nextClicks++; });
    });
    var trig = function (id) { return page.locator('#' + id + ' + .kcp-trigger'); };
    var center = async function (loc) { var b = await loc.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };

    /* ---------- native dialog ---------- */
    await trig('pc').click(); await page.waitForTimeout(100);
    var st = await E(function () {
      var p = pp, r = p.panel.getBoundingClientRect(), t = p.trigger.getBoundingClientRect();
      return { tag: p.panel.tagName, open: p.panel.open, modal: p.panel.matches(':modal'), isOpen: p.isOpen, focusInText: document.activeElement === p.text, selected: p.text.selectionEnd - p.text.selectionStart, top: Math.round(r.top), trigBottom: Math.round(t.bottom), scrollY: window.scrollY, role: p.panel.getAttribute('role'), label: p.panel.getAttribute('aria-label'), expanded: p.trigger.getAttribute('aria-expanded') };
    });
    t.check('popover is a modal <dialog>, focus in the value box, placed under the button, page not scrolled', st.tag === 'DIALOG' && st.open && st.modal && st.isOpen && st.focusInText && st.selected > 0 && st.top === st.trigBottom + 6 && st.scrollY === 0 && st.expanded === 'true' && /picker$/.test(st.label), st);
    // click on the trigger while open: closes and stays closed
    var tc = await center(trig('pc'));
    await page.mouse.click(tc.x, tc.y); await page.waitForTimeout(150);
    t.check('clicking the swatch button while open closes it (no re-open)', await E(function () { return !pp.isOpen && !pp.panel.open && pp.trigger.getAttribute('aria-expanded') === 'false'; }));
    // outside click on another control: closes, control not activated
    await trig('pc').click();
    var nb = await center(page.locator('#nextb'));
    await page.mouse.click(nb.x, nb.y); await page.waitForTimeout(150);
    t.check('click outside closes the popover and does not press what was under it', await E(function () { return !pp.isOpen && nextClicks === 0; }), await E(function () { return { open: pp.isOpen, nextClicks: nextClicks }; }));
    t.check('focus is back on the swatch button after an outside click', await E(function () { return document.activeElement === pp.trigger; }), await E(function () { return document.activeElement.id || document.activeElement.className; }));
    // drag from the area to outside the box must not close
    await trig('pc').click();
    var ab = await page.locator('dialog.kcp-popover[open] .kcp-area').boundingBox();
    var v0 = await page.locator('#pc').inputValue();
    await page.mouse.move(ab.x + 40, ab.y + 40); await page.mouse.down();
    await page.mouse.move(ab.x + ab.width + 200, ab.y + 60, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(150);
    t.check('a drag that ends outside the popover does not close it', await E(function () { return pp.isOpen; }) && (await page.locator('#pc').inputValue()) !== v0, { open: await E(function () { return pp.isOpen; }), v0: v0, v1: await page.locator('#pc').inputValue() });
    // click on the popover's own padding must not close
    var pr = await page.locator('dialog.kcp-popover[open]').boundingBox();
    await page.mouse.click(pr.x + 4, pr.y + 4); await page.waitForTimeout(100);
    t.check('a click on the popover padding does not close it', await E(function () { return pp.isOpen; }));
    // Esc: suggestions first, then the popover
    await E(function () { pp.text.focus(); pp.text.select(); });
    await page.keyboard.type('blu'); await page.waitForTimeout(80);
    var sOpen = await E(function () { return !pp.sugg.hidden; });
    await page.keyboard.press('Escape'); await page.waitForTimeout(100);
    var afterEsc1 = await E(function () { return { sugg: !pp.sugg.hidden, open: pp.isOpen, dlg: pp.panel.open }; });
    t.check('Esc with suggestions open closes only the suggestions', sOpen && !afterEsc1.sugg && afterEsc1.open && afterEsc1.dlg, afterEsc1);
    await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.type('#aa3300'); await page.keyboard.press('Enter');
    await page.keyboard.press('Escape'); await page.waitForTimeout(100);
    t.check('Esc closes the popover and focuses the swatch button', await E(function () { return !pp.isOpen && !pp.panel.open && document.activeElement === pp.trigger; }));
    // announcements reach an exposed live region
    await page.keyboard.press('Enter'); await page.waitForTimeout(80);
    await E(function () { pp.palSec.open = true; });
    await page.locator('dialog.kcp-popover[open] [aria-label^="Blue,"]').click(); await page.waitForTimeout(150);
    var ann = await E(function () { return { inner: pp.liveIn.textContent, innerInDialog: pp.panel.contains(pp.liveIn), last: pp.panel.lastElementChild === pp.liveIn, pageRegionInert: !pp.panel.contains(pp.live) }; });
    t.check('announcements are written inside the open dialog', /selected/.test(ann.inner) && ann.innerInDialog && ann.last, ann);
    // wheel scroll moves page and popover together
    var y0 = await E(function () { return { top: pp.panel.getBoundingClientRect().top, scrollY: window.scrollY }; });
    await page.mouse.move(800, 300); await page.mouse.wheel(0, 120); await page.waitForTimeout(400);
    var sc = await E(function () { return { scrollY: window.scrollY, top: pp.panel.getBoundingClientRect().top, trig: pp.trigger.getBoundingClientRect().bottom }; });
    t.check('the page still scrolls while it is open, and the popover moves with it', sc.scrollY - y0.scrollY > 50 && Math.abs((y0.top - sc.top) - (sc.scrollY - y0.scrollY)) < 2 && Math.abs(sc.top - sc.trig - 6) < 2, { y0: y0, sc: sc });
    await E(function () { window.scrollTo(0, 0); });
    // Tab from the last control goes to the next page control
    await E(function () { pp.doneBtn.focus(); });
    await page.keyboard.press('Tab');
    t.check('Tab from Done closes and moves to the next control on the page', await E(function () { return !pp.isOpen && document.activeElement.id === 'nextb'; }), await E(function () { return document.activeElement.id || document.activeElement.className; }));
    await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Enter'); await page.waitForTimeout(80);
    await page.keyboard.press('Shift+Tab');
    t.check('Shift+Tab from the first control closes to the swatch button', await E(function () { return !pp.isOpen && document.activeElement === pp.trigger; }), await E(function () { return { open: pp.isOpen, focus: document.activeElement.id || document.activeElement.className || document.activeElement.tagName }; }));

    // sticky Done bar in a tall popover, and no scroll jump when opening near the bottom of the window
    await E(function () { pp.palSec.open = true; pp.fine.open = true; pp.open(); pp.genBtn.click(); });
    await page.waitForTimeout(200);
    var sticky = await E(function () { var f = pp.doneBtn.parentNode.getBoundingClientRect(), r = pp.panel.getBoundingClientRect(); return { footBottom: Math.round(f.bottom), vh: window.innerHeight, panelBottom: Math.round(r.bottom) }; });
    t.check('Done bar is pinned to the bottom of the window when the popover is taller', sticky.panelBottom > sticky.vh && sticky.footBottom === sticky.vh, sticky);
    await E(function () { pp.close(); pp.palSec.open = false; pp.fine.open = false; });
    await E(function () { var t = pb.trigger.getBoundingClientRect(); window.scrollTo(0, window.scrollY + t.bottom - window.innerHeight + 30); });
    await page.waitForTimeout(500);
    var yb = await E(function () { return window.scrollY; });
    var bcp = await center(trig('bc'));
    await page.mouse.click(bcp.x, bcp.y); await page.waitForTimeout(200);
    var up = await E(function () { var r = pb.panel.getBoundingClientRect(), t = pb.trigger.getBoundingClientRect(); return { scrollY: window.scrollY, side: pb._side, bottom: Math.round(r.bottom), trigTop: Math.round(t.top), top: Math.round(r.top) }; });
    t.check('opens above when there is no room below, without scrolling the page', up.scrollY === yb && up.side === 'up' && up.top >= 0 && up.bottom <= up.trigTop, { before: yb, up: up });
    await page.keyboard.press('Escape');
    await E(function () { window.scrollTo(0, 0); });

    // inside a modal dialog
    await E(function () { document.getElementById('m').showModal(); });
    await trig('mc').click(); await page.waitForTimeout(120);
    var mv0 = await page.locator('#mc').inputValue(), clicked = true;
    try { await page.locator('dialog.kcp-popover[open] .kcp-btn[data-step=darker]').click({ timeout: 2500 }); } catch (e) { clicked = false; }
    t.check('picker works when its input is inside a modal <dialog>', clicked && (await page.locator('#mc').inputValue()) !== mv0 && await E(function () { return pm.isOpen && document.activeElement === pm.stepBtns.darker; }), { clicked: clicked, v0: mv0, v1: await page.locator('#mc').inputValue() });
    var pin = await E(function () { var r = pm.panel.getBoundingClientRect(), d = pm.doneBtn.getBoundingClientRect(); return { pinned: pm.panel.classList.contains('kcp-popover--pinned'), pos: getComputedStyle(pm.panel).position, top: Math.round(r.top), bottom: Math.round(r.bottom), vh: window.innerHeight, doneBottom: Math.round(d.bottom), scrolls: pm.panel.scrollHeight > pm.panel.clientHeight }; });
    t.check('inside a modal the popover stays within the window, with Done in view', pin.pinned && pin.pos === 'fixed' && pin.top >= 8 && pin.bottom <= pin.vh - 8 + 1 && pin.doneBottom <= pin.vh, pin);
    await page.locator('dialog.kcp-popover[open] summary.kcp-summary').first().click(); await page.waitForTimeout(200);
    var pin2 = await E(function () { var r = pm.panel.getBoundingClientRect(), d = pm.doneBtn.getBoundingClientRect(), sw = pm.palList.querySelectorAll('[role=option]'); return { top: Math.round(r.top), bottom: Math.round(r.bottom), vh: window.innerHeight, doneBottom: Math.round(d.bottom), scrolls: pm.panel.scrollHeight > pm.panel.clientHeight, row: sw[0].offsetTop === sw[10].offsetTop && sw[11].offsetTop > sw[0].offsetTop, right: Math.round(r.right), vw: document.documentElement.clientWidth }; });
    t.check('expanding the palette there keeps the top edge, scrolls inside, keeps Done in view and rows of 11', pin2.top === pin.top && pin2.bottom <= pin2.vh - 8 + 1 && pin2.scrolls && pin2.doneBottom <= pin2.vh && pin2.row && pin2.right <= pin2.vw, pin2);
    await E(function () { pm.fine.open = true; pm.fine.scrollIntoView({ block: 'nearest' }); });
    await page.waitForTimeout(150);
    await page.locator('dialog.kcp-popover[open] summary.kcp-summary').first().click(); await page.waitForTimeout(150);
    await page.keyboard.press('Escape'); await page.waitForTimeout(120);
    t.check('Esc closes the picker but not the dialog it is in', await E(function () { return !pm.isOpen && document.getElementById('m').open && document.activeElement === pm.trigger; }), await E(function () { return { pickerOpen: pm.isOpen, outer: document.getElementById('m').open, focus: document.activeElement.id || document.activeElement.className }; }));
    await trig('mc').click(); await E(function () { pm.doneBtn.focus(); }); await page.keyboard.press('Tab');
    t.check('Tab out inside the outer dialog lands on its next control', await E(function () { return !pm.isOpen && document.activeElement.id === 'mclose'; }), await E(function () { return document.activeElement.id || document.activeElement.className; }));
    await E(function () { document.getElementById('m').close(); });
    // destroy while open
    await E(function () { pb.open(); pb.destroy(); });
    t.check('destroy() while open removes the dialog cleanly', await E(function () { return !document.querySelector('dialog.kcp-popover[open]') && !document.getElementById('bc')._kcp && !document.body.matches(':has(dialog:modal)'); }));

    /* ---------- allowEmpty ---------- */
    var o1 = await E(function () {
      return { value: document.getElementById('oc').value, getValue: po.getValue(), color: po.getColor(), label: po.trigger.getAttribute('aria-label'), none: po.triggerSwatch.classList.contains('kcp-none'), bg: po.triggerSwatch.style.backgroundColor, check: po.check() };
    });
    t.check('empty input stays empty; value is "", color object says empty', o1.value === '' && o1.getValue === '' && o1.color.empty === true && o1.color.value === '' && o1.color.hex === null && o1.color.valid && /No color chosen$/.test(o1.label) && o1.none && o1.bg === '' && o1.check.ok, o1);
    await trig('oc').click(); await page.waitForTimeout(100);
    var o2 = await E(function () { return { text: po.text.value, ph: po.text.placeholder, name: po.nameEl.textContent, clearDisabled: po.clearBtn.getAttribute('aria-disabled'), clearText: po.clearBtn.textContent, previewNone: po.previewNew.classList.contains('kcp-none'), statusHidden: po.status.hidden, selected: po.panel.querySelectorAll('[aria-selected=true]').length }; });
    t.check('open while empty: blank value box with "No color", Clear color unavailable, no swatch selected', o2.text === '' && o2.ph === 'No color' && o2.name === 'No color' && o2.clearDisabled === 'true' && o2.clearText === 'Clear color' && o2.previewNone && o2.statusHidden && o2.selected === 0, o2);
    await E(function () { po.palSec.open = true; ev.length = 0; });
    await page.locator('dialog.kcp-popover[open] [aria-label^="Green,"]').click(); await page.waitForTimeout(100);
    var o3 = await E(function () { return { value: document.getElementById('oc').value, ev: ev.slice(), empty: po.getColor().empty, clearDisabled: po.clearBtn.getAttribute('aria-disabled'), none: po.triggerSwatch.classList.contains('kcp-none'), text: po.text.value }; });
    t.check('picking a swatch sets a color', o3.value === '#009a46' && o3.empty === false && o3.clearDisabled === null && !o3.none && o3.text === '#009a46' && o3.ev.join('|') === 'input "#009a46"|onInput #009a46|change "#009a46"|onChange #009a46', o3);
    await E(function () { ev.length = 0; });
    await page.locator('dialog.kcp-popover[open] .kcp-clear').click(); await page.waitForTimeout(150);
    var o4 = await E(function () { return { value: document.getElementById('oc').value, ev: ev.slice(), empty: po.getColor().empty, ann: po.liveIn.textContent, open: po.isOpen, text: po.text.value, recent: po._recent.slice(), label: po.trigger.getAttribute('aria-label') }; });
    t.check('Clear color empties the value, fires input and change, and announces it', o4.value === '' && o4.empty && o4.open && o4.text === '' && o4.ann === 'Color cleared.' && o4.ev.join('|') === 'input ""|onInput EMPTY|change ""|onChange EMPTY' && o4.recent[0] === '#009a46' && o4.recent.indexOf('') === -1, o4);
    // value box: type a colour, then empty it
    await E(function () { po.text.focus(); ev.length = 0; });
    await page.keyboard.type('tomato'); await page.keyboard.press('Enter');
    var t1 = await page.locator('#oc').inputValue();
    await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.press('Delete'); await page.keyboard.press('Enter'); await page.waitForTimeout(100);
    t.check('value box: typing sets a color, emptying it and pressing Enter clears', t1 === '#ff6347' && (await page.locator('#oc').inputValue()) === '' && await E(function () { return po.getValue() === '' && ev[ev.length - 1] === 'onChange EMPTY'; }), { t1: t1, now: await page.locator('#oc').inputValue(), ev: await E(function () { return ev.slice(); }) });
    await page.keyboard.press('Escape'); await page.waitForTimeout(100);
    t.check('closing while empty keeps it empty', (await page.locator('#oc').inputValue()) === '' && await E(function () { return po.getColor().empty; }));
    // host input: type then empty
    await E(function () { ev.length = 0; });
    await page.locator('#oc').fill('#3366cc'); await page.locator('#nextb').focus();
    var h1 = await E(function () { return { v: po.getValue(), ev: ev.slice() }; });
    await page.locator('#oc').fill(''); await page.locator('#nextb').focus(); await page.waitForTimeout(100);
    var h2 = await E(function () { return { v: po.getValue(), empty: po.getColor().empty, invalid: document.getElementById('oc').getAttribute('aria-invalid'), ev: ev.slice(), ann: po.live.textContent, none: po.triggerSwatch.classList.contains('kcp-none') }; });
    t.check('typing in the input sets a color; emptying the input clears it, without an error', h1.v === '#3366cc' && h2.v === '' && h2.empty && h2.invalid === null && h2.none && h2.ev.slice(-3).join('|') === 'input ""|onChange EMPTY|change ""' && h2.ann === 'Color cleared.', { h1: h1, h2: h2 });
    await page.locator('#oc').fill('zzz'); await page.locator('#nextb').focus();
    t.check('an unreadable value while empty is flagged and the picker stays empty', await E(function () { return document.getElementById('oc').getAttribute('aria-invalid') === 'true' && po.getValue() === '' && po.getColor().empty; }));
    // API
    var api = await E(function () {
      var o = {}; ev.length = 0;
      po.setValue('#123456'); o.a = [po.getValue(), document.getElementById('oc').value, document.getElementById('oc').getAttribute('aria-invalid')];
      po.clear(); o.b = [po.getValue(), document.getElementById('oc').value, po.getColor().empty];
      o.silent = ev.length === 0;
      po.setValue('#abcdef', { emit: true }); po.clear({ emit: true }); o.c = ev.slice(); o.d = po.getValue();
      po.setValue('#00ff00'); po.setValue(null); o.e = po.getValue();
      po.setValue('#445566'); o.f = po.getValue();
      return o;
    });
    t.check('setValue() and clear(), silent by default and with { emit: true }', api.a.join() === '#123456,#123456,' && api.b.join() === ',,true' && api.silent && api.d === '' && api.e === '' && api.f === '#445566' && api.c.join('|') === 'input "#abcdef"|onInput #abcdef|change "#abcdef"|onChange #abcdef|input ""|onInput EMPTY|change ""|onChange EMPTY', api);
    await page.locator('#rst').click(); await page.waitForTimeout(100);
    t.check('form reset returns an allowEmpty field to empty, and a normal field to its value', await E(function () { return po.getValue() === '' && po.getColor().empty && document.getElementById('oc').value === '' && pp.getValue() === '#aa3300'; }), await E(function () { return [po.getValue(), document.getElementById('oc').value, pp.getValue()]; }));
    // without the option nothing changes
    await page.locator('#pc').fill(''); await page.locator('#nextb').focus();
    var n1 = await E(function () { var w = []; var ow = console.warn; console.warn = function (m) { w.push(m); }; pp.clear(); console.warn = ow; return { invalid: document.getElementById('pc').getAttribute('aria-invalid'), v: pp.getValue(), hasClear: !!pp.clearBtn, warned: w.length, empty: pp.getColor().empty }; });
    t.check('without allowEmpty an emptied input is still an error and clear() only warns', n1.invalid === 'true' && n1.v === '#aa3300' && !n1.hasClear && n1.warned === 1 && n1.empty === false, n1);
    await E(function () { pp.setValue('#aa3300'); });
    // rules + empty; native; inline
    var misc = await E(function () {
      var o = {};
      po.setRestrictions({ contrast: { against: '#fff', wcag: 'AAA', enforce: true } }); po.clear();
      o.rules = [po.check().ok, po.getColor().valid, po.getColor().passes];
      po.open(); o.statusHidden = po.status.hidden; po.close(); po.setRestrictions(null);
      var pn = new kColorPicker('#nc', { allowEmpty: true }); o.native = [pn.opts.allowEmpty, pn.getValue(), !!pn.clearBtn];
      var pi = new kColorPicker('#inl', { allowEmpty: true }); var foot = pi.panel.querySelector('.kcp-foot');
      o.inline = [pi.getValue(), pi.getColor().empty, !!pi.clearBtn, !!pi.doneBtn, foot && foot.children.length, pi.panel.tagName, pi.panel.getAttribute('role')];
      pi.setValue('#ff0000', { emit: true }); pi.clearBtn.click(); o.inlineCleared = pi.getValue();
      return o;
    });
    t.check('empty passes rules; native inputs ignore allowEmpty; inline pickers get a Clear color button', misc.rules.join() === 'true,true,true' && misc.statusHidden && misc.native.join() === 'false,#00aa00,false' && misc.inline.join() === ',true,true,false,1,DIV,group' && misc.inlineCleared === '', misc);
    t.check('no console errors (mouse/keyboard context)', errs.length === 0, errs);
    await ctx.close();

    /* ---------- touch ---------- */
    var tctx = await t.browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true });
    var tp = await tctx.newPage(); var terrs = t.watch(tp);
    await tp.goto(url);
    await tp.evaluate(function () { window.pp = new kColorPicker('#pc'); window.focusLog = []; pp.text.addEventListener('focus', function () { focusLog.push('text'); }); });
    await tp.locator('#pc + .kcp-trigger').tap(); await tp.waitForTimeout(150);
    var touch = await tp.evaluate(function () { return { open: pp.isOpen, onDialog: document.activeElement === pp.panel, textFocused: focusLog.slice(), textDisabled: pp.text.disabled, scrollY: window.scrollY }; });
    t.check('opened by touch: focus is on the dialog, the value box was never focused', touch.open && touch.onDialog && touch.textFocused.length === 0 && !touch.textDisabled, touch);
    await tp.locator('dialog.kcp-popover[open] .kcp-text').tap(); await tp.waitForTimeout(100);
    t.check('tapping the value box focuses it as usual', await tp.evaluate(function () { return document.activeElement === pp.text; }));
    await tp.touchscreen.tap(380, 770); await tp.waitForTimeout(200);
    t.check('tapping outside closes it', await tp.evaluate(function () { return !pp.isOpen; }));
    await tp.waitForTimeout(1100);
    await tp.evaluate(function () { focusLog.length = 0; pp.trigger.focus(); });
    await tp.keyboard.press('Enter'); await tp.waitForTimeout(120);
    t.check('opened from the keyboard on the same device: focus goes to the value box', await tp.evaluate(function () { return pp.isOpen && document.activeElement === pp.text; }));
    await tp.keyboard.press('Escape');
    await tp.locator('#pc + .kcp-trigger').tap(); await tp.waitForTimeout(120);
    await tp.keyboard.press('Shift+Tab');
    t.check('Shift+Tab while focus is on the dialog closes to the swatch button', await tp.evaluate(function () { return !pp.isOpen && document.activeElement === pp.trigger; }));
    t.check('no errors (touch context)', terrs.length === 0, terrs);
    await tctx.close();
  }
};
