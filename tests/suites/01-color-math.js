/*
 * Colour parsing, formatting and helpers, in Node, for both the source and the minified build.
 */
'use strict';

var path = require('path');

module.exports = {
  name: 'color math',
  node: true,
  run: async function (t) {
    var builds = [
      ['source', require(path.join(t.root, 'kColorPicker.js'))],
      ['minified', require(path.join(t.root, 'kColorPicker.min.js'))]
    ];
    function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
    function rgb(r, g, b, a) { return { r: r, g: g, b: b, a: a == null ? 1 : a }; }

    var parseCases = [
      ['#36c', rgb(51, 102, 204)], ['3366cc', rgb(51, 102, 204)], ['#3366cc80', rgb(51, 102, 204, 0.502)],
      ['rgb(51 102 204 / 50%)', rgb(51, 102, 204, 0.5)], ['rgba(51, 102, 204, 0.5)', rgb(51, 102, 204, 0.5)],
      ['51, 102, 204', rgb(51, 102, 204)], ['hsl(220deg 60% 50% / 0.5)', rgb(51, 102, 204, 0.5)],
      ['hsl(220, 60%, 50%)', rgb(51, 102, 204)],
      // unitless HSL numbers are percentages, as in CSS
      ['hsl(220 60 50)', rgb(51, 102, 204)], ['hsl(120 1 50)', rgb(126, 129, 126)], ['hsl(120 100 50)', rgb(0, 255, 0)],
      ['hsl(none 50% 50%)', rgb(191, 64, 64)], ['hsl(0.5turn 50% 50%)', rgb(64, 191, 191)],
      ['oklch(53% 0.17 262)', rgb(48, 101, 204)], ['oklch(0.53 0.17 262 / 0.5)', rgb(48, 101, 204, 0.5)],
      ['oklch(none 0.1 30)', rgb(0, 0, 0)], ['oklch(120% 0.1 30)', rgb(255, 255, 255)],
      ['Cornflower Blue', rgb(100, 149, 237)], ['transparent', rgb(0, 0, 0, 0)], [' #FFF ', rgb(255, 255, 255)],
      ['RGB(1,2,3)', rgb(1, 2, 3)], ['rgb(300, -5, 10)', rgb(255, 0, 10)], ['rgb(10%, 20%, 30%)', rgb(26, 51, 77)],
      ['rgb(1e2, 0, 0)', rgb(100, 0, 0)], ['rgb(255 0 0 / 150%)', rgb(255, 0, 0)], ['123', rgb(17, 34, 51)],
      ['constructor', null], ['__proto__', null], ['hasownproperty', null], ['rgb(1,2)', null], ['rgb(1 2 3 4 5)', null],
      ['#12345', null], ['12', null], ['rgb()', null], ['rgb(a,b,c)', null], ['', null], ['not a color', null]
    ];

    builds.forEach(function (b) {
      var name = b[0], K = b[1];
      t.check(name + ': version is set', /^\d+\.\d+\.\d+$/.test(K.version), K.version);
      parseCases.forEach(function (c) {
        var got;
        try { got = K.parse(c[0]); } catch (e) { got = 'threw ' + e.message; }
        t.check(name + ': parse ' + JSON.stringify(c[0]), eq(got, c[1]), { got: got, want: c[1] });
      });
      // the examples printed in the documentation
      t.check(name + ': format tomato as oklch', K.format('tomato', 'oklch') === 'oklch(69.62% 0.1955 32.32)', K.format('tomato', 'oklch'));
      t.check(name + ': contrast #777 on white is 4.47 (truncated)', K.contrast('#777', '#fff') === 4.47, K.contrast('#777', '#fff'));
      t.check(name + ': generateScale keeps the base colour', eq(K.generateScale('#3366cc', 9),
        ['#f0f5ff', '#c1d7ff', '#92b8ff', '#6598fa', '#467adf', '#3366cc', '#14419e', '#00267a', '#00134a']), K.generateScale('#3366cc', 9));
      t.check(name + ': nearestName', K.nearestName('#6495ee') === 'cornflowerblue', K.nearestName('#6495ee'));
      t.check(name + ': hex drops alpha 0.999 but rgb keeps it', K.format({ r: 1, g: 2, b: 3, a: 0.999 }, 'hex') === '#010203' &&
        K.format({ r: 1, g: 2, b: 3, a: 0.999 }, 'rgb') === 'rgba(1, 2, 3, 0.999)');

      // every format reads back to exactly the same colour
      var seed = 12345;
      function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
      ['hex', 'rgb', 'hsl', 'oklch'].forEach(function (fmt) {
        var miss = [], n = fmt === 'oklch' ? 60000 : 20000;
        for (var i = 0; i < n; i++) {
          var c = rgb(Math.floor(rnd() * 256), Math.floor(rnd() * 256), Math.floor(rnd() * 256));
          var s = K.format(c, fmt), p = K.parse(s);
          if (!p || p.r !== c.r || p.g !== c.g || p.b !== c.b) { miss.push(s); }
        }
        t.check(name + ': ' + fmt + ' round-trips ' + n + ' random colours', miss.length === 0, miss.slice(0, 5));
      });
      var amiss = [];
      for (var j = 0; j <= 1000; j++) {
        var a = j / 1000;
        ['hex', 'rgb', 'hsl', 'oklch'].forEach(function (fmt) {
          var p = K.parse(K.format(rgb(10, 20, 30, a), fmt, true));
          if (!p || Math.abs(p.a - a) > 0.0021) { amiss.push(fmt + ' ' + a); }
        });
      }
      t.check(name + ': opacity round-trips in every format', amiss.length === 0, amiss.slice(0, 5));
    });

    var src = builds[0][1], min = builds[1][1];
    t.check('source and minified expose the same API', eq(Object.keys(src).sort(), Object.keys(min).sort()) &&
      eq(Object.keys(src.prototype).sort(), Object.keys(min.prototype).sort()));
    t.check('source and minified have the same defaults and strings', eq(src.defaults, min.defaults) && eq(src.strings, min.strings));
  }
};
