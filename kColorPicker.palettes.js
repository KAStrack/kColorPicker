/*!
 * kColorPicker palettes v0.0.6 — optional template palettes.
 * Load after kColorPicker.js. Adds: tailwind, material, openColor, pastel.
 *
 * (c) 2026 KAStrack. MIT License: https://github.com/KAStrack/kColorPicker
 *
 * Palette credits (all permissively licensed; full texts in THIRD-PARTY-NOTICES.md):
 *   Tailwind CSS v3 colours  © Tailwind Labs, Inc. — MIT
 *   Material Design colours  © Google LLC — Apache-2.0
 *   Open Color               © Heeyeun Jeong — MIT
 *   Pastel                   kColorPicker original (OKLCH-generated)
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define(['kColorPicker'], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./kColorPicker.js'));
  } else {
    factory(root.kColorPicker);
  }
}(typeof self !== 'undefined' ? self : this, function (K) {
  'use strict';
  if (!K || !K.registerPalette) {
    if (typeof console !== 'undefined') { console.warn('kColorPicker.palettes.js: load kColorPicker.js first'); }
    return null;
  }

  /** Build a named group from a shade list and a space-separated hex list. */
  function scale(name, shades, hexes) {
    var hx = hexes.split(' '), colors = [];
    for (var i = 0; i < hx.length; i++) { colors.push({ value: '#' + hx[i], name: name + ' ' + shades[i] }); }
    return { group: name, colors: colors };
  }

  var TW = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
  var tailwind = [
    scale('Slate', TW, 'f8fafc f1f5f9 e2e8f0 cbd5e1 94a3b8 64748b 475569 334155 1e293b 0f172a 020617'),
    scale('Gray', TW, 'f9fafb f3f4f6 e5e7eb d1d5db 9ca3af 6b7280 4b5563 374151 1f2937 111827 030712'),
    scale('Zinc', TW, 'fafafa f4f4f5 e4e4e7 d4d4d8 a1a1aa 71717a 52525b 3f3f46 27272a 18181b 09090b'),
    scale('Neutral', TW, 'fafafa f5f5f5 e5e5e5 d4d4d4 a3a3a3 737373 525252 404040 262626 171717 0a0a0a'),
    scale('Stone', TW, 'fafaf9 f5f5f4 e7e5e4 d6d3d1 a8a29e 78716c 57534e 44403c 292524 1c1917 0c0a09'),
    scale('Red', TW, 'fef2f2 fee2e2 fecaca fca5a5 f87171 ef4444 dc2626 b91c1c 991b1b 7f1d1d 450a0a'),
    scale('Orange', TW, 'fff7ed ffedd5 fed7aa fdba74 fb923c f97316 ea580c c2410c 9a3412 7c2d12 431407'),
    scale('Amber', TW, 'fffbeb fef3c7 fde68a fcd34d fbbf24 f59e0b d97706 b45309 92400e 78350f 451a03'),
    scale('Yellow', TW, 'fefce8 fef9c3 fef08a fde047 facc15 eab308 ca8a04 a16207 854d0e 713f12 422006'),
    scale('Lime', TW, 'f7fee7 ecfccb d9f99d bef264 a3e635 84cc16 65a30d 4d7c0f 3f6212 365314 1a2e05'),
    scale('Green', TW, 'f0fdf4 dcfce7 bbf7d0 86efac 4ade80 22c55e 16a34a 15803d 166534 14532d 052e16'),
    scale('Emerald', TW, 'ecfdf5 d1fae5 a7f3d0 6ee7b7 34d399 10b981 059669 047857 065f46 064e3b 022c22'),
    scale('Teal', TW, 'f0fdfa ccfbf1 99f6e4 5eead4 2dd4bf 14b8a6 0d9488 0f766e 115e59 134e4a 042f2e'),
    scale('Cyan', TW, 'ecfeff cffafe a5f3fc 67e8f9 22d3ee 06b6d4 0891b2 0e7490 155e75 164e63 083344'),
    scale('Sky', TW, 'f0f9ff e0f2fe bae6fd 7dd3fc 38bdf8 0ea5e9 0284c7 0369a1 075985 0c4a6e 082f49'),
    scale('Blue', TW, 'eff6ff dbeafe bfdbfe 93c5fd 60a5fa 3b82f6 2563eb 1d4ed8 1e40af 1e3a8a 172554'),
    scale('Indigo', TW, 'eef2ff e0e7ff c7d2fe a5b4fc 818cf8 6366f1 4f46e5 4338ca 3730a3 312e81 1e1b4b'),
    scale('Violet', TW, 'f5f3ff ede9fe ddd6fe c4b5fd a78bfa 8b5cf6 7c3aed 6d28d9 5b21b6 4c1d95 2e1065'),
    scale('Purple', TW, 'faf5ff f3e8ff e9d5ff d8b4fe c084fc a855f7 9333ea 7e22ce 6b21a8 581c87 3b0764'),
    scale('Fuchsia', TW, 'fdf4ff fae8ff f5d0fe f0abfc e879f9 d946ef c026d3 a21caf 86198f 701a75 4a044e'),
    scale('Pink', TW, 'fdf2f8 fce7f3 fbcfe8 f9a8d4 f472b6 ec4899 db2777 be185d 9d174d 831843 500724'),
    scale('Rose', TW, 'fff1f2 ffe4e6 fecdd3 fda4af fb7185 f43f5e e11d48 be123c 9f1239 881337 4c0519')
  ];

  var MD = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', 'A100', 'A200', 'A400', 'A700'];
  var MD10 = MD.slice(0, 10);
  var material = [
    scale('Red', MD, 'ffebee ffcdd2 ef9a9a e57373 ef5350 f44336 e53935 d32f2f c62828 b71c1c ff8a80 ff5252 ff1744 d50000'),
    scale('Pink', MD, 'fce4ec f8bbd0 f48fb1 f06292 ec407a e91e63 d81b60 c2185b ad1457 880e4f ff80ab ff4081 f50057 c51162'),
    scale('Purple', MD, 'f3e5f5 e1bee7 ce93d8 ba68c8 ab47bc 9c27b0 8e24aa 7b1fa2 6a1b9a 4a148c ea80fc e040fb d500f9 aa00ff'),
    scale('Deep Purple', MD, 'ede7f6 d1c4e9 b39ddb 9575cd 7e57c2 673ab7 5e35b1 512da8 4527a0 311b92 b388ff 7c4dff 651fff 6200ea'),
    scale('Indigo', MD, 'e8eaf6 c5cae9 9fa8da 7986cb 5c6bc0 3f51b5 3949ab 303f9f 283593 1a237e 8c9eff 536dfe 3d5afe 304ffe'),
    scale('Blue', MD, 'e3f2fd bbdefb 90caf9 64b5f6 42a5f5 2196f3 1e88e5 1976d2 1565c0 0d47a1 82b1ff 448aff 2979ff 2962ff'),
    scale('Light Blue', MD, 'e1f5fe b3e5fc 81d4fa 4fc3f7 29b6f6 03a9f4 039be5 0288d1 0277bd 01579b 80d8ff 40c4ff 00b0ff 0091ea'),
    scale('Cyan', MD, 'e0f7fa b2ebf2 80deea 4dd0e1 26c6da 00bcd4 00acc1 0097a7 00838f 006064 84ffff 18ffff 00e5ff 00b8d4'),
    scale('Teal', MD, 'e0f2f1 b2dfdb 80cbc4 4db6ac 26a69a 009688 00897b 00796b 00695c 004d40 a7ffeb 64ffda 1de9b6 00bfa5'),
    scale('Green', MD, 'e8f5e9 c8e6c9 a5d6a7 81c784 66bb6a 4caf50 43a047 388e3c 2e7d32 1b5e20 b9f6ca 69f0ae 00e676 00c853'),
    scale('Light Green', MD, 'f1f8e9 dcedc8 c5e1a5 aed581 9ccc65 8bc34a 7cb342 689f38 558b2f 33691e ccff90 b2ff59 76ff03 64dd17'),
    scale('Lime', MD, 'f9fbe7 f0f4c3 e6ee9c dce775 d4e157 cddc39 c0ca33 afb42b 9e9d24 827717 f4ff81 eeff41 c6ff00 aeea00'),
    scale('Yellow', MD, 'fffde7 fff9c4 fff59d fff176 ffee58 ffeb3b fdd835 fbc02d f9a825 f57f17 ffff8d ffff00 ffea00 ffd600'),
    scale('Amber', MD, 'fff8e1 ffecb3 ffe082 ffd54f ffca28 ffc107 ffb300 ffa000 ff8f00 ff6f00 ffe57f ffd740 ffc400 ffab00'),
    scale('Orange', MD, 'fff3e0 ffe0b2 ffcc80 ffb74d ffa726 ff9800 fb8c00 f57c00 ef6c00 e65100 ffd180 ffab40 ff9100 ff6d00'),
    scale('Deep Orange', MD, 'fbe9e7 ffccbc ffab91 ff8a65 ff7043 ff5722 f4511e e64a19 d84315 bf360c ff9e80 ff6e40 ff3d00 dd2c00'),
    scale('Brown', MD10, 'efebe9 d7ccc8 bcaaa4 a1887f 8d6e63 795548 6d4c41 5d4037 4e342e 3e2723'),
    scale('Grey', MD10, 'fafafa f5f5f5 eeeeee e0e0e0 bdbdbd 9e9e9e 757575 616161 424242 212121'),
    scale('Blue Grey', MD10, 'eceff1 cfd8dc b0bec5 90a4ae 78909c 607d8b 546e7a 455a64 37474f 263238')
  ];

  var OC = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  var openColor = [
    scale('Gray', OC, 'f8f9fa f1f3f5 e9ecef dee2e6 ced4da adb5bd 868e96 495057 343a40 212529'),
    scale('Red', OC, 'fff5f5 ffe3e3 ffc9c9 ffa8a8 ff8787 ff6b6b fa5252 f03e3e e03131 c92a2a'),
    scale('Pink', OC, 'fff0f6 ffdeeb fcc2d7 faa2c1 f783ac f06595 e64980 d6336c c2255c a61e4d'),
    scale('Grape', OC, 'f8f0fc f3d9fa eebefa e599f7 da77f2 cc5de8 be4bdb ae3ec9 9c36b5 862e9c'),
    scale('Violet', OC, 'f3f0ff e5dbff d0bfff b197fc 9775fa 845ef7 7950f2 7048e8 6741d9 5f3dc4'),
    scale('Indigo', OC, 'edf2ff dbe4ff bac8ff 91a7ff 748ffc 5c7cfa 4c6ef5 4263eb 3b5bdb 364fc7'),
    scale('Blue', OC, 'e7f5ff d0ebff a5d8ff 74c0fc 4dabf7 339af0 228be6 1c7ed6 1971c2 1864ab'),
    scale('Cyan', OC, 'e3fafc c5f6fa 99e9f2 66d9e8 3bc9db 22b8cf 15aabf 1098ad 0c8599 0b7285'),
    scale('Teal', OC, 'e6fcf5 c3fae8 96f2d7 63e6be 38d9a9 20c997 12b886 0ca678 099268 087f5b'),
    scale('Green', OC, 'ebfbee d3f9d8 b2f2bb 8ce99a 69db7c 51cf66 40c057 37b24d 2f9e44 2b8a3e'),
    scale('Lime', OC, 'f4fce3 e9fac8 d8f5a2 c0eb75 a9e34b 94d82d 82c91e 74b816 66a80f 5c940d'),
    scale('Yellow', OC, 'fff9db fff3bf ffec99 ffe066 ffd43b fcc419 fab005 f59f00 f08c00 e67700'),
    scale('Orange', OC, 'fff4e6 ffe8cc ffd8a8 ffc078 ffa94d ff922b fd7e14 f76707 e8590c d9480f')
  ];

  var PH = ['red', 'orange', 'yellow', 'lime', 'green', 'teal', 'cyan', 'blue', 'indigo', 'purple', 'pink'];
  function pastelRow(label, prefix, hexes) {
    var hx = hexes.split(' '), colors = [];
    for (var i = 0; i < hx.length; i++) { colors.push({ value: '#' + hx[i], name: prefix + ' ' + PH[i] }); }
    return { group: label, colors: colors };
  }
  var pastel = [
    pastelRow('Soft', 'Soft', 'ffdbd7 ffddca f4e3bf ddebc7 ceefd3 c1f0e6 bfeef7 d4e6ff dfe2ff efdcfe fed8ec'),
    pastelRow('Pastel', 'Pastel', 'febab4 f9bf9f e6ca91 c2d79e a9ddb2 92dfd0 8dddeb add1ff c3c9ff dec0f5 f5b9da'),
    pastelRow('Muted', 'Muted', 'c08883 bc8c71 ac9566 8ea071 79a582 66a79a 62a4b0 7b9bc3 8f94c3 a68db9 b887a2'),
    pastelRow('Dusty', 'Dusty', '885b57 855f49 796640 616f49 507357 3f746a 3b737c 516b8b 62658b 745f83 825b71')
  ];

  K.registerPalette('tailwind', tailwind);
  K.registerPalette('material', material);
  K.registerPalette('openColor', openColor);
  K.registerPalette('pastel', pastel);

  return { tailwind: tailwind, material: material, openColor: openColor, pastel: pastel };
}));
