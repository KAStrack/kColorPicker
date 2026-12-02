# kColorPicker

An accessible, zero-dependency JavaScript color picker that makes it easy to get to exactly the color you want.

- **Type it:** hex, `rgb()`, `hsl()`, `oklch()`, bare `51, 102, 204`, or any CSS color name, with name suggestions as you type.
- **Pick it:** a starting palette (templates, your own named colors, or a scale generated from a base color), plus recent colors.
- **Find it:** drag across an HSV or perceptual OKLCH color area, with hue and opacity strips (opacity is on by default, off for native color inputs).
- **Nudge it:** Lighter / Darker / Muted / Vivid buttons, per-channel sliders (RGB, HSL, OKLCH), and Generate scale from the current color.
- **Restrict it:** WCAG contrast against one or more colors, hue, lightness and saturation ranges, palette-only, or your own rule. Each rule can warn or enforce.
- **Leave it empty:** `allowEmpty` makes a color optional, with a Clear color button.
- **Use it with anything:** keyboard, screen reader, touch, pen or mouse. WCAG 2.2 AA in light and dark themes.
- **Drop it in:** plain ES5 that runs as it is, minified files included, a UMD wrapper, and it runs under a strict Content Security Policy.

**Version:** 0.0.6 · **Demo and documentation:** https://kastrack.github.io/kColorPicker/ · **License:** MIT

## Files

| File | Needed? | Purpose |
|---|---|---|
| `kColorPicker.min.js` | Yes | The plugin, minified (about 70 KB, 24 KB gzipped) |
| `kColorPicker.min.css` | Yes | Styles and theme variables, minified (about 16 KB, 4 KB gzipped) |
| `kColorPicker.palettes.min.js` | Optional | `tailwind`, `material`, `openColor` and `pastel` templates (about 7 KB) |
| `kColorPicker.js`, `kColorPicker.css`, `kColorPicker.palettes.js` | Source | Readable source of the three files above. They run as they are; load them instead to step through the code |
| `docs/` | No | Demo (`index.html`) and documentation (`docs.html`). `docs/lib/` holds copies of the three `.min` files so the folder can be published on its own |
| `build.js`, `tests/`, `package.json` | No | For working on kColorPicker itself: see [Contributing](#contributing) |
| `LICENSE`, `THIRD-PARTY-NOTICES.md` | | MIT License, and the licences of the included palettes |

## Quick start

```html
<link rel="stylesheet" href="kColorPicker.min.css">

<label for="brand">Brand color</label>
<input id="brand" type="text" value="#3366cc">

<script src="kColorPicker.min.js"></script>
<script src="kColorPicker.palettes.min.js"></script> <!-- optional -->
<script src="app.js"></script>
```

```js
// app.js
new kColorPicker('#brand', {
  palette: ['tailwind', { base: '#3366cc', steps: 9, group: 'Brand' }],
  restrict: {
    contrast: { against: '#ffffff', wcag: 'AA', enforce: true }
  },
  onChange: function (color) { console.log(color.value); }
});
```

It works on text inputs, on `<input type="color">` (which it replaces with its own button), or inline in any container. See the [documentation](https://kastrack.github.io/kColorPicker/docs.html) for every option, the color object, methods, theming variables, interface text and keyboard controls.

## Restrictions at a glance

```js
restrict: {
  contrast: [
    { against: '#ffffff', wcag: 'AA', enforce: true },   // blocked if it fails
    { against: '#111111', wcag: 'AA-large' }              // warns if it fails
  ],
  hue: [180, 260],                // HSL degrees (wraps, e.g. [330, 30])
  lightness: [0.2, 0.8],          // OKLCH lightness
  saturation: { min: 0.3 },       // HSL saturation
  paletteOnly: false,
  validate: function (color) { return true; },   // or false / 'reason'
  enforce: false                  // default for rules without their own setting
}
```

Warnings hatch failing areas lightly and offer **Use nearest allowed**. Enforced rules hatch heavily, stop dragging at the allowed edge, reject typed values and strike out swatches.

## Running the demo locally

Open `docs/index.html` in a browser, or serve the `docs` folder with any static server. The demo loads the minified files from `docs/lib/`.

## Contributing

The source files need no build to run, but the minified files and the copies the demo loads are made from them, so run the build after every change to `kColorPicker.js`, `kColorPicker.css` or `kColorPicker.palettes.js`.

```
npm install                    # once: build tools and test tools
npx playwright install         # once: the test browsers
npm run build                  # make the .min files and docs/lib/ copies
npm test                       # run every test in Chromium, Firefox and WebKit
```

- `npm run build` checks that the version number agrees everywhere it appears, writes the three `.min` files and their `docs/lib/` copies, and checks that they are ES5 and give the same results as the source.
- `npm test` serves the repository under a strict Content Security Policy and runs the tests against the minified files. They cover parsing and formatting, axe-core accessibility checks in light and dark, keyboard-only and pointer use, the popover dialog, restrictions, `allowEmpty`, touch, and that the minified CSS renders identically to the source. Use `npm test -- --browser=firefox` for one browser.
- The code must stay ES5 and must run under `default-src 'self'; script-src 'self'; style-src 'self'`: no inline styles or scripts, and no `eval`.

## Accessibility

Built to WCAG 2.2 AA. It has a labeled dialog, listbox swatches with names, a combobox value field, a 2D slider color area, and live announcements. It never relies on color alone. Focus rings and borders reach 3:1, targets are at least 24 px, and it supports reduced motion, forced colors, 200% zoom and 320 px screens. v0.0.6 was checked with axe-core and keyboard-only testing in Chromium, Firefox and WebKit. Please also test with real screen readers before production use.

## Browser support

Current Firefox, Chrome, Edge and Safari. The popover is a native `<dialog>` (Chrome and Edge 37, Firefox 98, Safari 15.4), so it sits above everything, including a modal dialog the input is in. "Pick from screen" only appears where the EyeDropper API exists (Chromium-based browsers).

## License

kColorPicker is released under the [MIT License](LICENSE), © 2026 KAStrack.

The optional palettes file includes colors from other projects, which keep their own licences. Their full texts are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

- Tailwind CSS v3 color palette, © Tailwind Labs, Inc., MIT License
- Material Design color palette, © Google LLC, Apache License 2.0
- Open Color, © 2016 Heeyeun Jeong, MIT License
- OKLab / OKLCH color space by Björn Ottosson
- The `default` and `pastel` palettes were generated for kColorPicker

