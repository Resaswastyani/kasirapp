// Generator gambar produk -> public/products/*.webp
// Jalankan: npm run art
//
// Setiap produk digambar sebagai SVG lalu dirender ke WebP lewat sharp (librsvg).
// Kesan realistis datang dari filter cahaya: tepi bentuk diberi volume (feDiffuseLighting
// dari alpha yang diburamkan), serat kain dari noise halus, kilap bahan nilon/kulit/plastik
// dari feSpecularLighting, lipatan dari pasangan bayangan + sorotan lembut, dan bayangan jatuh
// berlapis. Semua merek dan logonya fiktif (src/lib/brands.ts).
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { BRAND_MARKS } from '../src/lib/brands.ts';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'products');
const PX = 720; // ukuran hasil (persegi)
mkdirSync(OUT, { recursive: true });

/* ----------------------------- helpers ----------------------------- */
function shade(hex, p) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = p < 0 ? 0 : 255, a = Math.abs(p);
  r = Math.round((t - r) * a + r); g = Math.round((t - g) * a + g); b = Math.round((t - b) * a + b);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
const mirrorX = (d) => d.replace(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${400 - Number(x)} ${y}`);
let uid = 0;
const nid = (p) => `${p}${uid++}`;

/* bahan: blur = lebar tepi membulat, scale = tinggi relief, freq/bump = serat, spec = kilap */
const MATERIALS = {
  cotton: { blur: 7, scale: 4.5, freq: 1.6, oct: 2, bump: 0.03, spec: 0 },
  jersey: { blur: 8, scale: 4.8, freq: 1.3, oct: 2, bump: 0.035, spec: 0 },
  fleece: { blur: 9, scale: 6, freq: 0.6, oct: 3, bump: 0.075, spec: 0 },
  knit: { blur: 9, scale: 6.5, freq: 1.1, oct: 2, bump: 0.045, spec: 0 },
  canvas: { blur: 6, scale: 4.5, freq: 1.25, oct: 2, bump: 0.05, spec: 0 },
  denim: { blur: 7, scale: 5, freq: 1.5, oct: 2, bump: 0.04, spec: 0 },
  nylon: { blur: 8, scale: 6, freq: 2.2, oct: 1, bump: 0.012, spec: 0.5, exp: 20 },
  satin: { blur: 9, scale: 6.5, freq: 2.2, oct: 1, bump: 0.01, spec: 0.32, exp: 18 },
  suede: { blur: 6, scale: 5, freq: 0.9, oct: 3, bump: 0.05, spec: 0.12, exp: 10 },
  leather: { blur: 6, scale: 6, freq: 0.4, oct: 3, bump: 0.025, spec: 0.6, exp: 24 },
  acetate: { blur: 3.5, scale: 4, freq: 2, oct: 1, bump: 0.004, spec: 1, exp: 36 },
  resin: { blur: 5, scale: 5, freq: 2, oct: 1, bump: 0.005, spec: 0.75, exp: 28 },
};

function materialFilter(id, m, seed) {
  const el = 52, kd = 1.12;
  const k1 = (1 / (kd * Math.sin((el * Math.PI) / 180))).toFixed(3);
  const spec = m.spec
    ? `<feSpecularLighting in="hb" surfaceScale="${m.scale}" specularConstant="${m.spec}" specularExponent="${m.exp}" lighting-color="#fff" result="s"><feDistantLight azimuth="235" elevation="34"/></feSpecularLighting>
  <feComposite in="lit" in2="s" operator="arithmetic" k2="1" k3="1" result="lit2"/>`
    : '<feOffset in="lit" result="lit2"/>';
  return `<filter id="${id}" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB">
  <feGaussianBlur in="SourceAlpha" stdDeviation="${m.blur}" result="h"/>
  <feTurbulence type="fractalNoise" baseFrequency="${m.freq}" numOctaves="${m.oct}" seed="${seed}" result="n"/>
  <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .33 .33 .33 0 0" result="na"/>
  <feComposite in="h" in2="na" operator="arithmetic" k2="1" k3="${m.bump}" k4="${-m.bump / 2}" result="hb"/>
  <feDiffuseLighting in="hb" surfaceScale="${m.scale}" diffuseConstant="${kd}" lighting-color="#fff" result="d"><feDistantLight azimuth="235" elevation="${el}"/></feDiffuseLighting>
  <feComposite in="SourceGraphic" in2="d" operator="arithmetic" k1="${k1}" result="lit"/>
  ${spec}
  <feColorMatrix in="lit2" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 1" result="o"/>
  <feComposite in="o" in2="SourceAlpha" operator="in"/>
</filter>`;
}

function svg(body, { mat = 'cotton', defs = '', tilt = 0 } = {}) {
  const mid = nid('mat');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="${PX}" height="${PX}">
<defs>
${materialFilter(mid, MATERIALS[mat], 3 + (uid % 7))}
<filter id="drop" x="-25%" y="-25%" width="150%" height="160%" color-interpolation-filters="sRGB">
  <feGaussianBlur in="SourceAlpha" stdDeviation="13" result="b1"/><feOffset in="b1" dx="6" dy="17" result="o1"/>
  <feComponentTransfer in="o1" result="s1"><feFuncA type="linear" slope=".27"/></feComponentTransfer>
  <feGaussianBlur in="SourceAlpha" stdDeviation="3.2" result="b2"/><feOffset in="b2" dx="1.5" dy="4" result="o2"/>
  <feComponentTransfer in="o2" result="s2"><feFuncA type="linear" slope=".22"/></feComponentTransfer>
  <feMerge><feMergeNode in="s1"/><feMergeNode in="s2"/><feMergeNode in="SourceGraphic"/></feMerge>
</filter>
<filter id="s2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2"/></filter>
<filter id="s4" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
<filter id="s8" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="8"/></filter>
<linearGradient id="metal" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#fbfbfb"/><stop offset=".35" stop-color="#a9a9ab"/><stop offset=".55" stop-color="#e9e9ea"/><stop offset="1" stop-color="#77787b"/>
</linearGradient>
<linearGradient id="brass" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#f6dfa4"/><stop offset=".45" stop-color="#b68a3e"/><stop offset=".6" stop-color="#e9c97f"/><stop offset="1" stop-color="#8a6426"/>
</linearGradient>
<linearGradient id="vol" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".24"/>
</linearGradient>
<linearGradient id="tag" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/>
</linearGradient>
${defs}
</defs>
<g filter="url(#drop)"><g transform="rotate(${tilt} 200 200)"><g filter="url(#${mid})">${body}</g></g></g>
</svg>`;
}

const clip = (id, d) => `<clipPath id="${id}"><path d="${d}"/></clipPath>`;
const line = (d, c, w = 2, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
const stitch = (d, c, w = 1.1, o = 0.6) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-dasharray="3.2 2.6" stroke-linecap="round" opacity="${o}"/>`;
/* lipatan: alur gelap + punggung terang di sisi datangnya cahaya (kiri atas) */
const crease = (d, w = 7, o = 0.2) => `<g filter="url(#s4)" fill="none" stroke-linecap="round">
  <path d="${d}" stroke="#000" stroke-width="${w}" opacity="${o}"/>
  <path d="${d}" transform="translate(-4.5 -3.5)" stroke="#fff" stroke-width="${w * 0.8}" opacity="${o * 1.15}"/></g>`;
const glow = (d, w = 14, o = 0.2) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" opacity="${o}" filter="url(#s8)"/>`;
const shadowZone = (d, w = 14, o = 0.2) => `<path d="${d}" fill="none" stroke="#000" stroke-width="${w}" stroke-linecap="round" opacity="${o}" filter="url(#s8)"/>`;
const ribs = (x1, x2, y1, y2, step, c, o = 0.25, w = 1.3) => {
  let s = '';
  for (let x = x1; x <= x2; x += step) s += `M${x} ${y1} L${x} ${y2} `;
  return line(s, c, w, o);
};

/* ------------------------------ merek ------------------------------ */
const brandKey = (b) => b.toLowerCase();
function mark(brand, cx, cy, size, color, extra = '') {
  const m = BRAND_MARKS[brandKey(brand)];
  const s = size / 24;
  return `<g transform="translate(${cx - size / 2} ${cy - size / 2}) scale(${s})" fill="${color}" color="${color}" ${extra}>${m.mark}</g>`;
}
function word(text, x, y, size, color, { weight = 800, ls = 1.2, anchor = 'middle', italic = false, family = 'Arial, Helvetica, sans-serif', o = 1 } = {}) {
  return `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${family}" font-size="${size}" font-weight="${weight}" letter-spacing="${ls}"${italic ? ' font-style="italic"' : ''} fill="${color}" opacity="${o}">${text}</text>`;
}
/* bordir: benang sedikit menonjol (bayangan gelap + kilap tipis) */
function embroider(brand, cx, cy, size, color, text, textColor = color) {
  const t = text ? word(text, cx, cy + size * 0.5 + 9, 7.2, textColor, { ls: 1.6 }) : '';
  return `<g opacity=".45" transform="translate(.8 1.2)" filter="url(#s2)">${mark(brand, cx, cy, size, '#000')}</g>
  ${mark(brand, cx, cy, size, color)}${t}`;
}
/* label tenun / tag kain */
function wovenLabel(brand, x, y, w, h, bg, fg, { rot = 0, text = true } = {}) {
  const ms = h * 0.62;
  const txt = text ? word(brand.toUpperCase(), x + h * 0.82 + (w - h * 0.82) / 2, y + h * 0.63, Math.min(h * 0.36, (w - h) / (brand.length * 0.72)), fg, { ls: 0.5 }) : '';
  return `<g transform="rotate(${rot} ${x + w / 2} ${y + h / 2})">
  <rect x="${x + 0.6}" y="${y + 1.2}" width="${w}" height="${h}" rx="1.4" fill="#000" opacity=".25" filter="url(#s2)"/>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.4" fill="${bg}"/>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.4" fill="url(#tag)"/>
  <rect x="${x + 1.4}" y="${y + 1.4}" width="${w - 2.8}" height="${h - 2.8}" rx=".8" fill="none" stroke="${fg}" stroke-opacity=".35" stroke-width=".6" stroke-dasharray="1.4 1.1"/>
  ${mark(brand, text ? x + h * 0.5 + 1 : x + w / 2, y + h / 2, ms, fg)}${txt}</g>`;
}
function rivet(x, y, r = 3.2, grad = 'brass') {
  return `<circle cx="${x + 0.5}" cy="${y + 1}" r="${r}" fill="#000" opacity=".3" filter="url(#s2)"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${grad})"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.35}" fill="#fff" opacity=".7"/>`;
}

/* ------------------------------ atasan ------------------------------ */
const TEE = 'M152 74 Q200 96 248 74 L302 90 Q326 100 354 142 L324 188 L294 172 L296 334 Q200 344 104 334 L106 172 L76 188 L46 142 Q74 100 98 90 Z';
function neckLabel(brand) {
  return wovenLabel(brand, 189, 79, 22, 10, '#f4efe4', BRAND_MARKS[brandKey(brand)].color, { text: false });
}
function tshirt({ body, collar, print, brand, ink = collar }) {
  const id = nid('c');
  const dk = shade(body, -0.18);
  let art = '';
  if (print === 'emb') art = embroider(brand, 233, 126, 20, ink, brand.toUpperCase());
  if (print === 'small') art = mark(brand, 232, 124, 15, ink) + word(brand.toLowerCase(), 232, 146, 9.5, ink, { weight: 700, ls: 0.4 });
  if (print === 'big') {
    art = `<g opacity=".93">${mark(brand, 200, 168, 62, ink)}
    ${word(brand.toUpperCase(), 200, 228, 17, ink, { weight: 900, ls: 3 })}
    ${line('M150 240 L250 240', ink, 1.6, 0.8)}
    ${word('EST. 2019 · BANDUNG', 200, 254, 8, ink, { weight: 700, ls: 2.4 })}</g>`;
  }
  return svg(`
  <path d="${TEE}" fill="${body}"/>
  <path d="M152 74 Q200 96 248 74 Q200 122 152 74 Z" fill="${shade(body, -0.34)}"/>
  <path d="M158 77 Q200 96 242 77" fill="none" stroke="${shade(collar, -0.2)}" stroke-width="5" opacity=".8"/>
  ${neckLabel(brand)}
  <g clip-path="url(#${id})">
    <path d="${TEE}" fill="url(#vol)"/>
    ${crease('M150 204 Q164 262 142 330 M262 194 Q248 252 262 330', 7, 0.2)}
    ${crease('M108 176 Q122 186 130 206 M292 176 Q278 186 270 206', 5, 0.25)}
    ${glow('M184 150 Q194 240 178 320 M226 156 Q220 230 232 318', 16, 0.16)}
    ${shadowZone('M104 186 L104 334 M296 186 L296 334', 18, 0.07)}
  </g>
  <path d="M150 74 Q200 120 250 74" fill="none" stroke="${collar}" stroke-width="11" stroke-linecap="round"/>
  <path d="M150 74 Q200 120 250 74" fill="none" stroke="#000" stroke-width="9" stroke-dasharray="1.1 2.1" opacity=".2"/>
  <path d="M154 80 Q200 118 246 80" fill="none" stroke="#fff" stroke-width="2" opacity=".18"/>
  ${stitch('M152 86 Q200 128 248 86', dk)}
  ${stitch('M110 322 Q200 332 290 322', dk)}
  ${stitch('M56 148 L84 176 M344 148 L316 176', dk)}
  ${stitch('M100 96 Q110 134 106 170 M300 96 Q290 134 294 170', dk, 1, 0.45)}
  ${art}`, { mat: 'jersey', defs: clip(id, TEE), tilt: print === 'big' ? 1.5 : -2 });
}

const LONG = 'M156 70 L244 70 L298 84 Q326 94 336 130 L364 296 L324 306 L296 176 L297 336 Q200 346 103 336 L104 176 L76 306 L36 296 L64 130 Q74 94 102 84 Z';
function rugby({ a, b, collar, brand }) {
  const id = nid('c');
  let stripes = '';
  for (let y = 60, i = 0; y < 360; y += 34, i++) if (i % 2) stripes += `<rect x="0" y="${y}" width="400" height="34" fill="${b}"/>`;
  const cuffL = 'M36 296 L76 306 L80 288 L39 278 Z';
  return svg(`
  <path d="${LONG}" fill="${a}"/>
  <g clip-path="url(#${id})">${stripes}
    <path d="${LONG}" fill="url(#vol)"/>
    ${crease('M150 204 Q162 262 142 330 M260 200 Q246 256 262 330', 8, 0.22)}
    ${crease('M70 160 Q84 220 66 286 M330 160 Q316 220 334 286', 6, 0.22)}
    ${glow('M186 160 Q196 240 182 322', 16, 0.15)}
    ${shadowZone('M104 186 L104 334 M296 186 L296 334', 18, 0.09)}
  </g>
  <path d="${cuffL}" fill="${b}"/><path d="${mirrorX(cuffL)}" fill="${b}"/>
  ${ribs(40, 78, 280, 304, 4, '#000', 0.18)}${ribs(322, 360, 280, 304, 4, '#000', 0.18)}
  <path d="M103 336 Q200 346 297 336 L297 320 Q200 330 103 320 Z" fill="${b}"/>
  <path d="M156 70 Q200 90 244 70 Q200 112 156 70 Z" fill="${shade(a, -0.38)}"/>
  <rect x="191" y="94" width="18" height="78" rx="3" fill="${collar}"/>
  ${stitch('M193 98 L193 168 M207 98 L207 168', shade(collar, -0.3), 0.9)}
  <circle cx="200" cy="118" r="4" fill="${shade(collar, -0.12)}"/><circle cx="200" cy="146" r="4" fill="${shade(collar, -0.12)}"/>
  <circle cx="199" cy="117" r="1.4" fill="#fff" opacity=".8"/><circle cx="199" cy="145" r="1.4" fill="#fff" opacity=".8"/>
  <path d="M156 70 L200 96 L176 134 L144 84 Z" fill="${collar}"/>
  <path d="M244 70 L200 96 L224 134 L256 84 Z" fill="${collar}"/>
  ${shadowZone('M150 96 L176 130 M250 96 L224 130', 6, 0.18)}
  ${stitch('M152 80 L198 100 L178 128 M248 80 L202 100 L222 128', shade(collar, -0.3), 0.9)}
  ${embroider(brand, 246, 148, 22, collar, '')}
  ${wovenLabel(brand, 190, 74, 20, 9, '#f4efe4', b, { text: false })}`, { mat: 'jersey', defs: clip(id, LONG), tilt: 2 });
}

const HOODIE = 'M154 78 L246 78 L300 90 Q330 100 340 136 L366 300 L324 310 L298 182 L299 338 Q200 348 101 338 L102 182 L76 310 L34 300 L60 136 Q70 100 100 90 Z';
function zipper(x, y1, y2, w = 5) {
  return `${line(`M${x} ${y1} L${x} ${y2}`, '#4a4a4c', w + 2)}
  ${line(`M${x} ${y1} L${x} ${y2}`, 'url(#metal)', w)}
  <path d="M${x - w / 2} ${y1} L${x - w / 2} ${y2} M${x + w / 2} ${y1} L${x + w / 2} ${y2}" stroke="#333" stroke-width="1" stroke-dasharray="1.2 1.6" opacity=".55"/>`;
}
function puller(x, y) {
  return `<rect x="${x - 4.5}" y="${y}" width="9" height="20" rx="3" fill="#000" opacity=".3" filter="url(#s2)" transform="translate(1 2)"/>
  <rect x="${x - 4.5}" y="${y}" width="9" height="20" rx="3" fill="url(#metal)"/>
  <rect x="${x - 2}" y="${y + 9}" width="4" height="7" rx="1.5" fill="#555" opacity=".55"/>`;
}
function hoodie({ body, rib, brand }) {
  const id = nid('c');
  let cord = '';
  for (let x = 30; x < 372; x += 5) cord += `M${x} 70 L${x} 350 `;
  const cuffL = 'M34 300 L76 310 L80 290 L37 280 Z';
  return svg(`
  <path d="M136 100 Q128 32 200 26 Q272 32 264 100 Z" fill="${shade(body, -0.1)}"/>
  ${glow('M150 70 Q160 40 200 36', 10, 0.25)}
  <path d="M156 96 Q158 52 200 48 Q242 52 244 96 Q200 114 156 96 Z" fill="${shade(body, -0.42)}"/>
  <path d="M162 92 Q166 60 200 56 Q234 60 238 92" fill="none" stroke="#000" stroke-width="8" opacity=".25" filter="url(#s4)"/>
  <path d="${HOODIE}" fill="${body}"/>
  <g clip-path="url(#${id})">
    ${line(cord, '#000', 2, 0.07)}${line(cord.replace(/M(\d+)/g, (_, x) => `M${Number(x) + 2}`), '#fff', 1, 0.06)}
    <path d="${HOODIE}" fill="url(#vol)"/>
    ${crease('M152 214 Q160 272 146 330 M250 214 Q242 272 256 330', 8, 0.22)}
    ${crease('M72 170 Q84 230 68 292 M328 170 Q316 230 332 292', 7, 0.22)}
    ${glow('M176 150 Q184 240 172 318', 16, 0.16)}
  </g>
  <path d="M154 78 Q200 104 246 78 L240 96 Q200 120 160 96 Z" fill="${shade(body, -0.32)}"/>
  <path d="${cuffL}" fill="${rib}"/><path d="${mirrorX(cuffL)}" fill="${rib}"/>
  ${ribs(37, 79, 282, 308, 3.5, shade(rib, -0.35), 0.4)}${ribs(321, 363, 282, 308, 3.5, shade(rib, -0.35), 0.4)}
  <path d="M101 338 Q200 348 299 338 L299 314 Q200 324 101 314 Z" fill="${rib}"/>
  ${ribs(104, 296, 316, 344, 3.5, shade(rib, -0.35), 0.4)}
  ${shadowZone('M104 312 Q200 322 296 312', 6, 0.25)}
  ${zipper(200, 104, 336)}
  ${puller(200, 110)}
  ${line('M188 104 L184 178', shade(rib, -0.25), 5.5)}${line('M212 104 L216 178', shade(rib, -0.25), 5.5)}
  ${line('M188 104 L184 178', rib, 4)}${line('M212 104 L216 178', rib, 4)}
  <rect x="180.5" y="176" width="6.5" height="13" rx="2.2" fill="url(#metal)"/><rect x="213" y="176" width="6.5" height="13" rx="2.2" fill="url(#metal)"/>
  ${shadowZone('M140 248 L170 302 M260 248 L230 302', 5, 0.45)}
  ${line('M140 246 L170 300 M260 246 L230 300', shade(body, -0.38), 2.5)}
  ${stitch('M144 244 L174 298 M256 244 L226 298', shade(body, -0.3))}
  ${wovenLabel(brand, 226, 140, 44, 16, rib, BRAND_MARKS[brandKey(brand)].color)}`, { mat: 'jersey', defs: clip(id, HOODIE), tilt: -1.5 });
}

function fleece({ body, trim, brand }) {
  const id = nid('c');
  const cuffL = 'M34 300 L76 310 L78 302 L35 292 Z';
  return svg(`
  <path d="${HOODIE}" fill="${body}"/>
  <g clip-path="url(#${id})">
    <path d="${HOODIE}" fill="url(#vol)"/>
    ${crease('M150 214 Q160 272 146 330 M252 210 Q242 272 256 330', 9, 0.22)}
    ${crease('M72 170 Q84 230 68 292 M328 170 Q316 230 332 292', 8, 0.2)}
    ${glow('M180 214 Q188 270 176 322', 18, 0.12)}
  </g>
  <path d="M152 78 Q200 62 248 78 L250 104 Q200 118 150 104 Z" fill="${shade(body, 0.05)}"/>
  ${shadowZone('M154 106 Q200 118 246 106', 6, 0.3)}
  ${line('M152 80 Q200 64 248 80', trim, 4.5)}
  <rect x="194.5" y="104" width="11" height="92" rx="3" fill="${trim}"/>
  ${zipper(200, 108, 192, 4)}
  ${puller(200, 116)}
  <path d="M120 160 L176 156 L178 206 L122 210 Z" fill="${shade(body, -0.06)}"/>
  ${shadowZone('M122 208 L178 204', 5, 0.35)}
  ${line('M120 160 L176 156', trim, 4)}
  ${stitch('M124 166 L174 162 M124 204 L176 200', shade(body, -0.35))}
  <path d="${cuffL}" fill="${trim}"/><path d="${mirrorX(cuffL)}" fill="${trim}"/>
  ${line('M102 334 Q200 344 298 334', trim, 4)}
  ${embroider(brand, 244, 160, 20, trim, brand.toUpperCase())}`, { mat: 'fleece', defs: clip(id, HOODIE), tilt: 1.5 });
}

function jacket({ body, kind, brand }) {
  const id = nid('c');
  const dk = shade(body, -0.25), rib = shade(body, -0.32);
  let extra = '';
  if (kind === 'coach') {
    extra = `
    <path d="M154 78 L200 104 L172 146 L132 92 Z" fill="${shade(body, 0.09)}"/>
    <path d="M246 78 L200 104 L228 146 L268 92 Z" fill="${shade(body, 0.09)}"/>
    ${shadowZone('M134 96 L172 144 M266 96 L228 144', 6, 0.35)}
    ${stitch('M140 92 L172 138 M260 92 L228 138', shade(body, 0.3), 0.9, 0.5)}
    ${line('M200 104 L200 336', '#000', 2.5, 0.6)}
    ${[128, 168, 208, 248, 288].map((y) => rivet(207, y, 5, 'metal')).join('')}
    ${stitch('M104 322 Q200 332 296 322', shade(body, 0.3), 1, 0.5)}
    ${line('M168 328 L160 356 M232 328 L240 356', '#d4d4d4', 3)}
    <rect x="155" y="352" width="10" height="12" rx="3" fill="url(#metal)"/><rect x="235" y="352" width="10" height="12" rx="3" fill="url(#metal)"/>
    ${mark(brand, 246, 140, 20, '#f2f2f2')}${word(brand.toUpperCase(), 246, 162, 8, '#f2f2f2', { ls: 1.8 })}`;
  } else {
    const cuffL = 'M34 300 L76 310 L80 288 L37 278 Z';
    extra = `
    <path d="M154 78 Q200 98 246 78 L244 100 Q200 120 156 100 Z" fill="${rib}"/>
    ${ribs(160, 240, 84, 110, 4, '#000', 0.3)}
    <path d="${cuffL}" fill="${rib}"/><path d="${mirrorX(cuffL)}" fill="${rib}"/>
    ${ribs(38, 80, 280, 306, 3.6, '#000', 0.28)}${ribs(320, 362, 280, 306, 3.6, '#000', 0.28)}
    <path d="M101 338 Q200 348 299 338 L299 312 Q200 322 101 312 Z" fill="${rib}"/>
    ${ribs(104, 296, 314, 344, 3.6, '#000', 0.26)}
    ${zipper(200, 108, 314, 4)}
    ${puller(200, 116)}
    <rect x="70" y="160" width="30" height="40" rx="4" fill="${shade(body, -0.06)}" transform="rotate(-8 85 180)"/>
    ${line('M73 167 L97 163', '#3d3d3f', 4.4)}${line('M73 167 L97 163', 'url(#metal)', 2.6)}
    ${mark(brand, 85, 186, 12, shade(body, 0.35), 'opacity=".9"')}
    ${shadowZone('M140 240 L172 236 M260 240 L228 236', 5, 0.35)}
    ${stitch('M140 240 L172 236 M260 240 L228 236', dk)}
    ${wovenLabel(brand, 222, 146, 42, 15, '#1d1d1f', '#e9e1cc')}`;
  }
  return svg(`
  <path d="${HOODIE}" fill="${body}"/>
  <g clip-path="url(#${id})">
    <path d="${HOODIE}" fill="url(#vol)"/>
    ${crease('M150 214 Q160 272 146 330 M252 210 Q242 272 256 330', 9, 0.28)}
    ${crease('M70 156 Q82 222 64 292 M330 156 Q318 222 336 292', 8, 0.26)}
    ${crease('M116 200 Q140 196 150 214 M284 200 Q260 196 250 214', 5, 0.2)}
    ${glow('M178 150 Q186 240 174 320 M226 150 Q220 240 230 320', 12, 0.18)}
  </g>
  ${extra}`, { mat: kind === 'coach' ? 'nylon' : 'satin', defs: clip(id, HOODIE), tilt: kind === 'coach' ? -1 : 2 });
}

/* ----------------------------- bawahan ----------------------------- */
function pants({ body, kind, brand }) {
  const id = nid('c'), tw = nid('t');
  const wide = kind === 'cargo' || kind === 'jeans';
  const PP = wide
    ? 'M128 34 L272 34 L304 372 L212 372 L200 166 L188 372 L96 372 Z'
    : 'M132 34 L268 34 L288 372 L210 372 L200 170 L190 372 L112 372 Z';
  const dk = shade(body, -0.22);
  const sc = kind === 'jeans' ? '#d89a45' : shade(body, -0.38);
  const L = wide ? 128 : 132, R = wide ? 272 : 268;
  let extra = '';
  if (kind === 'cargo') {
    const pocket = (x) => `
    <rect x="${x}" y="186" width="62" height="74" rx="5" fill="${shade(body, -0.04)}"/>
    ${shadowZone(`M${x + 4} 262 L${x + 58} 262 M${x + 62} 192 L${x + 62} 256`, 5, 0.4)}
    ${glow(`M${x + 6} 210 L${x + 6} 250`, 6, 0.25)}
    <rect x="${x - 2}" y="178" width="66" height="23" rx="4" fill="${shade(body, -0.1)}"/>
    ${shadowZone(`M${x} 203 L${x + 62} 203`, 4, 0.45)}
    ${stitch(`M${x + 6} 196 L${x + 6} 254 L${x + 56} 254 L${x + 56} 196 M${x + 2} 183 L${x + 60} 183`, sc)}
    ${rivet(x + 31, 192, 3.4, 'metal')}`;
    extra = pocket(102) + pocket(236) + mark(brand, 267, 230, 16, shade(body, 0.28), 'opacity=".9"');
  }
  if (kind === 'jeans') {
    extra = `
    <g clip-path="url(#${id})">
      <rect width="400" height="400" fill="url(#${tw})"/>
      <ellipse cx="152" cy="196" rx="30" ry="74" fill="#fff" opacity=".22" filter="url(#s8)"/>
      <ellipse cx="250" cy="196" rx="30" ry="74" fill="#fff" opacity=".22" filter="url(#s8)"/>
      ${glow('M176 132 L196 150 M172 146 L194 160 M224 132 L204 150 M228 146 L206 160', 4, 0.5)}
      ${glow('M118 330 L184 330 M214 330 L290 330', 8, 0.25)}
    </g>
    ${stitch('M100 360 L192 360 M208 360 L300 360', sc, 1.3, 0.8)}
    ${stitch('M134 60 Q164 70 168 104 M266 60 Q236 70 232 104', sc, 1.2, 0.8)}
    ${rivet(168, 104, 3)}${rivet(232, 104, 3)}`;
  }
  if (kind === 'chino') {
    extra = crease('M152 70 L150 368 M248 70 L250 368', 3, 0.25);
  }
  // label merek di ban pinggang kanan
  const tag = kind === 'jeans'
    ? `<rect x="230" y="31" width="38" height="22" rx="2" fill="#000" opacity=".3" filter="url(#s2)" transform="translate(1 1.5)"/>
       <rect x="230" y="31" width="38" height="22" rx="2" fill="#b8865a"/><rect x="230" y="31" width="38" height="22" rx="2" fill="url(#tag)"/>
       ${stitch('M232.5 33.5 L265.5 33.5 L265.5 50.5 L232.5 50.5 Z', '#5b3a1c', 0.8, 0.8)}
       <g opacity=".75">${mark(brand, 240, 42, 12, '#5d3b1e')}${word('TANAH', 256, 40.5, 5.6, '#5d3b1e', { ls: 0.3 })}${word('AIR', 256, 47.5, 5.6, '#5d3b1e', { ls: 0.3 })}</g>`
    : wovenLabel(brand, 228, 36, 34, 13, '#f2ece0', BRAND_MARKS[brandKey(brand)].color);
  return svg(`
  <path d="${PP}" fill="${body}"/>
  <g clip-path="url(#${id})">
    <path d="${PP}" fill="url(#vol)"/>
    ${crease('M150 122 Q140 240 156 370 M252 122 Q262 240 246 370', 8, 0.22)}
    ${crease('M178 150 Q190 158 198 164 M222 150 Q210 158 202 164', 4, 0.3)}
    ${shadowZone('M200 170 L200 372', 10, 0.2)}
  </g>
  <path d="M${L} 34 L${R} 34 L${R + 1} 56 L${L - 1} 56 Z" fill="${dk}"/>
  ${shadowZone(`M${L} 58 L${R} 58`, 4, 0.35)}
  ${[148, 176, 224, 252].map((x) => `<rect x="${x}" y="31" width="7" height="30" rx="2" fill="${shade(body, -0.08)}"/>${line(`M${x + 1} 33 L${x + 1} 59`, '#fff', 1, 0.18)}`).join('')}
  ${rivet(200, 45, 5.4, kind === 'jeans' ? 'brass' : 'metal')}
  ${line('M200 56 L200 140 Q200 152 188 156', dk, 2.2)}
  ${stitch('M214 58 L214 134 Q212 150 200 156', sc, 1.2, 0.8)}
  ${line(`M${wide ? 132 : 136} 60 Q164 70 170 106 M${wide ? 268 : 264} 60 Q236 70 230 106`, dk, 2.4)}
  ${shadowZone(`M${wide ? 136 : 140} 64 Q164 74 168 106 M${wide ? 264 : 260} 64 Q236 74 232 106`, 4, 0.3)}
  ${stitch(`M${L + 2} 52 L${R - 2} 52 M${L + 2} 38 L${R - 2} 38`, sc, 1.1, 0.75)}
  ${extra}
  ${tag}`, {
    mat: kind === 'jeans' ? 'denim' : 'cotton',
    tilt: kind === 'jeans' ? -2 : kind === 'cargo' ? 1.5 : -1,
    defs: clip(id, PP) + `<pattern id="${tw}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width="6" height="2.2" fill="#fff" opacity=".1"/><rect y="3" width="6" height="1" fill="#000" opacity=".08"/></pattern>`,
  });
}

/* ----------------------------- alas kaki ----------------------------- */
const SHOE = 'M0 -120 C 36 -122 48 -94 46 -58 C 44 -18 50 22 50 60 C 50 106 30 128 0 128 C -30 128 -50 106 -50 60 C -50 22 -44 -18 -46 -58 C -48 -94 -36 -122 0 -120 Z';
function shoe({ main, accent, sole, mid, lace, kind, brand, tagBg = '#1c1c1c', tagFg = '#f3f1ea' }) {
  const pid = nid('m');
  const tex = kind === 'canvas'
    ? `<pattern id="${pid}" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 2 L4 2 M2 0 L2 4" stroke="#000" stroke-width=".55" opacity=".1"/></pattern>`
    : kind === 'trail'
      ? `<pattern id="${pid}" width="6" height="5.2" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.3" r="1.25" fill="#000" opacity=".22"/><circle cx="4.5" cy="3.9" r="1.25" fill="#000" opacity=".22"/></pattern>`
      : `<pattern id="${pid}" width="3" height="3" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".7" fill="#000" opacity=".1"/><circle cx="2.4" cy="2.2" r=".5" fill="#fff" opacity=".1"/></pattern>`;
  let laces = '';
  for (let y = -50; y <= 18; y += 16) laces += `M-19 ${y} L19 ${y + 13} M19 ${y} L-19 ${y + 13} `;
  let eyelets = '';
  for (let y = -50; y <= 31; y += 16) eyelets += `<circle cx="-23" cy="${y}" r="3" fill="url(#metal)"/><circle cx="23" cy="${y}" r="3" fill="url(#metal)"/><circle cx="-23" cy="${y}" r="1.4" fill="#222"/><circle cx="23" cy="${y}" r="1.4" fill="#222"/>`;
  const overlay = kind === 'trail'
    ? `${line('M-45 -30 C -30 -18 -26 18 -44 52 M45 -30 C 30 -18 26 18 44 52', accent, 9)}
       ${line('M-46 10 C -36 22 -34 40 -48 70 M46 10 C 36 22 34 40 48 70', accent, 6, 0.9)}`
    : kind === 'runner'
      ? `<path d="M-46 -40 C -20 -30 -20 30 -48 60 L-50 20 C -44 0 -44 -20 -46 -40 Z" fill="${accent}"/>
         <path d="M46 -40 C 20 -30 20 30 48 60 L50 20 C 44 0 44 -20 46 -40 Z" fill="${accent}"/>
         ${stitch('M-42 -34 C -22 -24 -22 26 -44 54 M42 -34 C 22 -24 22 26 44 54', shade(accent, 0.4), 0.9, 0.6)}`
      : stitch('M-40 -60 C -42 -10 -42 30 -42 62 M40 -60 C 42 -10 42 30 42 62', shade(main, -0.25), 0.9, 0.6);
  const one = (flip) => {
  const un = (x) => (flip ? `<g transform="scale(-1 1)">${x}</g>` : x);
  return `
    <path d="${SHOE}" transform="scale(1.09 1.06)" fill="${sole}"/>
    <path d="${SHOE}" transform="scale(1.09 1.06)" fill="none" stroke="#000" stroke-width="2.4" stroke-dasharray="2 3" opacity=".25"/>
    <path d="${SHOE}" transform="scale(1.03 1.02)" fill="${mid}"/>
    <path d="${SHOE}" transform="scale(.93 .95)" fill="${main}"/>
    <path d="${SHOE}" transform="scale(.93 .95)" fill="url(#${pid})"/>
    ${overlay}
    <path d="M-44 62 C -44 100 -28 118 0 118 C 28 118 44 100 44 62 C 28 74 -28 74 -44 62 Z" fill="${kind === 'canvas' ? shade(main, -0.05) : shade(accent, 0.1)}" opacity="${kind === 'canvas' ? 1 : 0.92}"/>
    ${stitch('M-40 66 C 28 78 -28 78 40 66', '#000', 0.9, 0.3)}
    ${glow('M-26 76 C -22 100 -8 110 6 110', 8, 0.4)}
    <path d="M-38 -94 C -30 -118 30 -118 38 -94 C 20 -102 -20 -102 -38 -94 Z" fill="${shade(accent, -0.15)}"/>
    <ellipse cx="0" cy="-80" rx="28" ry="31" fill="${shade(main, -0.28)}"/>
    <ellipse cx="0" cy="-80" rx="22" ry="25" fill="${shade(main, -0.62)}"/>
    <ellipse cx="0" cy="-86" rx="18" ry="16" fill="#000" opacity=".35" filter="url(#s4)"/>
    ${un(mark(brand, 0, -88, 11, '#fff', 'opacity=".45"'))}
    <rect x="-17" y="-70" width="34" height="100" rx="14" fill="${shade(main, 0.1)}"/>
    ${shadowZone('M-17 -64 L-17 26 M17 -64 L17 26', 4, 0.3)}
    <rect x="-10" y="-68" width="20" height="13" rx="2" fill="${tagBg}"/>
    <rect x="-10" y="-68" width="20" height="13" rx="2" fill="url(#tag)"/>
    ${un(mark(brand, 0, -61.5, 9, tagFg))}
    ${eyelets}
    ${line(laces, shade(lace, -0.35), 5.2)}
    ${line(laces, lace, 4.2)}
    ${line(laces.replace(/M-19/g, 'M-18').replace(/L19/g, 'L18'), '#fff', 1, 0.35)}
    <rect x="-9" y="-140" width="18" height="26" rx="5" fill="${accent}"/>
    ${un(word(brand.split(' ')[0].toUpperCase(), 0, -124, 4.4, kind === 'canvas' ? '#555' : '#fff', { ls: 0.2, o: 0.85 }))}
    ${glow('M-30 -40 C -36 0 -34 40 -30 70', 10, 0.25)}`;
  };
  return svg(`
  <g transform="translate(146 206) rotate(-7)">${one(false)}</g>
  <g transform="translate(258 196) rotate(7) scale(-1 1)">${one(true)}</g>`,
  { mat: kind === 'runner' ? 'suede' : 'canvas', defs: tex });
}

function boots({ main, stripe, brand }) {
  const B = 'M0 -118 C 40 -120 54 -90 52 -50 C 50 -10 54 30 54 66 C 54 112 32 132 0 132 C -32 132 -54 112 -54 66 C -54 30 -50 -10 -52 -50 C -54 -90 -40 -120 0 -118 Z';
  const one = (flip) => `
    <path d="${B}" transform="scale(1.1 1.07)" fill="#141414"/>
    <path d="${B}" transform="scale(1.1 1.07)" fill="none" stroke="#000" stroke-width="3" stroke-dasharray="2 2.6" opacity=".4"/>
    <path d="${B}" transform="scale(1.04 1.03)" fill="${stripe}"/>
    <path d="${B}" transform="scale(.97 .98)" fill="${main}"/>
    <path d="M-52 -50 C -40 -40 -40 -4 -52 6 Z" fill="#3a3a3a"/><path d="M52 -50 C 40 -40 40 -4 52 6 Z" fill="#3a3a3a"/>
    ${line('M-49 -44 L-49 0 M-46 -42 L-46 -2 M-43 -40 L-43 -4 M49 -44 L49 0 M46 -42 L46 -2 M43 -40 L43 -4', '#555', 1.1, 0.9)}
    ${glow('M-30 30 C -34 70 -20 100 0 108', 12, 0.18)}
    ${glow('M-22 -100 C -6 -108 10 -108 22 -100', 8, 0.25)}
    <ellipse cx="0" cy="-62" rx="38" ry="44" fill="#262626"/>
    <ellipse cx="0" cy="-60" rx="31" ry="37" fill="#6b5442"/>
    <ellipse cx="0" cy="-56" rx="24" ry="28" fill="#4a392c"/>
    <ellipse cx="0" cy="-70" rx="22" ry="18" fill="#000" opacity=".35" filter="url(#s4)"/>
    <g transform="scale(${flip ? -1 : 1} 1)">${mark(brand, 0, -50, 13, 'url(#brass)')}</g>
    <rect x="-10" y="-138" width="20" height="30" rx="6" fill="${stripe}"/>
    <rect x="-10" y="-138" width="20" height="30" rx="6" fill="url(#tag)"/>
    <g transform="scale(${flip ? -1 : 1} 1)">${mark(brand, 0, -126, 9, '#141414', 'opacity=".75"')}</g>
    ${stitch('M-40 40 C -40 90 -24 114 0 116 C 24 114 40 90 40 40', '#666', 1, 0.7)}`;
  return svg(`
  <g transform="translate(146 206) rotate(-8)">${one(false)}</g>
  <g transform="translate(258 194) rotate(8) scale(-1 1)">${one(true)}</g>`, { mat: 'leather' });
}

/* ----------------------------- kacamata ----------------------------- */
function wrap({ frame, l1, l2, l3, brand }) {
  const g = nid('g'), r = nid('r'), c = nid('c');
  const LENS = 'M66 186 Q200 156 334 186 Q338 236 302 252 Q252 266 214 238 Q200 228 186 238 Q148 266 98 252 Q62 236 66 186 Z';
  return svg(`
  ${line('M66 178 Q44 180 30 198 M334 178 Q356 180 370 198', frame, 9)}
  <path d="M60 176 Q200 138 340 176 L338 192 Q200 160 62 192 Z" fill="${frame}"/>
  <path d="${LENS}" fill="url(#${g})"/>
  <g clip-path="url(#${c})">
    <path d="${LENS}" fill="url(#${r})"/>
    <path d="M60 230 Q200 170 340 210 L340 260 L60 260 Z" fill="#000" opacity=".22"/>
    ${glow('M90 200 Q150 182 214 190', 10, 0.55)}
    <path d="M252 168 L296 168 L230 268 L186 268 Z" fill="#fff" opacity=".12"/>
    <path d="M300 168 L316 168 L250 268 L234 268 Z" fill="#fff" opacity=".1"/>
  </g>
  <path d="M66 186 Q200 156 334 186" fill="none" stroke="${shade(frame, 0.25)}" stroke-width="3"/>
  ${mark(brand, 296, 174, 11, '#fff', 'opacity=".9"')}
  ${word(brand.toUpperCase(), 118, 182, 6, '#fff', { ls: 1.4, o: 0.75 })}`, {
    mat: 'acetate',
    defs: clip(c, LENS) + `<linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${l1}"/><stop offset=".5" stop-color="${l2}"/><stop offset="1" stop-color="${l3}"/></linearGradient>
    <linearGradient id="${r}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient>`,
  });
}

function cateye({ frame, lens, brand }) {
  const g = nid('g'), c = nid('c');
  const F = 'M50 168 Q120 154 190 176 Q198 222 176 246 Q130 266 94 250 Q64 234 50 168 Z';
  const L = 'M70 184 Q122 172 176 188 Q182 218 166 236 Q130 250 102 238 Q80 226 70 184 Z';
  return svg(`
  ${line('M54 172 Q36 172 26 160 M346 172 Q364 172 374 160', frame, 8)}
  <path d="${F}" fill="${frame}" opacity=".95"/><path d="${mirrorX(F)}" fill="${frame}" opacity=".95"/>
  ${glow('M60 172 Q120 160 184 180 M340 172 Q280 160 216 180', 5, 0.6)}
  <path d="${L}" fill="url(#${g})"/><path d="${mirrorX(L)}" fill="url(#${g})"/>
  <g clip-path="url(#${c})">
    ${glow('M84 192 Q126 182 168 194', 8, 0.5)}
    <path d="M140 170 L160 170 L118 250 L98 250 Z" fill="#fff" opacity=".12"/>
    <path d="M300 170 L320 170 L278 250 L258 250 Z" fill="#fff" opacity=".12"/>
  </g>
  ${line('M186 188 Q200 180 214 188', frame, 10)}
  ${line('M188 186 Q200 179 212 186', '#fff', 1.5, 0.35)}
  ${rivet(60, 177, 3.2, 'brass')}${rivet(340, 177, 3.2, 'brass')}
  ${mark(brand, 160, 196, 8, '#fff', 'opacity=".55"')}
  ${word(brand.toUpperCase(), 300, 244, 5.5, 'url(#brass)', { ls: 1.2 })}`, {
    mat: 'acetate',
    defs: `<clipPath id="${c}"><path d="${L}"/><path d="${mirrorX(L)}"/></clipPath>
    <linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(lens, 0.2)}"/><stop offset="1" stop-color="${shade(lens, -0.3)}"/></linearGradient>`,
  });
}

function square({ frame, brand }) {
  const g = nid('g'), c = nid('c');
  return svg(`
  ${line('M58 166 Q40 166 30 152 M342 166 Q360 166 370 152', frame, 9)}
  <rect x="54" y="146" width="140" height="108" rx="24" fill="${frame}"/>
  <rect x="206" y="146" width="140" height="108" rx="24" fill="${frame}"/>
  ${glow('M74 150 L174 150 M226 150 L326 150', 5, 0.5)}
  <rect x="68" y="160" width="112" height="80" rx="15" fill="url(#${g})"/>
  <rect x="220" y="160" width="112" height="80" rx="15" fill="url(#${g})"/>
  <g clip-path="url(#${c})">
    <path d="M120 150 L146 150 L96 250 L70 250 Z" fill="#fff" opacity=".1"/>
    <path d="M272 150 L298 150 L248 250 L222 250 Z" fill="#fff" opacity=".1"/>
    ${glow('M80 168 L170 168 M232 168 L322 168', 6, 0.3)}
  </g>
  <rect x="186" y="164" width="28" height="14" rx="6" fill="${frame}"/>
  ${rivet(66, 158, 2.6, 'metal')}${rivet(334, 158, 2.6, 'metal')}
  ${mark(brand, 164, 176, 8, '#fff', 'opacity=".5"')}
  ${word(brand.toUpperCase(), 276, 250, 5.5, '#bdbdbd', { ls: 1.2 })}`, {
    mat: 'acetate',
    defs: `<clipPath id="${c}"><rect x="68" y="160" width="112" height="80" rx="15"/><rect x="220" y="160" width="112" height="80" rx="15"/></clipPath>
    <linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#525252"/><stop offset="1" stop-color="#121212"/></linearGradient>`,
  });
}

/* --------------------------- aksesoris --------------------------- */
function cap({ body, brand, ink = '#efe7d6' }) {
  const id = nid('c');
  const dk = shade(body, -0.28);
  const crown = 'M100 228 C 100 140 150 96 205 96 C 262 96 306 140 304 226 Q200 240 100 228 Z';
  return svg(`
  <path d="${crown}" fill="${body}"/>
  <g clip-path="url(#${id})">
    <path d="${crown}" fill="url(#vol)"/>
    ${glow('M150 130 Q170 110 200 106', 14, 0.25)}
    ${shadowZone('M290 160 Q300 200 296 230', 18, 0.2)}
  </g>
  ${line('M204 98 Q166 150 158 232 M204 98 Q242 150 252 232', dk, 2, 0.75)}
  ${stitch('M198 100 Q160 150 152 232 M210 100 Q248 150 258 232', dk, 1, 0.6)}
  <circle cx="132" cy="168" r="4" fill="${dk}"/><circle cx="276" cy="168" r="4" fill="${dk}"/>
  <ellipse cx="204" cy="98" rx="10" ry="6" fill="${shade(body, -0.06)}"/>
  <ellipse cx="202" cy="96" rx="5" ry="2.5" fill="#fff" opacity=".3"/>
  ${embroider(brand, 205, 168, 34, ink, '')}
  ${word(brand.split(' ')[0].toUpperCase(), 205, 202, 8.5, ink, { ls: 2.4 })}
  <path d="M92 222 Q200 252 314 220 Q338 262 292 290 Q200 318 110 292 Q64 266 92 222 Z" fill="${shade(body, -0.05)}"/>
  ${stitch('M100 236 Q200 266 306 234 M104 248 Q200 278 302 246 M108 260 Q200 290 298 258', dk, 1, 0.55)}
  ${glow('M120 270 Q200 296 286 268', 10, 0.18)}
  <path d="M92 222 Q200 252 314 220 Q200 266 92 222 Z" fill="${shade(body, -0.4)}"/>`, { mat: 'cotton', defs: clip(id, crown), tilt: -3 });
}

function beanie({ body, brand }) {
  const id = nid('c');
  const D = 'M106 250 C 104 140 150 84 200 84 C 250 84 296 140 294 250 Z';
  const C = 'M94 236 Q200 220 306 236 L310 320 Q200 336 90 320 Z';
  return svg(`
  <path d="${D}" fill="${body}"/>
  <g clip-path="url(#${id})">${ribs(100, 300, 80, 260, 6, shade(body, -0.4), 0.4, 2.2)}${ribs(103, 303, 80, 260, 6, '#fff', 0.12, 1)}
    ${glow('M150 120 Q180 96 210 94', 16, 0.3)}
    ${shadowZone('M280 150 Q296 200 292 250', 20, 0.25)}
  </g>
  ${shadowZone('M98 238 Q200 222 302 238', 8, 0.4)}
  <path d="${C}" fill="${shade(body, -0.05)}"/>
  ${ribs(96, 306, 230, 332, 6, shade(body, -0.42), 0.45, 2.2)}${ribs(99, 309, 230, 332, 6, '#fff', 0.12, 1)}
  ${wovenLabel(brand, 228, 262, 48, 20, '#1e1e1e', BRAND_MARKS[brandKey(brand)].color)}`, { mat: 'knit', defs: clip(id, D), tilt: 3 });
}

function tote({ body, ink, brand }) {
  const pid = nid('p');
  const T = 'M92 128 L308 128 L320 352 L80 352 Z';
  return svg(`
  ${line('M150 132 C 146 40 254 40 250 132', shade(body, -0.18), 15)}
  ${line('M138 132 C 128 22 272 22 262 132', shade(body, -0.08), 15)}
  ${stitch('M138 132 C 128 22 272 22 262 132', shade(body, -0.4), 0.9, 0.5)}
  <path d="${T}" fill="${body}"/>
  <path d="${T}" fill="url(#${pid})"/>
  <path d="${T}" fill="url(#vol)"/>
  ${crease('M150 160 Q160 260 140 350 M262 170 Q250 260 266 350', 7, 0.16)}
  <path d="M92 128 L308 128 L309 148 L91 148 Z" fill="${shade(body, -0.08)}"/>
  ${shadowZone('M92 150 L308 150', 4, 0.3)}
  ${stitch('M92 144 L308 144', shade(body, -0.42))}
  ${[138, 150, 250, 262].map((x) => `<rect x="${x - 9}" y="128" width="18" height="34" fill="${shade(body, -0.05)}"/>`).join('')}
  ${stitch('M131 156 L147 156 M253 156 L269 156', shade(body, -0.42))}
  <g opacity=".92">${mark(brand, 200, 236, 64, ink)}
  ${word(brand.toUpperCase(), 200, 300, 26, ink, { weight: 900, ls: 4 })}
  ${word('PASAR · KOTA · PANTAI', 200, 320, 8.5, ink, { weight: 700, ls: 2.6 })}</g>`, {
    mat: 'canvas',
    tilt: -2,
    defs: `<pattern id="${pid}" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 1.5 L3 1.5 M1.5 0 L1.5 3" stroke="#6b5a3a" stroke-width=".55" opacity=".16"/></pattern>`,
  });
}

function sling({ body, tab, brand }) {
  const pid = nid('p'), id = nid('c');
  const S = 'M88 214 Q86 170 132 166 L278 160 Q324 160 324 206 Q324 266 270 270 L136 274 Q88 272 88 228 Z';
  return svg(`
  ${line('M112 196 C 96 70 306 60 300 182', shade(body, 0.1), 17)}
  ${line('M112 196 C 96 70 306 60 300 182', '#000', 13, 0.15)}
  <rect x="262" y="96" width="26" height="20" rx="4" fill="#2e2e2e" transform="rotate(38 275 106)"/>
  <rect x="266" y="100" width="18" height="12" rx="2" fill="#555" transform="rotate(38 275 106)"/>
  <path d="${S}" fill="${body}"/>
  <path d="${S}" fill="url(#${pid})"/>
  <g clip-path="url(#${id})">
    <path d="${S}" fill="url(#vol)"/>
    ${glow('M120 186 Q200 170 300 180', 10, 0.25)}
    ${shadowZone('M110 262 Q200 270 290 258', 12, 0.25)}
  </g>
  ${line('M106 200 Q205 180 306 196', '#3b3b3b', 4.5)}
  ${line('M106 200 Q205 180 306 196', '#777', 1.4, 0.8)}
  ${line('M120 240 Q205 228 292 238', '#3b3b3b', 4)}
  <rect x="290" y="192" width="10" height="22" rx="3" fill="url(#metal)"/>
  <rect x="150" y="236" width="9" height="18" rx="3" fill="url(#metal)"/>
  <rect x="118" y="200" width="22" height="12" rx="2" fill="${tab}"/>
  <rect x="181" y="208" width="54" height="22" rx="5" fill="#000" opacity=".35" filter="url(#s2)" transform="translate(1 2)"/>
  <rect x="181" y="208" width="54" height="22" rx="5" fill="#3a3a3c"/>
  <rect x="181" y="208" width="54" height="22" rx="5" fill="url(#tag)"/>
  ${mark(brand, 193, 219, 13, '#cfcfcf')}
  ${brand.toUpperCase().split(' ').map((w, i, a) => word(w, 216, 222 + (i - (a.length - 1) / 2) * 8, 6.6, '#cfcfcf', { ls: 0.4 })).join('')}`, {
    mat: 'nylon',
    defs: clip(id, S) + `<pattern id="${pid}" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 0 L8 0 M0 0 L0 8" stroke="#fff" stroke-width=".6" opacity=".08"/></pattern>`,
  });
}

function watch({ body, btn, brand }) {
  let holes = '';
  for (let y = 292; y < 360; y += 16) holes += `<circle cx="200" cy="${y}" r="4" fill="${shade(body, -0.45)}"/>`;
  return svg(`
  <path d="M166 34 L234 34 L242 140 L158 140 Z" fill="${shade(body, -0.04)}"/>
  ${ribs(170, 230, 40, 136, 12, '#000', 0.12, 2)}
  <path d="M158 260 L242 260 L234 374 L166 374 Z" fill="${shade(body, -0.04)}"/>
  ${holes}
  <rect x="162" y="318" width="76" height="12" rx="4" fill="${shade(body, -0.18)}"/>
  ${[150, 224].map((y) => `<rect x="118" y="${y}" width="12" height="26" rx="4" fill="url(#metal)"/><rect x="270" y="${y}" width="12" height="26" rx="4" fill="url(#metal)"/>`).join('')}
  <rect x="126" y="116" width="148" height="168" rx="38" fill="${shade(body, -0.1)}"/>
  <rect x="140" y="132" width="120" height="136" rx="26" fill="#262626"/>
  <rect x="156" y="160" width="88" height="78" rx="8" fill="#b9c4a6"/>
  <rect x="156" y="160" width="88" height="78" rx="8" fill="url(#tag)"/>
  <text x="200" y="212" text-anchor="middle" font-family="Courier New, monospace" font-size="30" font-weight="700" fill="#2b3125">10:08</text>
  <text x="200" y="230" text-anchor="middle" font-family="Arial, sans-serif" font-size="9" fill="#2b3125" letter-spacing="2">SEN 07</text>
  ${mark(brand, 172, 148, 9, btn)}${word(brand.toUpperCase(), 207, 151.5, 8, btn, { ls: 2 })}
  ${word('WATER RESIST', 200, 257, 5.6, '#9a9a9a', { ls: 1.4, weight: 700 })}
  <path d="M150 140 Q200 128 250 140 L246 176 Q200 160 154 176 Z" fill="#fff" opacity=".08"/>`, { mat: 'resin', tilt: 6 });
}

function socks({ body, s1, s2, brand }) {
  const id = nid('c');
  const K = 'M150 40 L230 40 L232 226 Q234 266 270 286 L302 302 Q334 320 320 352 Q306 380 268 366 L186 328 Q150 308 150 260 Z';
  const one = (dx, dy, c) => `<g transform="translate(${dx} ${dy})">
    <path d="${K}" fill="${c}"/>
    <g clip-path="url(#${id})">
      <rect x="140" y="40" width="100" height="58" fill="${shade(c, -0.05)}"/>
      ${ribs(152, 230, 40, 98, 4, '#000', 0.16)}
      <rect x="140" y="58" width="100" height="10" fill="${s1}"/>
      <rect x="140" y="74" width="100" height="10" fill="${s2}"/>
      ${mark(brand, 190, 122, 18, s2, 'opacity=".9"')}
      <path d="M268 286 Q334 300 330 360 L260 380 Z" fill="${shade(c, -0.08)}"/>
      <path d="M150 230 Q160 300 220 330 L150 330 Z" fill="${shade(c, -0.07)}"/>
      ${stitch('M268 288 Q300 300 318 336', '#000', 0.9, 0.3)}
      ${crease('M160 180 Q190 186 222 180 M164 220 Q192 228 226 220', 5, 0.15)}
    </g></g>`;
  return svg(`${one(-46, 6, shade(body, -0.06))}${one(10, -8, body)}`, { mat: 'knit', defs: clip(id, K) });
}

/* ------------------------------ output ------------------------------ */
const ART = {
  'kaos-senja': () => tshirt({ body: '#e9dfc8', collar: '#7a2632', print: 'emb', brand: 'Sore Studio' }),
  'kaos-malam': () => tshirt({ body: '#2a2a2d', collar: '#3a3a3e', print: 'big', brand: 'Kala Works', ink: '#e9dfc8' }),
  'kaos-sage': () => tshirt({ body: '#a7b596', collar: '#93a283', print: 'small', brand: 'Teduh', ink: '#3f5233' }),
  'rugby-lawang': () => rugby({ a: '#efe6d2', b: '#6e1f2c', collar: '#f6f3ec', brand: 'Lawang' }),
  'hoodie-bata': () => hoodie({ body: '#9b4a2b', rib: '#e8dcc2', brand: 'Baskara' }),
  'fleece-teal': () => fleece({ body: '#1e4d58', trim: '#e2cf5c', brand: 'Rimba Gear' }),
  'coach-hitam': () => jacket({ body: '#222326', kind: 'coach', brand: 'Kala Works' }),
  'bomber-zaitun': () => jacket({ body: '#636a43', kind: 'bomber', brand: 'Nusa Supply' }),
  'kargo-marun': () => pants({ body: '#6c2a34', kind: 'cargo', brand: 'Arunika' }),
  'jeans-pudar': () => pants({ body: '#6f8db0', kind: 'jeans', brand: 'Tanah Air' }),
  'chino-pasir': () => pants({ body: '#cdb992', kind: 'chino', brand: 'Teduh' }),
  'trail-jamur': () => shoe({ main: '#bba78d', accent: '#c8531f', sole: '#2f2b27', mid: '#e8ddcb', lace: '#d9cbb5', kind: 'trail', brand: 'Kala Works' }),
  'runner-abu': () => shoe({ main: '#8c8d90', accent: '#6c2433', sole: '#c9b48e', mid: '#ece2cf', lace: '#5b5c5f', kind: 'runner', brand: 'Baskara', tagBg: '#e8571f', tagFg: '#fff' }),
  'sneakers-kapur': () => shoe({ main: '#f3f1ea', accent: '#e1ddd2', sole: '#d8c8a6', mid: '#f7f5ef', lace: '#ffffff', kind: 'canvas', brand: 'Nusa Supply', tagBg: '#2f5d8a', tagFg: '#f3f1ea' }),
  'chelsea-lumut': () => boots({ main: '#1f1f20', stripe: '#86a83a', brand: 'Rimba Gear' }),
  'wrap-samudra': () => wrap({ frame: '#2f45cf', l1: '#4062ff', l2: '#7b2ff0', l3: '#1b1c9e', brand: 'Arunika' }),
  'cateye-anggur': () => cateye({ frame: '#8d1b2e', lens: '#4a2633', brand: 'Senandika' }),
  'kotak-jelaga': () => square({ frame: '#141414', brand: 'Senandika' }),
  'topi-zaitun': () => cap({ body: '#717650', brand: 'Nusa Supply' }),
  'beanie-jingga': () => beanie({ body: '#e05a22', brand: 'Baskara' }),
  'tote-pasar': () => tote({ body: '#e9dfc9', ink: '#c9871f', brand: 'Arunika' }),
  'selempang-malam': () => sling({ body: '#232325', tab: '#e8471c', brand: 'Kala Works' }),
  'jam-kapsul': () => watch({ body: '#8b8d90', btn: '#e8571f', brand: 'Lawang' }),
  'kaos-kaki': () => socks({ body: '#ece4d2', s1: '#7a2632', s2: '#5e7a4a', brand: 'Teduh' }),
};

const only = process.argv.slice(2);
const names = Object.keys(ART).filter((n) => !only.length || only.includes(n));
await Promise.all(
  names.map(async (name) => {
    const doc = ART[name]();
    if (process.env.ART_SVG) writeFileSync(path.join(process.env.ART_SVG, `${name}.svg`), doc);
    await sharp(Buffer.from(doc)).webp({ quality: 84, alphaQuality: 90, effort: 6 }).toFile(path.join(OUT, `${name}.webp`));
  }),
);
console.log(`✓ ${names.length} gambar produk dibuat di public/products`);
