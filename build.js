#!/usr/bin/env node
/*
 * kColorPicker build. Run it after any change to the plugin files:
 *
 *   npm run build        (or: node build.js)
 *
 *   1. Checks that every place carrying the version number agrees.
 *   2. Writes kColorPicker.min.js, kColorPicker.palettes.min.js and kColorPicker.min.css,
 *      and copies them into docs/lib/ so the docs folder can be published on its own.
 *   3. Checks the result: ES5 syntax, and the minified build gives the same answers as the source.
 *
 * The source files stay build-free (plain ES5 and CSS, usable as they are); this only
 * produces the minified copies. The demo page loads docs/lib/, so re-run this before
 * looking at a change in the browser.
 *
 * Needs: terser, clean-css-cli and acorn, from `npm install` (or installed globally).
 */
'use strict';

var fs = require('fs');
var path = require('path');
var cp = require('child_process');
var zlib = require('zlib');

var root = __dirname;

function read(f) { return fs.readFileSync(path.join(root, f), 'utf8'); }
function fail(msg) { console.error('\nbuild failed: ' + msg); process.exit(1); }
function run(cmd, args, cwd) {
  // the copy from `npm install` first, then the PATH
  var local = path.join(root, 'node_modules', '.bin', cmd + (process.platform === 'win32' ? '.cmd' : ''));
  var exe = fs.existsSync(local) ? local : cmd;
  var r = cp.spawnSync(exe, args, { cwd: cwd || root, encoding: 'utf8', shell: process.platform === 'win32' });
  if (r.error) { fail(cmd + ' could not be run (' + r.error.code + '). Run `npm install` first.'); }
  if (r.status !== 0) { fail(cmd + ' ' + args.join(' ') + '\n' + (r.stderr || r.stdout)); }
  return r.stdout;
}

/* ---------- 1. one version everywhere ---------- */

var vm = /var VERSION = '([^']+)';/.exec(read('kColorPicker.js'));
if (!vm) { fail('could not find VERSION in kColorPicker.js'); }
var VERSION = vm[1];

var places = [
  ['kColorPicker.js', 'header', /^ \* kColorPicker v(\S+)$/m],
  ['kColorPicker.palettes.js', 'header', /^ \* kColorPicker palettes v(\S+) /m],
  ['kColorPicker.css', 'header', /^ \* kColorPicker v(\S+) /m],
  ['docs/index.html', 'logo badge', /class="logo-version">v([^<]+)</],
  ['docs/index.html', 'footer', /<p>kColorPicker v(\S+) /],
  ['docs/docs.html', 'logo badge', /class="logo-version">v([^<]+)</],
  ['docs/docs.html', 'footer', /<p>kColorPicker v(\S+) /],
  ['docs/docs.html', 'kColorPicker.version example', /kColorPicker\.version\s+\/\/ '([^']+)'/],
  ['docs/docs.html', 'newest changelog entry', /<h2 id="changelog-h">Changelog<\/h2>\s*<h3>([\d.]+)/],
  ['README.md', 'Version line', /^\*\*Version:\*\* (\d+\.\d+\.\d+)/m],
  ['package.json', 'version', /"version": "([^"]+)"/],
  // local working notes, not in the public repo: checked only when present
  ['CLAUDE.md', 'Current version', /\*\*Current version: (\d+\.\d+\.\d+)\.\*\*/, true]
];
var wrong = [];
places = places.filter(function (p) { return !p[3] || fs.existsSync(path.join(root, p[0])); });
places.forEach(function (p) {
  var m = p[2].exec(read(p[0]));
  if (!m) { wrong.push(p[0] + ' (' + p[1] + '): not found'); }
  else if (m[1] !== VERSION) { wrong.push(p[0] + ' (' + p[1] + '): says ' + m[1]); }
});
if (wrong.length) { fail('kColorPicker.js is version ' + VERSION + ', but:\n  ' + wrong.join('\n  ')); }
console.log('version ' + VERSION + ' in all ' + places.length + ' places');

/* ---------- 2. minify ---------- */

// --ecma 5 keeps the output ES5; only /*! … */ banners are kept; property names are left alone (public API).
var TERSER = ['--ecma', '5', '--compress', 'passes=2', '--mangle', '--comments', '/^!/'];
run('terser', ['kColorPicker.js'].concat(TERSER, ['--output', 'kColorPicker.min.js']));
run('terser', ['kColorPicker.palettes.js'].concat(TERSER, ['--output', 'kColorPicker.palettes.min.js']));

// Under CommonJS the palettes file requires the plugin. Pair minified with minified, or the
// templates would be registered on a second copy of the plugin.
var pal = read('kColorPicker.palettes.min.js');
var reqRe = /require\((["'])\.\/kColorPicker\.js\1\)/g;
if ((pal.match(reqRe) || []).length !== 1) { fail('expected exactly one require("./kColorPicker.js") in kColorPicker.palettes.min.js'); }
fs.writeFileSync(path.join(root, 'kColorPicker.palettes.min.js'), pal.replace(reqRe, 'require("./kColorPicker.min.js")'));

// Level 1 only: safe, per-declaration optimisations (level 2 merges and reorders rules).
// optimizeBackground is off because it rewrites "background: transparent" as "background: 0 0",
// which changes the computed background-position; with it off the output renders identically.
run('cleancss', ['-O1', 'optimizeBackground:off', '--output', 'kColorPicker.min.css', 'kColorPicker.css']);

// Copies for the demo, so docs/ works when published on its own (GitHub Pages serves docs/ as the site root).
var MIN = ['kColorPicker.min.js', 'kColorPicker.palettes.min.js', 'kColorPicker.min.css'];
fs.mkdirSync(path.join(root, 'docs', 'lib'), { recursive: true });
MIN.forEach(function (f) { fs.copyFileSync(path.join(root, f), path.join(root, 'docs', 'lib', f)); });

/* ---------- 3. check the output ---------- */

// ES5 syntax, when acorn can be found (terser installs a copy)
var acorn = null;
(function () {
  var roots = [];
  try { roots.push(cp.execSync('npm root -g', { encoding: 'utf8' }).replace(/\s+$/, '')); } catch (e) { /* no npm */ }
  var tries = ['acorn', path.join(root, 'node_modules', 'acorn')];
  roots.forEach(function (r) { tries.push(path.join(r, 'acorn'), path.join(r, 'terser', 'node_modules', 'acorn')); });
  for (var i = 0; i < tries.length && !acorn; i++) { try { acorn = require(tries[i]); } catch (e2) { /* next */ } }
}());
var es5Files = ['kColorPicker.js', 'kColorPicker.palettes.js', 'kColorPicker.min.js', 'kColorPicker.palettes.min.js', 'docs/examples.js', 'docs/theme.js'];
// the docs/lib copies are byte-for-byte the same as the root files
MIN.forEach(function (f) { if (read(f) !== read('docs/lib/' + f)) { fail('docs/lib/' + f + ' differs from ' + f); } });
if (acorn) {
  es5Files.forEach(function (f) {
    try { acorn.parse(read(f), { ecmaVersion: 5 }); } catch (e) { fail(f + ' is not ES5: ' + e.message); }
  });
  console.log('ES5 syntax: ' + es5Files.length + ' files OK');
} else {
  console.log('ES5 syntax: SKIPPED (acorn not found; run `npm install` to enable)');
}

// banners survive
['kColorPicker.min.js', 'kColorPicker.palettes.min.js', 'kColorPicker.min.css'].forEach(function (f) {
  if (read(f).indexOf('/*!') !== 0 || read(f).indexOf('v' + VERSION) === -1) { fail(f + ' lost its /*! banner or version'); }
});

// the minified build answers like the source
var src = require(path.join(root, 'kColorPicker.js'));
require(path.join(root, 'kColorPicker.palettes.js'));
var min = require(path.join(root, 'kColorPicker.min.js'));
require(path.join(root, 'kColorPicker.palettes.min.js'));
function same(label, a, b) {
  if (JSON.stringify(a) !== JSON.stringify(b)) { fail('minified build differs from source: ' + label + '\n  source: ' + JSON.stringify(a) + '\n  min:    ' + JSON.stringify(b)); }
}
if (min.version !== VERSION) { fail('kColorPicker.min.js reports version ' + min.version); }
var samples = ['#36c', '3366cc', '#3366cc80', 'rgb(51 102 204 / 50%)', 'rgba(51, 102, 204, 0.5)', '51, 102, 204',
  'hsl(220deg 60% 50% / 0.5)', 'oklch(53% 0.17 262)', 'oklch(0.53 0.17 262 / 0.5)', 'Cornflower Blue', 'transparent',
  'tomato', '#ffff00', '#05e1f5', 'not a color', '', '#12345'];
samples.forEach(function (s) {
  same('parse ' + s, src.parse(s), min.parse(s));
  ['hex', 'rgb', 'hsl', 'oklch'].forEach(function (f) { same('format ' + s + ' ' + f, src.format(s, f), min.format(s, f)); });
  same('nearestName ' + s, src.nearestName(s), min.nearestName(s));
  same('contrast ' + s, src.contrast(s, '#fff'), min.contrast(s, '#fff'));
  same('generateScale ' + s, src.generateScale(s, 9), min.generateScale(s, 9));
});
same('static API', Object.keys(src).sort(), Object.keys(min).sort());
same('methods', Object.keys(src.prototype).sort(), Object.keys(min.prototype).sort());
same('palette names', Object.keys(src.palettes).sort(), Object.keys(min.palettes).sort());
['tailwind', 'material', 'openColor', 'pastel', 'default', 'grayscale'].forEach(function (n) {
  if (!min.palettes[n]) { fail('palette "' + n + '" is missing from the minified build'); }
  same('palette ' + n, src.palettes[n], min.palettes[n]);
});
same('palette cssNamed', src.palettes.cssNamed(), min.palettes.cssNamed());
same('strings', src.strings, min.strings);
same('defaults', src.defaults, min.defaults);

// the stylesheet keeps every rule and every custom property
function stripComments(css) { return css.replace(/\/\*[\s\S]*?\*\//g, ''); }
function count(s, re) { return (s.match(re) || []).length; }
var cssSrc = stripComments(read('kColorPicker.css')), cssMin = stripComments(read('kColorPicker.min.css'));
same('CSS rule count', count(cssSrc, /\{/g), count(cssMin, /\{/g));
same('CSS custom property declarations', count(cssSrc, /--kcp-[\w-]+\s*:/g), count(cssMin, /--kcp-[\w-]+\s*:/g));
console.log('minified build matches the source');

/* ---------- sizes ---------- */

function kb(n) { return (n / 1024).toFixed(1) + ' KB'; }
function pad(s, n) { s = String(s); while (s.length < n) { s += ' '; } return s; }
console.log('\n' + pad('file', 32) + pad('size', 11) + 'gzipped');
['kColorPicker.js', 'kColorPicker.min.js', 'kColorPicker.css', 'kColorPicker.min.css', 'kColorPicker.palettes.js', 'kColorPicker.palettes.min.js'].forEach(function (f) {
  var buf = fs.readFileSync(path.join(root, f));
  console.log(pad(f, 32) + pad(kb(buf.length), 11) + kb(zlib.gzipSync(buf, { level: 9 }).length));
});
