// Generator ilustrasi produk (SVG flat-lay) -> public/products/*.svg
// Jalankan: npm run art
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'products');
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
function svg(body, defs = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
<defs>
<filter id="sh" x="-30%" y="-30%" width="160%" height="170%" color-interpolation-filters="sRGB">
  <feDropShadow dx="6" dy="14" stdDeviation="10" flood-color="#1d1d1d" flood-opacity=".26"/>
</filter>
<linearGradient id="lit" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#fff" stop-opacity=".22"/>
  <stop offset=".5" stop-color="#fff" stop-opacity="0"/>
  <stop offset="1" stop-color="#000" stop-opacity=".22"/>
</linearGradient>
<linearGradient id="sheen" x1="0" y1="0" x2="1" y2=".6">
  <stop offset="0" stop-color="#fff" stop-opacity=".28"/>
  <stop offset=".35" stop-color="#fff" stop-opacity=".02"/>
  <stop offset=".6" stop-color="#fff" stop-opacity=".14"/>
  <stop offset="1" stop-color="#000" stop-opacity=".25"/>
</linearGradient>
${defs}
</defs>
<g filter="url(#sh)">${body}</g>
</svg>`;
}
const clip = (id, d) => `<clipPath id="${id}"><path d="${d}"/></clipPath>`;
const stitch = (d, c, w = 1.6) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-dasharray="5 4" stroke-linecap="round" opacity=".55"/>`;
const line = (d, c, w = 2, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
const ribs = (x1, x2, y1, y2, step, c, o = 0.25) => {
  let s = '';
  for (let x = x1; x <= x2; x += step) s += `M${x} ${y1} L${x} ${y2} `;
  return line(s, c, 1.4, o);
};

/* ------------------------------ tops ------------------------------ */
const TEE = 'M152 74 Q200 96 248 74 L302 90 Q326 100 354 142 L324 188 L294 172 L296 334 Q200 344 104 334 L106 172 L76 188 L46 142 Q74 100 98 90 Z';
function tshirt({ body, collar, print = 'emb' }) {
  const id = 'c' + uid++;
  const dk = shade(body, -0.14), dd = shade(body, -0.3);
  let art = '';
  if (print === 'emb') art = line('M226 132 q6 -8 12 0 t12 0 t10 -2', collar, 2.6);
  if (print === 'sun') art = `<circle cx="200" cy="178" r="30" fill="none" stroke="${collar}" stroke-width="5"/>
    <circle cx="200" cy="178" r="13" fill="${collar}"/>
    ${line('M150 228 L250 228 M160 242 L240 242 M172 256 L228 256', collar, 5)}`;
  return svg(`
  <path d="${TEE}" fill="${body}"/>
  <path d="M152 74 Q200 96 248 74 Q200 122 152 74 Z" fill="${dd}"/>
  <path d="M150 74 Q200 120 250 74" fill="none" stroke="${collar}" stroke-width="11" stroke-linecap="round"/>
  <g clip-path="url(#${id})">
    ${line('M150 200 Q165 262 140 330 M262 190 Q246 250 262 330 M106 176 Q120 182 128 200 M294 176 Q280 182 272 200', dk, 3, 0.45)}
  </g>
  ${stitch('M110 322 Q200 332 290 322', dk)}
  ${stitch('M56 148 L84 176 M344 148 L316 176', dk)}
  ${art}
  <path d="${TEE}" fill="url(#lit)"/>`, clip(id, TEE));
}

const LONG = 'M156 70 L244 70 L298 84 Q326 94 336 130 L364 296 L324 306 L296 176 L297 336 Q200 346 103 336 L104 176 L76 306 L36 296 L64 130 Q74 94 102 84 Z';
function rugby({ a, b, collar }) {
  const id = 'c' + uid++;
  let stripes = '';
  for (let y = 60, i = 0; y < 360; y += 34, i++) if (i % 2) stripes += `<rect x="0" y="${y}" width="400" height="34" fill="${b}"/>`;
  const cuffL = 'M36 296 L76 306 L80 288 L39 278 Z';
  return svg(`
  <path d="${LONG}" fill="${a}"/>
  <g clip-path="url(#${id})">${stripes}
    ${line('M150 200 Q162 262 142 330 M260 196 Q246 256 262 330', '#000', 3, 0.12)}
  </g>
  <path d="${cuffL}" fill="${b}"/><path d="${mirrorX(cuffL)}" fill="${b}"/>
  <path d="M103 336 Q200 346 297 336 L297 320 Q200 330 103 320 Z" fill="${b}"/>
  <path d="M156 70 Q200 90 244 70 Q200 112 156 70 Z" fill="${shade(a, -0.35)}"/>
  <rect x="191" y="94" width="18" height="78" rx="3" fill="${collar}"/>
  <circle cx="200" cy="118" r="3.6" fill="${shade(collar, -0.25)}"/><circle cx="200" cy="146" r="3.6" fill="${shade(collar, -0.25)}"/>
  <path d="M156 70 L200 96 L176 132 L144 84 Z" fill="${collar}"/>
  <path d="M244 70 L200 96 L224 132 L256 84 Z" fill="${collar}"/>
  ${line('M156 70 L200 96 L244 70', shade(collar, -0.2), 1.5, 0.8)}
  <path d="${LONG}" fill="url(#lit)"/>`, clip(id, LONG));
}

const HOODIE = 'M154 78 L246 78 L300 90 Q330 100 340 136 L366 300 L324 310 L298 182 L299 338 Q200 348 101 338 L102 182 L76 310 L34 300 L60 136 Q70 100 100 90 Z';
function hoodie({ body, rib, texture = 'cord' }) {
  const id = 'c' + uid++;
  const dk = shade(body, -0.16);
  let tex = '';
  if (texture === 'cord') { let d = ''; for (let x = 30; x < 372; x += 6) d += `M${x} 70 L${x} 350 `; tex = line(d, '#000', 1.2, 0.09); }
  const cuffL = 'M34 300 L76 310 L80 290 L37 280 Z';
  return svg(`
  <path d="M136 100 Q128 32 200 26 Q272 32 264 100 Z" fill="${shade(body, -0.12)}"/>
  <path d="M156 96 Q158 52 200 48 Q242 52 244 96 Q200 114 156 96 Z" fill="${shade(body, -0.38)}"/>
  <path d="${HOODIE}" fill="${body}"/>
  <g clip-path="url(#${id})">${tex}
    ${line('M152 210 Q160 270 146 330 M250 210 Q242 270 256 330', dk, 3, 0.4)}
  </g>
  <path d="M154 78 Q200 104 246 78 L240 96 Q200 120 160 96 Z" fill="${shade(body, -0.3)}"/>
  <path d="${cuffL}" fill="${rib}"/><path d="${mirrorX(cuffL)}" fill="${rib}"/>
  <path d="M101 338 Q200 348 299 338 L299 314 Q200 324 101 314 Z" fill="${rib}"/>
  ${ribs(110, 292, 318, 342, 7, shade(rib, -0.3), 0.35)}
  ${line('M200 104 L200 336', '#8f8f8f', 5)}
  ${line('M200 104 L200 336', '#cfcfcf', 2, 0.9)}
  <rect x="195" y="112" width="10" height="20" rx="3" fill="#bdbdbd"/>
  ${line('M188 104 L184 178 M212 104 L216 178', rib, 4)}
  <rect x="181" y="176" width="6" height="12" rx="2" fill="${shade(rib, -0.35)}"/><rect x="213" y="176" width="6" height="12" rx="2" fill="${shade(rib, -0.35)}"/>
  ${line('M140 246 L170 302 M260 246 L230 302', shade(body, -0.32), 3.5)}
  <path d="${HOODIE}" fill="url(#lit)"/>`, clip(id, HOODIE));
}

function fleece({ body, trim }) {
  const id = 'c' + uid++, pid = 'p' + uid++;
  const cuffL = 'M34 300 L76 310 L78 302 L35 292 Z';
  return svg(`
  <path d="${HOODIE}" fill="${body}"/>
  <g clip-path="url(#${id})">
    <rect width="400" height="400" fill="url(#${pid})"/>
    ${line('M150 210 Q160 270 146 330 M252 206 Q242 270 256 330', shade(body, -0.25), 3, 0.5)}
  </g>
  <path d="M152 78 Q200 62 248 78 L250 104 Q200 118 150 104 Z" fill="${shade(body, 0.04)}"/>
  ${line('M152 80 Q200 64 248 80', trim, 4)}
  <rect x="195" y="104" width="10" height="92" rx="3" fill="${trim}"/>
  ${line('M200 108 L200 192', shade(body, -0.4), 2)}
  <rect x="194" y="118" width="12" height="18" rx="3" fill="#d9d9d9"/>
  <path d="M120 160 L176 156 L178 206 L122 210 Z" fill="${shade(body, -0.08)}"/>
  ${line('M120 160 L176 156', trim, 4)}
  <path d="${cuffL}" fill="${trim}"/><path d="${mirrorX(cuffL)}" fill="${trim}"/>
  ${line('M102 334 Q200 344 298 334', trim, 4)}
  <path d="${HOODIE}" fill="url(#lit)"/>`,
  clip(id, HOODIE) + `<pattern id="${pid}" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r="1.3" fill="#fff" opacity=".07"/><circle cx="6.5" cy="7" r="1.1" fill="#000" opacity=".09"/></pattern>`);
}

function jacket({ body, kind }) {
  const id = 'c' + uid++;
  const dk = shade(body, -0.25), rib = shade(body, -0.32);
  let extra = '';
  if (kind === 'coach') {
    extra = `
    <path d="M154 78 L200 104 L172 146 L132 92 Z" fill="${shade(body, 0.08)}"/>
    <path d="M246 78 L200 104 L228 146 L268 92 Z" fill="${shade(body, 0.08)}"/>
    ${line('M200 104 L200 336', dk, 2.5)}
    ${[128, 168, 208, 248, 288].map((y) => `<circle cx="207" cy="${y}" r="5" fill="#9b9b9b"/><circle cx="207" cy="${y}" r="2" fill="#5d5d5d"/>`).join('')}
    ${line('M104 322 Q200 332 296 322', dk, 2.2, 0.8)}
    ${line('M168 328 L160 356 M232 328 L240 356', '#c9c9c9', 3)}
    <circle cx="160" cy="358" r="4" fill="#9b9b9b"/><circle cx="240" cy="358" r="4" fill="#9b9b9b"/>`;
  } else {
    const cuffL = 'M34 300 L76 310 L80 288 L37 278 Z';
    extra = `
    <path d="M154 78 Q200 98 246 78 L244 100 Q200 120 156 100 Z" fill="${rib}"/>
    ${ribs(160, 240, 84, 110, 6, '#000', 0.25)}
    <path d="${cuffL}" fill="${rib}"/><path d="${mirrorX(cuffL)}" fill="${rib}"/>
    <path d="M101 338 Q200 348 299 338 L299 312 Q200 322 101 312 Z" fill="${rib}"/>
    ${ribs(108, 294, 316, 342, 6, '#000', 0.22)}
    ${line('M200 108 L200 314', '#a9a9a9', 4)}
    <rect x="195" y="114" width="10" height="20" rx="3" fill="#d4d4d4"/>
    <rect x="70" y="160" width="30" height="40" rx="4" fill="${shade(body, -0.08)}" transform="rotate(-8 85 180)"/>
    ${line('M72 168 L98 164', dk, 2)}
    ${stitch('M140 240 L172 236 M260 240 L228 236', dk)}`;
  }
  return svg(`
  <path d="${HOODIE}" fill="${body}"/>
  <g clip-path="url(#${id})">
    ${line('M150 210 Q160 270 146 330 M252 206 Q242 270 256 330 M70 150 Q80 220 64 290 M330 150 Q320 220 336 290', dk, 3, 0.45)}
  </g>
  ${extra}
  <path d="${HOODIE}" fill="url(#sheen)"/>`, clip(id, HOODIE));
}

/* ----------------------------- bottoms ----------------------------- */
function pants({ body, kind }) {
  const id = 'c' + uid++;
  const wide = kind === 'cargo' || kind === 'jeans';
  const P = wide
    ? 'M128 34 L272 34 L304 372 L212 372 L200 166 L188 372 L96 372 Z'
    : 'M132 34 L268 34 L288 372 L210 372 L200 170 L190 372 L112 372 Z';
  const dk = shade(body, -0.22);
  const sc = kind === 'jeans' ? '#d6923f' : shade(body, -0.35);
  let extra = '';
  if (kind === 'cargo') {
    extra = `
    <rect x="102" y="186" width="62" height="74" rx="5" fill="${shade(body, -0.06)}"/>
    <rect x="100" y="178" width="66" height="22" rx="4" fill="${shade(body, -0.12)}"/>
    <rect x="236" y="186" width="62" height="74" rx="5" fill="${shade(body, -0.06)}"/>
    <rect x="234" y="178" width="66" height="22" rx="4" fill="${shade(body, -0.12)}"/>
    ${stitch('M108 196 L108 254 L158 254 L158 196 M242 196 L242 254 L292 254 L292 196', sc)}`;
  }
  if (kind === 'jeans') {
    extra = `
    <ellipse cx="152" cy="190" rx="34" ry="70" fill="#fff" opacity=".16"/>
    <ellipse cx="250" cy="190" rx="34" ry="70" fill="#fff" opacity=".16"/>
    ${line('M176 132 L196 150 M172 146 L194 160 M224 132 L204 150 M228 146 L206 160', '#fff', 2, 0.35)}
    ${stitch('M100 360 L192 360 M208 360 L300 360', sc)}`;
  }
  if (kind === 'chino') {
    extra = line('M152 70 L150 368 M248 70 L250 368', dk, 1.6, 0.4);
  }
  return svg(`
  <path d="${P}" fill="${body}"/>
  <g clip-path="url(#${id})">
    ${line('M150 120 Q140 240 156 370 M252 120 Q262 240 246 370', dk, 3, 0.35)}
  </g>
  <path d="M${wide ? 128 : 132} 34 L${wide ? 272 : 268} 34 L${wide ? 273 : 269} 56 L${wide ? 127 : 131} 56 Z" fill="${dk}"/>
  ${[148, 176, 224, 252].map((x) => `<rect x="${x}" y="31" width="7" height="30" rx="2" fill="${shade(body, -0.1)}"/>`).join('')}
  <circle cx="200" cy="45" r="5" fill="${kind === 'jeans' ? '#c49a4a' : shade(body, -0.4)}"/>
  ${line('M200 56 L200 140 Q200 152 188 156', dk, 2.2)}
  ${stitch('M214 58 L214 134 Q212 150 200 156', sc)}
  ${line(`M${wide ? 132 : 136} 60 Q164 70 170 106 M${wide ? 268 : 264} 60 Q236 70 230 106`, dk, 2.4)}
  ${stitch('M130 52 L270 52', sc)}
  ${extra}
  <path d="${P}" fill="url(#lit)"/>`, clip(id, P));
}

/* ----------------------------- footwear ----------------------------- */
const SHOE = 'M0 -120 C 36 -122 48 -94 46 -58 C 44 -18 50 22 50 60 C 50 106 30 128 0 128 C -30 128 -50 106 -50 60 C -50 22 -44 -18 -46 -58 C -48 -94 -36 -122 0 -120 Z';
function shoe({ main, accent, sole, mid, lace, kind }) {
  const pid = 'm' + uid++;
  const tex = kind === 'canvas'
    ? `<pattern id="${pid}" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 3 L6 3 M3 0 L3 6" stroke="#000" stroke-width=".6" opacity=".08"/></pattern>`
    : `<pattern id="${pid}" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.4" fill="#000" opacity=".14"/></pattern>`;
  let laces = '';
  for (let y = -50; y <= 18; y += 16) laces += `M-19 ${y} L19 ${y + 13} M19 ${y} L-19 ${y + 13} `;
  let eyelets = '';
  for (let y = -50; y <= 31; y += 16) eyelets += `<circle cx="-23" cy="${y}" r="2.6" fill="${shade(main, -0.45)}"/><circle cx="23" cy="${y}" r="2.6" fill="${shade(main, -0.45)}"/>`;
  const overlay = kind === 'trail'
    ? `${line('M-45 -30 C -30 -18 -26 18 -44 52 M45 -30 C 30 -18 26 18 44 52', accent, 9)}
       ${line('M-46 10 C -36 22 -34 40 -48 70 M46 10 C 36 22 34 40 48 70', accent, 6, 0.85)}`
    : kind === 'runner'
      ? `<path d="M-46 -40 C -20 -30 -20 30 -48 60 L-50 20 C -44 0 -44 -20 -46 -40 Z" fill="${accent}"/>
         <path d="M46 -40 C 20 -30 20 30 48 60 L50 20 C 44 0 44 -20 46 -40 Z" fill="${accent}"/>`
      : '';
  const one = `
    <path d="${SHOE}" transform="scale(1.09 1.06)" fill="${sole}"/>
    <path d="${SHOE}" transform="scale(1.03 1.02)" fill="${mid}"/>
    <path d="${SHOE}" transform="scale(.93 .95)" fill="${main}"/>
    <path d="${SHOE}" transform="scale(.93 .95)" fill="url(#${pid})"/>
    ${overlay}
    <path d="M-44 62 C -44 100 -28 118 0 118 C 28 118 44 100 44 62 C 28 74 -28 74 -44 62 Z" fill="${kind === 'canvas' ? shade(main, -0.06) : shade(accent, 0.1)}" opacity="${kind === 'canvas' ? 1 : 0.9}"/>
    <path d="M-38 -94 C -30 -118 30 -118 38 -94 C 20 -102 -20 -102 -38 -94 Z" fill="${shade(accent, -0.15)}"/>
    <ellipse cx="0" cy="-80" rx="27" ry="30" fill="${shade(main, -0.25)}"/>
    <ellipse cx="0" cy="-80" rx="21" ry="24" fill="${shade(main, -0.6)}"/>
    <rect x="-17" y="-70" width="34" height="100" rx="14" fill="${shade(main, 0.1)}"/>
    ${eyelets}
    ${line(laces, lace, 4.4)}
    <rect x="-9" y="-140" width="18" height="26" rx="5" fill="${accent}"/>
    <path d="${SHOE}" transform="scale(.93 .95)" fill="url(#lit)"/>`;
  return svg(`
  <g transform="translate(146 206) rotate(-7)">${one}</g>
  <g transform="translate(258 196) rotate(7) scale(-1 1)">${one}</g>`, tex);
}

function boots({ main, stripe }) {
  const B = 'M0 -118 C 40 -120 54 -90 52 -50 C 50 -10 54 30 54 66 C 54 112 32 132 0 132 C -32 132 -54 112 -54 66 C -54 30 -50 -10 -52 -50 C -54 -90 -40 -120 0 -118 Z';
  const one = `
    <path d="${B}" transform="scale(1.1 1.07)" fill="#141414"/>
    <path d="${B}" transform="scale(1.04 1.03)" fill="${stripe}"/>
    <path d="${B}" transform="scale(.97 .98)" fill="${main}"/>
    <path d="M-52 -50 C -40 -40 -40 -4 -52 6 Z" fill="#3b3b3b"/><path d="M52 -50 C 40 -40 40 -4 52 6 Z" fill="#3b3b3b"/>
    ${line('M-48 -42 L-48 0 M-45 -40 L-45 -2 M48 -42 L48 0 M45 -40 L45 -2', '#555', 1.2, 0.8)}
    <ellipse cx="0" cy="-62" rx="38" ry="44" fill="#2a2a2a"/>
    <ellipse cx="0" cy="-60" rx="31" ry="37" fill="#6b5442"/>
    <ellipse cx="0" cy="-56" rx="24" ry="28" fill="#4a392c"/>
    <rect x="-10" y="-138" width="20" height="30" rx="6" fill="${stripe}"/>
    ${stitch('M-40 40 C -40 90 -24 114 0 116 C 24 114 40 90 40 40', '#555')}
    <path d="${B}" transform="scale(.97 .98)" fill="url(#sheen)"/>`;
  return svg(`
  <g transform="translate(146 206) rotate(-8)">${one}</g>
  <g transform="translate(258 194) rotate(8) scale(-1 1)">${one}</g>`);
}

/* ----------------------------- eyewear ----------------------------- */
function wrap({ frame, l1, l2, l3 }) {
  const g = 'g' + uid++;
  return svg(`
  ${line('M66 178 Q44 180 30 198 M334 178 Q356 180 370 198', frame, 9)}
  <path d="M60 176 Q200 138 340 176 L338 192 Q200 160 62 192 Z" fill="${frame}"/>
  <path d="M66 186 Q200 156 334 186 Q338 236 302 252 Q252 266 214 238 Q200 228 186 238 Q148 266 98 252 Q62 236 66 186 Z" fill="url(#${g})"/>
  ${line('M88 198 Q150 178 214 186', '#fff', 6, 0.35)}
  ${line('M240 196 Q290 190 320 206', '#fff', 3, 0.25)}
  <path d="M66 186 Q200 156 334 186" fill="none" stroke="${shade(frame, 0.2)}" stroke-width="3"/>`,
  `<linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${l1}"/><stop offset=".5" stop-color="${l2}"/><stop offset="1" stop-color="${l3}"/></linearGradient>`);
}

function cateye({ frame, lens }) {
  const g = 'g' + uid++;
  const F = 'M50 168 Q120 154 190 176 Q198 222 176 246 Q130 266 94 250 Q64 234 50 168 Z';
  const L = 'M70 184 Q122 172 176 188 Q182 218 166 236 Q130 250 102 238 Q80 226 70 184 Z';
  return svg(`
  ${line('M54 172 Q36 172 26 160 M346 172 Q364 172 374 160', frame, 8)}
  <path d="${F}" fill="${frame}" opacity=".94"/><path d="${mirrorX(F)}" fill="${frame}" opacity=".94"/>
  <path d="${L}" fill="url(#${g})"/><path d="${mirrorX(L)}" fill="url(#${g})"/>
  ${line('M186 188 Q200 180 214 188', frame, 10)}
  ${line('M60 174 Q120 160 186 180 M340 174 Q280 160 214 180', '#fff', 2.5, 0.35)}
  <circle cx="58" cy="176" r="3.5" fill="#d8d8d8"/><circle cx="342" cy="176" r="3.5" fill="#d8d8d8"/>`,
  `<linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(lens, 0.15)}"/><stop offset="1" stop-color="${shade(lens, -0.25)}"/></linearGradient>`);
}

function square({ frame }) {
  const g = 'g' + uid++;
  return svg(`
  ${line('M58 166 Q40 166 30 152 M342 166 Q360 166 370 152', frame, 9)}
  <rect x="54" y="146" width="140" height="108" rx="24" fill="${frame}"/>
  <rect x="206" y="146" width="140" height="108" rx="24" fill="${frame}"/>
  <rect x="68" y="160" width="112" height="80" rx="15" fill="url(#${g})"/>
  <rect x="220" y="160" width="112" height="80" rx="15" fill="url(#${g})"/>
  <rect x="186" y="164" width="28" height="14" rx="6" fill="${frame}"/>
  ${line('M84 230 L150 170 M236 230 L302 170', '#fff', 7, 0.12)}
  ${line('M60 152 L188 152 M212 152 L340 152', '#fff', 2, 0.18)}`,
  `<linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4b4b4b"/><stop offset="1" stop-color="#151515"/></linearGradient>`);
}

/* --------------------------- accessories --------------------------- */
function cap({ body }) {
  const dk = shade(body, -0.25);
  const crown = 'M100 228 C 100 140 150 96 205 96 C 262 96 306 140 304 226 Q200 240 100 228 Z';
  return svg(`
  <path d="${crown}" fill="${body}"/>
  ${line('M204 98 Q166 150 158 232 M204 98 Q242 150 252 232 M204 98 Q204 170 204 236', dk, 2.4, 0.7)}
  ${stitch('M198 100 Q160 150 152 232 M210 100 Q248 150 258 232', dk)}
  <circle cx="132" cy="168" r="4" fill="${dk}"/><circle cx="276" cy="168" r="4" fill="${dk}"/>
  <ellipse cx="204" cy="98" rx="10" ry="6" fill="${shade(body, -0.1)}"/>
  <rect x="180" y="160" width="48" height="26" rx="4" fill="${shade(body, 0.12)}"/>
  <path d="M92 222 Q200 252 314 220 Q338 262 292 290 Q200 318 110 292 Q64 266 92 222 Z" fill="${shade(body, -0.06)}"/>
  ${stitch('M100 236 Q200 266 306 234 M106 252 Q200 280 300 250', dk)}
  <path d="M92 222 Q200 252 314 220 Q200 262 92 222 Z" fill="${shade(body, -0.35)}"/>
  <path d="${crown}" fill="url(#lit)"/>`);
}

function beanie({ body }) {
  const id = 'c' + uid++;
  const D = 'M106 250 C 104 140 150 84 200 84 C 250 84 296 140 294 250 Z';
  const C = 'M94 236 Q200 220 306 236 L310 320 Q200 336 90 320 Z';
  return svg(`
  <path d="${D}" fill="${body}"/>
  <g clip-path="url(#${id})">${ribs(100, 300, 80, 260, 9, shade(body, -0.35), 0.35)}</g>
  <path d="${C}" fill="${shade(body, -0.06)}"/>
  ${ribs(96, 306, 230, 332, 9, shade(body, -0.38), 0.4)}
  <rect x="236" y="262" width="34" height="22" rx="3" fill="#1e1e1e"/>
  <path d="${D}" fill="url(#lit)"/><path d="${C}" fill="url(#lit)"/>`, clip(id, D));
}

function tote({ body, ink }) {
  const pid = 'p' + uid++;
  const T = 'M92 128 L308 128 L320 352 L80 352 Z';
  return svg(`
  ${line('M150 132 C 146 40 254 40 250 132', shade(body, -0.16), 15)}
  ${line('M138 132 C 128 22 272 22 262 132', shade(body, -0.08), 15)}
  <path d="${T}" fill="${body}"/>
  <path d="${T}" fill="url(#${pid})"/>
  <path d="M92 128 L308 128 L309 148 L91 148 Z" fill="${shade(body, -0.08)}"/>
  ${stitch('M92 144 L308 144', shade(body, -0.4))}
  ${[138, 150, 250, 262].map((x) => `<rect x="${x - 9}" y="128" width="18" height="34" fill="${shade(body, -0.05)}"/>`).join('')}
  <path d="M200 218 l10 22 24 3 -18 16 5 24 -21 -12 -21 12 5 -24 -18 -16 24 -3 Z" fill="${ink}"/>
  <text x="200" y="320" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-size="24" font-weight="900" font-style="italic" fill="${ink}" letter-spacing="1">KASIRA</text>
  <path d="${T}" fill="url(#lit)"/>`,
  `<pattern id="${pid}" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 2.5 L5 2.5 M2.5 0 L2.5 5" stroke="#6b5a3a" stroke-width=".7" opacity=".14"/></pattern>`);
}

function sling({ body, tab }) {
  const pid = 'p' + uid++;
  const S = 'M88 214 Q86 170 132 166 L278 160 Q324 160 324 206 Q324 266 270 270 L136 274 Q88 272 88 228 Z';
  return svg(`
  ${line('M112 196 C 96 70 306 60 300 182', shade(body, 0.08), 17)}
  <rect x="262" y="96" width="26" height="20" rx="4" fill="#3a3a3a" transform="rotate(38 275 106)"/>
  <path d="${S}" fill="${body}"/>
  <path d="${S}" fill="url(#${pid})"/>
  ${line('M106 200 Q205 180 306 196', '#4d4d4d', 4)}
  ${line('M120 240 Q205 228 292 238', '#4d4d4d', 3.5)}
  <rect x="290" y="192" width="10" height="22" rx="3" fill="#8a8a8a"/>
  <rect x="150" y="236" width="9" height="18" rx="3" fill="#8a8a8a"/>
  <rect x="118" y="200" width="22" height="12" rx="2" fill="${tab}"/>
  <path d="${S}" fill="url(#sheen)"/>`,
  `<pattern id="${pid}" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M0 0 L12 0 M0 0 L0 12" stroke="#fff" stroke-width=".7" opacity=".07"/></pattern>`);
}

function watch({ body, btn }) {
  let holes = '';
  for (let y = 292; y < 360; y += 16) holes += `<circle cx="200" cy="${y}" r="4" fill="${shade(body, -0.4)}"/>`;
  return svg(`
  <path d="M166 34 L234 34 L242 140 L158 140 Z" fill="${shade(body, -0.05)}"/>
  <path d="M158 260 L242 260 L234 374 L166 374 Z" fill="${shade(body, -0.05)}"/>
  ${holes}
  <rect x="162" y="318" width="76" height="12" rx="4" fill="${shade(body, -0.18)}"/>
  <rect x="${118}" y="150" width="12" height="26" rx="4" fill="${btn}"/><rect x="${118}" y="224" width="12" height="26" rx="4" fill="${btn}"/>
  <rect x="270" y="150" width="12" height="26" rx="4" fill="${btn}"/><rect x="270" y="224" width="12" height="26" rx="4" fill="${btn}"/>
  <rect x="126" y="116" width="148" height="168" rx="38" fill="${shade(body, -0.12)}"/>
  <rect x="140" y="132" width="120" height="136" rx="26" fill="#2c2c2c"/>
  <rect x="156" y="160" width="88" height="78" rx="8" fill="#b9c4a6"/>
  <text x="200" y="212" text-anchor="middle" font-family="Courier New, monospace" font-size="30" font-weight="700" fill="#2b3125">10:08</text>
  <text x="200" y="230" text-anchor="middle" font-family="Arial, sans-serif" font-size="9" fill="#2b3125" letter-spacing="2">SEN 07</text>
  <text x="200" y="152" text-anchor="middle" font-family="Arial, sans-serif" font-size="8" fill="${btn}" letter-spacing="2">KAPSUL</text>
  <rect x="126" y="116" width="148" height="168" rx="38" fill="url(#sheen)"/>`);
}

function socks({ body, s1, s2 }) {
  const id = 'c' + uid++;
  const K = 'M150 40 L230 40 L232 226 Q234 266 270 286 L302 302 Q334 320 320 352 Q306 380 268 366 L186 328 Q150 308 150 260 Z';
  const one = (dx, dy, c) => `<g transform="translate(${dx} ${dy})">
    <path d="${K}" fill="${c}"/>
    <g clip-path="url(#${id})">
      <rect x="140" y="40" width="100" height="58" fill="${shade(c, -0.05)}"/>
      ${ribs(152, 230, 40, 98, 6, '#000', 0.12)}
      <rect x="140" y="58" width="100" height="10" fill="${s1}"/>
      <rect x="140" y="74" width="100" height="10" fill="${s2}"/>
      <path d="M268 286 Q334 300 330 360 L260 380 Z" fill="${shade(c, -0.08)}"/>
      <path d="M150 230 Q160 300 220 330 L150 330 Z" fill="${shade(c, -0.07)}"/>
    </g>
    <path d="${K}" fill="url(#lit)"/></g>`;
  return svg(`${one(-46, 6, shade(body, -0.06))}${one(10, -8, body)}`, clip(id, K));
}

/* ------------------------------ output ------------------------------ */
const ART = {
  'kaos-senja': () => tshirt({ body: '#e9dfc8', collar: '#7a2632' }),
  'kaos-malam': () => tshirt({ body: '#2a2a2d', collar: '#e9dfc8', print: 'sun' }),
  'kaos-sage': () => tshirt({ body: '#a7b596', collar: '#93a283', print: 'none' }),
  'rugby-lawang': () => rugby({ a: '#efe6d2', b: '#6e1f2c', collar: '#f6f3ec' }),
  'hoodie-bata': () => hoodie({ body: '#9b4a2b', rib: '#e8dcc2' }),
  'fleece-teal': () => fleece({ body: '#1e4d58', trim: '#e2cf5c' }),
  'coach-hitam': () => jacket({ body: '#222326', kind: 'coach' }),
  'bomber-zaitun': () => jacket({ body: '#636a43', kind: 'bomber' }),
  'kargo-marun': () => pants({ body: '#6c2a34', kind: 'cargo' }),
  'jeans-pudar': () => pants({ body: '#6f8db0', kind: 'jeans' }),
  'chino-pasir': () => pants({ body: '#d6c5a1', kind: 'chino' }),
  'trail-jamur': () => shoe({ main: '#bba78d', accent: '#c8531f', sole: '#2f2b27', mid: '#e8ddcb', lace: '#d9cbb5', kind: 'trail' }),
  'runner-abu': () => shoe({ main: '#8c8d90', accent: '#6c2433', sole: '#c9b48e', mid: '#ece2cf', lace: '#5b5c5f', kind: 'runner' }),
  'sneakers-kapur': () => shoe({ main: '#f3f1ea', accent: '#e1ddd2', sole: '#d8c8a6', mid: '#f7f5ef', lace: '#ffffff', kind: 'canvas' }),
  'chelsea-lumut': () => boots({ main: '#1f1f20', stripe: '#86a83a' }),
  'wrap-samudra': () => wrap({ frame: '#2f45cf', l1: '#4062ff', l2: '#7b2ff0', l3: '#1b1c9e' }),
  'cateye-anggur': () => cateye({ frame: '#8d1b2e', lens: '#4a2633' }),
  'kotak-jelaga': () => square({ frame: '#141414' }),
  'topi-zaitun': () => cap({ body: '#717650' }),
  'beanie-jingga': () => beanie({ body: '#e05a22' }),
  'tote-pasar': () => tote({ body: '#e9dfc9', ink: '#e8471c' }),
  'selempang-malam': () => sling({ body: '#232325', tab: '#e8471c' }),
  'jam-kapsul': () => watch({ body: '#8b8d90', btn: '#e8571f' }),
  'kaos-kaki': () => socks({ body: '#ece4d2', s1: '#7a2632', s2: '#6f7f4a' }),
};

for (const [name, fn] of Object.entries(ART)) {
  writeFileSync(path.join(OUT, `${name}.svg`), fn());
}
console.log(`✓ ${Object.keys(ART).length} ilustrasi produk dibuat di public/products`);
