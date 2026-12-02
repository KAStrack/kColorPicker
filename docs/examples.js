/*
 * kColorPicker demo page.
 * Each demo is a plain function; its source (and the stage's HTML, captured
 * before the demo runs) is shown in the "View source" tabs, so what you read
 * is exactly what runs.
 */
(function () {
  'use strict';

  var demos = {};
  var demoCss = {};

  demos.basic = function () {
    new kColorPicker('#basic-color');
  };

  demos.native = function () {
    new kColorPicker('#native-color', { palette: 'openColor' });
  };

  demos.inline = function () {
    var out = document.getElementById('inline-out');
    new kColorPicker('#inline-picker', {
      value: '#0f766e',
      label: 'Highlight color',
      onChange: function (color) {
        out.textContent = color.value + (color.exactName ? ' (' + color.name + ')' : '');
      }
    });
  };

  demos.formats = function () {
    new kColorPicker('#fmt-rgb', { format: 'rgb' });
    new kColorPicker('#fmt-hsl', { format: 'hsl' });
    new kColorPicker('#fmt-oklch', { format: 'oklch' });
  };

  demos.alpha = function () {
    new kColorPicker('#alpha-color', { format: 'rgb' });   // opacity is on by default
    new kColorPicker('#solid-color', { alpha: false });
  };

  demos.empty = function () {
    var out = document.getElementById('empty-out');
    new kColorPicker('#empty-color', {
      allowEmpty: true,
      onChange: function (color) {
        out.textContent = color.empty ? '(none)' : color.value;
      }
    });
  };

  demos.oklch = function () {
    new kColorPicker('#oklch-color', {
      space: 'oklch',
      format: 'oklch',
      slidersOpen: true
    });
  };

  demos.palettes = function () {
    var select = document.getElementById('pal-select');
    var picker = new kColorPicker('#pal-picker', {
      palette: select.value,
      label: 'Template demo',
      value: '#6366f1'
    });
    select.addEventListener('change', function () {
      picker.setPalette(select.value);
    });
  };

  demos.brand = function () {
    new kColorPicker('#brand-color', {
      palette: [
        { group: 'Brand', colors: [
          { value: '#0b3d91', name: 'Brand navy' },
          { value: '#e4572e', name: 'Brand flame' },
          { value: '#f3a712', name: 'Brand saffron' },
          { value: '#29335c', name: 'Brand ink' }
        ] },
        { base: '#0b3d91', steps: 9, group: 'Navy scale', name: 'Navy' },
        'grayscale'
      ]
    });
  };

  demos.warn = function () {
    new kColorPicker('#cw-color', {
      restrict: {
        contrast: [
          { against: '#ffffff', wcag: 'AA', label: 'white page' },
          { against: '#eef2f7', wcag: 'AA', label: 'gray panel' }
        ]
      }
    });
  };

  demos.both = function () {
    var light = document.getElementById('both-light');
    var dark = document.getElementById('both-dark');
    function paint(color) {
      light.style.color = color.value;
      dark.style.color = color.value;
    }
    var picker = new kColorPicker('#both-color', {
      restrict: {
        enforce: true,
        contrast: [
          { against: '#ffffff', wcag: 'AA-large', label: 'white' },
          { against: '#111111', wcag: 'AA-large', label: 'near-black' }
        ]
      },
      onInput: paint
    });
    paint(picker.getColor());
  };

  demos.paletteonly = function () {
    new kColorPicker('#po-color', {
      palette: 'openColor',
      restrict: { paletteOnly: true, enforce: true }
    });
  };

  demos.ranges = function () {
    new kColorPicker('#range-color', {
      restrict: {
        enforce: true,
        hue: [170, 260],
        lightness: [0.45, 0.85],
        saturation: { min: 0.3, enforce: false }
      }
    });
  };

  demos.validate = function () {
    new kColorPicker('#val-color', {
      restrict: {
        validate: {
          enforce: true,
          fn: function (color) {
            var hsl = kColorPicker.convert.rgbToHsl(color);
            var reddish = hsl.h >= 340 || hsl.h <= 20;
            if (reddish && hsl.s > 0.35 && hsl.l > 0.2 && hsl.l < 0.8) {
              return 'strong reds are reserved for error messages';
            }
            return true;
          }
        }
      }
    });
  };

  demos.events = function () {
    var log = document.getElementById('ev-log');
    var input = document.getElementById('ev-color');
    function add(type, text) {
      var li = document.createElement('li');
      li.textContent = type + (text ? ': ' + text : '');
      log.insertBefore(li, log.firstChild);
      while (log.children.length > 8) { log.removeChild(log.lastChild); }
    }
    new kColorPicker(input, {
      onInput: function (c) { add('onInput', c.value); },
      onChange: function (c) { add('onChange', c.value); },
      onOpen: function () { add('onOpen'); },
      onClose: function () { add('onClose'); }
    });
    input.addEventListener('change', function () { add('native change', input.value); });
  };

  demos.api = function () {
    var out = document.getElementById('api-out');
    var picker = new kColorPicker('#api-color');
    var restricted = false;
    function on(id, fn) { document.getElementById(id).addEventListener('click', fn); }
    function ready() {
      if (!picker) { out.textContent = 'destroyed; use the last button to re-create'; }
      return !!picker;
    }
    on('api-set', function () {
      if (!ready()) { return; }
      picker.setValue('#e11d48');
      out.textContent = 'value set to ' + picker.getValue();
    });
    on('api-get', function () {
      if (ready()) { out.textContent = picker.getValue(); }
    });
    on('api-open', function () {
      if (ready()) { picker.open(); }
    });
    on('api-restrict', function () {
      if (!ready()) { return; }
      restricted = !restricted;
      picker.setRestrictions(restricted ? { contrast: { against: '#ffffff', wcag: 'AAA', enforce: true } } : null);
      out.textContent = restricted ? 'AAA contrast against white is now enforced' : 'restrictions removed';
    });
    on('api-destroy', function () {
      if (picker) {
        picker.destroy();
        picker = null;
        out.textContent = 'destroyed';
      } else {
        picker = new kColorPicker('#api-color');
        out.textContent = 're-created';
      }
    });
  };

  demos.theming = function () {
    new kColorPicker('#theme-a', { className: 'my-picker' });
    new kColorPicker('#theme-b', { theme: 'dark' });
  };
  demoCss.theming = [
    '.kcp-themed.my-picker {',
    '  --kcp-radius: 16px;',
    '  --kcp-radius-sm: 10px;',
    '  --kcp-swatch: 30px;',
    '  --kcp-gap: 6px;',
    '  --kcp-width: 340px;',
    '  --kcp-area-height: 190px;',
    '  --kcp-font: Georgia, "Times New Roman", serif;',
    '}'
  ].join('\n');

  /* ---------- source display ---------- */

  function dedent(text) {
    var lines = String(text).replace(/\t/g, '  ').split('\n');
    while (lines.length && !/\S/.test(lines[0])) { lines.shift(); }
    while (lines.length && !/\S/.test(lines[lines.length - 1])) { lines.pop(); }
    var min = Infinity;
    for (var i = 0; i < lines.length; i++) {
      if (!/\S/.test(lines[i])) { continue; }
      min = Math.min(min, /^ */.exec(lines[i])[0].length);
    }
    if (min === Infinity) { min = 0; }
    for (var j = 0; j < lines.length; j++) { lines[j] = lines[j].slice(min); }
    return lines.join('\n');
  }

  function fnBody(fn) {
    var s = fn.toString();
    return dedent(s.slice(s.indexOf('{') + 1, s.lastIndexOf('}')));
  }

  var tabSeq = 0;

  function buildTabs(section, name, panes) {
    var wrap = document.createElement('div');
    wrap.className = 'demo-source';
    var heading = section.querySelector('h2');
    var list = document.createElement('div');
    list.className = 'tabs';
    list.setAttribute('role', 'tablist');
    list.setAttribute('aria-label', 'Source code: ' + (heading ? heading.textContent : name));
    wrap.appendChild(list);
    var tabs = [], panels = [];

    panes.forEach(function (pane, i) {
      var id = 'src-' + name + '-' + (++tabSeq);
      var tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'tab';
      tab.id = id + '-tab';
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', id + '-panel');
      tab.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      tab.tabIndex = i === 0 ? 0 : -1;
      tab.textContent = pane.label;
      list.appendChild(tab);

      var panel = document.createElement('div');
      panel.className = 'tab-panel';
      panel.id = id + '-panel';
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      panel.tabIndex = 0;
      panel.hidden = i !== 0;
      var pre = document.createElement('pre');
      var code = document.createElement('code');
      code.textContent = pane.code;
      pre.appendChild(code);
      panel.appendChild(pre);
      wrap.appendChild(panel);
      tabs.push(tab);
      panels.push(panel);
    });

    function select(i, focus) {
      for (var k = 0; k < tabs.length; k++) {
        var on = k === i;
        tabs[k].setAttribute('aria-selected', on ? 'true' : 'false');
        tabs[k].tabIndex = on ? 0 : -1;
        panels[k].hidden = !on;
      }
      if (focus) { tabs[i].focus(); }
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(i, false); });
      tab.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowRight') { n = (i + 1) % tabs.length; }
        else if (e.key === 'ArrowLeft') { n = (i - 1 + tabs.length) % tabs.length; }
        else if (e.key === 'Home') { n = 0; }
        else if (e.key === 'End') { n = tabs.length - 1; }
        if (n !== null) { e.preventDefault(); select(n, true); }
      });
    });

    var details = document.createElement('details');
    details.className = 'source-toggle';
    var summary = document.createElement('summary');
    summary.textContent = 'View source';
    details.appendChild(summary);
    details.appendChild(wrap);
    section.appendChild(details);
  }

  function run() {
    var stages = document.querySelectorAll('[data-demo]');
    for (var i = 0; i < stages.length; i++) {
      var stage = stages[i], name = stage.getAttribute('data-demo');
      var html = dedent(stage.innerHTML);
      var fn = demos[name];
      if (!fn) { continue; }
      try {
        fn();
      } catch (err) {
        var p = document.createElement('p');
        p.className = 'demo-error';
        p.textContent = 'Demo error: ' + err.message;
        stage.appendChild(p);
      }
      var panes = [{ label: 'JavaScript', code: fnBody(fn) }, { label: 'HTML', code: html }];
      if (demoCss[name]) { panes.push({ label: 'CSS', code: demoCss[name] }); }
      var section = stage.parentNode;
      buildTabs(section, name, panes);
    }
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', run); } else { run(); }
}());
