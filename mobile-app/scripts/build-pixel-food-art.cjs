// Builds the Home dish icons (src/components/pixel-food-art.ts) from shapes, so every icon gets the same pixel-art treatment:
// light from the top left, a rim highlight, a shaded underside, an outline in a darker tone of each food, and texture specks.
// Run from mobile-app: node scripts/build-pixel-food-art.cjs [preview.svg]
const fs = require('node:fs');
// Shapes are drawn in 32-unit coordinates and sampled onto a 48-pixel grid, so outlines stay one pixel thin, like the croissant reference.
const D = 32, N = 48, S = N / D;

// ---- shapes: (x, y) => boolean, sampled at pixel centres ----
const ellipse = (cx, cy, rx, ry = rx) => (x, y) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
const rect = (x0, y0, x1, y1) => (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const poly = pts => (x, y) => { const px = x + 0.5, py = y + 0.5; let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) inside = !inside; } return inside; };
const line = (x0, y0, x1, y1, w = 1.6) => (x, y) => { const px = x + 0.5, py = y + 0.5, dx = x1 - x0, dy = y1 - y0;
  const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / (dx * dx + dy * dy))); return Math.hypot(px - x0 - t * dx, py - y0 - t * dy) <= w / 2; };
const and = (...fs) => (x, y) => fs.every(f => f(x, y));
const or = (...fs) => (x, y) => fs.some(f => f(x, y));
const not = f => (x, y) => !f(x, y);
const below = y0 => (x, y) => y >= y0;
const above = y0 => (x, y) => y <= y0;

// ---- materials: base, highlight, shadow, outline ----
const M = {
  white: ['#FFFDF7', '#FFFFFF', '#E9DFCC', '#9C7F62'], yolk: ['#FDB52A', '#FFE27A', '#E5850F', '#A0500C'],
  pan: ['#5A6182', '#8E96BA', '#3C4260', '#1E2133'], cobalt: ['#2F4FD8', '#7189F2', '#1B2E9F', '#0E1440'],
  rim: ['#F3EEE4', '#FFFFFF', '#D9D0C0', '#6F6455'], lettuce: ['#67B843', '#A8E070', '#3D8A2C', '#21541A'],
  leafDark: ['#3E8A2E', '#67B843', '#2A6620', '#163E12'], tomato: ['#E8452F', '#FF8F70', '#B42B1D', '#6E140C'],
  cucumber: ['#D9F0A8', '#F1FFD2', '#A9D27A', '#3D7A2A'], soup: ['#F0952F', '#FFC46A', '#C9671A', '#7A3A0A'],
  steam: ['#B4BAD3', '#D2D6E8', '#9AA1C0', null], rice: ['#FFFFFF', '#FFFFFF', '#E6E0D2', '#8A8070'],
  plate: ['#F4F6FB', '#FFFFFF', '#CDD3E6', '#5E6383'], pasta: ['#F5CE5E', '#FFE9A0', '#D8A034', '#8A5A14'],
  sauce: ['#D93A26', '#F2735A', '#A6241A', '#5E120A'], basil: ['#3F9A35', '#7BCB55', '#2A6E23', '#163E12'],
  meat: ['#A4562C', '#CF7F46', '#71361A', '#3B1A0A'], pepper: ['#4FA83C', '#8ED463', '#2F7426', '#173F14'],
  onion: ['#F2E6F0', '#FFFFFF', '#D6BFD2', '#7A5A74'], skewer: ['#C9A37A', '#E8CBA5', '#9A7752', '#5A4026'],
  flame: ['#F25C2A', '#FFB648', '#C93A18', null], fish: ['#7FA6E6', '#B9D2FA', '#4E79C6', '#1F3A80'],
  belly: ['#DCE8FA', '#FFFFFF', '#AFC4EA', '#4E79C6'], lemon: ['#F8E45C', '#FFF5A6', '#E0C232', '#8A7414'],
  vine: ['#5E9E3A', '#93C963', '#3F7426', '#1E4214'], terracotta: ['#C8643A', '#E8925F', '#97441F', '#4F200C'],
  clay: ['#E0884F', '#F7B07A', '#B5602D', '#5E2C10'], bread: ['#E3A353', '#F8CB82', '#BC7630', '#6A3A12'],
  sponge: ['#F6CD80', '#FFE6B0', '#D9A452', '#8A5A20'], frosting: ['#F590C2', '#FFC5E1', '#D35A99', '#8A1F57'],
  cherry: ['#D6262E', '#FF7A7A', '#9E141B', '#5A0A0E'], glass: ['#E4EEF8', '#FFFFFF', '#C2D2E6', '#5E6E8E'],
  drink: ['#E8307F', '#FF7FB4', '#B5155E', '#6E0A3A'], ice: ['#F2F8FF', '#FFFFFF', '#CFE0F2', '#9AB0CC'],
  straw: ['#7189F2', '#A9B8F7', '#2F4FD8', '#1B2E9F'], salmon: ['#F48C5A', '#FFB892', '#D2643A', '#7A2E12'],
  avocado: ['#3F7A2C', '#62A043', '#2C5A20', '#163212'], flesh: ['#D3E78A', '#F1FAC2', '#B2CB60', '#5E7A2A'],
  pit: ['#9A5A2E', '#CC8D58', '#6E3A18', '#3B1C0A'], smoothie: ['#E6517E', '#FF9DBA', '#BA3462', '#6E1238'],
  chickpea: ['#E8C27A', '#FFE2A8', '#C79A4E', '#7A5420'], seed: ['#F4E6C8', '#FFFFFF', '#D8C49E', '#8A7450'],
  // Kitchen shelf sprites (food types).
  carrot: ['#F28A2E', '#FFB868', '#C9621A', '#7A3608'], apple: ['#E23B3B', '#FF8A7A', '#AE2020', '#5E0E0E'],
  shell: ['#F3E3C8', '#FFF6E6', '#D9C2A0', '#8A6E4C'], steak: ['#D9485A', '#F27C8A', '#A82A3C', '#5E0E1C'],
  roast: ['#E0A050', '#F7CB85', '#B77028', '#6A3A10'], tin: ['#B9C0D4', '#E4E8F2', '#8A92AC', '#4A5068'],
  paprika: ['#C8401E', '#E8704A', '#962A10', '#5E1808'], oil: ['#C9B530', '#EBDB6A', '#9E8A18', '#5A4E0A'],
  nut: ['#B5773E', '#D9A066', '#8A5426', '#4A2A10'], juice: ['#F5A623', '#FFCF6E', '#D07E0E', '#7A4206'],
  // Food-specific sprites.
  banana: ['#F7D548', '#FFF08A', '#D9AE22', '#7A5A10'], citrus: ['#F59A23', '#FFC46A', '#D2700E', '#7A3A06'],
  berry: ['#E2334A', '#FF7A8A', '#AE1B30', '#5E0A18'], grape: ['#7A4FB5', '#A887DE', '#573491', '#2C1A4E'],
  rind: ['#3E9A4A', '#7CCB6A', '#2A7034', '#163E1C'], melon: ['#F0566A', '#FF9AA8', '#C83246', '#6E1422'],
  pineapple: ['#E8B23A', '#FFD878', '#BF8418', '#6E4808'], peach: ['#F7A26A', '#FFC9A0', '#DA7A44', '#7A3A1A'],
  cheese: ['#F6CB4A', '#FFE48A', '#D9A42A', '#8A5E10'], butter: ['#FBE7A0', '#FFF6D2', '#E9CC74', '#9A7A2E'],
  choc: ['#6B3A22', '#94593A', '#4A2414', '#2A1208'], honey: ['#F0A22A', '#FFCB62', '#C97A10', '#6E3E04'],
  jam: ['#B3264E', '#E25A80', '#861634', '#4A0818'], cookie: ['#D9A15E', '#F2C48A', '#B07A3A', '#5E3A14'],
  coffee: ['#7A4A2E', '#A8724E', '#55301C', '#2A160A'], tea: ['#C9772E', '#E8A25E', '#9E5414', '#5A2A06'],
  canred: ['#D93A3A', '#FF7A6E', '#A82222', '#5E0E0E'], water: ['#8FCBF2', '#C8E9FF', '#5A9ED2', '#1F4E80'],
  tofu: ['#F7F0DC', '#FFFFFF', '#E2D6B6', '#8A7A54'], garlic: ['#F2ECE4', '#FFFFFF', '#D6CBBE', '#7A6A5E'],
  onionSkin: ['#D99A4E', '#F2C07E', '#B0702A', '#5E3610'], potato: ['#C99A5E', '#E6BF86', '#A27438', '#5A3E18'],
  cucumberDark: ['#3E8A3A', '#6CB85A', '#2A6626', '#163E14'], eggplant: ['#6A3488', '#9460B2', '#4A2260', '#240E32'],
  broccoli: ['#4E9A3A', '#86CC5E', '#357026', '#183E12'], corn: ['#F7CF3A', '#FFE88A', '#D9A81A', '#7A5A08'],
  mushroom: ['#B9764A', '#DFA27A', '#8E5230', '#4A2810'], pumpkin: ['#EE8A2A', '#FFB45E', '#C9640E', '#6E3404'],
  burlap: ['#C9A878', '#E6CDA2', '#A4844E', '#5E4422'], cone: ['#E3B26A', '#F7D49A', '#BF8A3E', '#6A4414'],
  // Kitchen decor (the room, not the food).
  mint: ['#8CCB9A', '#BDE8C4', '#5E9E70', '#2A5A38'], wicker: ['#D9A45E', '#F2C88A', '#B07A36', '#5E3A12'],
  // Nutrition nook.
  gold: ['#F5C542', '#FFE68A', '#D49A1A', '#7A5208'], stone: ['#B8BCCB', '#DADDE6', '#9499AC', '#5E6378'],
};

// ---- renderer ----
function rand(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// Bowls, plates, pans and glass stay smooth; only food gets the mottled texture.
const DISHWARE = new Set(['cobalt', 'plate', 'rim', 'pan', 'glass', 'ice', 'straw', 'skewer', 'steam', 'tin', 'water', 'canred']);
const mix = (a, b, t = 0.5) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('').toUpperCase();
const COOL = '#3A2C78', WARM = '#FFE48A';
function render(layers, seed = 7) {
  const owner = Array.from({ length: N }, () => Array(N).fill(-1));
  const sx = v => (v + 0.5) / S - 0.5, dx_ = v => Math.floor((v + 0.5) / S);
  layers.forEach((layer, i) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (layer.shape(sx(x), sx(y))) owner[y][x] = i; });
  const at = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? -1 : owner[y][x]);
  const random = rand(seed);
  const grid = Array.from({ length: N }, () => Array(N).fill(null));
  layers.forEach((layer, i) => {
    const [base, rawLight, rawShade, rawLine] = M[layer.mat];
    // Hue-shifted ramp, the way pixel artists shade: shadows lean cool (violet), highlights lean warm (yellow), never grey mud.
    const shade = mix(rawShade, COOL, 0.16), light = mix(rawLight, WARM, 0.18), line = rawLine && mix(rawLine, COOL, 0.14);
    // Outlines a step softer than the material's darkest tone, like the croissant's warm brown rather than black.
    const outline = line && mix(line, shade, 0.45);
    // The croissant's ramp: outline, deep shadow, shadow, base, soft light, light, and a near-white glint.
    const deep = outline ? mix(shade, outline, 0.25) : shade, soft = mix(base, light), glint = mix(light, '#FFFFFF', 0.6);
    let y0 = N, y1 = -1; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (owner[y][x] === i) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const mine = (x, y) => at(x, y) === i;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (!mine(x, y)) continue;
      const X = dx_(x), Y = dx_(y);
      const out = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(x + dx, y + dy) === -1);
      // An edge against a layer drawn earlier (this one sits on top): a light seam like the croissant's, the outline, or a soft shadow.
      const inner = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const o = at(x + dx, y + dy); return o !== -1 && o !== i && o < i; });
      let c = base;
      if (out && outline && layer.outline !== false) c = outline;
      else if (inner && layer.inner !== false) c = layer.inner === 'line' ? outline : layer.inner === 'seam' ? soft : shade;
      else if (!layer.flat) {
        const edge = (dx, dy) => !mine(x + dx, y + dy);
        if (edge(1, 0) || edge(0, 1)) c = deep;
        else if (edge(1, 1) || edge(2, 0) || edge(0, 2) || (layer.gradient !== false && y > y0 + (y1 - y0) * (layer.gradient ?? 0.68))) c = shade;
        else if (edge(-1, 0) || edge(0, -1)) c = light;
        else if (edge(-2, 0) || edge(0, -2) || edge(-1, -1) || y < y0 + (y1 - y0) * 0.3) c = soft;
        // Mottled texture everywhere, a little more where a layer asks for it.
        const speck = layer.speck ?? (DISHWARE.has(layer.mat) ? 0 : 0.1);
        if ((c === base || c === shade || c === soft) && random() < speck) c = c === shade ? base : random() < 0.5 ? soft : shade;
        if (layer.glint && layer.glint(X, Y)) c = glint;
      }
      if (layer.detail) { const d = layer.detail(X, Y, random); if (d) c = d === 'light' ? light : d === 'shade' ? shade : d === 'line' ? outline : d === 'soft' ? soft : d === 'glint' ? glint : d; }
      grid[y][x] = c;
    }
  });
  return grid;
}

// ---- the icons (32 × 32, light from the top left) ----
const bowl = (mat = 'cobalt') => [
  { mat, shape: and(ellipse(16, 17, 14, 12), below(17)), gradient: 0.55, detail: (x, y) => y === 22 ? 'light' : null },
  { mat: 'cobalt', shape: rect(11, 28, 20, 29), gradient: false },
];
const ICONS = {
  breakfast: [
    { mat: 'pan', shape: line(22, 22, 28, 27, 3.2), gradient: false },
    { mat: 'pan', shape: ellipse(14, 15, 13, 12), gradient: 0.6 },
    { mat: 'white', shape: or(ellipse(13, 14, 8, 7), ellipse(17, 17, 6, 5), ellipse(10, 18, 4, 3)), gradient: 0.75, glint: rect(8, 10, 9, 11) },
    { mat: 'yolk', shape: ellipse(14, 15, 4, 4), gradient: 0.6, glint: rect(12, 13, 13, 13) },
  ],
  salads: [
    { mat: 'leafDark', shape: or(ellipse(9, 14, 6, 5), ellipse(23, 14, 6, 5), ellipse(16, 11, 7, 6)) },
    { mat: 'lettuce', shape: or(ellipse(12, 13, 5, 4), ellipse(20, 12, 5, 4), ellipse(16, 15, 6, 3)), detail: (x, y) => (x + y) % 5 === 0 ? 'shade' : null },
    { mat: 'tomato', shape: or(ellipse(9, 15, 3), ellipse(22, 11, 2.6)), glint: or(rect(8, 13, 8, 13), rect(21, 10, 21, 10)) },
    { mat: 'cucumber', shape: or(ellipse(17, 10, 2.8), ellipse(25, 15, 2.6)), detail: (x, y) => (x === 17 && y === 10) || (x === 25 && y === 15) ? 'shade' : null },
    { mat: 'rim', shape: and(ellipse(16, 17, 14, 2.6), below(15)), flat: true, outline: false },
    ...bowl(),
  ],
  soups: [
    { mat: 'steam', shape: or(...[10, 16, 22].map((sx, i) => (x, y) => y >= 2 && y <= 10 && Math.abs(x - (sx + Math.round(Math.sin((y + i * 2) / 1.6) * 1.2))) < 0.9)), flat: true },
    { mat: 'rim', shape: ellipse(16, 17, 14, 4.2), gradient: false },
    { mat: 'soup', shape: ellipse(16, 17, 12, 2.8), gradient: false, detail: (x, y, r) => r() < 0.12 ? (r() < 0.5 ? '#3F9A35' : 'light') : null },
    ...bowl(),
  ],
  bowls: [
    { mat: 'skewer', shape: or(line(18, 3, 24, 14, 1.4), line(21, 2, 26, 14, 1.4)), gradient: false },
    { mat: 'rim', shape: ellipse(16, 16, 14, 4.6), gradient: false },
    { mat: 'seed', shape: and(ellipse(16, 16, 12.5, 3.4), below(15)), speck: 0.35 },
    { mat: 'salmon', shape: or(rect(18, 11, 23, 14), rect(21, 13, 26, 16)), detail: (x, y) => (x + y) % 3 === 0 ? 'light' : null },
    { mat: 'lettuce', shape: or(ellipse(9, 14, 4.5, 3), ellipse(13, 12, 3, 2.5)) },
    { mat: 'white', shape: ellipse(13, 15, 4, 3), gradient: 0.7 },
    { mat: 'yolk', shape: ellipse(13, 15, 2, 1.6), gradient: false },
    { mat: 'chickpea', shape: or(ellipse(20, 17, 1.6), ellipse(23, 18, 1.6), ellipse(17, 18, 1.6)), gradient: false },
    ...bowl(),
  ],
  rice: [
    { mat: 'plate', shape: ellipse(16, 23, 15, 5.5), gradient: 0.6 },
    { mat: 'rice', shape: and(ellipse(16, 22, 10, 12), above(22)), gradient: 0.88, detail: (x, y, r) => r() < 0.22 ? 'shade' : null },
    { mat: 'basil', shape: or(ellipse(15, 9, 2.4, 1.6), ellipse(18, 9, 2.4, 1.6)), gradient: false },
    { mat: 'lettuce', shape: rect(16, 7, 16, 8), gradient: false, outline: false },
  ],
  pasta: [
    { mat: 'plate', shape: ellipse(16, 23, 15, 5.5), gradient: 0.6 },
    { mat: 'pasta', shape: and(ellipse(16, 21, 12, 12), above(23)), gradient: 0.8,
      detail: (x, y) => Math.abs(Math.sin((x + y * 0.7) / 1.35)) < 0.22 ? 'shade' : Math.abs(Math.sin((x - y * 0.5) / 1.7)) < 0.12 ? 'light' : null },
    { mat: 'sauce', shape: or(ellipse(16, 12, 6, 3.6), ellipse(13, 14, 3, 2)), glint: rect(13, 10, 14, 10), speck: 0.18 },
    { mat: 'basil', shape: or(ellipse(18, 10, 2.4, 1.5), ellipse(20, 9, 1.6, 1.2)), gradient: false },
  ],
  grills: [
    { mat: 'skewer', shape: line(4, 28, 28, 4, 1.6), gradient: false },
    ...[[8, 24, 'meat'], [12.5, 19.5, 'pepper'], [17, 15, 'meat'], [21.5, 10.5, 'onion'], [26, 6, 'meat']].map(([cx, cy, mat]) => ({
      mat, shape: poly([[cx - 4.2, cy], [cx, cy - 4.2], [cx + 4.2, cy], [cx, cy + 4.2]]), gradient: 0.6,
      detail: mat === 'meat' ? ((x, y) => (x + y) % 4 === 0 && (x - y) % 2 === 0 ? 'line' : null) : null })),
  ],
  seafood: [
    { mat: 'fish', shape: poly([[2, 9], [8, 16], [2, 23], [5, 16]]), gradient: 0.6 },
    { mat: 'fish', shape: poly([[12, 11], [17, 4], [22, 10]]), gradient: false },
    { mat: 'fish', shape: ellipse(17, 16, 12, 7.5), gradient: 0.62,
      detail: (x, y) => x > 8 && x < 22 && y < 16 && (x + y) % 4 === 0 && (x - y) % 4 === 0 ? 'shade' : null },
    { mat: 'belly', shape: and(ellipse(17, 18, 10, 5), below(18)), gradient: false, inner: false, outline: false },
    { mat: 'pan', shape: rect(23, 13, 24, 14), flat: true, outline: false },
    { mat: 'white', shape: rect(23, 13, 23, 13), flat: true, outline: false },
  ],
  mahshi: [
    { mat: 'plate', shape: ellipse(16, 24, 15, 5), gradient: 0.6 },
    // Vine-leaf rolls: short cylinders with the leaf's veins across them.
    ...[[11.5, 14.5], [20.5, 14.5], [7, 21], [16, 21], [25, 21]].map(([cx, cy]) => ({ mat: 'vine', shape: ellipse(cx, cy, 4.4, 3.4), gradient: 0.66,
      detail: (x, y) => (x - Math.round(cx) + 30) % 3 === 0 && Math.abs(x + 0.5 - cx) < 3.5 && Math.abs(y + 0.5 - cy) < 2.4 ? 'shade' : null })),
  ],
  stews: [
    { mat: 'terracotta', shape: and(ellipse(16, 22, 15, 6), below(20)), gradient: 0.5 },
    { mat: 'clay', shape: poly([[16, 3], [27, 21], [5, 21]]), gradient: false,
      detail: (x, y) => y === 9 || y === 15 ? 'shade' : x < 14 && y > 8 && (x + y) % 6 === 0 ? 'light' : null },
    { mat: 'clay', shape: ellipse(16, 4, 2.6, 2.2), gradient: false },
    { mat: 'terracotta', shape: rect(5, 20, 27, 21), flat: true, inner: 'line', detail: () => 'shade' },
  ],
  // bakery: the owner's croissant reference (scripts/pixel-art/croissant.json); not on Home now.
  sweets: [
    { mat: 'sponge', shape: poly([[2, 18], [26, 10], [30, 18], [30, 27], [2, 27]]), gradient: false,
      detail: (x, y) => y === 21 || y === 22 ? '#F8A9CF' : y >= 25 ? 'shade' : null },
    { mat: 'frosting', shape: or(poly([[2, 18], [26, 10], [30, 18], [30, 19], [2, 19]]), ellipse(10, 19.5, 1.4, 1.6), ellipse(20, 19.5, 1.2, 2), ellipse(27, 19.5, 1.2, 1.4)), gradient: false,
      detail: (x, y) => (x * 7 + y * 3) % 11 === 0 ? '#FFFFFF' : null },
    { mat: 'cherry', shape: ellipse(24, 9, 3.2), glint: rect(23, 7, 23, 7) },
    { mat: 'basil', shape: line(25, 6, 28, 2, 1.2), flat: true, outline: false },
  ],
  vegan: [
    { mat: 'avocado', shape: or(ellipse(16, 20, 10.5, 10), ellipse(16, 11, 7, 8)), gradient: 0.62 },
    { mat: 'flesh', shape: or(ellipse(16, 20, 8.4, 8), ellipse(16, 11.5, 5.2, 6.3)), gradient: 0.8, inner: 'seam', speck: 0.04 },
    { mat: 'pit', shape: ellipse(16, 20.5, 4.4, 4.6), gradient: 0.55, glint: rect(14, 18, 14, 18) },
    { mat: 'basil', shape: or(line(16, 3, 19, 0.8, 1.2), ellipse(21, 2.4, 2.6, 1.4)), gradient: false, outline: false },
  ],
  smoothies: [
    { mat: 'glass', shape: poly([[7, 8], [25, 8], [23, 30], [9, 30]]), gradient: false },
    { mat: 'smoothie', shape: poly([[8.2, 12], [23.8, 12], [22.2, 28.6], [9.8, 28.6]]), gradient: 0.7, outline: false, glint: rect(10, 15, 10, 25),
      detail: (x, y, r) => y > 13 && r() < 0.05 ? 'shade' : null, speck: 0.04 },
    { mat: 'white', shape: and(or(ellipse(11, 11.5, 3.6, 2.4), ellipse(16.5, 10.8, 4, 2.6), ellipse(21.5, 11.5, 3.4, 2.3)), (x, y) => y >= 9 && x >= 8 && x <= 23), gradient: false, outline: false, speck: 0 },
    { mat: 'straw', shape: line(13, 23, 9, 0.6, 1.8), gradient: false },
    { mat: 'cherry', shape: poly([[19.5, 6.5], [28.5, 6.5], [27, 11], [24, 14], [21, 11]]), gradient: 0.6, glint: rect(22, 7, 22, 7),
      detail: (x, y) => (x * 3 + y * 5) % 7 === 0 && y > 7 ? '#FFE27A' : null },
    { mat: 'basil', shape: or(ellipse(22.5, 5.6, 2.4, 1.3), ellipse(25.5, 5.6, 2.4, 1.3), rect(24, 3.5, 24, 5)), gradient: false, outline: false },
  ],
  drinks: [
    { mat: 'glass', shape: poly([[7, 7], [25, 7], [23, 29], [9, 29]]), gradient: false },
    { mat: 'drink', shape: poly([[8.2, 12], [23.8, 12], [22.2, 27.6], [9.8, 27.6]]), gradient: 0.7, outline: false, glint: rect(10, 13, 10, 24) },
    { mat: 'ice', shape: or(rect(12, 13, 15, 16), rect(17, 15, 20, 18)), gradient: false, inner: 'line' },
    { mat: 'lemon', shape: ellipse(24, 7, 4.6, 4.6), gradient: false, detail: (x, y) => x === 24 || y === 7 || Math.abs(x - 24) === Math.abs(y - 7) ? 'light' : null },
    { mat: 'straw', shape: line(14, 22, 10, 2, 1.8), gradient: false },
  ],
};

// ---- kitchen shelf sprites: one per food type, same light and outline as the dishes ----
const bottle = (x0, x1, neck0, neck1, top, shoulder, bottom) => or(rect(neck0, top, neck1, shoulder), poly([[neck0, shoulder], [neck1, shoulder], [x1, shoulder + 4], [x1, bottom], [x0, bottom], [x0, shoulder + 4]]));
const SHELF = {
  carrot: [
    { mat: 'basil', shape: or(line(16, 9, 11, 2, 2.2), line(17, 9, 17, 1, 2.2), line(18, 9, 23, 3, 2.2)), gradient: false },
    { mat: 'carrot', shape: poly([[9, 9], [24, 9], [18, 31], [15, 31]]), gradient: 0.75, detail: (x, y) => y % 5 === 2 && x > 11 && x < 17 ? 'shade' : null, glint: rect(11, 11, 12, 12) },
  ],
  apple: [
    { mat: 'skewer', shape: line(16, 10, 17, 3, 1.8), gradient: false },
    { mat: 'basil', shape: ellipse(21.5, 5.5, 4, 2.2), gradient: false },
    { mat: 'apple', shape: or(ellipse(12, 19, 9, 10), ellipse(20, 19, 9, 10)), gradient: 0.62, glint: or(rect(8, 13, 9, 14), rect(10, 12, 10, 12)) },
  ],
  milk: [
    { mat: 'white', shape: or(rect(8, 11, 24, 30), poly([[8, 11], [16, 4], [24, 11]])), gradient: 0.7, speck: 0, detail: (x, y) => y === 11 ? 'shade' : null },
    { mat: 'cobalt', shape: rect(8, 17, 24, 25), gradient: false, detail: (x, y) => y === 21 && x > 10 && x < 22 ? 'light' : null },
    { mat: 'drink', shape: rect(14, 2, 18, 5), gradient: false },
  ],
  eggs: [
    { mat: 'shell', shape: ellipse(11.5, 17, 7, 9), gradient: 0.66, glint: rect(8, 11, 8, 12) },
    { mat: 'shell', shape: ellipse(20.5, 20, 7.5, 9.5), gradient: 0.66, glint: rect(17, 14, 17, 15) },
  ],
  steak: [
    { mat: 'steak', shape: or(ellipse(14, 17, 12, 9), ellipse(23, 21, 6, 6)), gradient: 0.7, speck: 0.12,
      detail: (x, y) => ((x * 2 + y) % 9 === 0 && y > 11) ? '#F7D7D0' : null },
    { mat: 'white', shape: ellipse(10, 15, 2.6, 2.4), gradient: false },
  ],
  drumstick: [
    { mat: 'rim', shape: or(line(18, 18, 26, 26, 3), ellipse(28, 25, 2.4), ellipse(25, 28.5, 2.4)), gradient: false },
    { mat: 'roast', shape: or(ellipse(12, 12, 10, 9), line(12, 12, 20, 20, 8)), gradient: 0.6, glint: or(rect(7, 7, 8, 8), rect(9, 6, 9, 6)), speck: 0.16 },
  ],
  fish: ICONS.seafood,
  bread: [
    { mat: 'bread', shape: or(ellipse(16, 15, 14, 8.5), rect(2, 15, 30, 27)), gradient: 0.72, glint: rect(7, 9, 8, 9),
      detail: (x, y) => y >= 8 && y <= 15 && x > 4 && x < 28 && (x - y + 40) % 7 === 0 ? 'line' : null },
  ],
  can: [
    { mat: 'tin', shape: or(rect(8, 7, 24, 29), ellipse(16, 7, 8, 2.2)), gradient: false, detail: (x, y) => x === 10 ? 'light' : x === 22 ? 'shade' : y === 8 ? 'shade' : null },
    { mat: 'lemon', shape: rect(8, 12, 24, 23), gradient: false, inner: 'line',
      detail: (x, y) => (x % 5 === 1 || x % 5 === 2) && y % 4 === 2 && x > 9 && x < 23 ? '#9A4A24' : null },
  ],
  cupcake: [
    { mat: 'straw', shape: poly([[7, 18], [25, 18], [22, 30], [10, 30]]), gradient: false, detail: x => x % 3 === 0 ? 'shade' : null },
    { mat: 'frosting', shape: or(ellipse(16, 16, 10, 4.6), ellipse(16, 12, 7, 4), ellipse(16, 8.5, 3.6, 2.6)), gradient: 0.8, glint: rect(11, 10, 12, 10),
      detail: (x, y) => (x * 5 + y * 3) % 13 === 0 ? '#FFE27A' : null },
    { mat: 'cherry', shape: ellipse(16, 5, 2.6), glint: rect(15, 4, 15, 4) },
  ],
  bottle: [
    { mat: 'glass', shape: bottle(8, 24, 13, 19, 4, 9, 30), gradient: false },
    { mat: 'juice', shape: and(bottle(9.2, 22.8, 14, 18, 4, 9, 28.8), below(15)), gradient: 0.85, outline: false, glint: rect(10, 16, 10, 26), speck: 0.04 },
    { mat: 'cobalt', shape: rect(13, 1, 19, 4), gradient: false },
  ],
  spice: [
    { mat: 'glass', shape: rect(9, 9, 23, 30), gradient: false },
    { mat: 'paprika', shape: rect(10.2, 14, 21.8, 28.8), outline: false, speck: 0.35 },
    { mat: 'white', shape: rect(11, 18, 21, 23), flat: true, outline: false, detail: (x, y) => y === 20 && x > 12 && x < 20 ? '#C8401E' : null },
    { mat: 'pan', shape: rect(8, 4, 24, 9), gradient: false, detail: x => x % 3 === 0 ? 'shade' : null },
  ],
  sauce: [
    { mat: 'white', shape: or(rect(13, 4, 19, 10), rect(15, 1, 17, 4)), gradient: false, speck: 0 },
    { mat: 'sauce', shape: poly([[10, 10], [22, 10], [24, 14], [24, 30], [8, 30], [8, 14]]), gradient: 0.7, glint: rect(10, 14, 10, 27) },
    { mat: 'lemon', shape: rect(10, 17, 22, 23), gradient: false, inner: 'line', detail: (x, y) => y === 20 && x > 12 && x < 20 ? '#3F9A35' : null },
  ],
  oil: [
    { mat: 'skewer', shape: rect(14, 0, 18, 2), gradient: false },
    { mat: 'glass', shape: bottle(10, 22, 14, 18, 2, 9, 31), gradient: false },
    { mat: 'oil', shape: and(bottle(11.2, 20.8, 15, 17, 2, 9, 29.8), below(12)), gradient: 0.85, outline: false, glint: rect(12, 14, 12, 27), speck: 0.03 },
    { mat: 'basil', shape: ellipse(16, 21, 3, 3.6), gradient: false },
  ],
  nuts: [
    { mat: 'nut', shape: ellipse(11.5, 18, 6.5, 9), gradient: 0.66, speck: 0.3, glint: rect(9, 12, 9, 13) },
    { mat: 'nut', shape: ellipse(21, 15, 6.5, 9), gradient: 0.66, speck: 0.3, glint: rect(18, 9, 18, 10) },
  ],
  jar: [
    { mat: 'glass', shape: or(rect(8, 9, 24, 30), ellipse(16, 30, 8, 1)), gradient: false },
    { mat: 'chickpea', shape: rect(9.2, 13, 22.8, 28.8), outline: false, speck: 0.3, detail: (x, y) => (x + y * 3) % 5 === 0 ? 'shade' : null },
    { mat: 'cobalt', shape: rect(7, 4, 25, 9), gradient: false, detail: x => x % 3 === 0 ? 'shade' : null },
  ],
};


// ---- food-specific sprites: what each food looks like in real life; the category sprites above stay as fallbacks ----
const grapes = [[11, 11], [17, 10], [23, 12], [14, 16], [20, 16], [11, 21], [17, 21], [14, 26]];
const jar = (fill, lid) => [
  { mat: 'glass', shape: or(rect(7, 10, 25, 30), ellipse(16, 30, 9, 1)), gradient: false },
  { mat: fill, shape: rect(8.2, 13, 23.8, 28.8), outline: false, gradient: 0.8, glint: rect(9, 14, 9, 26), speck: 0.06 },
  ...(lid ? [lid] : []),
];
Object.assign(SHELF, {
  // Vegetables
  leafy: [
    { mat: 'leafDark', shape: or(ellipse(16, 19, 13, 11), ellipse(9, 13, 6, 6), ellipse(23, 13, 6, 6)), gradient: 0.7 },
    { mat: 'lettuce', shape: or(ellipse(16, 19, 9, 8), ellipse(16, 12, 6, 5)), gradient: 0.75, detail: (x, y) => x === 16 && y > 9 && y < 26 ? 'light' : (Math.abs(x - 16) === 26 - y && y > 18) ? 'shade' : null },
  ],
  tomato: [
    { mat: 'tomato', shape: ellipse(16, 18, 12.5, 11), gradient: 0.62, glint: or(rect(9, 11, 10, 12), rect(11, 10, 11, 10)) },
    { mat: 'basil', shape: or(ellipse(12, 8, 4, 1.6), ellipse(20, 8, 4, 1.6), ellipse(16, 7, 1.8, 3.5)), gradient: false },
  ],
  onion: [
    { mat: 'onionSkin', shape: or(ellipse(16, 19, 11.5, 10), poly([[11, 13], [21, 13], [16, 2]])), gradient: 0.65, speck: 0.06,
      detail: (x, y) => (x === 12 || x === 20) && y > 12 && y < 27 ? 'shade' : x === 16 && y > 9 && y < 28 ? 'soft' : null, glint: rect(9, 15, 10, 16) },
    { mat: 'skewer', shape: or(line(14, 29, 13, 31.5, 1), line(16, 29, 16, 31.5, 1), line(18, 29, 19, 31.5, 1)), gradient: false, outline: false },
  ],
  garlic: [
    { mat: 'garlic', shape: or(ellipse(16, 20, 11.5, 9.5), poly([[12.5, 13], [19.5, 13], [16, 3]])), gradient: 0.7, speck: 0.03,
      detail: (x, y) => (x === 11 || x === 21) && y > 14 && y < 27 ? 'shade' : x === 16 && y > 12 && y < 29 ? 'shade' : null, glint: rect(8, 17, 8, 19) },
  ],
  potato: [
    { mat: 'potato', shape: or(ellipse(14, 17, 12, 9), ellipse(20, 19.5, 9, 7.5)), gradient: 0.66, speck: 0.2, glint: rect(7, 13, 8, 13),
      detail: (x, y) => (x === 10 && y === 15) || (x === 19 && y === 13) || (x === 22 && y === 21) || (x === 13 && y === 22) ? 'line' : null },
  ],
  pepper: [
    { mat: 'basil', shape: or(rect(15, 3, 17, 9), ellipse(16, 9.5, 5.5, 2)), gradient: false },
    { mat: 'sauce', shape: or(ellipse(11, 20, 7, 10), ellipse(21, 20, 7, 10), ellipse(16, 21, 6, 10)), gradient: 0.62, glint: rect(8, 14, 8, 18),
      detail: (x, y) => (x === 13 || x === 19) && y > 13 && y < 29 ? 'shade' : null },
  ],
  cucumber: [
    { mat: 'cucumberDark', shape: line(6, 26, 25, 7, 9.5), gradient: false, speck: 0.12, detail: (x, y, r) => r() < 0.06 ? 'light' : null },
    { mat: 'cucumber', shape: ellipse(25.5, 6.5, 3.6), gradient: false, detail: (x, y) => x === 25 && y === 6 ? 'shade' : null },
  ],
  eggplant: [
    { mat: 'eggplant', shape: or(ellipse(19, 20, 10, 10), line(11, 11, 19, 20, 10.5)), gradient: 0.6, glint: or(rect(10, 12, 11, 13), rect(12, 11, 12, 11)) },
    { mat: 'basil', shape: or(ellipse(9.5, 9, 5, 3.2), line(8, 8, 4, 3, 2)), gradient: false },
  ],
  broccoli: [
    { mat: 'cucumber', shape: poly([[12.5, 17], [19.5, 17], [18.5, 30], [13.5, 30]]), gradient: false },
    { mat: 'broccoli', shape: or(ellipse(9.5, 14, 6.5), ellipse(16, 9.5, 7.5), ellipse(22.5, 14, 6.5), ellipse(16, 16.5, 6.5)), gradient: 0.78, speck: 0.4 },
  ],
  corn: [
    { mat: 'corn', shape: ellipse(16, 15, 6.8, 13.5), gradient: false, detail: (x, y) => (x + y) % 2 === 0 ? 'light' : null },
    { mat: 'lettuce', shape: or(poly([[7, 31], [5, 13], [14, 24]]), poly([[25, 31], [27, 13], [18, 24]]), poly([[9, 31], [16, 21], [23, 31]])), gradient: 0.7 },
  ],
  mushroom: [
    { mat: 'white', shape: or(rect(12.5, 15, 19.5, 29), ellipse(16, 29, 4.5, 1.6)), gradient: false, speck: 0 },
    { mat: 'mushroom', shape: and(ellipse(16, 16.5, 14, 12), above(16)), gradient: false, glint: or(rect(8, 9, 9, 10), rect(10, 8, 10, 8)),
      detail: (x, y) => (x === 11 && y === 12) || (x === 20 && y === 9) || (x === 22 && y === 13) || (x === 15 && y === 7) ? '#F7E2C8' : null },
  ],
  peas: [
    { mat: 'pepper', shape: and(or(ellipse(16, 17, 14.5, 6.5)), not(and(ellipse(16, 13, 13, 4), above(14)))), gradient: 0.6 },
    { mat: 'lettuce', shape: or(ellipse(8.5, 16, 3), ellipse(14.5, 15.5, 3.2), ellipse(20.5, 15.5, 3.2), ellipse(26, 16, 2.6)), gradient: 0.7,
      glint: or(rect(7, 14, 7, 14), rect(13, 14, 13, 14), rect(19, 14, 19, 14)) },
    { mat: 'basil', shape: line(29, 16, 31, 12, 1.4), gradient: false, outline: false },
  ],
  avocado: ICONS.vegan,
  pumpkin: [
    { mat: 'vine', shape: or(rect(15, 3, 17.5, 9), line(17, 4, 21, 2, 1.4)), gradient: false },
    { mat: 'pumpkin', shape: or(ellipse(10, 19.5, 7.5, 10), ellipse(22, 19.5, 7.5, 10), ellipse(16, 19.5, 7, 11)), gradient: 0.66, glint: rect(7, 14, 7, 16),
      detail: (x, y) => (x === 12 || x === 20) && y > 11 && y < 29 ? 'shade' : null },
  ],
  // A sprig, not a bunch: one stem with pointed leaves in pairs, so it can't be mistaken for broccoli.
  herbs: [
    { mat: 'basil', shape: line(9, 30, 22, 3, 1.5), gradient: false },
    ...[[11.5, 25], [14, 19.5], [16.6, 14], [19.2, 8.6]].flatMap(([x, y], i) => [
      { mat: 'lettuce', shape: poly([[x, y], [x - 6, y - 2.5 + i * 0.2], [x - 9.5, y - 6.5], [x - 3, y - 4]]), gradient: false, detail: () => 'soft' },
      { mat: 'lettuce', shape: poly([[x, y], [x + 6.5, y + 0.5], [x + 10, y - 3], [x + 3.5, y - 3.5]]), gradient: false },
    ]),
    { mat: 'lettuce', shape: poly([[21.5, 4.5], [20, -1], [25, 1]]), gradient: false },
  ],
  // Fruit
  banana: [
    { mat: 'banana', shape: and(ellipse(16, 11, 14.5, 17), not(ellipse(18, 4, 14, 15.5)), below(6)), gradient: 0.55, glint: rect(8, 20, 10, 21) },
    { mat: 'skewer', shape: or(rect(2, 9, 4.5, 12)), gradient: false },
  ],
  lemon: [
    { mat: 'lemon', shape: or(ellipse(16, 17, 12, 9), ellipse(4.5, 17, 2.4, 1.8), ellipse(27.5, 17, 2.4, 1.8)), gradient: 0.65, speck: 0.15, glint: rect(10, 12, 12, 12) },
    { mat: 'basil', shape: ellipse(19, 7.5, 4.5, 2), gradient: false },
  ],
  orange: [
    { mat: 'citrus', shape: ellipse(16, 18, 12.5, 12.5), gradient: 0.62, speck: 0.16, glint: or(rect(9, 11, 10, 12), rect(11, 10, 11, 10)) },
    { mat: 'basil', shape: or(ellipse(20.5, 5.5, 4.5, 2)), gradient: false },
    { mat: 'skewer', shape: rect(15.5, 4, 16.5, 6.5), gradient: false, outline: false },
  ],
  strawberry: [
    { mat: 'berry', shape: or(ellipse(16, 14, 12.5, 6.5), poly([[3.5, 14], [28.5, 14], [21, 25], [16, 31], [11, 25]])), gradient: 0.72, glint: rect(8, 13, 9, 14),
      detail: (x, y) => y > 14 && (x * 2 + y * 3) % 7 === 0 ? '#FFE27A' : null },
    { mat: 'basil', shape: or(ellipse(10.5, 9, 5.5, 2), ellipse(21.5, 9, 5.5, 2), ellipse(16, 8, 2.2, 4)), gradient: false },
  ],
  grapes: [
    { mat: 'basil', shape: or(line(17, 8, 18, 2, 1.4), ellipse(22, 4, 4, 2)), gradient: false },
    ...grapes.map(([cx, cy]) => ({ mat: 'grape', shape: ellipse(cx, cy, 3.6), gradient: 0.7, inner: 'line', glint: rect(cx - 2, cy - 2, cx - 2, cy - 2) })),
  ],
  cherry: [
    { mat: 'basil', shape: or(line(10, 19, 18, 3, 1.3), line(22, 20, 18, 3, 1.3), ellipse(22, 4, 4, 1.8)), gradient: false },
    { mat: 'cherry', shape: ellipse(10, 23, 6), gradient: 0.62, glint: rect(7, 20, 7, 21) },
    { mat: 'cherry', shape: ellipse(22, 24, 6), gradient: 0.62, glint: rect(19, 21, 19, 22) },
  ],
  watermelon: [
    { mat: 'rind', shape: and(ellipse(16, 8, 15.5, 19), below(8)), gradient: false, detail: (x, y) => (x + y) % 4 === 0 ? 'shade' : null },
    { mat: 'white', shape: and(ellipse(16, 8, 13.5, 17), below(8)), flat: true, outline: false },
    { mat: 'melon', shape: and(ellipse(16, 8, 12, 15.5), below(8)), gradient: false, outline: false, speck: 0.05,
      detail: (x, y) => y > 10 && x % 5 === 1 && y % 5 === 2 ? '#2A1208' : null },
  ],
  dates: [
    { mat: 'pit', shape: ellipse(10, 19, 4.5, 7.5), gradient: 0.65, speck: 0.2, glint: rect(8, 14, 8, 15) },
    { mat: 'pit', shape: ellipse(22, 19.5, 4.5, 7.5), gradient: 0.65, speck: 0.2, glint: rect(20, 14, 20, 15) },
    { mat: 'pit', shape: ellipse(16, 16, 4.5, 8), gradient: 0.65, speck: 0.2, glint: rect(14, 11, 14, 12) },
  ],
  pineapple: [
    { mat: 'basil', shape: or(poly([[16, 1], [19, 11], [13, 11]]), poly([[9, 3], [16, 11], [12, 12]]), poly([[23, 3], [20, 12], [16, 11]])), gradient: false },
    { mat: 'pineapple', shape: ellipse(16, 21, 9.5, 10), gradient: 0.65, speck: 0.08,
      detail: (x, y) => (x + y) % 4 === 0 || (x - y + 40) % 4 === 0 ? 'shade' : (x + y) % 4 === 2 && (x - y + 40) % 4 === 2 ? 'light' : null },
  ],
  peach: [
    { mat: 'peach', shape: or(ellipse(13, 19, 9.5, 10.5), ellipse(19.5, 19, 9.5, 10.5)), gradient: 0.62, speck: 0.06, glint: rect(8, 13, 9, 14),
      detail: (x, y) => x === 16 && y > 10 && y < 22 ? 'shade' : x > 19 && y > 15 && (x + y) % 9 === 0 ? '#E8605A' : null },
    { mat: 'basil', shape: ellipse(21, 6.5, 4.5, 2), gradient: false },
  ],
  // Dairy
  cheese: [
    { mat: 'cheese', shape: poly([[3, 20], [29, 11], [29, 26], [3, 28]]), gradient: false,
      detail: (x, y) => ((x - 8) ** 2 + (y - 23) ** 2 < 3) || ((x - 17) ** 2 + (y - 21) ** 2 < 4) || ((x - 25) ** 2 + (y - 20) ** 2 < 2) ? 'shade' : null },
    { mat: 'cheese', shape: poly([[3, 20], [21, 7], [29, 11]]), gradient: false, inner: 'seam', detail: () => 'light' },
  ],
  butter: [
    { mat: 'butter', shape: rect(3, 15, 23, 26), gradient: false },
    { mat: 'butter', shape: poly([[3, 15], [9, 9], [29, 9], [23, 15]]), gradient: false, inner: 'seam', detail: () => 'light' },
    { mat: 'butter', shape: poly([[23, 15], [29, 9], [29, 20], [23, 26]]), gradient: false, inner: 'line', detail: () => 'shade' },
    { mat: 'white', shape: rect(3, 15, 12, 26), gradient: false, speck: 0, inner: 'line', detail: (x, y) => y === 19 || y === 22 ? '#2F4FD8' : null },
  ],
  yogurt: [
    { mat: 'white', shape: poly([[6, 10], [26, 10], [23.5, 30], [8.5, 30]]), gradient: false, speck: 0 },
    { mat: 'drink', shape: poly([[6.6, 15], [25.4, 15], [24.6, 23], [7.4, 23]]), gradient: false, outline: false, detail: (x, y) => y === 19 && x > 10 && x < 22 ? 'light' : null },
    { mat: 'tin', shape: rect(5, 7, 27, 10), gradient: false },
  ],
  icecream: [
    { mat: 'cone', shape: poly([[9, 15], [23, 15], [16, 31]]), gradient: false, detail: (x, y) => (x + y) % 3 === 0 || (x - y + 30) % 3 === 0 ? 'shade' : null },
    { mat: 'frosting', shape: or(ellipse(16, 11.5, 8.5, 7.5), ellipse(10, 15, 3, 2), ellipse(22, 15, 3, 2)), gradient: 0.75, glint: rect(11, 7, 12, 8) },
    { mat: 'cherry', shape: ellipse(16, 3.5, 2.4), glint: rect(15, 2, 15, 2) },
  ],
  // Meat, fish
  mince: [
    { mat: 'white', shape: or(rect(2, 17, 30, 27)), gradient: false, speck: 0, detail: (x, y) => y === 26 ? 'shade' : null },
    { mat: 'steak', shape: and(ellipse(16, 18, 12, 7), above(21)), gradient: false, speck: 0.45, detail: (x, y) => (x + y * 2) % 5 === 0 ? 'light' : null },
  ],
  shrimp: [
    { mat: 'salmon', shape: and(ellipse(16, 15, 12, 12), not(ellipse(19, 16, 6, 7)), below(6)), gradient: 0.7,
      detail: (x, y) => (Math.round(Math.atan2(y - 15, x - 16) * 4) % 2 === 0) ? 'light' : null },
    { mat: 'salmon', shape: poly([[19, 22], [27, 22], [25, 29], [21, 27]]), gradient: false, detail: () => 'shade' },
    { mat: 'pan', shape: rect(7, 9, 8, 10), flat: true, outline: false },
  ],
  // Grains and bakery
  pasta: [
    { mat: 'pasta', shape: or(poly([[2, 7], [16, 15], [2, 25]]), poly([[30, 7], [16, 15], [30, 25]])), gradient: false,
      detail: (x, y) => (x < 9 || x > 22) && x % 2 === 0 ? 'shade' : (x < 9 || x > 22) && x % 2 === 1 ? 'light' : null },
    { mat: 'pasta', shape: ellipse(16, 15.5, 3.4, 4.6), gradient: 0.6, detail: (x, y) => y % 2 === 0 ? 'shade' : null },
  ],
  rice: ICONS.rice,
  flour: [
    { mat: 'burlap', shape: or(poly([[7, 10], [25, 10], [27.5, 30], [4.5, 30]]), poly([[10, 3], [22, 3], [19, 10], [13, 10]])), gradient: 0.85, speck: 0.15 },
    { mat: 'cobalt', shape: rect(11, 9, 21, 11), gradient: false },
    { mat: 'white', shape: rect(9, 16, 23, 25), flat: true, inner: 'line', speck: 0,
      detail: (x, y) => x === 16 && y > 17 && y < 24 ? '#C79A4E' : (Math.abs(x - 16) === 1 && y % 2 === 0 && y > 17 && y < 23) ? '#C79A4E' : null },
  ],
  oats: [
    { mat: 'cobalt', shape: rect(7, 4, 25, 30), gradient: false, detail: x => x === 9 ? 'light' : null },
    { mat: 'white', shape: ellipse(16, 18, 7, 8), flat: true, inner: 'line', speck: 0 },
    { mat: 'chickpea', shape: and(ellipse(16, 19, 5, 6), below(17)), gradient: false, speck: 0.5, outline: false },
  ],
  flatbread: [
    { mat: 'bread', shape: ellipse(16, 14, 14, 7.5), gradient: false, speck: 0.12 },
    { mat: 'bread', shape: ellipse(16, 20, 14, 8), gradient: false, inner: 'line', speck: 0.12,
      detail: (x, y, r) => r() < 0.07 ? 'shade' : null },
  ],
  beans: [
    { mat: 'burlap', shape: poly([[6, 14], [26, 14], [28.5, 30], [3.5, 30]]), gradient: 0.85, speck: 0.15 },
    { mat: 'jam', shape: and(ellipse(16, 14.5, 10.5, 6), above(15)), gradient: false, speck: 0,
      detail: (x, y) => (x + y) % 3 === 0 ? 'light' : (x * 2 + y) % 5 === 0 ? 'line' : null },
    { mat: 'burlap', shape: and(ellipse(16, 15, 11.5, 2.5), below(14)), gradient: false, detail: () => 'light' },
  ],
  // Sweets
  honey: [
    ...jar('honey', { mat: 'white', shape: or(poly([[5, 10], [27, 10], [24, 6], [8, 6]]), rect(5, 10, 27, 11)), gradient: false, speck: 0, detail: (x, y) => (x + y) % 2 === 0 ? '#F590C2' : null }),
    { mat: 'skewer', shape: or(line(19, 8, 26, 1, 1.6)), gradient: false },
    { mat: 'white', shape: rect(10.5, 18, 21.5, 24), flat: true, inner: 'line', speck: 0, detail: (x, y) => y === 21 && x > 12 && x < 20 ? '#C97A10' : null },
  ],
  chocolate: [
    { mat: 'choc', shape: rect(6, 3, 26, 22), gradient: false, speck: 0,
      detail: (x, y) => x % 6 === 0 || y % 6 === 3 ? 'shade' : (x % 6 === 1 || y % 6 === 4) ? 'light' : null },
    { mat: 'drink', shape: rect(5, 16, 27, 30), gradient: false, detail: (x, y) => y === 17 ? 'light' : y === 23 && x > 8 && x < 24 ? '#FFFFFF' : null },
    { mat: 'tin', shape: poly([[5, 16], [27, 16], [25, 13], [20, 15], [14, 12], [8, 15]]), gradient: false },
  ],
  jam: jar('jam', { mat: 'tomato', shape: rect(5, 5, 27, 10), gradient: false, speck: 0, detail: (x, y) => (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0 ? '#FFFFFF' : null }),
  cookie: [
    { mat: 'cookie', shape: ellipse(16, 16, 13.5), gradient: 0.7, speck: 0.15, glint: rect(9, 8, 10, 8),
      detail: (x, y) => (x * 7 + y * 13) % 17 === 0 ? '#4A2414' : null },
  ],
  cake: ICONS.sweets,
  doughnut: [
    { mat: 'bread', shape: and(ellipse(16, 17.5, 13.5, 11), not(ellipse(16, 17, 4.5, 3.5))), gradient: 0.6 },
    { mat: 'frosting', shape: and(ellipse(16, 15.5, 12, 9), not(ellipse(16, 16.5, 5.5, 4.5))), gradient: false,
      detail: (x, y) => (x * 5 + y * 7) % 13 === 0 ? '#FFFFFF' : (x * 3 + y * 11) % 17 === 0 ? '#2F4FD8' : (x * 11 + y * 5) % 19 === 0 ? '#F8E45C' : null },
  ],
  sugar: [
    { mat: 'white', shape: rect(4, 18, 15, 29), gradient: false, speck: 0.3, detail: (x, y) => x === 15 || y === 29 ? 'shade' : null },
    { mat: 'white', shape: rect(17, 18, 28, 29), gradient: false, speck: 0.3, detail: (x, y) => x === 28 || y === 29 ? 'shade' : null },
    { mat: 'white', shape: rect(10, 6, 21, 17), gradient: false, speck: 0.3, detail: (x, y) => x === 21 || y === 17 ? 'shade' : null },
  ],
  // Drinks
  coffee: [
    { mat: 'steam', shape: or(...[12, 18].map(sx => (x, y) => y >= 1 && y <= 6 && Math.abs(x - (sx + Math.round(Math.sin(y / 1.4)))) < 0.9)), flat: true },
    { mat: 'drink', shape: or(rect(5, 9, 23, 29), and(ellipse(25, 19, 5.5, 6.5), not(ellipse(25, 19, 2.6, 3.6)))), gradient: false, glint: rect(7, 12, 7, 25) },
    { mat: 'coffee', shape: rect(6.2, 9.5, 21.8, 11.5), gradient: false, outline: false, detail: (x, y) => y === 10 ? 'light' : null },
  ],
  tea: [
    { mat: 'glass', shape: or(poly([[6, 9], [24, 9], [22, 29], [8, 29]]), and(ellipse(25, 18, 5, 6), not(ellipse(25, 18, 2.4, 3.4)))), gradient: false },
    { mat: 'tea', shape: poly([[7.2, 13], [22.8, 13], [21, 27.8], [9, 27.8]]), gradient: 0.8, outline: false, glint: rect(9, 14, 9, 25) },
    { mat: 'white', shape: or(line(18, 9, 20, 3, 0.8), rect(18, 1, 23, 5)), gradient: false, speck: 0, detail: (x, y) => y === 3 && x > 19 && x < 23 ? '#E8307F' : null },
  ],
  soda: [
    { mat: 'canred', shape: or(rect(8, 6, 24, 29), ellipse(16, 29, 8, 1.4)), gradient: false, glint: rect(10, 9, 10, 26),
      detail: (x, y) => Math.abs(y - (17 + Math.round(Math.sin(x / 2.2) * 2))) < 1 ? '#FFFFFF' : x === 22 ? 'shade' : null },
    { mat: 'tin', shape: or(rect(9, 3, 23, 6), ellipse(16, 3, 7, 1.4)), gradient: false },
  ],
  water: [
    { mat: 'water', shape: bottle(9, 23, 13, 19, 5, 10, 30), gradient: false, glint: rect(11, 15, 11, 27),
      detail: (x, y) => y === 18 || y === 24 ? 'shade' : null },
    { mat: 'white', shape: rect(9.2, 19, 22.8, 23), flat: true, outline: false, speck: 0, detail: (x, y) => y === 21 && x > 12 && x < 20 ? '#2F4FD8' : null },
    { mat: 'cobalt', shape: rect(12.5, 1, 19.5, 5), gradient: false },
  ],
  // Pantry staples
  salt: [
    { mat: 'glass', shape: rect(9, 12, 23, 30), gradient: false },
    { mat: 'white', shape: rect(10.2, 15, 21.8, 28.8), outline: false, speck: 0.3, gradient: false },
    { mat: 'tin', shape: or(and(ellipse(16, 12, 8, 7), above(12)), rect(8, 11, 24, 13)), gradient: false,
      detail: (x, y) => y < 10 && (x === 13 || x === 16 || x === 19) && y % 2 === 0 ? 'line' : null },
  ],
  tofu: [
    { mat: 'tofu', shape: rect(4, 14, 22, 27), gradient: false },
    { mat: 'tofu', shape: poly([[4, 14], [10, 8], [28, 8], [22, 14]]), gradient: false, inner: 'seam', detail: () => 'light' },
    { mat: 'tofu', shape: poly([[22, 14], [28, 8], [28, 21], [22, 27]]), gradient: false, inner: 'line', detail: () => 'shade' },
  ],
});


// ---- kitchen decor: the things that make the room feel lived in (not food, never tappable on their own) ----
Object.assign(SHELF, {
  plant: [
    { mat: 'leafDark', shape: or(ellipse(9, 11, 5, 3.4), ellipse(23, 10, 5, 3.4), ellipse(16, 6, 4, 4.5), ellipse(27, 21, 3.4, 4.5), line(22, 15, 27, 18, 1.4)), gradient: false, speck: 0.08 },
    { mat: 'lettuce', shape: or(ellipse(12, 15, 4.4, 3), ellipse(20, 14.5, 4.4, 3), ellipse(16, 11, 3, 3.6)), gradient: false, detail: (x, y) => x === 16 && y > 8 && y < 14 ? 'shade' : null },
    { mat: 'terracotta', shape: or(poly([[9, 21], [23, 21], [21, 31], [11, 31]]), rect(8, 18.5, 24, 21.5)), gradient: false, inner: 'line', detail: (x, y) => y === 19 ? 'light' : x === 21 ? 'shade' : null },
  ],
  fruitbowl: [
    { mat: 'tomato', shape: ellipse(10.5, 15, 4.6), glint: rect(9, 13, 9, 13) },
    { mat: 'citrus', shape: ellipse(21, 14.5, 4.8), glint: rect(19, 12, 19, 12), speck: 0.16 },
    { mat: 'banana', shape: and(ellipse(16, 8, 9, 10), not(ellipse(17, 4, 8.5, 9.5)), below(9)), gradient: 0.6 },
    { mat: 'cobalt', shape: and(ellipse(16, 18, 14, 10), below(18)), gradient: 0.55, detail: (x, y) => y === 22 ? 'light' : null },
    { mat: 'cobalt', shape: rect(11, 27, 21, 29), gradient: false },
  ],
  kettle: [
    { mat: 'mint', shape: and(ellipse(16, 14, 9, 9), not(ellipse(16, 14, 7, 7.5)), above(13)), gradient: false },
    { mat: 'mint', shape: poly([[24, 21], [31, 14], [31, 16], [26, 25]]), gradient: false },
    { mat: 'mint', shape: and(ellipse(15, 22, 11, 9), below(14)), gradient: 0.7, glint: rect(8, 17, 8, 21) },
    { mat: 'mint', shape: ellipse(15, 13.5, 2.4, 1.6), gradient: false },
  ],
  basket: [
    { mat: 'wicker', shape: and(ellipse(16, 15, 12, 13), not(ellipse(16, 15, 10, 11)), above(15)), gradient: false },
    { mat: 'wicker', shape: or(and(ellipse(16, 16, 15, 13), below(16)), rect(1, 15, 31, 18)), gradient: 0.7, speck: 0,
      detail: (x, y) => y > 18 && ((x + y) % 4 === 0 || (x - y + 40) % 4 === 0) ? 'shade' : y === 16 ? 'light' : null },
  ],
});


// ---- nutrition nook: plates for the week, the streak flame, trophies earned and locked ----
const trophy = mat => [
  { mat, shape: or(and(ellipse(16, 9, 10, 9), below(4)), rect(6, 3, 26, 5)), gradient: 0.6, glint: or(rect(10, 6, 11, 9), rect(12, 5, 12, 5)) },
  { mat, shape: or(and(ellipse(5.5, 9, 4, 4.5), not(ellipse(5.5, 9, 2, 2.5))), and(ellipse(26.5, 9, 4, 4.5), not(ellipse(26.5, 9, 2, 2.5)))), gradient: false },
  { mat, shape: rect(14, 17, 18, 23), gradient: false },
  { mat, shape: or(rect(9, 23, 23, 26), rect(7, 26, 25, 30)), gradient: false, detail: (x, y) => y === 28 && x > 12 && x < 20 ? 'light' : null },
];
Object.assign(SHELF, {
  plate: [
    { mat: 'plate', shape: ellipse(16, 22, 15, 6), gradient: 0.6 },
    { mat: 'rim', shape: ellipse(16, 21, 10, 3.6), flat: true, inner: 'line', outline: false },
  ],
  flame: [
    { mat: 'flame', shape: or(poly([[16, 2], [25, 17], [24, 26], [8, 26], [7, 17]]), ellipse(16, 22, 9, 8)), gradient: false, detail: (x, y) => y > 24 ? 'shade' : null },
    { mat: 'yolk', shape: or(poly([[16, 10], [21, 20], [20, 27], [12, 27], [11, 20]]), ellipse(16, 23, 5, 5)), gradient: false, outline: false },
    { mat: 'white', shape: ellipse(16, 24, 2.4, 3), flat: true, outline: false, speck: 0 },
  ],
  trophy: trophy('gold'),
  trophyLocked: trophy('stone'),
});

// ---- output ----
const CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const art = {};
// The six Home shelves (src/domain/recipe-categories.ts); Lunch is the tagine. The other shapes stay here to swap back in.
const SHOWN = { breakfast: 'breakfast', bowls: 'bowls', salads: 'salads', vegan: 'vegan', smoothies: 'smoothies', lunch: 'stews' };
const shelfArt = {};
for (const [name, layers] of Object.entries(SHELF)) {
  const grid = render(layers, name.length * 31);
  const colors = [...new Set(grid.flat().filter(Boolean))];
  if (colors.length > CHARS.length) throw new Error(`${name}: too many colours`);
  shelfArt[name] = { colors, rows: grid.map(row => row.map(c => (c ? CHARS[colors.indexOf(c)] : '.')).join('')) };
}
// The owner's croissant reference is already 48 × 48 pixel art: it joins the shelf as drawn.
shelfArt.croissant = (({ colors, rows }) => ({ colors: [...colors], rows }))(require('./pixel-art/croissant.json'));
for (const [name, source] of Object.entries(SHOWN)) {
  const layers = ICONS[source];
  const grid = render(layers, source.length * 31);
  const colors = [...new Set(grid.flat().filter(Boolean))];
  if (colors.length > CHARS.length) throw new Error(`${name}: too many colours`);
  art[name] = { colors, rows: grid.map(row => row.map(c => (c ? CHARS[colors.indexOf(c)] : '.')).join('')) };
}
// Every icon leans 12% toward the app's paper background so the art sits in the same light as the page.
const PAPER = '#FFFDF4';
for (const icon of [...Object.values(art), ...Object.values(shelfArt)]) icon.colors = icon.colors.map(c => mix(c, PAPER, 0.12));
const body = Object.entries(art).map(([name, { colors, rows }]) =>
  `  ${name}: {\n    colors: ${JSON.stringify(colors).replace(/","/g, '", "')},\n    rows: [\n${rows.map(r => `      '${r}',`).join('\n')}\n    ],\n  },`).join('\n');
fs.writeFileSync('src/components/pixel-food-art.ts',
  `// Generated by scripts/build-pixel-food-art.cjs; edit the shapes there and re-run it.\n` +
  `/** 48 × 48 dish icons: one character per pixel, indexing that icon's colours; '.' is empty. */\n` +
  `export const PIXEL_FOOD_ART = {\n${body}\n} as const satisfies Record<string, { colors: readonly string[]; rows: readonly string[] }>;\n`);
const shelfBody = Object.entries(shelfArt).map(([name, { colors, rows }]) =>
  `  ${name}: {\n    colors: ${JSON.stringify(colors).replace(/","/g, '", "')},\n    rows: [\n${rows.map(r => `      '${r}',`).join('\n')}\n    ],\n  },`).join('\n');
fs.writeFileSync('src/components/pixel-shelf-art.ts',
  `// Generated by scripts/build-pixel-food-art.cjs; edit the shapes there and re-run it.\n` +
  `/** 48 × 48 kitchen shelf sprites, one per food type: one character per pixel, indexing that sprite's colours; '.' is empty. */\n` +
  `export const PIXEL_SHELF_ART = {\n${shelfBody}\n} as const satisfies Record<string, { colors: readonly string[]; rows: readonly string[] }>;\n`);

const preview = process.argv[2];
if (preview) {
  Object.assign(art, shelfArt);
  const names = Object.keys(art), cell = 170, cols = 4, tints = ['#FCF4C4', '#E4E8FB', '#FDE7F1', '#E3F4EA'];
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cell * cols}" height="${cell * Math.ceil(names.length / cols)}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#FFFDF4"/>`;
  names.forEach((name, i) => { const x0 = (i % cols) * cell, y0 = Math.floor(i / cols) * cell;
    svg += `<rect x="${x0 + 11}" y="${y0 + 3}" width="148" height="148" rx="38" fill="${tints[i % 4]}"/>`;
    art[name].rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') svg += `<rect x="${x0 + 11 + x * 3 + 2}" y="${y0 + 3 + y * 3 + 2}" width="3" height="3" fill="${art[name].colors[CHARS.indexOf(ch)]}"/>`; }));
    svg += `<text x="${x0 + 85}" y="${y0 + 166}" font-size="13" text-anchor="middle" fill="#0E1440">${name}</text>`; });
  fs.writeFileSync(preview, svg + '</svg>');
}
