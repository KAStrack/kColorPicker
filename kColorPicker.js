/*!
 * kColorPicker v0.0.6
 * Zero-dependency, accessible colour picker plugin with palettes,
 * recent colours, generated scales and selection restrictions.
 * (c) 2026 KAStrack. MIT License: https://github.com/KAStrack/kColorPicker
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.kColorPicker = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var VERSION = '0.0.6';
  var doc = typeof document !== 'undefined' ? document : null;
  var win = typeof window !== 'undefined' ? window : null;

  /* ==========================================================
   * 1. Small helpers
   * ======================================================== */

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function round(v, d) { var p = Math.pow(10, d || 0); return Math.round(v * p) / p; }
  function mod(a, n) { return ((a % n) + n) % n; }
  function isArray(x) { return Object.prototype.toString.call(x) === '[object Array]'; }
  function cbrt(x) { return x < 0 ? -Math.pow(-x, 1 / 3) : Math.pow(x, 1 / 3); }
  function trim(s) { return String(s).replace(/^\s+|\s+$/g, ''); }
  function warn(msg) { if (typeof console !== 'undefined' && console.warn) { console.warn('kColorPicker: ' + msg); } }
  function tpl(str, data) {
    return String(str).replace(/\{(\w+)\}/g, function (m, k) { return data && data[k] != null ? data[k] : m; });
  }
  function extend(target) {
    for (var i = 1; i < arguments.length; i++) {
      var src = arguments[i];
      if (!src) { continue; }
      for (var k in src) { if (Object.prototype.hasOwnProperty.call(src, k)) { target[k] = src[k]; } }
    }
    return target;
  }
  /** Truncate (never round up) for WCAG ratio display. */
  function floor2(v) { return Math.floor(v * 100 + 1e-9) / 100; }

  /* ==========================================================
   * 2. Colour maths
   *    Colours are {r,g,b,a}: r/g/b 0–255, a 0–1.
   * ======================================================== */

  var NAMED_RAW = 'aliceblue f0f8ff antiquewhite faebd7 aqua 00ffff aquamarine 7fffd4 azure f0ffff ' +
    'beige f5f5dc bisque ffe4c4 black 000000 blanchedalmond ffebcd blue 0000ff blueviolet 8a2be2 ' +
    'brown a52a2a burlywood deb887 cadetblue 5f9ea0 chartreuse 7fff00 chocolate d2691e coral ff7f50 ' +
    'cornflowerblue 6495ed cornsilk fff8dc crimson dc143c cyan 00ffff darkblue 00008b darkcyan 008b8b ' +
    'darkgoldenrod b8860b darkgray a9a9a9 darkgreen 006400 darkgrey a9a9a9 darkkhaki bdb76b ' +
    'darkmagenta 8b008b darkolivegreen 556b2f darkorange ff8c00 darkorchid 9932cc darkred 8b0000 ' +
    'darksalmon e9967a darkseagreen 8fbc8f darkslateblue 483d8b darkslategray 2f4f4f darkslategrey 2f4f4f ' +
    'darkturquoise 00ced1 darkviolet 9400d3 deeppink ff1493 deepskyblue 00bfff dimgray 696969 ' +
    'dimgrey 696969 dodgerblue 1e90ff firebrick b22222 floralwhite fffaf0 forestgreen 228b22 ' +
    'fuchsia ff00ff gainsboro dcdcdc ghostwhite f8f8ff gold ffd700 goldenrod daa520 gray 808080 ' +
    'green 008000 greenyellow adff2f grey 808080 honeydew f0fff0 hotpink ff69b4 indianred cd5c5c ' +
    'indigo 4b0082 ivory fffff0 khaki f0e68c lavender e6e6fa lavenderblush fff0f5 lawngreen 7cfc00 ' +
    'lemonchiffon fffacd lightblue add8e6 lightcoral f08080 lightcyan e0ffff lightgoldenrodyellow fafad2 ' +
    'lightgray d3d3d3 lightgreen 90ee90 lightgrey d3d3d3 lightpink ffb6c1 lightsalmon ffa07a ' +
    'lightseagreen 20b2aa lightskyblue 87cefa lightslategray 778899 lightslategrey 778899 ' +
    'lightsteelblue b0c4de lightyellow ffffe0 lime 00ff00 limegreen 32cd32 linen faf0e6 magenta ff00ff ' +
    'maroon 800000 mediumaquamarine 66cdaa mediumblue 0000cd mediumorchid ba55d3 mediumpurple 9370db ' +
    'mediumseagreen 3cb371 mediumslateblue 7b68ee mediumspringgreen 00fa9a mediumturquoise 48d1cc ' +
    'mediumvioletred c71585 midnightblue 191970 mintcream f5fffa mistyrose ffe4e1 moccasin ffe4b5 ' +
    'navajowhite ffdead navy 000080 oldlace fdf5e6 olive 808000 olivedrab 6b8e23 orange ffa500 ' +
    'orangered ff4500 orchid da70d6 palegoldenrod eee8aa palegreen 98fb98 paleturquoise afeeee ' +
    'palevioletred db7093 papayawhip ffefd5 peachpuff ffdab9 peru cd853f pink ffc0cb plum dda0dd ' +
    'powderblue b0e0e6 purple 800080 rebeccapurple 663399 red ff0000 rosybrown bc8f8f royalblue 4169e1 ' +
    'saddlebrown 8b4513 salmon fa8072 sandybrown f4a460 seagreen 2e8b57 seashell fff5ee sienna a0522d ' +
    'silver c0c0c0 skyblue 87ceeb slateblue 6a5acd slategray 708090 slategrey 708090 snow fffafa ' +
    'springgreen 00ff7f steelblue 4682b4 tan d2b48c teal 008080 thistle d8bfd8 tomato ff6347 ' +
    'turquoise 40e0d0 violet ee82ee wheat f5deb3 white ffffff whitesmoke f5f5f5 yellow ffff00 yellowgreen 9acd32';

  var NAMED = {};          // name -> 'rrggbb' (all 148, including duplicate spellings)
  var NAMED_LIST = [];     // [{name, hex}] unique by hex, preferred spelling first
  (function () {
    var parts = NAMED_RAW.split(' '), seen = {};
    for (var i = 0; i < parts.length; i += 2) {
      NAMED[parts[i]] = parts[i + 1];
    }
    for (var j = 0; j < parts.length; j += 2) {
      var n = parts[j], h = parts[j + 1];
      if (/grey/.test(n)) { continue; }            // keep the "gray" spelling for display
      if (seen[h]) { seen[h].alias = n; continue; } // aqua/cyan, fuchsia/magenta
      seen[h] = { name: n, hex: '#' + h };
      NAMED_LIST.push(seen[h]);
    }
  }());

  function hex2(n) {
    var s = Math.round(clamp(n, 0, 255)).toString(16);
    return s.length < 2 ? '0' + s : s;
  }

  function hexToRgba(hex) {
    var h = String(hex).replace(/^#/, '');
    if (!/^([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(h)) { return null; }
    if (h.length < 5) { h = h.replace(/./g, '$&$&'); }
    return {
      r: parseInt(h.substr(0, 2), 16),
      g: parseInt(h.substr(2, 2), 16),
      b: parseInt(h.substr(4, 2), 16),
      a: h.length === 8 ? round(parseInt(h.substr(6, 2), 16) / 255, 3) : 1
    };
  }

  function rgbaToHex(c, withAlpha) {
    var s = '#' + hex2(c.r) + hex2(c.g) + hex2(c.b);
    if (withAlpha && c.a != null && Math.round(c.a * 255) < 255) { s += hex2(c.a * 255); }
    return s;
  }

  /** Canonical comparison key: #rrggbb, or #rrggbbaa when translucent. */
  function keyOf(c) { return rgbaToHex(c, true); }

  function normRgba(c) {
    return {
      r: Math.round(clamp(c.r, 0, 255)),
      g: Math.round(clamp(c.g, 0, 255)),
      b: Math.round(clamp(c.b, 0, 255)),
      a: c.a == null ? 1 : round(clamp(c.a, 0, 1), 3)
    };
  }

  function rgbToHsv(c) {
    var r = c.r / 255, g = c.g / 255, b = c.b / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, h = 0;
    if (d) {
      if (max === r) { h = ((g - b) / d) % 6; } else if (max === g) { h = (b - r) / d + 2; } else { h = (r - g) / d + 4; }
      h *= 60; if (h < 0) { h += 360; }
    }
    return { h: h, s: max ? d / max : 0, v: max };
  }

  function hsvToRgb(h, s, v) {
    h = mod(h, 360) / 60;
    var i = Math.floor(h), f = h - i, p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f)), r, g, b;
    switch (i) {
      case 0: r = v; g = t; b = p; break;
      case 1: r = q; g = v; b = p; break;
      case 2: r = p; g = v; b = t; break;
      case 3: r = p; g = q; b = v; break;
      case 4: r = t; g = p; b = v; break;
      default: r = v; g = p; b = q;
    }
    return { r: r * 255, g: g * 255, b: b * 255 };
  }

  function rgbToHsl(c) {
    var r = c.r / 255, g = c.g / 255, b = c.b / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min, h = 0, s = 0;
    if (d) {
      s = d / (1 - Math.abs(2 * l - 1));
      if (max === r) { h = ((g - b) / d) % 6; } else if (max === g) { h = (b - r) / d + 2; } else { h = (r - g) / d + 4; }
      h *= 60; if (h < 0) { h += 360; }
    }
    return { h: h, s: clamp(s, 0, 1), l: l };
  }

  function hslToRgb(h, s, l) {
    var c = (1 - Math.abs(2 * l - 1)) * s, hp = mod(h, 360) / 60, x = c * (1 - Math.abs(hp % 2 - 1)), r = 0, g = 0, b = 0;
    if (hp < 1) { r = c; g = x; } else if (hp < 2) { r = x; g = c; } else if (hp < 3) { g = c; b = x; } else if (hp < 4) { g = x; b = c; } else if (hp < 5) { r = x; b = c; } else { r = c; b = x; }
    var m = l - c / 2;
    return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 };
  }

  function toLin(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function fromLin(v) {
    if (v < 0) { return -fromLin(-v); }
    return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
  }

  function rgbToOklab(c) {
    var r = toLin(c.r), g = toLin(c.g), b = toLin(c.b);
    var l = cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    var m = cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    var s = cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return {
      L: 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
      a: 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
      b: 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
    };
  }

  function oklabToLin(L, a, b) {
    var l = L + 0.3963377774 * a + 0.2158037573 * b;
    var m = L - 0.1055613458 * a - 0.0638541728 * b;
    var s = L - 0.0894841775 * a - 1.2914855480 * b;
    l = l * l * l; m = m * m * m; s = s * s * s;
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    ];
  }

  function rgbToOklch(c) {
    var o = rgbToOklab(c), C = Math.sqrt(o.a * o.a + o.b * o.b), H = Math.atan2(o.b, o.a) * 180 / Math.PI;
    if (H < 0) { H += 360; }
    return { l: o.L, c: C, h: H };
  }

  function oklchToLin(l, c, h) {
    var hr = h * Math.PI / 180;
    return oklabToLin(l, c * Math.cos(hr), c * Math.sin(hr));
  }

  function inGamut(v) {
    var e = 0.00005;
    return v[0] >= -e && v[0] <= 1 + e && v[1] >= -e && v[1] <= 1 + e && v[2] >= -e && v[2] <= 1 + e;
  }

  /** Highest in-sRGB-gamut chroma for an OKLCH lightness and hue. */
  function maxChroma(l, h) {
    if (l <= 0 || l >= 1) { return 0; }
    var lo = 0, hi = 0.4;
    for (var i = 0; i < 18; i++) {
      var mid = (lo + hi) / 2;
      if (inGamut(oklchToLin(l, mid, h))) { lo = mid; } else { hi = mid; }
    }
    return lo;
  }

  var _hueCRange = {};
  /** Largest in-gamut chroma at any lightness for a hue (used as the OKLCH area width). */
  function hueChromaRange(h) {
    var k = Math.round(mod(h, 360) * 2);
    if (_hueCRange[k] != null) { return _hueCRange[k]; }
    var best = 0;
    for (var l = 0.02; l < 1; l += 0.02) { best = Math.max(best, maxChroma(l, h)); }
    _hueCRange[k] = Math.max(0.05, best * 1.04);
    return _hueCRange[k];
  }

  /** OKLCH -> sRGB, reducing chroma until in gamut. */
  function oklchToRgb(l, c, h) {
    l = clamp(l, 0, 1);
    c = Math.max(0, c);
    var v = oklchToLin(l, c, h);
    if (!inGamut(v)) { c = maxChroma(l, h); v = oklchToLin(l, c, h); }
    return { r: clamp(fromLin(v[0]), 0, 255), g: clamp(fromLin(v[1]), 0, 255), b: clamp(fromLin(v[2]), 0, 255) };
  }

  function relLum(c) { return 0.2126 * toLin(c.r) + 0.7152 * toLin(c.g) + 0.0722 * toLin(c.b); }

  function composite(fg, bg) {
    var a = fg.a == null ? 1 : fg.a;
    return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 };
  }

  var WHITE = { r: 255, g: 255, b: 255, a: 1 };

  /** WCAG 2 contrast ratio. Translucent colours are composited over the other colour first. */
  function contrastRatio(fg, bg) {
    var b = bg.a != null && bg.a < 1 ? composite(bg, WHITE) : bg;
    var f = fg.a != null && fg.a < 1 ? composite(fg, b) : fg;
    var l1 = relLum(f), l2 = relLum(b);
    if (l1 < l2) { var t = l1; l1 = l2; l2 = t; }
    return (l1 + 0.05) / (l2 + 0.05);
  }

  function labDist(a, b) {
    var dl = a.L - b.L, da = a.a - b.a, db = a.b - b.b;
    return Math.sqrt(dl * dl + da * da + db * db);
  }

  /* ---------- parsing ---------- */

  function num(t) {
    return /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t) ? parseFloat(t) : NaN;
  }
  function parseChannel(t, max) {
    if (t === 'none') { return 0; }
    if (/%$/.test(t)) { return num(t.slice(0, -1)) * max / 100; }
    return num(t);
  }
  function parseHueTok(t) {
    if (t === 'none') { return 0; }
    var m = /^(.*?)(deg|turn|rad|grad)?$/.exec(t), v = num(m[1]);
    if (m[2] === 'turn') { v *= 360; } else if (m[2] === 'rad') { v = v * 180 / Math.PI; } else if (m[2] === 'grad') { v *= 0.9; }
    return v;
  }
  /** A percentage with or without its sign: CSS reads hsl(120 50 50) and hsl(120 50% 50%) alike. */
  function parsePct(t) {
    if (t === 'none') { return 0; }
    return num(/%$/.test(t) ? t.slice(0, -1) : t) / 100;
  }
  function parseAlphaTok(t) {
    if (/%$/.test(t)) { return num(t.slice(0, -1)) / 100; }
    return num(t);
  }

  function compactName(s) { return String(s).toLowerCase().replace(/[\s_\-]+/g, ''); }

  /**
   * Parse any supported colour notation. `extra` is an optional map of
   * compacted custom names -> hex (palette names).
   */
  function parseColor(input, extra) {
    if (input == null) { return null; }
    if (typeof input === 'object') {
      if (input.r != null && input.g != null && input.b != null) { return normRgba(input); }
      return null;
    }
    var s = trim(input).toLowerCase();
    if (!s) { return null; }
    var compact = compactName(s);
    if (extra && extra[compact]) { return hexToRgba(extra[compact]); }
    if (NAMED[compact]) { return hexToRgba(NAMED[compact]); }
    if (compact === 'transparent') { return { r: 0, g: 0, b: 0, a: 0 }; }
    var hx = hexToRgba(s);
    if (hx) { return hx; }

    var m = /^(rgba?|hsla?|oklch)\s*\((.*)\)$/.exec(s), fn, args;
    if (m) { fn = m[1].replace(/a$/, ''); args = m[2]; }
    else if (/^[\d.\s,%\/]+$/.test(s)) { fn = 'rgb'; args = s; }
    else { return null; }

    var slash = args.split('/'), alphaTok = null;
    if (slash.length > 2) { return null; }
    if (slash.length === 2) { alphaTok = trim(slash[1]); }
    var parts = trim(slash[0]).split(/\s*,\s*|\s+/);
    var clean = [];
    for (var i = 0; i < parts.length; i++) { if (parts[i] !== '') { clean.push(parts[i]); } }
    if (slash.length === 1 && clean.length === 4) { alphaTok = clean.pop(); }
    if (clean.length !== 3) { return null; }
    var a = alphaTok == null ? 1 : parseAlphaTok(alphaTok);
    if (isNaN(a)) { return null; }

    var out;
    if (fn === 'rgb') {
      out = { r: parseChannel(clean[0], 255), g: parseChannel(clean[1], 255), b: parseChannel(clean[2], 255) };
    } else if (fn === 'hsl') {
      var h = parseHueTok(clean[0]), sat = parsePct(clean[1]), lig = parsePct(clean[2]);
      if (isNaN(h) || isNaN(sat) || isNaN(lig)) { return null; }
      out = hslToRgb(h, clamp(sat, 0, 1), clamp(lig, 0, 1));
    } else {
      var L = clean[0] === 'none' ? 0 : (/%$/.test(clean[0]) ? num(clean[0].slice(0, -1)) / 100 : num(clean[0]));
      if (L > 1 && !/%$/.test(clean[0])) { L /= 100; }
      var C = clean[1] === 'none' ? 0 : (/%$/.test(clean[1]) ? num(clean[1].slice(0, -1)) * 0.4 / 100 : num(clean[1]));
      var H = parseHueTok(clean[2]);
      if (isNaN(L) || isNaN(C) || isNaN(H)) { return null; }
      out = oklchToRgb(L, C, H);
    }
    if (isNaN(out.r) || isNaN(out.g) || isNaN(out.b)) { return null; }
    out.a = a;
    return normRgba(out);
  }

  /* ---------- formatting ---------- */

  function formatColor(c, fmt, withAlpha) {
    var a = withAlpha ? round(c.a == null ? 1 : c.a, 3) : 1, hasA = a < 1;
    var R = Math.round(c.r), G = Math.round(c.g), B = Math.round(c.b);
    switch (fmt) {
      case 'rgb':
        return hasA ? 'rgba(' + R + ', ' + G + ', ' + B + ', ' + a + ')' : 'rgb(' + R + ', ' + G + ', ' + B + ')';
      case 'hsl':
        var hs = rgbToHsl(c), hh = round(hs.s < 0.0005 ? 0 : hs.h, 1);
        var body = hh + ', ' + round(hs.s * 100, 1) + '%, ' + round(hs.l * 100, 1) + '%';
        return hasA ? 'hsla(' + body + ', ' + a + ')' : 'hsl(' + body + ')';
      case 'oklch':
        // 2/4/2 decimals read back to the same sRGB colour for nearly every colour; a few very
        // saturated ones need more digits, so add them only when the short form would drift.
        var o = rgbToOklch(c), oh = o.c < 0.0005 ? 0 : o.h, ol, oc, ohr, x, back;
        for (x = 0; x < 4; x++) {
          ol = round(o.l * 100, 2 + x); oc = round(o.c, 4 + x); ohr = round(oh, 2 + x);
          back = oklchToRgb(ol / 100, oc, ohr);
          if (Math.round(back.r) === R && Math.round(back.g) === G && Math.round(back.b) === B) { break; }
        }
        return 'oklch(' + ol + '% ' + oc + ' ' + ohr + (hasA ? ' / ' + a : '') + ')';
      default:
        return rgbaToHex(c, hasA);
    }
  }

  /** Nearest CSS named colour (plus optional extra [{name,hex}] list). */
  function nearestName(c, extraList) {
    var lab = rgbToOklab(c), best = null, bestD = Infinity;
    function test(list) {
      for (var i = 0; i < list.length; i++) {
        var it = list[i];
        if (!it._lab) { it._lab = rgbToOklab(hexToRgba(it.hex)); }
        var d = labDist(lab, it._lab);
        if (d < bestD) { bestD = d; best = it; }
      }
    }
    if (extraList) { test(extraList); }
    test(NAMED_LIST);
    return best ? { name: best.name, exact: bestD < 0.0005, distance: bestD } : null;
  }

  /* ==========================================================
   * 3. Palettes
   * ======================================================== */

  var PALETTES = {};

  function registerPalette(name, def) { PALETTES[name] = def; }

  /** Tints/shades scale from one colour, built in OKLCH. The base colour is kept exactly. */
  function generateScale(color, steps, label) {
    var rgb = parseColor(color);
    if (!rgb) { return []; }
    steps = clamp(Math.round(steps || 9), 3, 15);
    var base = rgbToOklch(rgb), hi = 0.97, lo = 0.22, out = [], baseIdx = 0, bestD = Infinity, i;
    for (i = 0; i < steps; i++) {
      var Lc = hi - (hi - lo) * i / (steps - 1);
      if (Math.abs(Lc - base.l) < bestD) { bestD = Math.abs(Lc - base.l); baseIdx = i; }
    }
    for (i = 0; i < steps; i++) {
      var col;
      if (i === baseIdx) {
        col = normRgba({ r: rgb.r, g: rgb.g, b: rgb.b, a: 1 });
      } else {
        var L = hi - (hi - lo) * i / (steps - 1);
        var t = Math.min(1, Math.abs(L - base.l) / (hi - lo));
        var C = base.c < 0.002 ? 0 : base.c * (1 - 0.65 * Math.pow(t, 1.4));
        col = normRgba(oklchToRgb(L, C, base.h));
        col.a = 1;
      }
      out.push({ value: keyOf(col), name: (label || 'Scale') + ' ' + (i + 1), base: i === baseIdx });
    }
    return out;
  }

  /** CSS named colours grouped into hue families for display. */
  function cssNamedGroups() {
    var fam = [
      { group: 'Neutrals', colors: [] }, { group: 'Reds and pinks', colors: [] },
      { group: 'Oranges and browns', colors: [] }, { group: 'Yellows', colors: [] },
      { group: 'Greens', colors: [] }, { group: 'Cyans', colors: [] },
      { group: 'Blues', colors: [] }, { group: 'Purples', colors: [] }
    ];
    var items = [];
    for (var i = 0; i < NAMED_LIST.length; i++) {
      var it = NAMED_LIST[i], o = rgbToOklch(hexToRgba(it.hex)), f;
      if (o.c < 0.035) { f = 0; } else if (o.h >= 345 || o.h < 35) { f = 1; } else if (o.h < 75) { f = 2; }
      else if (o.h < 110) { f = 3; } else if (o.h < 175) { f = 4; } else if (o.h < 220) { f = 5; }
      else if (o.h < 285) { f = 6; } else { f = 7; }
      items.push({ f: f, l: o.l, it: it });
    }
    items.sort(function (a, b) { return a.f - b.f || b.l - a.l; });
    for (var j = 0; j < items.length; j++) {
      var n = items[j].it;
      fam[items[j].f].colors.push({ value: n.hex, name: n.alias ? n.name + ' / ' + n.alias : n.name });
    }
    return fam;
  }

  /* Default palette: 11 hues at even OKLCH lightness/chroma steps, plus neutrals. */
  var HUE_NAMES = ['Red', 'Orange', 'Yellow', 'Lime', 'Green', 'Teal', 'Cyan', 'Blue', 'Indigo', 'Purple', 'Pink'];
  function namedRow(prefix, hexes) {
    var out = [];
    for (var i = 0; i < hexes.length; i++) { out.push({ value: hexes[i], name: prefix ? prefix + ' ' + HUE_NAMES[i].toLowerCase() : HUE_NAMES[i] }); }
    return out;
  }
  registerPalette('default', [
    { group: 'Light', colors: namedRow('Light', ['#ffcdc8', '#ffcfb5', '#f0d8a6', '#d0e3b1', '#bbe8c3', '#a8ebdc', '#a4e8f4', '#c3ddff', '#d3d8ff', '#e9cffe', '#fec9e5']) },
    { group: 'Bright', colors: namedRow('', ['#db4241', '#c85d00', '#a27900', '#6c8f00', '#009a46', '#009583', '#0090a2', '#127eee', '#6e6bed', '#a357d3', '#ca449a']) },
    { group: 'Deep', colors: namedRow('Deep', ['#7f2021', '#733200', '#5c4300', '#3b5000', '#005725', '#005449', '#00515c', '#02468b', '#3d3b8b', '#5d2e7b', '#752257']) },
    { group: 'Neutrals', colors: [
      { value: '#000000', name: 'Black' }, { value: '#262626', name: 'Gray 15%' }, { value: '#404040', name: 'Gray 25%' },
      { value: '#595959', name: 'Gray 35%' }, { value: '#737373', name: 'Gray 45%' }, { value: '#8c8c8c', name: 'Gray 55%' },
      { value: '#a6a6a6', name: 'Gray 65%' }, { value: '#bfbfbf', name: 'Gray 75%' }, { value: '#d9d9d9', name: 'Gray 85%' },
      { value: '#f2f2f2', name: 'Gray 95%' }, { value: '#ffffff', name: 'White' }] }
  ]);
  registerPalette('grayscale', [{
    group: 'Grayscale',
    colors: (function () {
      var a = [];
      for (var i = 0; i <= 10; i++) { var v = hex2(i * 25.5); a.push({ value: '#' + v + v + v, name: 'Gray ' + (i * 10) + '%' }); }
      return a;
    }())
  }]);
  registerPalette('cssNamed', cssNamedGroups);

  /* ==========================================================
   * 4. Restrictions
   * ======================================================== */

  var WCAG = { 'AA': 4.5, 'AAA': 7, 'AA-large': 3, 'AAA-large': 4.5, 'AA-ui': 3 };

  function normRange(v, unit) {
    if (v == null || v === false) { return null; }
    var enforce, min, max;
    if (isArray(v)) { min = v[0]; max = v[1]; }
    else { enforce = v.enforce; if (v.range) { min = v.range[0]; max = v.range[1]; } else { min = v.min; max = v.max; } }
    if (unit) {
      if (min == null) { min = 0; }
      if (max == null) { max = 1; }
      if (min > 1 || max > 1) { min /= 100; max /= 100; }
    } else {
      min = mod(min == null ? 0 : min, 360);
      max = max == null ? 360 : (max === 360 ? 360 : mod(max, 360));
    }
    return { min: min, max: max, enforce: enforce };
  }

  function Rules(spec, strings) {
    spec = spec || {};
    var g = !!spec.enforce;
    function enf(r) { return r && r.enforce != null ? !!r.enforce : g; }
    this.strings = strings;
    this.contrast = [];
    var cl = spec.contrast ? (isArray(spec.contrast) ? spec.contrast : [spec.contrast]) : [];
    for (var i = 0; i < cl.length; i++) {
      var r = cl[i], ag = parseColor(r.against);
      if (!ag) { warn('contrast rule has an unreadable "against" colour: ' + r.against); continue; }
      var lvl = r.wcag != null ? r.wcag : r.level, ratio = null, label = null;
      if (typeof lvl === 'number') { ratio = lvl; label = lvl + ':1'; }
      else if (lvl != null) {
        if (WCAG[lvl] == null) { warn('unknown WCAG level "' + lvl + '"'); } else { ratio = WCAG[lvl]; label = lvl; }
      }
      this.contrast.push({ against: ag, againstHex: rgbaToHex(ag, true), ratio: ratio, label: label, enforce: enf(r), name: r.label || null });
    }
    this.hue = normRange(spec.hue, false);
    this.lightness = normRange(spec.lightness, true);
    this.saturation = normRange(spec.saturation, true);
    if (this.hue) { this.hue.enforce = enf(this.hue); }
    if (this.lightness) { this.lightness.enforce = enf(this.lightness); }
    if (this.saturation) { this.saturation.enforce = enf(this.saturation); }
    this.paletteOnly = null;
    if (spec.paletteOnly) { this.paletteOnly = { enforce: enf(spec.paletteOnly === true ? null : spec.paletteOnly) }; }
    this.validate = null;
    if (typeof spec.validate === 'function') { this.validate = { fn: spec.validate, enforce: g }; }
    else if (spec.validate && typeof spec.validate.fn === 'function') { this.validate = { fn: spec.validate.fn, enforce: enf(spec.validate) }; }
    // Rules that can make an area of the colour space invalid (everything except palette membership)
    this.hasSpatial = !!(this.hue || this.lightness || this.saturation || this.validate);
    for (var j = 0; j < this.contrast.length; j++) { if (this.contrast[j].ratio) { this.hasSpatial = true; } }
    this.any = this.hasSpatial || !!this.paletteOnly;
  }

  function hueIn(h, r) {
    if (r.max === 360 && r.min === 0) { return true; }
    return r.min <= r.max ? (h >= r.min && h <= r.max) : (h >= r.min || h <= r.max);
  }

  /**
   * Full check -> {ok, pass, failures:[{type,message,enforced}], contrasts:[...]}
   * Fast check (fast=true) -> 0 all pass, 1 warn-only failure, 2 enforced failure.
   * ctx: {paletteKeys, info: fn(c) -> colour info for custom validators}
   */
  Rules.prototype.check = function (c, ctx, fast) {
    var S = this.strings, res = fast ? null : { ok: true, pass: true, failures: [], contrasts: [] }, worst = 0;
    function fail(type, msg, enforced) {
      var lv = enforced ? 2 : 1;
      if (lv > worst) { worst = lv; }
      if (res) { res.failures.push({ type: type, message: msg, enforced: enforced }); res.pass = false; if (enforced) { res.ok = false; } }
    }
    var i, hsl = null, lch = null;
    for (i = 0; i < this.contrast.length; i++) {
      var cr = this.contrast[i];
      if (fast && (!cr.ratio || worst === 2)) { continue; }
      var ratio = contrastRatio(c, cr.against), pass = cr.ratio ? ratio >= cr.ratio : null;
      if (res) {
        res.contrasts.push({ against: cr.againstHex, name: cr.name, ratio: floor2(ratio), required: cr.ratio, level: cr.label, pass: pass, enforced: cr.enforce });
      }
      if (pass === false) {
        fail('contrast', res ? tpl(S.ruleContrast, { against: cr.name || cr.againstHex, ratio: floor2(ratio), level: cr.label, required: cr.ratio }) : '', cr.enforce);
      }
    }
    if (this.hue && !(fast && worst === 2)) {
      hsl = rgbToHsl(c);
      if (hsl.s < 0.02 || (c.r === c.g && c.g === c.b)) {
        fail('hue', res ? tpl(S.ruleNeutralHue, { min: round(this.hue.min), max: round(this.hue.max) }) : '', this.hue.enforce);
      } else if (!hueIn(hsl.h, this.hue)) {
        fail('hue', res ? tpl(S.ruleHue, { value: round(hsl.h), min: round(this.hue.min), max: round(this.hue.max) }) : '', this.hue.enforce);
      }
    }
    if (this.lightness && !(fast && worst === 2)) {
      lch = rgbToOklch(c);
      if (lch.l < this.lightness.min - 1e-6 || lch.l > this.lightness.max + 1e-6) {
        fail('lightness', res ? tpl(S.ruleLightness, { value: round(lch.l * 100), min: round(this.lightness.min * 100), max: round(this.lightness.max * 100) }) : '', this.lightness.enforce);
      }
    }
    if (this.saturation && !(fast && worst === 2)) {
      hsl = hsl || rgbToHsl(c);
      if (hsl.s < this.saturation.min - 1e-6 || hsl.s > this.saturation.max + 1e-6) {
        fail('saturation', res ? tpl(S.ruleSaturation, { value: round(hsl.s * 100), min: round(this.saturation.min * 100), max: round(this.saturation.max * 100) }) : '', this.saturation.enforce);
      }
    }
    if (this.paletteOnly && ctx && ctx.paletteKeys && !(fast && ctx.skipPalette)) {
      if (!ctx.paletteKeys[keyOf(c)]) { fail('palette', res ? S.rulePalette : '', this.paletteOnly.enforce); }
    }
    if (this.validate && !(fast && worst === 2)) {
      var r;
      try { r = this.validate.fn(ctx && ctx.info ? ctx.info(c) : c); } catch (e) { r = true; warn('validate() threw: ' + e.message); }
      if (r === false || (typeof r === 'string' && r !== '')) {
        fail('custom', res ? (typeof r === 'string' ? r : S.ruleCustom) : '', this.validate.enforce);
      }
    }
    return fast ? worst : res;
  };

  /* ==========================================================
   * 5. Default options and UI strings
   * ======================================================== */

  var STRINGS = {
    defaultLabel: 'Color',
    dialog: '{label} picker',
    trigger: '{label}: choose color. Current color {color}',
    triggerEmpty: '{label}: choose color. No color chosen',
    empty: 'No color',
    clear: 'Clear color',
    cleared: 'Color cleared.',
    value: 'Color value',
    valueHint: 'Hex, RGB, HSL, OKLCH or a color name',
    suggestions: 'Matching color names',
    closeTo: 'Close to {name}',
    closeToSymbol: '≈',
    exactName: 'Named color: {name}',
    palette: 'Palette',
    recent: 'Recent',
    generated: 'Generated from {color}',
    removeGenerated: 'Remove generated colors',
    area: 'Color area',
    areaHelp: 'Left and right arrows change {x}. Up and down arrows change {y}. Hold Shift for bigger steps.',
    areaValue: '{xname} {x}, {yname} {y}',
    saturation: 'saturation', brightness: 'brightness', chroma: 'chroma', lightness: 'lightness',
    hue: 'Hue', hueValue: '{n} degrees', opacity: 'Opacity',
    adjust: 'Adjust color',
    lighter: 'Lighter', darker: 'Darker', muted: 'Muted', vivid: 'Vivid',
    generate: 'Generate scale', eyedropper: 'Pick from screen',
    fineTune: 'Fine-tune', channels: 'Channels',
    chR: 'Red', chG: 'Green', chB: 'Blue', chH: 'Hue', chS: 'Saturation', chL: 'Lightness',
    chOL: 'Lightness', chOC: 'Chroma', chOH: 'Hue', chA: 'Opacity',
    done: 'Done',
    contrastTitle: 'Contrast',
    contrastAgainst: 'Against {against}',
    contrastNeeds: '{level} needs {required}:1',
    pass: 'Pass', fail: 'Fail',
    warning: 'Warning: {reason}',
    notAllowed: 'Not allowed: {reason}',
    useNearest: 'Use nearest allowed ({color})',
    noNearest: 'No allowed color was found near this one.',
    invalid: '“{value}” isn’t a color format I can read. Try #3366cc, rgb(51 102 204) or a color name.',
    selected: '{color} selected.',
    selectedWarn: '{color} selected. {warnings}',
    atLimit: '{action} isn’t available: the color is already at the limit.',
    blockedAction: '{action} isn’t available: {reason}',
    generatedAnnounce: 'Generated {n} colors from {color}. They are in the generated list.',
    removedGenerated: 'Generated colors removed.',
    swatchBlocked: 'not allowed',
    swatchWarn: 'has a warning',
    eyedropperBlocked: 'The picked color {color} is not allowed: {reason}',
    ruleContrast: 'contrast against {against} is {ratio}:1; {level} needs {required}:1',
    ruleHue: 'hue {value}° is outside {min}°–{max}°',
    ruleNeutralHue: 'neutral colors have no hue; hue must be {min}°–{max}°',
    ruleLightness: 'lightness {value}% is outside {min}%–{max}%',
    ruleSaturation: 'saturation {value}% is outside {min}%–{max}%',
    rulePalette: 'only colors from the palette can be used',
    ruleCustom: 'not allowed by a custom rule'
  };

  var DEFAULTS = {
    value: null,
    allowEmpty: false,      // the value may be empty ("no colour"); adds a Clear color button
    format: 'hex',          // 'hex' | 'rgb' | 'hsl' | 'oklch'
    alpha: true,            // defaults to false on <input type="color">, which can't store opacity
    space: 'hsv',           // colour area: 'hsv' | 'oklch'
    palette: 'default',
    recent: true,
    recentLimit: 11,
    storageKey: 'kcp-recent',
    getRecent: null,
    onRecentChange: null,
    restrict: null,
    inline: false,
    theme: 'auto',          // 'auto' | 'light' | 'dark'
    className: '',          // extra class(es) on the panel and trigger, for per-instance theming
    paletteOpen: false,     // palette section starts collapsed (always open when paletteOnly is enforced)
    sliders: 'auto',        // 'auto' | 'rgb' | 'hsl' | 'oklch'
    slidersOpen: false,
    steps: true,
    generate: true,
    generateSteps: 9,
    eyedropper: true,
    names: true,
    label: null,
    position: 'auto',       // 'auto' | 'bottom' | 'top'
    strings: null,
    onInput: null,
    onChange: null,
    onOpen: null,
    onClose: null
  };

  /* ==========================================================
   * 6. DOM helpers
   * ======================================================== */

  var uid = 0;

  // What the user last pressed with. Opening by touch or pen must not focus the value box,
  // because that raises the on-screen keyboard over the picker.
  var lastPointer = { type: '', at: 0 }, pointerWatched = false;
  function watchPointer() {
    if (pointerWatched || !doc) { return; }
    pointerWatched = true;
    doc.addEventListener('pointerdown', function (e) { lastPointer.type = e.pointerType; lastPointer.at = Date.now(); }, true);
  }
  function byTouch() {
    return (lastPointer.type === 'touch' || lastPointer.type === 'pen') && Date.now() - lastPointer.at < 1000;
  }

  function h(tag, attrs, kids) {
    var e = doc.createElement(tag), k;
    if (attrs) {
      for (k in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, k)) { continue; }
        var v = attrs[k];
        if (v == null || v === false) { continue; }
        if (k === 'class') { e.className = v; }
        else if (k === 'text') { e.textContent = v; }
        else { e.setAttribute(k, v === true ? '' : v); }
      }
    }
    if (kids) {
      for (var i = 0; i < kids.length; i++) {
        if (kids[i] == null || kids[i] === false) { continue; }
        e.appendChild(typeof kids[i] === 'string' ? doc.createTextNode(kids[i]) : kids[i]);
      }
    }
    return e;
  }

  function fire(el, type) {
    var ev;
    if (typeof Event === 'function') { ev = new Event(type, { bubbles: true }); }
    else { ev = doc.createEvent('Event'); ev.initEvent(type, true, false); }
    el.dispatchEvent(ev);
  }

  function labelFor(input) {
    if (!input) { return null; }
    var t = input.getAttribute('aria-label');
    if (t) { return trim(t); }
    var lb = input.getAttribute('aria-labelledby');
    if (lb) {
      var ids = lb.split(/\s+/), out = [];
      for (var i = 0; i < ids.length; i++) { var n = doc.getElementById(ids[i]); if (n) { out.push(trim(n.textContent)); } }
      if (out.length) { return out.join(' '); }
    }
    if (input.labels && input.labels.length) { return trim(input.labels[0].textContent); }
    return input.getAttribute('placeholder') || input.getAttribute('name') || null;
  }

  var TABBABLE = 'a[href], button, input, select, textarea, summary, [tabindex]';
  function tabbables(root) {
    var all = root.querySelectorAll(TABBABLE), out = [];
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.disabled || el.tabIndex < 0 || el.hidden) { continue; }
      if (el.tagName === 'INPUT' && el.type === 'hidden') { continue; }
      if (!el.getClientRects().length) { continue; }
      out.push(el);
    }
    return out;
  }

  function verticalNeighbor(list, cur, dir) {
    var ct = cur.offsetTop, cl = cur.offsetLeft, best = null, bestRow = null, bestDx = Infinity;
    for (var i = 0; i < list.length; i++) {
      var o = list[i], t = o.offsetTop;
      if (dir > 0 ? t > ct + 2 : t < ct - 2) {
        var dx = Math.abs(o.offsetLeft - cl);
        if (bestRow === null || (dir > 0 ? t < bestRow - 2 : t > bestRow + 2)) { bestRow = t; best = o; bestDx = dx; }
        else if (Math.abs(t - bestRow) <= 2 && dx < bestDx) { best = o; bestDx = dx; }
      }
    }
    return best;
  }

  var _patterns = {};
  function hatchPattern(ctx, kind, dpr) {
    var k = kind + dpr;
    if (!_patterns[k]) {
      var s = Math.round(8 * dpr), c = doc.createElement('canvas');
      c.width = s; c.height = s;
      var x = c.getContext('2d');
      if (kind === 'block') { x.fillStyle = 'rgba(110,110,110,0.62)'; x.fillRect(0, 0, s, s); }
      x.lineWidth = 1.4 * dpr;
      x.strokeStyle = kind === 'block' ? 'rgba(0,0,0,0.85)' : 'rgba(0,0,0,0.55)';
      x.beginPath(); x.moveTo(-1, s + 1); x.lineTo(s + 1, -1); x.stroke();
      x.strokeStyle = kind === 'block' ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.6)';
      x.beginPath(); x.moveTo(-1, s / 2 + 1); x.lineTo(s / 2 + 1, -1); x.moveTo(s / 2 - 1, s + 1); x.lineTo(s + 1, s / 2 - 1); x.stroke();
      _patterns[k] = c;
    }
    return ctx.createPattern(_patterns[k], 'repeat');
  }

  /* ==========================================================
   * 7. The picker
   * ======================================================== */

  function KColorPicker(target, options) {
    if (!(this instanceof KColorPicker)) { return new KColorPicker(target, options); }
    if (!doc) { throw new Error('kColorPicker needs a browser document'); }
    if (typeof target === 'string') { target = doc.querySelector(target); }
    if (!target) { throw new Error('kColorPicker: target element not found'); }
    if (target._kcp) { return target._kcp; }

    var o = extend({}, DEFAULTS, options || {});
    o.strings = extend({}, STRINGS, (options && options.strings) || {});
    this.opts = o;
    this.S = o.strings;
    this.el = target;
    target._kcp = this;
    this.id = 'kcp' + (++uid);
    this._ls = [];
    this.isInput = target.tagName === 'INPUT';
    this.isNative = this.isInput && String(target.type).toLowerCase() === 'color';
    // a native colour input can't store opacity, so alpha defaults off there unless asked for explicitly
    if (this.isNative && (!options || options.alpha === undefined)) { o.alpha = false; }
    // ...and it always has a value
    if (this.isNative) { o.allowEmpty = false; }
    watchPointer();
    this.inline = !!o.inline || !this.isInput;
    this.isOpen = false;
    this._generated = null;
    this._recent = [];
    this._dpr = (win && win.devicePixelRatio) || 1;

    this._label = o.label || labelFor(this.isInput ? target : null) || this.S.defaultLabel;
    this._setPaletteData(o.palette);
    this._rules = new Rules(o.restrict, this.S);

    var start = parseColor(o.value, this._names) || (this.isInput ? parseColor(target.value, this._names) : null);
    // "no colour": the controls still need a colour to show, so _rgba stays set (black, then the last colour chosen)
    this._empty = !start && !!o.allowEmpty;
    if (!start) { start = { r: 0, g: 0, b: 0, a: 1 }; }
    if (!o.alpha) { start.a = 1; }
    this._rgba = normRgba(start);
    this._hsv = rgbToHsv(this._rgba);
    this._lch = rgbToOklch(this._rgba);
    this._markCommitted();

    this._loadRecent();
    this._build();
    this._bind();
    this._render();
    this._lastPass = this._passNow();
    if (this.inline) { this._queueDraw(); }
    if (this.isInput) { this._writeInput(null); }
  }

  var P = KColorPicker.prototype;

  /* ---------- data setup ---------- */

  P._setPaletteData = function (spec) {
    var groups = [], loose = null, self = this;
    function norm(item) {
      var val = item, name = null;
      if (item && typeof item === 'object' && !isArray(item)) { val = item.value; name = item.name || null; }
      var c = parseColor(val);
      if (!c) { warn('ignoring unreadable palette colour: ' + val); return null; }
      if (!self.opts.alpha) { c.a = 1; }
      return { rgba: c, key: keyOf(c), name: name };
    }
    function pushColor(item) {
      var c = norm(item);
      if (!c) { return; }
      if (!loose) { loose = { label: null, colors: [] }; groups.push(loose); }
      loose.colors.push(c);
    }
    function addGroup(g) {
      loose = null;
      var grp = { label: g.group || g.label || null, colors: [] }, list = g.colors || [];
      for (var i = 0; i < list.length; i++) { var c = norm(list[i]); if (c) { grp.colors.push(c); } }
      if (grp.colors.length) { groups.push(grp); }
    }
    function walk(x) {
      if (x == null || x === false) { return; }
      if (typeof x === 'function') { walk(x()); return; }
      if (typeof x === 'string') {
        if (PALETTES[x]) { loose = null; walk(PALETTES[x]); loose = null; return; }
        if (parseColor(x)) { pushColor(x); return; }
        warn('palette "' + x + '" is not loaded (include kColorPicker.palettes.js) or is not a colour');
        return;
      }
      if (isArray(x)) { for (var i = 0; i < x.length; i++) { walk(x[i]); } return; }
      if (x.base) {
        var b = parseColor(x.base);
        if (!b) { warn('unreadable palette base colour: ' + x.base); return; }
        var lbl = x.group || x.label || tpl(self.S.generated, { color: rgbaToHex(b) });
        addGroup({ group: lbl, colors: generateScale(b, x.steps || 9, x.name || lbl) });
        return;
      }
      if (x.colors) { addGroup(x); return; }
      if (x.value) { pushColor(x); }
    }
    walk(spec == null ? 'default' : spec);
    this._groups = groups;
    this._paletteKeys = {};
    this._names = {};
    this._nameList = [];
    for (var i = 0; i < groups.length; i++) {
      for (var j = 0; j < groups[i].colors.length; j++) {
        var c = groups[i].colors[j];
        this._paletteKeys[c.key] = true;
        if (c.name && !NAMED[compactName(c.name)]) {
          var cn = compactName(c.name);
          if (!this._names[cn]) { this._names[cn] = c.key; this._nameList.push({ name: c.name, hex: c.key }); }
        }
      }
    }
  };

  P._ctx = function () {
    var self = this;
    if (!this._ctxObj) {
      this._ctxObj = { paletteKeys: null, info: function (c) { return self._info(c, true); } };
    }
    this._ctxObj.paletteKeys = this._paletteKeys;
    return this._ctxObj;
  };

  /** 0 ok, 1 warning, 2 blocked. */
  P._level = function (c, skipPalette) {
    if (!this._rules.any) { return 0; }
    var ctx = this._ctx();
    ctx.skipPalette = !!skipPalette;
    var r = this._rules.check(c, ctx, true);
    ctx.skipPalette = false;
    return r;
  };

  P._fullCheck = function (c) {
    if (!this._rules.any) { return { ok: true, pass: true, failures: [], contrasts: [] }; }
    return this._rules.check(c, this._ctx(), false);
  };

  P._locked = function () { return !!(this._rules.paletteOnly && this._rules.paletteOnly.enforce); };

  /** Comparison key for the current value: '' when there is no colour. */
  P._key = function () { return this._empty ? '' : keyOf(this._rgba); };

  /** The value as written to the attached input. */
  P._outValue = function () {
    if (this._empty) { return ''; }
    return this.isNative ? rgbaToHex(this._rgba, false) : formatColor(this._rgba, this.opts.format, this.opts.alpha);
  };

  /** Whether the current value passes every rule (no colour passes: there is nothing to check). */
  P._passNow = function () { return this._empty ? true : this._fullCheck(this._rgba).pass; };

  /** Remember the current value as the committed one (the key dedupes change events). */
  P._markCommitted = function () {
    this._committedKey = this._key();
    this._committed = extend({}, this._rgba);
    this._committedEmpty = this._empty;
  };

  /** Drop an uncommitted preview (e.g. a half-typed value in the host input) and go back to the committed value. */
  P._revert = function () {
    if (this._key() === this._committedKey) { return; }
    this._empty = this._committedEmpty;
    this._setFrom('rgb', this._committed);
    this._render();
    this._queueDraw();
  };

  /** Set "no colour" from the picker (Clear color button, or an emptied value box), with events. */
  P._clear = function () {
    if (!this.opts.allowEmpty || this._empty) { return; }
    this._empty = true;
    this._clearMsg();
    this._writeInput('input');
    if (this.opts.onInput) { this.opts.onInput.call(this, this._info(), this); }
    this._render();
    this._renderText(true);
    this._queueDraw();
    this._commit('clear');
  };

  /** Show a colour sample, or the "no colour" slash, on a swatch element. */
  P._paint = function (el) {
    if (this._empty) {
      el.style.backgroundColor = '';
      el.classList.add('kcp-none');
    } else {
      el.style.backgroundColor = formatColor(this._rgba, 'rgb', true);
      el.classList.remove('kcp-none');
    }
  };

  /** True when the attached input is disabled or read-only, so the picker must not change it. */
  P._hostOff = function () {
    var el = this.el;
    if (!this.isInput) { return false; }
    return !!(el.disabled || el.readOnly || (el.matches && el.matches(':disabled')));
  };

  P._syncDisabled = function () {
    var off = this._hostOff();
    if (this.trigger) {
      this.trigger.disabled = off;
      if (off && this.isOpen) { this.close(false); }
    } else if (this.isInput) {
      this.panel.inert = off;
      if (off) { this.panel.classList.add('kcp-disabled'); } else { this.panel.classList.remove('kcp-disabled'); }
    }
  };

  /** Re-read the attached input (after a form reset). */
  P._syncFromHost = function () {
    var c = parseColor(this.el.value, this._names) || parseColor(this.opts.value, this._names);
    if (!c && this.opts.allowEmpty) { this.setValue(''); return; }
    this.setValue(c || { r: 0, g: 0, b: 0, a: 1 });
  };

  /* ---------- colour info ---------- */

  P._info = function (c, lite) {
    if (!c && this._empty) {
      return {
        empty: true, value: '', r: null, g: null, b: null, a: null, hex: null, hex8: null, rgb: null, hsl: null, oklch: null,
        name: null, exactName: false, valid: true, passes: true, warnings: [], contrast: []
      };
    }
    c = c || this._rgba;
    var info = {
      empty: false,
      r: c.r, g: c.g, b: c.b, a: c.a,
      hex: rgbaToHex(c, false),
      hex8: '#' + hex2(c.r) + hex2(c.g) + hex2(c.b) + hex2((c.a == null ? 1 : c.a) * 255),
      rgb: formatColor(c, 'rgb', true),
      hsl: formatColor(c, 'hsl', true),
      oklch: formatColor(c, 'oklch', true),
      value: formatColor(c, this.opts.format, this.opts.alpha)
    };
    if (!lite) {
      var nn = nearestName(c, this._nameList);
      info.name = nn ? nn.name : null;
      info.exactName = nn ? nn.exact : false;
      var chk = this._fullCheck(c);
      info.valid = chk.ok;
      info.passes = chk.pass;
      info.warnings = [];
      for (var i = 0; i < chk.failures.length; i++) { info.warnings.push(chk.failures[i].message); }
      info.contrast = chk.contrasts;
    }
    return info;
  };

  /* ---------- state ---------- */

  P._setFrom = function (source, rgba) {
    var a = this._rgba.a;
    if (source === 'hsv') {
      var r1 = hsvToRgb(this._hsv.h, this._hsv.s, this._hsv.v);
      this._rgba = normRgba({ r: r1.r, g: r1.g, b: r1.b, a: a });
      var l1 = rgbToOklch(this._rgba);
      if (l1.c < 0.0004) { l1.h = this._lch.h; }
      this._lch = l1;
    } else if (source === 'lch') {
      var r2 = oklchToRgb(this._lch.l, this._lch.c, this._lch.h);
      this._rgba = normRgba({ r: r2.r, g: r2.g, b: r2.b, a: a });
      var hv = rgbToHsv(this._rgba);
      if (hv.s < 0.0001 || hv.v < 0.0001) { hv.h = this._hsv.h; }
      if (hv.v < 0.0001) { hv.s = this._hsv.s; }
      this._hsv = hv;
    } else {
      this._rgba = normRgba(rgba);
      if (!this.opts.alpha) { this._rgba.a = 1; }
      var hv2 = rgbToHsv(this._rgba), l2 = rgbToOklch(this._rgba);
      if (hv2.s < 0.0001 || hv2.v < 0.0001) { hv2.h = this._hsv.h; }
      if (hv2.v < 0.0001) { hv2.s = this._hsv.s; }
      if (l2.c < 0.0004) { l2.h = this._lch.h; }
      this._hsv = hv2;
      this._lch = l2;
    }
  };

  /* ---------- building the UI ---------- */

  P._build = function () {
    var S = this.S, id = this.id, o = this.opts;
    var themeCls = (o.theme === 'dark' ? ' kcp-theme-dark' : (o.theme === 'light' ? ' kcp-theme-light' : '')) +
      (o.className ? ' ' + o.className : '');

    // live region for announcements
    this.live = h('div', { class: 'kcp-sr', 'aria-live': 'polite', 'aria-atomic': 'true' });
    doc.body.appendChild(this.live);
    // While the popover is open it is a modal dialog and the rest of the page is inert, live region
    // included, so the popover carries a second one. Only one of the two is ever exposed.
    this.liveIn = this.inline ? null : h('div', { class: 'kcp-sr', 'aria-live': 'polite', 'aria-atomic': 'true' });

    // The popover is a native <dialog>, opened with showModal(): it sits in the browser's top layer,
    // above everything (including a modal dialog the input is in) and is never clipped by overflow.
    var panel = this.panel = h(this.inline ? 'div' : 'dialog', {
      class: 'kcp-panel kcp-themed' + themeCls + (this.inline ? ' kcp-inline' : ' kcp-popover'),
      id: id + '-panel',
      role: this.inline ? 'group' : null,
      'aria-label': tpl(S.dialog, { label: this._label })
    });

    /* head: preview + text */
    this.previewOld = h('span', { class: 'kcp-preview-old' });
    this.previewNew = h('span', { class: 'kcp-preview-new' });
    var preview = h('div', { class: 'kcp-preview kcp-checker', 'aria-hidden': 'true' }, [this.previewOld, this.previewNew]);
    this.text = h('input', {
      class: 'kcp-text', id: id + '-text', type: 'text', autocomplete: 'off', spellcheck: 'false',
      autocapitalize: 'off', placeholder: o.allowEmpty ? S.empty : null, role: o.names ? 'combobox' : null,
      'aria-autocomplete': o.names ? 'list' : null, 'aria-expanded': o.names ? 'false' : null,
      'aria-controls': o.names ? id + '-sugg' : null,
      'aria-describedby': id + '-name ' + id + '-hint ' + id + '-msg'
    });
    this.sugg = h('ul', { class: 'kcp-suggest', id: id + '-sugg', role: 'listbox', 'aria-label': S.suggestions });
    this.sugg.hidden = true;
    // nearest colour name sits on the label row, so it takes no extra height
    this.nameEl = h('span', { class: 'kcp-name', id: id + '-name' });
    var head = h('div', { class: 'kcp-head' }, [
      preview,
      h('div', { class: 'kcp-textwrap' }, [
        h('div', { class: 'kcp-labelrow' }, [
          h('label', { class: 'kcp-label', 'for': id + '-text', text: S.value }),
          this.nameEl
        ]),
        this.text,
        this.sugg,
        h('div', { class: 'kcp-hint', id: id + '-hint', text: S.valueHint })
      ])
    ]);
    this.msg = h('div', { class: 'kcp-msg', id: id + '-msg' });
    panel.appendChild(head);
    panel.appendChild(this.msg);

    /* swatches */
    this.swatchWrap = h('div', { class: 'kcp-swatches' });
    panel.appendChild(this.swatchWrap);
    this._buildPalette();
    this.recentSec = h('div', { class: 'kcp-section kcp-recent' });
    this.genSec = h('div', { class: 'kcp-section kcp-generated' });
    this.swatchWrap.appendChild(this.recentSec);
    this.swatchWrap.appendChild(this.genSec);
    this._buildRecent();
    this._buildGenerated();

    /* colour area + strips */
    var oklch = o.space === 'oklch';
    this.areaCanvas = h('canvas', { 'aria-hidden': 'true' });
    this.areaThumb = h('span', { class: 'kcp-thumb', 'aria-hidden': 'true' });
    this.area = h('div', {
      class: 'kcp-area', id: id + '-area', role: 'slider', tabindex: '0',
      'aria-label': S.area, 'aria-roledescription': '2D slider',
      'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-describedby': id + '-areahelp'
    }, [this.areaCanvas, this.areaThumb]);
    var areaHelp = h('span', {
      class: 'kcp-sr', id: id + '-areahelp',
      text: tpl(S.areaHelp, { x: oklch ? S.chroma : S.saturation, y: oklch ? S.lightness : S.brightness })
    });
    this.hueCanvas = h('canvas', { 'aria-hidden': 'true' });
    this.hueThumb = h('span', { class: 'kcp-thumb kcp-strip-thumb', 'aria-hidden': 'true' });
    this.hue = h('div', {
      class: 'kcp-strip kcp-hue', role: 'slider', tabindex: '0', 'aria-label': S.hue,
      'aria-valuemin': '0', 'aria-valuemax': '360'
    }, [this.hueCanvas, this.hueThumb]);
    var areaKids = [this.area, areaHelp, this.hue];
    if (o.alpha) {
      this.alphaCanvas = h('canvas', { 'aria-hidden': 'true' });
      this.alphaThumb = h('span', { class: 'kcp-thumb kcp-strip-thumb', 'aria-hidden': 'true' });
      this.alphaEl = h('div', {
        class: 'kcp-strip kcp-alpha kcp-checker', role: 'slider', tabindex: '0', 'aria-label': S.opacity,
        'aria-valuemin': '0', 'aria-valuemax': '100'
      }, [this.alphaCanvas, this.alphaThumb]);
      areaKids.push(this.alphaEl);
    }
    this.areaWrap = h('div', { class: 'kcp-areawrap' }, areaKids);
    panel.appendChild(this.areaWrap);

    /* tools */
    var tools = [];
    this.stepBtns = {};
    if (o.steps) {
      var kinds = ['lighter', 'darker', 'muted', 'vivid'];
      for (var i = 0; i < kinds.length; i++) {
        var b = h('button', { type: 'button', class: 'kcp-btn', 'data-step': kinds[i], text: S[kinds[i]] });
        this.stepBtns[kinds[i]] = b;
        tools.push(b);
      }
    }
    if (o.generate) {
      this.genBtn = h('button', { type: 'button', class: 'kcp-btn', text: S.generate });
      tools.push(this.genBtn);
    }
    if (o.eyedropper && win && win.EyeDropper) {
      this.eyeBtn = h('button', { type: 'button', class: 'kcp-btn', text: S.eyedropper });
      tools.push(this.eyeBtn);
    }
    this.tools = h('div', { class: 'kcp-tools', role: 'group', 'aria-label': S.adjust }, tools);
    if (tools.length) { panel.appendChild(this.tools); }

    /* fine-tune sliders */
    var model = o.sliders === 'auto' ? (oklch ? 'oklch' : 'hsl') : o.sliders;
    this._model = model;
    this.modelSel = h('select', { class: 'kcp-select', id: id + '-model' }, [
      h('option', { value: 'rgb', text: 'RGB' }), h('option', { value: 'hsl', text: 'HSL' }), h('option', { value: 'oklch', text: 'OKLCH' })
    ]);
    this.modelSel.value = model;
    this.chanWrap = h('div', { class: 'kcp-chans' });
    this.fine = h('details', { class: 'kcp-fine' }, [
      h('summary', { class: 'kcp-summary', text: S.fineTune }),
      h('div', { class: 'kcp-fine-body' }, [
        h('div', { class: 'kcp-model' }, [h('label', { 'for': id + '-model', text: S.channels }), this.modelSel]),
        this.chanWrap
      ])
    ]);
    if (o.slidersOpen) { this.fine.open = true; }
    panel.appendChild(this.fine);
    this._buildChannels();

    /* status */
    this.status = h('div', { class: 'kcp-status' });
    panel.appendChild(this.status);

    /* foot: Clear color (allowEmpty) and Done (popover only) */
    var foot = [];
    if (o.allowEmpty) {
      this.clearBtn = h('button', { type: 'button', class: 'kcp-btn kcp-clear', text: S.clear });
      foot.push(this.clearBtn);
    }
    if (!this.inline) {
      this.doneBtn = h('button', { type: 'button', class: 'kcp-btn kcp-done', text: S.done });
      foot.push(this.doneBtn);
    }
    if (foot.length) { panel.appendChild(h('div', { class: 'kcp-foot' }, foot)); }
    if (this.liveIn) { panel.appendChild(this.liveIn); }

    this._applyLock();

    /* placement */
    if (this.inline) {
      if (this.isInput) {
        this.el.parentNode.insertBefore(panel, this.el.nextSibling);
      } else {
        this.el.appendChild(panel);
      }
    } else {
      this.triggerSwatch = h('span', { class: 'kcp-trigger-swatch' });
      this.trigger = h('button', {
        type: 'button', class: 'kcp-trigger kcp-themed kcp-checker' + themeCls,
        'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-controls': id + '-panel'
      }, [this.triggerSwatch]);
      this.el.parentNode.insertBefore(this.trigger, this.el.nextSibling);
      if (this.isNative) {
        this._nativeHidden = this.el.hidden;
        this._nativeTab = this.el.getAttribute('tabindex');
        this.el.hidden = true;
        this.el.setAttribute('tabindex', '-1');
        this.el.classList.add('kcp-native');
      }
      doc.body.appendChild(panel);
    }
  };

  P._applyLock = function () {
    var locked = this._locked();
    this.areaWrap.hidden = locked;
    this.tools.hidden = locked || !this.tools.children.length;
    this.fine.hidden = locked;
    if (this.genSec && locked) { this._generated = null; this._buildGenerated(); }
  };

  P._optionEl = function (c, listName, label) {
    var S = this.S, lvl = this._level(c.rgba, false), extra = '';
    if (lvl === 2) { extra = ', ' + S.swatchBlocked; } else if (lvl === 1) { extra = ', ' + S.swatchWarn; }
    var hex = formatColor(c.rgba, 'hex', true);
    var o = h('div', {
      class: 'kcp-swatch kcp-checker' + (lvl === 2 ? ' kcp-swatch--blocked' : '') + (lvl === 1 ? ' kcp-swatch--warn' : ''),
      role: 'option', tabindex: '-1', id: this.id + '-' + listName + '-' + (++uid),
      'aria-selected': 'false', 'aria-disabled': lvl === 2 ? 'true' : null,
      'aria-label': (label ? label + ', ' : '') + hex + extra,
      'data-key': c.key, title: (label ? label + ' ' : '') + hex
    }, [h('span', { class: 'kcp-swatch-fill' })]);
    o.firstChild.style.backgroundColor = formatColor(c.rgba, 'rgb', true);
    o._kcpColor = c.rgba;
    o._kcpLevel = lvl;
    return o;
  };

  P._listbox = function (name, title, groups, extraTitleKids) {
    var id = this.id + '-' + name + '-t';
    var titleEl = h('div', { class: 'kcp-section-title' }, [h('span', { id: id, class: 'kcp-section-text', text: title })].concat(extraTitleKids || []));
    var list = h('div', { class: 'kcp-list', role: 'listbox', 'aria-labelledby': id, 'data-list': name });
    var multi = groups.length > 1 || (groups[0] && groups[0].label);
    for (var i = 0; i < groups.length; i++) {
      var g = groups[i], cont = list;
      if (multi && g.label) {
        cont = h('div', { class: 'kcp-group', role: 'group', 'aria-label': g.label }, [
          h('div', { class: 'kcp-group-label', 'aria-hidden': 'true', text: g.label })
        ]);
        list.appendChild(cont);
      } else if (multi) {
        cont = h('div', { class: 'kcp-group', role: 'group', 'aria-label': title });
        list.appendChild(cont);
      } else {
        list.classList.add('kcp-list--flat');
      }
      for (var j = 0; j < g.colors.length; j++) {
        cont.appendChild(this._optionEl(g.colors[j], name, g.colors[j].name));
      }
    }
    var opts = list.querySelectorAll('[role="option"]');
    if (opts.length) { opts[0].setAttribute('tabindex', '0'); }
    return { title: titleEl, list: list };
  };

  P._buildPalette = function () {
    var self = this;
    if (this.palSec && this.palSec.parentNode) { this.palSec.parentNode.removeChild(this.palSec); }
    this.palList = null;
    if (!this._groups.length) {
      this.palSec = h('div', { class: 'kcp-section kcp-palette', hidden: true });
      this.swatchWrap.insertBefore(this.palSec, this.swatchWrap.firstChild);
      return;
    }
    // Collapsible: remembers the user's choice for this instance; forced open when it is the only way to pick
    var open = this._palOpen != null ? this._palOpen : !!this.opts.paletteOpen;
    if (this._locked()) { open = true; }
    var lb = this._listbox('pal', this.S.palette, this._groups);
    var summary = h('summary', { class: 'kcp-summary', id: this.id + '-pal-t', text: this.S.palette });
    this.palSec = h('details', { class: 'kcp-section kcp-palette kcp-collapse' }, [
      summary,
      h('div', { class: 'kcp-collapse-body' }, [lb.list])
    ]);
    this.palSec.open = open;
    this.palList = lb.list;
    // listener lives and dies with this element (rebuilt on setPalette), so it is not tracked in _ls
    this.palSec.addEventListener('toggle', function () { if (self.palSec) { self._palOpen = self.palSec.open; } });
    this.swatchWrap.insertBefore(this.palSec, this.swatchWrap.firstChild);
  };

  P._buildRecent = function () {
    var sec = this.recentSec;
    sec.textContent = '';
    this.recentList = null;
    if (!this.opts.recent || !this._recent.length || this._locked()) { sec.hidden = true; return; }
    var cols = [], seen = {};
    for (var i = 0; i < this._recent.length; i++) {
      var c = parseColor(this._recent[i]);
      if (!c) { continue; }
      if (!this.opts.alpha) { c.a = 1; }
      // a shared list can hold the same colour at several opacities; without opacity they are one colour
      var key = keyOf(c);
      if (seen[key]) { continue; }
      seen[key] = true;
      cols.push({ rgba: c, key: key, name: null });
    }
    if (!cols.length) { sec.hidden = true; return; }
    var lb = this._listbox('rec', this.S.recent, [{ label: null, colors: cols }]);
    sec.appendChild(lb.title);
    sec.appendChild(lb.list);
    this.recentList = lb.list;
    sec.hidden = false;
  };

  P._buildGenerated = function () {
    var sec = this.genSec;
    if (!sec) { return; }
    sec.textContent = '';
    this.genList = null;
    if (!this._generated) { sec.hidden = true; return; }
    this.genRemove = h('button', {
      type: 'button', class: 'kcp-icon-btn', 'aria-label': this.S.removeGenerated, title: this.S.removeGenerated
    }, [h('span', { 'aria-hidden': 'true', text: '×' })]);
    var cols = [];
    for (var i = 0; i < this._generated.colors.length; i++) {
      var g = this._generated.colors[i], c = parseColor(g.value);
      cols.push({ rgba: c, key: keyOf(c), name: g.name });
    }
    var lb = this._listbox('gen', this._generated.label, [{ label: null, colors: cols }], [this.genRemove]);
    sec.appendChild(lb.title);
    sec.appendChild(lb.list);
    this.genList = lb.list;
    sec.hidden = false;
  };

  var CHANNELS = {
    rgb: [{ k: 'r', s: 'chR', min: 0, max: 255, step: 1 }, { k: 'g', s: 'chG', min: 0, max: 255, step: 1 }, { k: 'b', s: 'chB', min: 0, max: 255, step: 1 }],
    hsl: [{ k: 'h', s: 'chH', min: 0, max: 360, step: 1, unit: '°' }, { k: 's', s: 'chS', min: 0, max: 100, step: 1, unit: '%' }, { k: 'l', s: 'chL', min: 0, max: 100, step: 1, unit: '%' }],
    oklch: [{ k: 'l', s: 'chOL', min: 0, max: 100, step: 0.5, unit: '%' }, { k: 'c', s: 'chOC', min: 0, max: 0.37, step: 0.001 }, { k: 'h', s: 'chOH', min: 0, max: 360, step: 1, unit: '°' }]
  };

  P._buildChannels = function () {
    var list = CHANNELS[this._model] || CHANNELS.hsl, id = this.id;
    this.chanWrap.textContent = '';
    this._chans = [];
    var all = list.slice();
    if (this.opts.alpha) { all.push({ k: 'a', s: 'chA', min: 0, max: 100, step: 1, unit: '%' }); }
    for (var i = 0; i < all.length; i++) {
      var ch = all[i], cid = id + '-ch-' + ch.k, lid = cid + '-l';
      var range = h('input', { type: 'range', class: 'kcp-range', id: cid, min: ch.min, max: ch.max, step: ch.step });
      var number = h('input', {
        type: 'number', class: 'kcp-num', min: ch.min, max: ch.max, step: ch.step,
        'aria-labelledby': lid, inputmode: 'decimal'
      });
      var row = h('div', { class: 'kcp-chan' }, [
        h('label', { 'for': cid, id: lid, class: 'kcp-chan-label', text: this.S[ch.s] }),
        range, number,
        h('span', { class: 'kcp-unit', 'aria-hidden': 'true', text: ch.unit || '' })
      ]);
      this.chanWrap.appendChild(row);
      this._chans.push({ def: ch, range: range, number: number });
    }
  };

  /* ---------- channel values ---------- */

  /**
   * Current channel values. Rounded for display by default; exact=true gives the unrounded
   * values, so moving one slider never nudges the channels it doesn't control.
   */
  P._chanValues = function (model, exact) {
    var c = this._rgba, a = c.a * 100;
    if (model === 'rgb') { return { r: c.r, g: c.g, b: c.b, a: a }; }
    if (model === 'hsl') {
      var s = rgbToHsl(c), keep = this._hsv.h;
      // Keep the hue that was set for as long as it still describes this colour: a neutral has no hue,
      // 360 reads back as 0, and a pale colour's rounded r/g/b can't express every degree.
      if (s.s < 0.0005) { s.h = keep; }
      else if (keep !== s.h) {
        var k = hslToRgb(keep, s.s, s.l);
        if (Math.round(k.r) === c.r && Math.round(k.g) === c.g && Math.round(k.b) === c.b) { s.h = keep; }
      }
      if (exact) { return { h: s.h, s: s.s * 100, l: s.l * 100, a: a }; }
      return { h: round(s.h), s: round(s.s * 100, 1), l: round(s.l * 100, 1), a: a };
    }
    if (exact) { return { l: this._lch.l * 100, c: this._lch.c, h: this._lch.h, a: a }; }
    return { l: round(this._lch.l * 100, 1), c: round(this._lch.c, 3), h: round(this._lch.h), a: a };
  };

  P._colorFromChans = function (model, v) {
    var a = v.a / 100, r;
    if (model === 'rgb') { r = { r: v.r, g: v.g, b: v.b }; }
    else if (model === 'hsl') { r = hslToRgb(v.h, v.s / 100, v.l / 100); }
    else { r = oklchToRgb(v.l / 100, v.c, v.h); }
    r.a = this.opts.alpha ? a : 1;
    return normRgba(r);
  };

  /* ---------- events ---------- */

  P._on = function (t, type, fn, opt) {
    t.addEventListener(type, fn, opt || false);
    this._ls.push([t, type, fn, opt || false]);
  };

  P._bind = function () {
    var self = this, S = this.S;

    if (!this.inline) {
      this._on(this.trigger, 'click', function () { if (self.isOpen) { self.close(true); } else { self.open(); } });
      this._on(this.doneBtn, 'click', function () { self.close(true); });
      this._on(this.panel, 'keydown', function (e) {
        if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); self.close(true); return; }
        if (e.key !== 'Tab') { return; }
        // A modal dialog would cycle Tab inside itself; instead keep the Tab order as if the popover sat right after the trigger.
        var f = tabbables(self.panel);
        if (!f.length) { return; }
        if (!e.shiftKey && doc.activeElement === f[f.length - 1]) {
          e.preventDefault();
          self.close(false);
          self._focusAfterTrigger();
        } else if (e.shiftKey && (doc.activeElement === f[0] || doc.activeElement === self.panel)) {
          e.preventDefault();
          self.close(true);
        }
      });
      // the browser's own ways of closing a dialog (Esc where keydown didn't reach us, the Android back gesture)
      this._on(this.panel, 'cancel', function (e) { e.preventDefault(); self.close(true); });
      // The close event arrives late (Chromium sends it with the next frame), possibly after the popover has
      // been opened again, so only act on it when the dialog really is closed while we think it is open.
      this._on(this.panel, 'close', function () { if (self.isOpen && !self.panel.open) { self.close(true); } });
      // Click outside: with the rest of the page inert, those clicks land on the dialog's backdrop, so
      // the target is the dialog itself. Close only when the press both started and ended outside the
      // box; a drag that begins in the colour area and ends outside must not close it.
      this._on(this.panel, 'pointerdown', function (e) { self._downOut = e.target === self.panel && self._outside(e); });
      this._on(this.panel, 'click', function (e) {
        if (self._downOut && e.target === self.panel && self._outside(e)) { self.close(false); }
        self._downOut = false;
      });
      this._on(this.panel, 'focusout', function (e) {
        var to = e.relatedTarget;
        if (!to || !self.isOpen) { return; }
        if (self.panel.contains(to) || to === self.trigger || to === self.el) { return; }
        self.close(false);
      });
      if (this.isNative && this.el.labels) {
        for (var li = 0; li < this.el.labels.length; li++) {
          this._on(this.el.labels[li], 'click', function (e) { e.preventDefault(); self.trigger.focus(); });
        }
      }
      this._reflow = function () { if (self.isOpen) { self._position(); } };
      // <details> toggle doesn't bubble: listen in the capture phase for palette / fine-tune
      this._on(this.panel, 'toggle', function () { if (self.isOpen) { self._position(); self._queueDraw(); } }, true);
    }

    if (this.clearBtn) {
      this._on(this.clearBtn, 'click', function () {
        if (self._empty) { self._announce(S.empty); } else { self._clear(); }
      });
    }

    /* host input */
    if (this.isInput) {
      this._on(this.el, 'input', function () {
        if (self._writing || self.isNative) { return; }
        var c = parseColor(self.el.value, self._names);
        if (c && self._level(c) < 2) {
          if (!self.opts.alpha) { c.a = 1; }
          self.el.removeAttribute('aria-invalid');
          self._empty = false;
          self._setFrom('rgb', c);
          self._render();
          self._queueDraw();
        }
      });
      this._on(this.el, 'change', function () {
        if (self._writing) { return; }
        if (self.opts.allowEmpty && trim(self.el.value) === '') {
          // emptied on purpose: no colour (the controls keep the last colour chosen)
          self.el.removeAttribute('aria-invalid');
          self._revert();
          if (!self._empty) {
            self._empty = true;
            self._commit('input', true);
            self._render();
            self._queueDraw();
          }
          self._writeInput(null);
          return;
        }
        var c = parseColor(self.el.value, self._names);
        if (!c) {
          // typing can preview a shorter value on the way ("#336" inside "#3366cz"): don't keep it
          self._revert();
          self.el.setAttribute('aria-invalid', 'true');
          self._announce(tpl(S.invalid, { value: self.el.value }));
          return;
        }
        if (!self.opts.alpha) { c.a = 1; }
        var chk = self._fullCheck(c);
        if (!chk.ok) {
          self._revert();
          self._announce(tpl(S.notAllowed, { reason: self._blockReason(chk) }));
          self._writeInput(null);
          return;
        }
        self.el.removeAttribute('aria-invalid');
        self._empty = false;
        self._setFrom('rgb', c);
        self._commit('input', true);
        self._writeInput(null);   // same colour typed another way ("red" for #ff0000) is still rewritten in the output format
        self._render();
        self._queueDraw();
      });
      // a form reset changes the value without firing input or change
      if (this.el.form) {
        this._on(this.el.form, 'reset', function () {
          setTimeout(function () { if (self.el._kcp === self) { self._syncFromHost(); } }, 0);
        });
      }
      // follow the input when it is disabled or made read-only later
      if (win && win.MutationObserver) {
        this._mo = new win.MutationObserver(function () { self._syncDisabled(); });
        this._mo.observe(this.el, { attributes: true, attributeFilter: ['disabled', 'readonly'] });
      }
      this._syncDisabled();
    }

    /* popover text input */
    this._on(this.text, 'input', function () { self._updateSuggestions(); });
    this._on(this.text, 'keydown', function (e) { self._textKey(e); });
    this._on(this.text, 'blur', function () {
      self._closeSuggestions();
      if (self.text.value !== self._textShown) { self._applyText(); }
    });
    this._on(this.sugg, 'pointerdown', function (e) { e.preventDefault(); });
    this._on(this.sugg, 'click', function (e) {
      var li = e.target;
      while (li && li !== self.sugg && li.getAttribute('role') !== 'option') { li = li.parentNode; }
      if (li && li !== self.sugg) { self._chooseSuggestion(li); }
    });

    /* swatches (delegated) */
    this._on(this.swatchWrap, 'click', function (e) {
      if (self.genRemove && self.genRemove.contains(e.target)) {
        self._generated = null;
        self._buildGenerated();
        self._announce(S.removedGenerated);
        (self.genBtn || self.text).focus();
        return;
      }
      var o = self._optionFrom(e.target);
      if (o) { self._focusOption(o); self._pickOption(o); }
    });
    this._on(this.swatchWrap, 'keydown', function (e) { self._listKey(e); });

    /* area */
    this._bindDrag(this.area, 'area');
    this._bindDrag(this.hue, 'hue');
    if (this.alphaEl) { this._bindDrag(this.alphaEl, 'alpha'); }
    this._on(this.area, 'keydown', function (e) { self._areaKey(e); });
    this._on(this.hue, 'keydown', function (e) { self._stripKey(e, 'hue'); });
    if (this.alphaEl) { this._on(this.alphaEl, 'keydown', function (e) { self._stripKey(e, 'alpha'); }); }

    /* tools */
    for (var k in this.stepBtns) {
      if (Object.prototype.hasOwnProperty.call(this.stepBtns, k)) {
        this._on(this.stepBtns[k], 'click', (function (kind) { return function () { self._doStep(kind); }; }(k)));
      }
    }
    if (this.genBtn) { this._on(this.genBtn, 'click', function () { self._doGenerate(); }); }
    if (this.eyeBtn) { this._on(this.eyeBtn, 'click', function () { self._doEyedropper(); }); }

    /* sliders */
    this._on(this.modelSel, 'change', function () {
      self._model = self.modelSel.value;
      self._buildChannels();
      self._renderChannels();
    });
    this._on(this.chanWrap, 'input', function (e) { self._chanInput(e.target, false); });
    this._on(this.chanWrap, 'change', function (e) { self._chanInput(e.target, true); });

    /* status */
    this._on(this.status, 'click', function (e) {
      if (e.target.getAttribute('data-nearest') != null) { self._useNearest(); }
    });
    this._on(this.msg, 'click', function (e) {
      if (e.target.getAttribute('data-nearest') != null) { self._useNearest(e.target._kcpFrom); }
    });

    if (win) {
      this._on(win, 'resize', function () { self._queueDraw(); });
      // the canvases are sized from the area: redraw when it changes size, e.g. an inline picker
      // built inside a hidden tab or dialog and shown later
      if (win.ResizeObserver) {
        this._ro = new win.ResizeObserver(function () { self._queueDraw(); });
        this._ro.observe(this.area);
      }
    }
  };

  P._bindDrag = function (el, kind) {
    var self = this;
    this._on(el, 'pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) { return; }
      e.preventDefault();
      el.focus();
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      self._drag = kind;
      self._pointer(e, kind);
    });
    this._on(el, 'pointermove', function (e) { if (self._drag === kind) { self._pointer(e, kind); } });
    var end = function () {
      if (self._drag === kind) { self._drag = null; self._commit(kind); }
    };
    this._on(el, 'pointerup', end);
    this._on(el, 'pointercancel', end);
  };

  P._pointer = function (e, kind) {
    var el = kind === 'area' ? this.area : (kind === 'hue' ? this.hue : this.alphaEl);
    var r = el.getBoundingClientRect();
    var x = clamp((e.clientX - r.left) / r.width, 0, 1), y = clamp((e.clientY - r.top) / r.height, 0, 1);
    if (kind === 'area') { this._setArea(x, y, true); }
    else if (kind === 'hue') { this._setHue(x * 360, true); }
    else { this._setAlpha(x, true); }
  };

  /* ---------- area / strip geometry ---------- */

  P._oklch = function () { return this.opts.space === 'oklch'; };

  P._areaXY = function () {
    if (this._oklch()) { return { x: clamp(this._lch.c / hueChromaRange(this._lch.h), 0, 1), y: 1 - this._lch.l }; }
    return { x: this._hsv.s, y: 1 - this._hsv.v };
  };

  P._areaColor = function (x, y, hue) {
    var a = this._rgba.a, c;
    if (this._oklch()) {
      var hh = hue == null ? this._lch.h : hue, l = 1 - y;
      c = oklchToRgb(l, x * hueChromaRange(hh), hh);
    } else {
      c = hsvToRgb(hue == null ? this._hsv.h : hue, x, 1 - y);
    }
    c.a = a;
    return normRgba(c);
  };

  P._hueColor = function (deg) {
    var c = this._oklch() ? oklchToRgb(this._lch.l, this._lch.c, deg) : hsvToRgb(deg, this._hsv.s, this._hsv.v);
    c.a = this._rgba.a;
    return normRgba(c);
  };

  P._alphaColor = function (a) {
    return { r: this._rgba.r, g: this._rgba.g, b: this._rgba.b, a: round(a, 3) };
  };

  var GRID = 44;

  P._maskKey = function () {
    return (this._oklch() ? 'o' + round(this._lch.h, 1) : 'h' + round(this._hsv.h, 1)) + ':' + this._rgba.a;
  };

  P._ensureMask = function () {
    if (!this._rules.hasSpatial) { this._mask = null; return null; }
    var k = this._maskKey();
    if (this._mask && this._mask.key === k) { return this._mask; }
    var vals = new Array(GRID * GRID), any1 = false, any2 = false;
    for (var j = 0; j < GRID; j++) {
      for (var i = 0; i < GRID; i++) {
        var v = this._level(this._areaColor((i + 0.5) / GRID, (j + 0.5) / GRID), true);
        vals[j * GRID + i] = v;
        if (v === 1) { any1 = true; } else if (v === 2) { any2 = true; }
      }
    }
    this._mask = { key: k, vals: vals, warn: any1, block: any2 };
    return this._mask;
  };

  /** Nearest allowed point to an invalid target, refined to the boundary. */
  P._clampArea = function (x, y) {
    var m = this._ensureMask();
    if (!m) { return { x: x, y: y }; }
    var best = null, bestD = Infinity;
    for (var j = 0; j < GRID; j++) {
      for (var i = 0; i < GRID; i++) {
        if (m.vals[j * GRID + i] === 2) { continue; }
        var cx = (i + 0.5) / GRID, cy = (j + 0.5) / GRID, d = (cx - x) * (cx - x) + (cy - y) * (cy - y);
        if (d < bestD) { bestD = d; best = { x: cx, y: cy }; }
      }
    }
    if (!best) { return null; }
    if (this._level(this._areaColor(best.x, best.y), true) === 2) { return null; }
    var lo = 0, hi = 1; // t=0 target (invalid), t=1 best (valid)
    for (var n = 0; n < 12; n++) {
      var t = (lo + hi) / 2;
      if (this._level(this._areaColor(x + (best.x - x) * t, y + (best.y - y) * t), true) === 2) { lo = t; } else { hi = t; }
    }
    return { x: x + (best.x - x) * hi, y: y + (best.y - y) * hi };
  };

  /** 1D clamp: fn(t) -> colour, t in [min,max]. */
  P._clamp1D = function (fn, t, min, max) {
    var N = 120, best = null, bestD = Infinity;
    for (var i = 0; i <= N; i++) {
      var s = min + (max - min) * i / N;
      if (this._level(fn(s), true) < 2) { var d = Math.abs(s - t); if (d < bestD) { bestD = d; best = s; } }
    }
    if (best === null) { return null; }
    var lo = t, hi = best;
    for (var n = 0; n < 14; n++) {
      var mid = (lo + hi) / 2;
      if (this._level(fn(mid), true) === 2) { lo = mid; } else { hi = mid; }
    }
    return hi;
  };

  P._setArea = function (x, y, user) {
    if (user && this._rules.hasSpatial && this._level(this._areaColor(x, y), true) === 2) {
      var p = this._clampArea(x, y);
      if (!p) { return; }
      x = p.x; y = p.y;
    }
    if (this._oklch()) {
      var l = clamp(1 - y, 0, 1), c = x * hueChromaRange(this._lch.h);
      this._lch.l = l;
      this._lch.c = Math.min(c, maxChroma(l, this._lch.h));
      this._setFrom('lch');
    } else {
      this._hsv.s = clamp(x, 0, 1);
      this._hsv.v = clamp(1 - y, 0, 1);
      this._setFrom('hsv');
    }
    this._emitInput();
  };

  P._setHue = function (deg, user) {
    deg = clamp(deg, 0, 360);
    var self = this;
    if (user && this._rules.hasSpatial && this._level(this._hueColor(deg), true) === 2) {
      var t = this._clamp1D(function (d) { return self._hueColor(d); }, deg, 0, 360);
      if (t === null) { return; }
      deg = t;
    }
    if (this._oklch()) {
      this._lch.h = deg;
      this._setFrom('lch');
    } else {
      this._hsv.h = deg;
      this._setFrom('hsv');
    }
    this._emitInput();
  };

  P._setAlpha = function (a, user, skipEl) {
    a = clamp(a, 0, 1);
    var self = this;
    if (user && this._rules.hasSpatial && this._level(this._alphaColor(a), true) === 2) {
      var t = this._clamp1D(function (v) { return self._alphaColor(v); }, a, 0, 1);
      if (t === null) { return; }
      a = t;
    }
    this._rgba = normRgba(this._alphaColor(a));
    this._emitInput(skipEl);
  };

  /* ---------- keyboard ---------- */

  P._areaKey = function (e) {
    var step = e.shiftKey ? 0.1 : 0.01, p = this._areaXY(), x = p.x, y = p.y, handled = true;
    switch (e.key) {
      case 'ArrowLeft': case 'Left': x -= step; break;
      case 'ArrowRight': case 'Right': x += step; break;
      case 'ArrowUp': case 'Up': y -= step; break;
      case 'ArrowDown': case 'Down': y += step; break;
      case 'PageUp': y -= 0.1; break;
      case 'PageDown': y += 0.1; break;
      case 'Home': x = 0; break;
      case 'End': x = 1; break;
      default: handled = false;
    }
    if (!handled) { return; }
    e.preventDefault();
    this._setArea(clamp(x, 0, 1), clamp(y, 0, 1), true);
    this._scheduleCommit('area');
  };

  P._stripKey = function (e, kind) {
    var isHue = kind === 'hue', max = isHue ? 360 : 1;
    var cur = isHue ? (this._oklch() ? this._lch.h : this._hsv.h) : this._rgba.a;
    var step = isHue ? (e.shiftKey ? 15 : 1) : (e.shiftKey ? 0.1 : 0.01), v = cur, handled = true;
    switch (e.key) {
      case 'ArrowLeft': case 'Left': case 'ArrowDown': case 'Down': v -= step; break;
      case 'ArrowRight': case 'Right': case 'ArrowUp': case 'Up': v += step; break;
      case 'PageDown': v -= isHue ? 30 : 0.1; break;
      case 'PageUp': v += isHue ? 30 : 0.1; break;
      case 'Home': v = 0; break;
      case 'End': v = max; break;
      default: handled = false;
    }
    if (!handled) { return; }
    e.preventDefault();
    if (isHue) { this._setHue(clamp(v, 0, 360), true); } else { this._setAlpha(clamp(v, 0, 1), true); }
    this._scheduleCommit(kind);
  };

  P._optionFrom = function (t) {
    while (t && t !== this.swatchWrap) {
      if (t.getAttribute && t.getAttribute('role') === 'option') { return t; }
      t = t.parentNode;
    }
    return null;
  };

  P._focusOption = function (o) {
    var list = o.parentNode;
    while (list && list.getAttribute('role') !== 'listbox') { list = list.parentNode; }
    var all = list.querySelectorAll('[role="option"]');
    for (var i = 0; i < all.length; i++) { all[i].setAttribute('tabindex', all[i] === o ? '0' : '-1'); }
    o.focus();
  };

  P._listKey = function (e) {
    var o = this._optionFrom(e.target);
    if (!o) { return; }
    var list = o.parentNode;
    while (list && list.getAttribute('role') !== 'listbox') { list = list.parentNode; }
    var all = list.querySelectorAll('[role="option"]'), idx = -1, i, next = null;
    for (i = 0; i < all.length; i++) { if (all[i] === o) { idx = i; break; } }
    switch (e.key) {
      case 'ArrowRight': case 'Right': next = all[Math.min(all.length - 1, idx + 1)]; break;
      case 'ArrowLeft': case 'Left': next = all[Math.max(0, idx - 1)]; break;
      case 'ArrowDown': case 'Down': next = verticalNeighbor(all, o, 1); break;
      case 'ArrowUp': case 'Up': next = verticalNeighbor(all, o, -1); break;
      case 'Home': next = all[0]; break;
      case 'End': next = all[all.length - 1]; break;
      case 'Enter': case ' ': case 'Spacebar':
        e.preventDefault();
        this._pickOption(o);
        return;
      default: return;
    }
    e.preventDefault();
    if (next) { this._focusOption(next); }
  };

  /* ---------- actions ---------- */

  P._blockReason = function (chk) {
    var out = [];
    for (var i = 0; i < chk.failures.length; i++) { if (chk.failures[i].enforced) { out.push(chk.failures[i].message); } }
    return out.join('; ');
  };

  P._pickOption = function (o) {
    var c = o._kcpColor;
    if (o._kcpLevel === 2) {
      this._announce(tpl(this.S.notAllowed, { reason: this._blockReason(this._fullCheck(c)) }));
      return;
    }
    this._picked = o;
    this._setFrom('rgb', extend({}, c, { a: this.opts.alpha ? c.a : 1 }));
    this._emitInput();
    this._commit('swatch');
  };

  P._stepColor = function (kind) {
    var l = this._lch.l, c = this._lch.c, hh = this._lch.h, r, n = 0;
    if (kind === 'lighter' || kind === 'darker') {
      // One step is 5% lightness. Next to black that is less than one 8-bit level (Lighter did nothing
      // on #000000), so keep stepping until the colour really changes or the end is reached.
      do {
        l = kind === 'lighter' ? Math.min(1, l + 0.05) : Math.max(0, l - 0.05);
        r = normRgba(oklchToRgb(l, c, hh));
        n++;
      } while (n < 6 && l > 0 && l < 1 && r.r === this._rgba.r && r.g === this._rgba.g && r.b === this._rgba.b);
    } else {
      if (kind === 'muted') { c = c < 0.006 ? 0 : c * 0.72; } else { c = Math.min(maxChroma(l, hh), c + 0.03); }
      r = normRgba(oklchToRgb(l, c, hh));
    }
    r.a = this._rgba.a;
    return { rgba: r, lch: { l: l, c: Math.min(c, maxChroma(l, hh)), h: hh } };
  };

  P._doStep = function (kind) {
    var b = this.stepBtns[kind];
    if (b.getAttribute('aria-disabled') === 'true') { this._announce(b._kcpReason); return; }
    var s = this._stepColor(kind);
    this._lch = s.lch;
    this._setFrom('lch');
    this._emitInput();
    this._commit('step');
  };

  P._doGenerate = function () {
    var hex = rgbaToHex(this._rgba), label = tpl(this.S.generated, { color: hex });
    this._generated = { label: label, colors: generateScale(this._rgba, this.opts.generateSteps, label) };
    this._buildGenerated();
    this._render();
    if (this.isOpen) { this._position(); }
    this._announce(tpl(this.S.generatedAnnounce, { n: this._generated.colors.length, color: hex }));
  };

  P._doEyedropper = function () {
    var self = this;
    try {
      new win.EyeDropper().open().then(function (r) {
        var c = parseColor(r.sRGBHex);
        if (!c) { return; }
        c.a = self._rgba.a;
        var chk = self._fullCheck(c);
        if (!chk.ok) {
          self._showMsg(tpl(self.S.eyedropperBlocked, { color: rgbaToHex(c), reason: self._blockReason(chk) }), c);
          return;
        }
        self._setFrom('rgb', c);
        self._emitInput();
        self._commit('eyedropper');
      }, function () { /* cancelled */ });
    } catch (e) { /* unsupported */ }
  };

  P._useNearest = function (from) {
    var n = this.nearestAllowed(from || this._rgba, !from);
    if (!n) { this._announce(this.S.noNearest); return; }
    this._clearMsg();
    this._setFrom('rgb', n);
    this._emitInput();
    this._commit('nearest');
    this.text.focus();
  };

  /**
   * Nearest colour that passes the rules. all=true: every rule (warnings too);
   * otherwise only enforced rules must pass.
   */
  P.nearestAllowed = function (color, all) {
    var c = parseColor(color, this._names);
    if (c && !this.opts.alpha) { c.a = 1; }
    if (!c || !this._rules.any) { return c; }
    if (all === undefined) { all = true; }
    var self = this, target = rgbToOklab(c), best = null, bestD = Infinity, need = all ? 0 : 1;
    var usePalette = this._rules.paletteOnly && (all || this._rules.paletteOnly.enforce);
    function consider(x, alphaPenalty) {
      x = normRgba(x);
      if (self._level(x, false) > need) { return; }
      var d = labDist(target, rgbToOklab(x)) + Math.abs(x.a - c.a) * 0.3 + (alphaPenalty || 0);
      if (d < bestD) { bestD = d; best = x; }
    }
    if (usePalette) {
      for (var gi = 0; gi < this._groups.length; gi++) {
        for (var ci = 0; ci < this._groups[gi].colors.length; ci++) { consider(this._groups[gi].colors[ci].rgba); }
      }
      return best;
    }
    var lch = rgbToOklch(c), hsl = rgbToHsl(c), alphas = c.a < 1 ? [c.a, 1] : [1];
    var factors = [1, 0.85, 0.7, 0.5, 0.3, 0.15, 0], L, i, j, k, ai;
    var hs = [hsl.h], ss = [hsl.s];
    var R = this._rules;
    if (R.hue) { hs.push(R.hue.min, R.hue.max, R.hue.min <= R.hue.max ? (R.hue.min + R.hue.max) / 2 : mod((R.hue.min + R.hue.max + 360) / 2, 360)); }
    if (R.saturation) { ss.push(R.saturation.min, R.saturation.max, clamp(hsl.s, R.saturation.min, R.saturation.max)); }
    if (R.hue && hsl.s < 0.05) { ss.push(0.5); }
    for (ai = 0; ai < alphas.length; ai++) {
      for (i = 0; i < factors.length; i++) {
        for (L = 0; L <= 1.0001; L += 0.01) {
          var r1 = oklchToRgb(L, lch.c * factors[i], lch.h); r1.a = alphas[ai]; consider(r1);
        }
      }
      for (j = 0; j < hs.length; j++) {
        for (k = 0; k < ss.length; k++) {
          for (L = 0; L <= 1.0001; L += 0.01) {
            var r2 = hslToRgb(hs[j], ss[k], L); r2.a = alphas[ai]; consider(r2);
          }
        }
      }
    }
    if (best) {
      // refine along the straight line between the target and the found colour
      var lo = 0, hi = 1, a0 = c, b0 = best;
      for (var n = 0; n < 14; n++) {
        var t = (lo + hi) / 2;
        var m = normRgba({ r: a0.r + (b0.r - a0.r) * t, g: a0.g + (b0.g - a0.g) * t, b: a0.b + (b0.b - a0.b) * t, a: a0.a + (b0.a - a0.a) * t });
        if (this._level(m, false) > need) { lo = t; } else { hi = t; }
      }
      var fin = normRgba({ r: a0.r + (b0.r - a0.r) * hi, g: a0.g + (b0.g - a0.g) * hi, b: a0.b + (b0.b - a0.b) * hi, a: a0.a + (b0.a - a0.a) * hi });
      if (this._level(fin, false) <= need) { best = fin; }
    }
    return best;
  };

  /* ---------- text input & suggestions ---------- */

  P._textKey = function (e) {
    var open = !this.sugg.hidden, items = this.sugg.children, idx = this._suggIdx == null ? -1 : this._suggIdx;
    if (open && (e.key === 'ArrowDown' || e.key === 'Down')) { e.preventDefault(); this._setSugg(Math.min(items.length - 1, idx + 1)); return; }
    if (open && (e.key === 'ArrowUp' || e.key === 'Up')) { e.preventDefault(); this._setSugg(Math.max(0, idx - 1)); return; }
    if (!open && (e.key === 'ArrowDown' || e.key === 'Down') && this.opts.names) { this._updateSuggestions(); return; }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (open && idx >= 0 && items[idx]) { this._chooseSuggestion(items[idx]); return; }
      this._closeSuggestions();
      this._applyText();
      return;
    }
    if ((e.key === 'Escape' || e.key === 'Esc') && open) {
      e.preventDefault();
      e.stopPropagation();
      this._closeSuggestions();
    }
  };

  P._updateSuggestions = function () {
    if (!this.opts.names) { return; }
    var q = compactName(this.text.value);
    if (!q || !/^[a-z][a-z0-9]*$/.test(q)) { this._closeSuggestions(); return; }
    var starts = [], has = [], i, n, lists = [this._nameList, NAMED_LIST];
    for (var L = 0; L < lists.length; L++) {
      for (i = 0; i < lists[L].length; i++) {
        var it = lists[L][i], cn = compactName(it.name), al = it.alias ? compactName(it.alias) : '';
        if (cn.indexOf(q) === 0 || (al && al.indexOf(q) === 0)) { starts.push(it); }
        else if (cn.indexOf(q) > 0 || (al && al.indexOf(q) > 0)) { has.push(it); }
      }
    }
    var res = starts.concat(has).slice(0, 8);
    this.sugg.textContent = '';
    this._suggIdx = -1;
    this.text.removeAttribute('aria-activedescendant');
    if (!res.length) { this._closeSuggestions(); return; }
    for (n = 0; n < res.length; n++) {
      var sw = h('span', { class: 'kcp-sugg-swatch', 'aria-hidden': 'true' });
      sw.style.backgroundColor = res[n].hex;
      var li = h('li', { role: 'option', id: this.id + '-sg-' + n, 'aria-selected': 'false', class: 'kcp-sugg' }, [
        sw, h('span', { text: res[n].name + (res[n].alias ? ' / ' + res[n].alias : '') }),
        h('span', { class: 'kcp-sugg-hex', text: res[n].hex })
      ]);
      li._kcpName = res[n].name;
      this.sugg.appendChild(li);
    }
    this.sugg.hidden = false;
    this.text.setAttribute('aria-expanded', 'true');
  };

  P._setSugg = function (i) {
    var items = this.sugg.children;
    for (var k = 0; k < items.length; k++) { items[k].setAttribute('aria-selected', k === i ? 'true' : 'false'); }
    this._suggIdx = i;
    if (items[i]) {
      this.text.setAttribute('aria-activedescendant', items[i].id);
      if (items[i].scrollIntoView) { items[i].scrollIntoView({ block: 'nearest' }); }
    }
  };

  P._closeSuggestions = function () {
    if (!this.opts.names) { return; }
    this.sugg.hidden = true;
    this.sugg.textContent = '';
    this._suggIdx = -1;
    this.text.setAttribute('aria-expanded', 'false');
    this.text.removeAttribute('aria-activedescendant');
  };

  P._chooseSuggestion = function (li) {
    this.text.value = li._kcpName;
    this._closeSuggestions();
    this._applyText();
  };

  P._applyText = function () {
    var raw = trim(this.text.value);
    if (!raw && this.opts.allowEmpty) {
      // an emptied value box means "no colour"
      if (this._empty) { this._clearMsg(); this._renderText(true); } else { this._clear(); }
      return;
    }
    if (!raw || raw === this._textShown) { this._clearMsg(); this._renderText(true); return; }
    // already showing the message for this exact value (e.g. blur after Enter): leave it alone
    if (raw === this._rejected) { return; }
    var c = parseColor(raw, this._names);
    if (!c) {
      this._showMsg(tpl(this.S.invalid, { value: raw }));
      this.text.setAttribute('aria-invalid', 'true');
      this._rejected = raw;
      return;
    }
    if (!this.opts.alpha) { c.a = 1; }
    var chk = this._fullCheck(c);
    if (!chk.ok) {
      this._showMsg(tpl(this.S.notAllowed, { reason: this._blockReason(chk) }), c);
      this.text.setAttribute('aria-invalid', 'true');
      this._rejected = raw;
      return;
    }
    this._clearMsg();
    this._setFrom('rgb', c);
    this._emitInput();
    this._commit('text');
    this._renderText(true);
  };

  P._showMsg = function (text, from) {
    this.msg.textContent = '';
    this.msg.appendChild(h('span', { text: text }));
    if (from && this._rules.any) {
      var n = this.nearestAllowed(from, false);
      if (n) {
        var b = h('button', { type: 'button', class: 'kcp-link', 'data-nearest': '', text: tpl(this.S.useNearest, { color: formatColor(n, 'hex', this.opts.alpha) }) });
        b._kcpFrom = n;
        this.msg.appendChild(b);
      }
    }
    this.msg.classList.add('kcp-msg--show');
    this._announce(text);
  };

  P._clearMsg = function () {
    this.msg.textContent = '';
    this.msg.classList.remove('kcp-msg--show');
    this.text.removeAttribute('aria-invalid');
    this._rejected = null;
  };

  /* ---------- sliders ---------- */

  P._chanInput = function (t, isCommit) {
    var ch = null;
    for (var i = 0; i < this._chans.length; i++) {
      if (this._chans[i].range === t || this._chans[i].number === t) { ch = this._chans[i]; break; }
    }
    if (!ch) { return; }
    var v = parseFloat(t.value), k = ch.def.k, applied;
    if (isNaN(v)) { if (isCommit) { this._renderChannels(null, true); } return; }
    v = clamp(v, ch.def.min, ch.def.max);
    if (k === 'a') {
      // opacity is independent of the colour model: never rebuild r/g/b from rounded channel values
      this._setAlpha(v / 100, true, t);
      applied = this._rgba.a * 100;
    } else {
      // exact values for the channels this control doesn't own, so they stay exactly where they were
      var model = this._model, vals = this._chanValues(model, true), self = this;
      vals[k] = v;
      var col = this._colorFromChans(model, vals);
      if (this._rules.hasSpatial && this._level(col, true) === 2) {
        var fixed = this._clamp1D(function (x) { var vv = extend({}, vals); vv[k] = x; return self._colorFromChans(model, vv); }, v, ch.def.min, ch.def.max);
        if (fixed === null) { this._renderChannels(null, isCommit); return; }
        vals[k] = fixed;
        col = this._colorFromChans(model, vals);
      }
      applied = vals[k];
      if (model === 'oklch') {
        this._lch = { l: vals.l / 100, c: Math.min(vals.c, maxChroma(vals.l / 100, vals.h)), h: vals.h };
        if (k === 'c') { applied = this._lch.c; }
        this._setFrom('lch');
      } else if (model === 'hsl' && k === 'h') {
        this._setFrom('rgb', col);
        this._hsv.h = vals.h;
      } else {
        this._setFrom('rgb', col);
      }
      this._emitInput(t);
    }
    if (isCommit) {
      // Show what was really applied: a typed 999 becomes 255, and an enforced rule or the gamut may
      // have stopped short. Only this control is corrected, and only when it is off, so a slider is
      // never pulled back to a value re-derived from rounded r/g/b (arrow keys would stick).
      applied = ch.def.step < 1 ? round(applied, ch.def.step < 0.01 ? 3 : 1) : Math.round(applied);
      if (parseFloat(t.value) !== applied) { t.value = applied; }
      this._commit('slider');
    }
  };

  /* ---------- input/output ---------- */

  P._emitInput = function (skipEl) {
    this._empty = false;   // every path here has just chosen a colour
    this._writeInput('input');
    if (this.opts.onInput) { this.opts.onInput.call(this, this._info(), this); }
    this._render(skipEl);
    this._queueDraw();
  };

  P._writeInput = function (eventType) {
    if (!this.isInput) { return; }
    var v = this._outValue();
    // whatever was typed there before, the input now holds the picker's own value
    this.el.removeAttribute('aria-invalid');
    if (this.el.value !== v) {
      this._writing = true;
      this.el.value = v;
      if (eventType) { fire(this.el, eventType); }
      this._writing = false;
    }
  };

  P._scheduleCommit = function (src) {
    var self = this;
    clearTimeout(this._commitTimer);
    this._commitTimer = setTimeout(function () { self._commit(src); }, 350);
  };

  P._commit = function (source, fromHost) {
    clearTimeout(this._commitTimer);
    var k = this._key();
    if (k === this._committedKey) { return; }
    var prevPass = this._lastPass;
    this._markCommitted();
    if (!this._empty) { this._pushRecent(k); }
    if (fromHost) {
      this._writing = true;
      this.el.value = this._outValue();
      this._writing = false;
    } else if (this.isInput) {
      this._writing = true;
      fire(this.el, 'change');
      this._writing = false;
    }
    var info = this._info();
    if (this.opts.onChange) { this.opts.onChange.call(this, info, this); }
    // Announcements: discrete picks always; continuous controls only when the warning state changes
    var discrete = { swatch: 1, text: 1, step: 1, eyedropper: 1, nearest: 1, input: 1 };
    var label = info.exactName ? info.name + ', ' + info.hex : info.value;
    if (info.empty) {
      this._announce(this.S.cleared);
    } else if (discrete[source] || prevPass !== info.passes) {
      this._announce(info.warnings.length ? tpl(this.S.selectedWarn, { color: label, warnings: tpl(this.S.warning, { reason: info.warnings.join('; ') }) }) : tpl(this.S.selected, { color: label }));
    }
    this._lastPass = info.passes;
  };

  P._announce = function (msg) {
    var live = this.live, inner = this.liveIn;
    live.textContent = '';
    if (inner) { inner.textContent = ''; }
    clearTimeout(this._annTimer);
    // both regions get the text: the page one is inert while the popover is open, the popover one is hidden while it is closed
    this._annTimer = setTimeout(function () { live.textContent = msg; if (inner) { inner.textContent = msg; } }, 60);
  };

  /* ---------- recent ---------- */

  P._loadRecent = function () {
    var list = null, o = this.opts;
    if (typeof o.getRecent === 'function') {
      try { list = o.getRecent(); } catch (e) { list = null; }
    } else {
      try { list = JSON.parse(win.localStorage.getItem(o.storageKey) || 'null'); } catch (e1) { list = null; }
      if (!list) { try { list = JSON.parse(win.sessionStorage.getItem(o.storageKey) || 'null'); } catch (e2) { list = null; } }
    }
    this._recent = isArray(list) ? list.slice(0, o.recentLimit) : [];
  };

  P._pushRecent = function (k) {
    var o = this.opts;
    if (!o.recent) { return; }
    var list = [k];
    for (var i = 0; i < this._recent.length && list.length < o.recentLimit; i++) {
      if (this._recent[i] !== k) { list.push(this._recent[i]); }
    }
    this._recent = list;
    if (typeof o.getRecent !== 'function') {
      var s = JSON.stringify(list), saved = false;
      try { win.localStorage.setItem(o.storageKey, s); saved = true; } catch (e) { /* storage unavailable */ }
      try { win.sessionStorage.setItem(o.storageKey, s); } catch (e2) { if (!saved) { /* nothing persisted */ } }
    }
    if (typeof o.onRecentChange === 'function') { o.onRecentChange.call(this, list.slice(), this); }
    var focusedRecent = this.recentList && this.recentList.contains(doc.activeElement);
    this._buildRecent();
    this._renderSelected();
    if (focusedRecent && this.recentList) {
      var sel = this.recentList.querySelector('[aria-selected="true"]');
      if (sel) { this._focusOption(sel); }
    }
  };

  /* ---------- rendering ---------- */

  P._render = function (skipEl) {
    var c = this._rgba, S = this.S, info = this._info();

    // previews
    this._paint(this.previewNew);
    if (this.triggerSwatch) {
      this._paint(this.triggerSwatch);
      this.trigger.setAttribute('aria-label', info.empty ? tpl(S.triggerEmpty, { label: this._label }) :
        tpl(S.trigger, { label: this._label, color: (info.exactName ? info.name + ' ' : '') + info.value }));
    }
    if (this.clearBtn) {
      if (info.empty) { this.clearBtn.setAttribute('aria-disabled', 'true'); } else { this.clearBtn.removeAttribute('aria-disabled'); }
    }
    this._renderName(info);
    this._renderText(false);

    // area aria
    var p = this._areaXY(), ok = this._oklch();
    this.area.setAttribute('aria-valuenow', String(Math.round(p.x * 100)));
    this.area.setAttribute('aria-valuetext', tpl(S.areaValue, {
      xname: ok ? S.chroma : S.saturation, x: ok ? round(this._lch.c, 3) : Math.round(p.x * 100) + '%',
      yname: ok ? S.lightness : S.brightness, y: Math.round((1 - p.y) * 100) + '%'
    }));
    this.areaThumb.style.left = (p.x * 100) + '%';
    this.areaThumb.style.top = (p.y * 100) + '%';
    this.areaThumb.style.backgroundColor = formatColor(c, 'hex', false);
    var hue = ok ? this._lch.h : this._hsv.h;
    this.hue.setAttribute('aria-valuenow', String(Math.round(hue)));
    this.hue.setAttribute('aria-valuetext', tpl(S.hueValue, { n: Math.round(hue) }));
    this.hueThumb.style.left = (hue / 360 * 100) + '%';
    if (this.alphaEl) {
      this.alphaEl.setAttribute('aria-valuenow', String(Math.round(c.a * 100)));
      this.alphaEl.setAttribute('aria-valuetext', Math.round(c.a * 100) + '%');
      this.alphaThumb.style.left = (c.a * 100) + '%';
    }

    this._renderSelected();
    this._renderSteps();
    this._renderChannels(skipEl);
    this._renderStatus(info);
    if (this.isOpen && !this._drag) { this._position(); }
  };

  P._renderName = function (info) {
    var el = this.nameEl, S = this.S;
    el.textContent = '';
    if (info.empty) { el.hidden = false; el.textContent = S.empty; el.removeAttribute('title'); return; }
    el.hidden = !this.opts.names || !info.name;
    if (el.hidden) { el.removeAttribute('title'); return; }
    var full = tpl(info.exactName ? S.exactName : S.closeTo, { name: info.name });
    // visible: "≈ royalblue" (or just the name when exact); screen readers get the full sentence
    el.appendChild(h('span', { 'aria-hidden': 'true', text: (info.exactName ? '' : S.closeToSymbol + ' ') + info.name }));
    el.appendChild(h('span', { class: 'kcp-sr', text: full }));
    el.title = full;
  };

  P._renderText = function (force) {
    var v = this._empty ? '' : formatColor(this._rgba, this.opts.format, this.opts.alpha);
    if (force || doc.activeElement !== this.text) {
      this.text.value = v;
      this._textShown = v;
    }
  };

  P._renderSelected = function () {
    var k = this._key(), lists = [this.palList, this.recentList, this.genList];
    for (var i = 0; i < lists.length; i++) {
      var list = lists[i];
      if (!list) { continue; }
      var prev = list.querySelectorAll('[aria-selected="true"]');
      for (var j = 0; j < prev.length; j++) { prev[j].setAttribute('aria-selected', 'false'); }
      // templates can repeat a colour (Tailwind's Zinc 50 and Neutral 50): mark the one that was picked
      var pk = this._picked;
      var sel = pk && pk.getAttribute('data-key') === k && list.contains(pk) ? pk : list.querySelector('[data-key="' + k + '"]');
      if (sel) {
        sel.setAttribute('aria-selected', 'true');
        if (!list.contains(doc.activeElement)) {
          var all = list.querySelectorAll('[role="option"]');
          for (var n = 0; n < all.length; n++) { all[n].setAttribute('tabindex', all[n] === sel ? '0' : '-1'); }
        }
      }
    }
  };

  P._renderSteps = function () {
    for (var kind in this.stepBtns) {
      if (!Object.prototype.hasOwnProperty.call(this.stepBtns, kind)) { continue; }
      var b = this.stepBtns[kind], s = this._stepColor(kind), reason = null;
      if (keyOf(s.rgba) === keyOf(this._rgba)) { reason = tpl(this.S.atLimit, { action: this.S[kind] }); }
      else if (this._rules.any && this._level(s.rgba, true) === 2) {
        reason = tpl(this.S.blockedAction, { action: this.S[kind], reason: this._blockReason(this._fullCheck(s.rgba)) });
      }
      if (reason) { b.setAttribute('aria-disabled', 'true'); b._kcpReason = reason; }
      else { b.removeAttribute('aria-disabled'); b._kcpReason = null; }
    }
  };

  P._renderChannels = function (skipEl, force) {
    if (!this._chans) { return; }
    var model = this._model, vals = this._chanValues(model);
    for (var i = 0; i < this._chans.length; i++) {
      var ch = this._chans[i], v = vals[ch.def.k];
      v = ch.def.step < 1 ? round(v, ch.def.step < 0.01 ? 3 : 1) : Math.round(v);
      if (ch.range !== skipEl) { ch.range.value = v; }
      // a number field being typed in is left alone, except when its value has just been committed (force)
      if (ch.number !== skipEl && (force || doc.activeElement !== ch.number)) { ch.number.value = v; }
      // track gradient
      var stops = [], n = ch.def.k === 'h' ? 7 : 3;
      for (var s = 0; s < n; s++) {
        var vv = extend({}, vals);
        vv[ch.def.k] = ch.def.min + (ch.def.max - ch.def.min) * s / (n - 1);
        if (ch.def.k !== 'a') { vv.a = 100; }
        stops.push(formatColor(this._colorFromChans(model, vv), 'rgb', true));
      }
      ch.range.style.setProperty('--kcp-track', 'linear-gradient(to right, ' + stops.join(', ') + ')');
    }
  };

  P._renderStatus = function (info) {
    var S = this.S, st = this.status;
    st.textContent = '';
    if (!this._rules.any || info.empty) { st.hidden = true; return; }
    st.hidden = false;
    var i;
    if (info.contrast.length) {
      var ul = h('ul', { class: 'kcp-contrast', 'aria-label': S.contrastTitle });
      for (i = 0; i < info.contrast.length; i++) {
        var cr = info.contrast[i];
        // Sample of the user's own colour on the target background (incidental, decorative text via CSS)
        var chip = h('span', { class: 'kcp-chip', 'aria-hidden': 'true', 'data-sample': 'Aa' });
        chip.style.backgroundColor = cr.against;
        chip.style.color = formatColor(this._rgba, 'rgb', true);
        var verdict = cr.pass == null ? '' : (cr.pass ? S.pass : S.fail);
        var li = h('li', { class: 'kcp-cr' + (cr.pass === false ? (cr.enforced ? ' kcp-cr--block' : ' kcp-cr--warn') : '') }, [
          chip,
          h('span', { class: 'kcp-cr-text' }, [
            h('span', { text: tpl(S.contrastAgainst, { against: cr.name || cr.against }) + ': ' }),
            h('strong', { text: cr.ratio + ':1' }),
            cr.required ? h('span', { class: 'kcp-cr-need', text: ' · ' + tpl(S.contrastNeeds, { level: cr.level, required: cr.required }) }) : null
          ]),
          verdict ? h('span', { class: 'kcp-badge ' + (cr.pass ? 'kcp-badge--pass' : 'kcp-badge--fail'), text: (cr.pass ? '✓ ' : '✗ ') + verdict }) : null
        ]);
        ul.appendChild(li);
      }
      st.appendChild(ul);
    }
    var chk = this._fullCheck(this._rgba), others = [];
    for (i = 0; i < chk.failures.length; i++) { if (chk.failures[i].type !== 'contrast') { others.push(chk.failures[i]); } }
    if (others.length) {
      var wl = h('ul', { class: 'kcp-warnings' });
      for (i = 0; i < others.length; i++) {
        wl.appendChild(h('li', { class: others[i].enforced ? 'kcp-w--block' : 'kcp-w--warn', text: tpl(others[i].enforced ? S.notAllowed : S.warning, { reason: others[i].message }) }));
      }
      st.appendChild(wl);
    }
    if (!chk.pass && !this._drag) {
      var n = this.nearestAllowed(this._rgba, true);
      if (n) {
        st.appendChild(h('button', { type: 'button', class: 'kcp-link kcp-nearest', 'data-nearest': '', text: tpl(S.useNearest, { color: formatColor(n, 'hex', this.opts.alpha) }) }));
      } else {
        st.appendChild(h('p', { class: 'kcp-none', text: S.noNearest }));
      }
    }
  };

  /* ---------- canvas drawing ---------- */

  P._queueDraw = function () {
    if (!this.inline && !this.isOpen) { return; }
    if (this._rafPending) { return; }
    var self = this;
    this._rafPending = true;
    var raf = (win && win.requestAnimationFrame) || function (f) { return setTimeout(f, 16); };
    raf(function () { self._rafPending = false; self._draw(); });
  };

  function sizeCanvas(cv, el, dpr) {
    var w = Math.max(1, Math.round(el.clientWidth * dpr)), hh = Math.max(1, Math.round(el.clientHeight * dpr));
    if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; }
    return { w: w, h: hh };
  }

  P._drawMask = function (ctx, W, H, vals, gw, gh) {
    var dpr = this._dpr;
    var kinds = [2, 1];
    for (var ki = 0; ki < kinds.length; ki++) {
      var kind = kinds[ki], any = false, i;
      for (i = 0; i < vals.length; i++) { if (vals[i] === kind) { any = true; break; } }
      if (!any) { continue; }
      var small = this._maskSmall || (this._maskSmall = doc.createElement('canvas'));
      small.width = gw; small.height = gh;
      var sx = small.getContext('2d'), img = sx.createImageData(gw, gh);
      for (i = 0; i < vals.length; i++) { img.data[i * 4 + 3] = vals[i] === kind ? 255 : 0; }
      sx.putImageData(img, 0, 0);
      var tmp = this._maskTmp || (this._maskTmp = doc.createElement('canvas'));
      tmp.width = W; tmp.height = H;
      var tx = tmp.getContext('2d');
      tx.fillStyle = hatchPattern(tx, kind === 2 ? 'block' : 'warn', dpr);
      tx.fillRect(0, 0, W, H);
      tx.globalCompositeOperation = 'destination-in';
      tx.imageSmoothingEnabled = true;
      tx.drawImage(small, 0, 0, W, H);
      tx.globalCompositeOperation = 'source-over';
      ctx.drawImage(tmp, 0, 0);
    }
  };

  P._draw = function () {
    if (this.areaWrap.hidden) { return; }
    var dpr = this._dpr = (win && win.devicePixelRatio) || 1, i;

    /* area */
    var A = sizeCanvas(this.areaCanvas, this.area, dpr), ctx = this.areaCanvas.getContext('2d');
    ctx.clearRect(0, 0, A.w, A.h);
    if (this._oklch()) {
      // render at CSS-pixel resolution (enough for smooth edges, cheap enough to redraw while dragging)
      var w = Math.max(1, Math.round(A.w / dpr)), hh = Math.max(1, Math.round(A.h / dpr));
      var off = this._offA || (this._offA = doc.createElement('canvas'));
      off.width = w; off.height = hh;
      var ox = off.getContext('2d'), img = ox.createImageData(w, hh), d = img.data, H = this._lch.h, cr = hueChromaRange(H);
      for (var y = 0; y < hh; y++) {
        var L = 1 - y / (hh - 1 || 1);
        for (var x = 0; x < w; x++) {
          var lin = oklchToLin(L, (x / (w - 1 || 1)) * cr, H), p = (y * w + x) * 4;
          if (inGamut(lin)) {
            d[p] = clamp(fromLin(lin[0]), 0, 255); d[p + 1] = clamp(fromLin(lin[1]), 0, 255); d[p + 2] = clamp(fromLin(lin[2]), 0, 255); d[p + 3] = 255;
          }
        }
      }
      ox.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(off, 0, 0, A.w, A.h);
    } else {
      var pure = hsvToRgb(this._hsv.h, 1, 1);
      ctx.fillStyle = formatColor(normRgba(pure), 'hex');
      ctx.fillRect(0, 0, A.w, A.h);
      var g1 = ctx.createLinearGradient(0, 0, A.w, 0);
      g1.addColorStop(0, '#fff'); g1.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g1; ctx.fillRect(0, 0, A.w, A.h);
      var g2 = ctx.createLinearGradient(0, 0, 0, A.h);
      g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, '#000');
      ctx.fillStyle = g2; ctx.fillRect(0, 0, A.w, A.h);
    }
    var m = this._ensureMask();
    if (m && (m.warn || m.block)) { this._drawMask(ctx, A.w, A.h, m.vals, GRID, GRID); }

    /* hue strip */
    var Hs = sizeCanvas(this.hueCanvas, this.hue, dpr), hx = this.hueCanvas.getContext('2d'), N = 90, hv = [];
    hx.clearRect(0, 0, Hs.w, Hs.h);
    if (this._oklch()) {
      for (i = 0; i < Hs.w; i++) {
        var hc = oklchToRgb(Math.max(0.35, this._lch.l), Math.max(0.08, this._lch.c), i / Hs.w * 360);
        hx.fillStyle = formatColor(normRgba(hc), 'hex');
        hx.fillRect(i, 0, 1, Hs.h);
      }
    } else {
      var gh = hx.createLinearGradient(0, 0, Hs.w, 0);
      for (i = 0; i <= 6; i++) { gh.addColorStop(i / 6, formatColor(normRgba(hsvToRgb(i * 60, 1, 1)), 'hex')); }
      hx.fillStyle = gh; hx.fillRect(0, 0, Hs.w, Hs.h);
    }
    if (this._rules.hasSpatial) {
      for (i = 0; i < N; i++) { hv.push(this._level(this._hueColor((i + 0.5) / N * 360), true)); }
      this._drawMask(hx, Hs.w, Hs.h, hv, N, 1);
    }

    /* alpha strip */
    if (this.alphaEl) {
      var As = sizeCanvas(this.alphaCanvas, this.alphaEl, dpr), ax = this.alphaCanvas.getContext('2d'), av = [];
      ax.clearRect(0, 0, As.w, As.h);
      var c = this._rgba, ga = ax.createLinearGradient(0, 0, As.w, 0);
      ga.addColorStop(0, 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',0)');
      ga.addColorStop(1, 'rgb(' + c.r + ',' + c.g + ',' + c.b + ')');
      ax.fillStyle = ga; ax.fillRect(0, 0, As.w, As.h);
      if (this._rules.hasSpatial) {
        for (i = 0; i < 50; i++) { av.push(this._level(this._alphaColor((i + 0.5) / 50), true)); }
        this._drawMask(ax, As.w, As.h, av, 50, 1);
      }
    }
  };

  /* ---------- popover ---------- */

  /**
   * Side (above/below) is chosen once, when the popover opens. Afterwards the top edge stays
   * put and the popover only grows downward, so whatever the user just clicked (e.g. the
   * Palette heading) never jumps away from the pointer. The sticky Done bar covers overflow.
   */
  P._position = function () {
    var panel = this.panel, first = this._side == null;
    var a = this.trigger.getBoundingClientRect(), b = this.isNative ? a : this.el.getBoundingClientRect();
    var rect = { left: Math.min(a.left, b.left), right: Math.max(a.right, b.right), top: Math.min(a.top, b.top), bottom: Math.max(a.bottom, b.bottom) };
    if (first) {
      // Pinned, like the side, is decided once per open. A pinned popover is position: fixed.
      this._pinned = this._hostPinned();
      if (this._pinned) { panel.classList.add('kcp-popover--pinned'); } else { panel.classList.remove('kcp-popover--pinned'); }
      panel.style.maxHeight = '';
      panel.style.width = '';
    }
    var pinned = this._pinned;
    var pw = panel.offsetWidth, ph = panel.offsetHeight;
    var vw = doc.documentElement.clientWidth, vh = win.innerHeight;
    // page coordinates normally; window coordinates when pinned
    var sx = pinned ? 0 : (win.pageXOffset || doc.documentElement.scrollLeft), sy = pinned ? 0 : (win.pageYOffset || doc.documentElement.scrollTop);
    var top;
    if (first) {
      var below = vh - rect.bottom, above = rect.top, pos = this.opts.position;
      this._side = (pos === 'top' || (pos === 'auto' && below < ph + 8 && above >= ph + 8)) ? 'up' : 'down';
      if (this._side === 'up') { this._upTop = Math.max(8, rect.top - ph - 6) + sy; }
      // pinned with room on neither side: as low as it can sit while fully in view, over the field if need be
      if (pinned && pos === 'auto' && below < ph + 8 && above < ph + 8) { this._side = 'up'; this._upTop = Math.max(8, vh - 8 - ph); }
    }
    top = this._side === 'up' ? this._upTop : rect.bottom + 6 + sy;
    if (pinned) {
      // It can't run on down the page, so it ends at the bottom of the window and scrolls inside itself.
      if (vh - top - 8 < 200) { top = Math.max(8, vh - 8 - 200); }
      panel.style.maxHeight = Math.max(120, vh - top - 8) + 'px';
      // A classic scroll bar takes its width from the content, which would wrap the 11-swatch rows: give it back.
      panel.style.width = '';
      var bar = panel.offsetWidth - panel.clientWidth - panel.clientLeft * 2;
      if (bar > 0) { panel.style.width = (panel.offsetWidth + bar) + 'px'; }
      pw = panel.offsetWidth;
    }
    var left = rect.left;
    if (left + pw > vw - 8) { left = vw - 8 - pw; }
    left = Math.max(8, left);
    panel.style.left = (left + sx) + 'px';
    panel.style.top = top + 'px';
  };

  /**
   * True when the field does not scroll with the page: it, or an ancestor, is position: fixed
   * (a modal dialog, a fixed toolbar or drawer). The popover then can't be reached by scrolling
   * the page either, so it has to stay inside the window.
   */
  P._hostPinned = function () {
    for (var n = this.trigger; n && n.nodeType === 1; n = n.parentNode) {
      if (win.getComputedStyle(n).position === 'fixed') { return true; }
    }
    return false;
  };

  /** True when a pointer event is outside the popover's box (i.e. on its backdrop). */
  P._outside = function (e) {
    var r = this.panel.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  /**
   * Move focus to the control that follows the trigger in the page. Some candidates refuse focus
   * (visibility: hidden, inside a disabled fieldset or an inert region), so try each in turn and
   * fall back to the trigger rather than dropping focus on <body>.
   */
  P._focusAfterTrigger = function () {
    var all = tabbables(doc.body), after = false;
    for (var i = 0; i < all.length; i++) {
      if (this.panel.contains(all[i])) { continue; }
      if (after) {
        all[i].focus();
        if (doc.activeElement === all[i]) { return; }
      } else if (all[i] === this.trigger) { after = true; }
    }
    this.trigger.focus();
  };

  /* ==========================================================
   * 8. Public API
   * ======================================================== */

  P.open = function () {
    if (this.inline || this.isOpen) { return this; }
    if (this._hostOff()) { this._syncDisabled(); return this; }
    var panel = this.panel, touch = byTouch();
    this.isOpen = true;
    this._clearMsg();
    this._loadRecent();
    this._buildRecent();
    this._paint(this.previewOld);
    // Lay the dialog out first (the open attribute alone: not modal, no focus change, nothing painted
    // yet) so it can be measured and placed. showModal() focuses a control straight away, and if the
    // dialog were still where it was last time the browser would scroll the page to it.
    panel.setAttribute('open', '');
    this._side = null;   // choose above/below afresh on each open
    this._render();
    this._position();
    panel.removeAttribute('open');
    // Opened by touch or pen: keep focus off the value box so the on-screen keyboard stays down.
    // It is disabled for a moment so showModal() cannot pick it, and focus goes to the dialog itself.
    if (touch) { this.text.disabled = true; }
    panel.showModal();
    if (touch) { this.text.disabled = false; }
    this.trigger.setAttribute('aria-expanded', 'true');
    this._draw();
    // if it fits neither above nor below, scroll the least amount needed to show it (a pinned popover already fits)
    var pr = panel.getBoundingClientRect();
    if (!this._pinned && (pr.bottom > win.innerHeight || pr.top < 0) && panel.scrollIntoView) {
      panel.scrollIntoView({ block: 'nearest' });
      this._position();
    }
    win.addEventListener('resize', this._reflow);
    win.addEventListener('scroll', this._reflow, true);
    if (touch) {
      panel.focus();
    } else {
      this.text.focus();
      if (this.text.select) { this.text.select(); }
    }
    if (this.opts.onOpen) { this.opts.onOpen.call(this, this); }
    return this;
  };

  P.close = function (restoreFocus) {
    if (this.inline || !this.isOpen) { return this; }
    if (doc.activeElement === this.text && this.text.value !== this._textShown) { this._applyText(); }
    this._commit('close');
    this.isOpen = false;
    this._closeSuggestions();
    if (this.panel.open) { this.panel.close(); }   // the browser puts focus back where it was before opening
    this.trigger.setAttribute('aria-expanded', 'false');
    win.removeEventListener('resize', this._reflow);
    win.removeEventListener('scroll', this._reflow, true);
    if (restoreFocus) { this.trigger.focus(); }
    if (this.opts.onClose) { this.opts.onClose.call(this, this); }
    return this;
  };

  P.getValue = function () { return this._empty ? '' : formatColor(this._rgba, this.opts.format, this.opts.alpha); };
  P.getColor = function () { return this._info(); };

  P.setValue = function (value, opt) {
    var emit = !!(opt && opt.emit);
    if (this.opts.allowEmpty && (value == null || (typeof value === 'string' && trim(value) === ''))) {
      if (emit) { this._clear(); return this; }
      this._empty = true;
    } else {
      var c = parseColor(value, this._names);
      if (!c) { warn('setValue: unreadable colour ' + value); return this; }
      if (!this.opts.alpha) { c.a = 1; }
      this._setFrom('rgb', c);
      if (emit) {
        this._clearMsg();
        this._emitInput();
        this._commit('api');
        return this;
      }
      this._empty = false;
    }
    this._clearMsg();
    this._markCommitted();
    this._writeInput(null);
    this._render();
    this._queueDraw();
    this._lastPass = this._passNow();
    return this;
  };

  /** Set "no colour". Needs allowEmpty. Events only fire with { emit: true }. */
  P.clear = function (opt) {
    if (!this.opts.allowEmpty) { warn('clear() needs the allowEmpty option'); return this; }
    return this.setValue('', opt);
  };

  P.setPalette = function (spec) {
    this.opts.palette = spec;
    this._setPaletteData(spec);
    this._buildPalette();
    this._render();
    return this;
  };

  P.setRestrictions = function (spec) {
    this.opts.restrict = spec;
    this._rules = new Rules(spec, this.S);
    this._mask = null;
    this._buildPalette();
    this._buildRecent();
    this._buildGenerated();
    this._applyLock();
    this._render();
    this._queueDraw();
    this._lastPass = this._passNow();
    return this;
  };

  P.check = function (value) {
    if (value == null && this._empty) { return { ok: true, pass: true, failures: [], contrasts: [] }; }
    var c = value == null ? this._rgba : parseColor(value, this._names);
    if (c && !this.opts.alpha) { c = extend({}, c, { a: 1 }); }
    return c ? this._fullCheck(c) : null;
  };

  P.destroy = function () {
    if (this.isOpen) { this.close(false); }
    for (var i = 0; i < this._ls.length; i++) { var l = this._ls[i]; l[0].removeEventListener(l[1], l[2], l[3]); }
    this._ls = [];
    clearTimeout(this._commitTimer);
    clearTimeout(this._annTimer);
    if (this._ro) { this._ro.disconnect(); this._ro = null; }
    if (this._mo) { this._mo.disconnect(); this._mo = null; }
    if (this.panel.parentNode) { this.panel.parentNode.removeChild(this.panel); }
    if (this.trigger && this.trigger.parentNode) { this.trigger.parentNode.removeChild(this.trigger); }
    if (this.live.parentNode) { this.live.parentNode.removeChild(this.live); }
    if (this.isNative && !this.inline) {
      this.el.hidden = !!this._nativeHidden;
      if (this._nativeTab == null) { this.el.removeAttribute('tabindex'); } else { this.el.setAttribute('tabindex', this._nativeTab); }
      this.el.classList.remove('kcp-native');
    }
    delete this.el._kcp;
  };

  /* ---------- statics ---------- */

  KColorPicker.version = VERSION;
  KColorPicker.defaults = DEFAULTS;
  KColorPicker.strings = STRINGS;
  KColorPicker.palettes = PALETTES;
  KColorPicker.registerPalette = registerPalette;
  KColorPicker.namedColors = NAMED;

  KColorPicker.attach = function (selector, options) {
    var list = typeof selector === 'string' ? doc.querySelectorAll(selector) : (selector && selector.length != null ? selector : [selector]);
    var out = [];
    for (var i = 0; i < list.length; i++) { out.push(new KColorPicker(list[i], options)); }
    return out;
  };

  KColorPicker.parse = function (str) { return parseColor(str); };
  KColorPicker.format = function (color, fmt, alpha) {
    var c = parseColor(color);
    return c ? formatColor(c, fmt || 'hex', alpha !== false) : null;
  };
  KColorPicker.contrast = function (a, b) {
    var x = parseColor(a), y = parseColor(b);
    return x && y ? floor2(contrastRatio(x, y)) : null;
  };
  KColorPicker.generateScale = function (color, steps) {
    var out = generateScale(color, steps), r = [];
    for (var i = 0; i < out.length; i++) { r.push(out[i].value); }
    return r;
  };
  KColorPicker.nearestName = function (color) {
    var c = parseColor(color), n = c ? nearestName(c) : null;
    return n ? n.name : null;
  };
  KColorPicker.convert = {
    rgbToHsv: rgbToHsv, hsvToRgb: hsvToRgb, rgbToHsl: rgbToHsl, hslToRgb: hslToRgb,
    rgbToOklch: rgbToOklch, oklchToRgb: oklchToRgb, maxChroma: maxChroma
  };

  return KColorPicker;
}));
