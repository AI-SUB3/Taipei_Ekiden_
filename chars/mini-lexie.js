// <mini-lexie state="run" facing="right" speed="1"></mini-lexie>
// state: idle | walk | run      play(): thumbs | wave | rub | kick | drink
(() => {
const INK = '#4a2f2a', SKIN = '#ffdfca', SHADE = '#f6c0a4', HAIR = '#4d3026', SHEEN = '#80503d',
  TOP = '#f6f7ea', NAVY = '#2d3c6b', SHORT = '#dcdce2', SHORT2 = '#b9b9c6', TAPE = '#28282e';
const DUR = { thumbs: 2.2, wave: 2.4, rub: 3.2, kick: 2.6, drink: 2.8 };
const HEART = 'M0 5C-9 -2 -6 -9 -1.5 -8 Q0 -7.4 0 -5.6 Q0 -7.4 1.5 -8 C6 -9 9 -2 0 5Z';

const limb = id => `<path id="${id}o" fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round"/><path id="${id}" fill="none" stroke="${SKIN}" stroke-linecap="round" stroke-linejoin="round"/>`;
const hand = id => `<g id="${id}">
  <g data-h="fist"><circle r="10" fill="${SKIN}" stroke="${INK}" stroke-width="3.4"/><path d="M1 -3Q6 -2 6 3" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/></g>
  <g data-h="thumb"><path d="M-5 -6C-6 -14 -5 -21 0 -21C5 -21 5 -14 4 -7" fill="${SKIN}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/><rect x="-10" y="-8" width="21" height="19" rx="8" fill="${SKIN}" stroke="${INK}" stroke-width="3.4"/><path d="M3 -2H9M3 4H9" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><path d="M-3.4 -9H3" stroke="${SKIN}" stroke-width="4"/></g>
  <g data-h="palm"><path d="M-9 5C-11 -2 -16 -5 -14 -9C-11 -12 -8 -7 -7 -5L-7 -15C-6 -19 -2 -19 -1.6 -15C-1 -20 4 -20 4 -15C5 -18 9.500 -17 9 -12L9 2C9 10 -5 13 -9 5Z" fill="${SKIN}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/><path d="M-1.600 -14V-7M4 -14V-7" stroke="${INK}" stroke-width="1.800" stroke-linecap="round"/></g>
</g>`;
const shoe = id => `<g id="${id}"><path d="M-10 -12H9V2H-10Z" fill="#fff" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
  <path d="M-14 -3C-15 4 -16 10 -15 13L31 13C33 5 26 0 18 -1C13 -2 11 -6 8 -7C2 -2 -6 -2 -11 -7C-13 -7 -14 -5 -14 -3Z" fill="#f7f8fb" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
  <path d="M-6 10C0 0 6 1 12 10Z" fill="#c9cede"/><path d="M9 -3L14 -6M13 0L18 -3" stroke="${NAVY}" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M-16 10C-17 17 -14 19 -9 19H24C32 19 35 14 32 10C18 13 0 12 -16 10Z" fill="#e4e6ee" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/><path d="M12 15.500H25" stroke="#ff8d86" stroke-width="3" stroke-linecap="round"/></g>`;

const SVG = `<svg viewBox="0 0 300 420" role="img" aria-label="Mini Lexie">
<ellipse id="shadow" cx="150" cy="402" rx="62" ry="8" fill="#1d2433" opacity=".22"/>
<g id="flip"><g id="root">
<g class="up"><path id="tail" fill="${HAIR}" stroke="${INK}" stroke-width="3.600" stroke-linejoin="round"/><path id="tailS" fill="none" stroke="${SHEEN}" stroke-width="4" stroke-linecap="round"/>${limb('fa')}<path id="watch" stroke="#23242b" stroke-width="20" fill="none"/><path id="watch2" stroke="#8fa0b8" stroke-width="9" fill="none"/>${hand('fh')}</g>
${limb('fl')}${shoe('fs')}<path id="fto" stroke="${INK}" stroke-width="42" fill="none"/><path id="ft" stroke="${SHORT2}" stroke-width="35" fill="none"/>
${limb('nl')}${shoe('ns')}
<g class="up"><path d="M137 170H167V208H137Z" fill="${SHADE}" stroke="${INK}" stroke-width="3.600"/><path id="torso" fill="${SKIN}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path id="bshade" fill="${SHADE}" opacity=".7"/></g>
<path id="nto" stroke="${INK}" stroke-width="43" fill="none"/><path id="pelo" d="M109 270C126 294 160 306 197 290C197 302 191 309 180 311Q150 322 122 311C110 303 107 286 109 270Z" fill="${INK}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
<path d="M109 270C126 294 160 306 197 290C197 302 191 309 180 311Q150 322 122 311C110 303 107 286 109 270Z" fill="${SHORT}"/><path id="nt" stroke="${SHORT}" stroke-width="36" fill="none"/><path id="ntl" stroke="${SHORT2}" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M112 284C130 304 160 313 192 303" stroke="${SHORT2}" stroke-width="3" fill="none"/>
<g class="up"><path id="band" stroke="${TAPE}" stroke-width="10" fill="none" stroke-linecap="round"/>
<path d="M170 303C163 298 160 306 169 305C178 309 180 299 170 303M168 305L164 314M171 305L175 313" stroke="#fff" stroke-width="2.600" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<path id="tape1" stroke="${TAPE}" stroke-width="8.500" fill="none"/><path id="tape2" stroke="${TAPE}" stroke-width="8" fill="none"/><path id="navel" stroke="#d98d72" stroke-width="3" fill="none" stroke-linecap="round"/>
<path id="kick" stroke="#ff7f8e" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="M122 199C111 206 109 222 111 239C135 248 166 247 190 235C191 220 189 207 181 199C176 214 130 214 122 199Z" fill="${TOP}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
<path d="M122.500 203C113.500 209 111.500 223 113 237.400C125 241 140 243 154 242.600L131 210C127 208 124 206 122.500 203Z" fill="${NAVY}"/>
<g id="bib"><g transform="rotate(-3 160 227)"><rect x="133" y="211" width="54" height="34" rx="3" fill="#fff" stroke="${INK}" stroke-width="2.600"/><path d="M134.300 212.300H185.700V220H134.300Z" fill="#ea4656"/><path d="M165 212.300H185.700V220H161Z" fill="#ff86b0"/><rect x="136.500" y="222.500" width="47" height="17" rx="2" fill="#6a64c0"/><g id="txt"><text x="160" y="236" text-anchor="middle" font-family="Nunito,Quicksand,'Arial Rounded MT Bold',Arial,sans-serif" font-weight="900" font-size="14" letter-spacing=".6" fill="#fff">LEXIE</text></g></g></g>
<g id="head">
 <path d="M84 100C74 142 88 172 112 178C126 184 150 176 160 160L200 90Z" fill="${HAIR}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
 <path d="M98 96C94 118 97 146 110 163C122 179 140 187 160 187C184 187 204 175 213 155C220 138 220 116 215 96Z" fill="${SKIN}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
 <path d="M104 108C130 124 190 122 216 106L214 92L102 92Z" fill="${SHADE}" opacity=".75"/>
 <ellipse cx="136" cy="158" rx="12" ry="7.500" fill="#ff9c9c" opacity=".62"/><ellipse cx="203" cy="157" rx="9" ry="7.500" fill="#ff9c9c" opacity=".62"/>
 <g id="eyes"></g>
 <path d="M140 119Q147 113 155 114.500M187 113Q194 112 200 117" stroke="${HAIR}" stroke-width="3.600" fill="none" stroke-linecap="round"/>
 <path d="M175 149Q179 152 175 154" stroke="#dc8f76" stroke-width="2.800" fill="none" stroke-linecap="round"/>
 <g id="mouth"></g>
 <path d="M99 92C96 108 96 122 100 137C104 150 106 158 103 168C114 160 119 146 117 130C128 126 142 116 150 101C162 112 186 116 204 108C208 122 208 134 213 146C221 132 222 112 216 90Z" fill="${HAIR}" stroke="${INK}" stroke-width="3.400" stroke-linejoin="round"/>
 <path d="M107 112C106 126 109 134 110 146M126 112Q135 108 140 101M172 104Q186 108 198 103" stroke="${SHEEN}" stroke-width="3.600" fill="none" stroke-linecap="round"/>
 <ellipse cx="97" cy="143" rx="10" ry="13" fill="${SKIN}" stroke="${INK}" stroke-width="3.600"/><path d="M99 148L103 162" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M99 148L103 162" stroke="#fff" stroke-width="5.600" stroke-linecap="round"/><circle cx="98" cy="144" r="6.600" fill="#fff" stroke="${INK}" stroke-width="2.600"/>
 <path d="M83 104C74 58 108 27 152 27C196 27 224 56 220 98C176 86 126 88 83 104Z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
 <path d="M86 99C81 74 90 56 104 45C98 64 100 82 106 94Z" fill="#dfe3ee"/><path d="M152 28C132 44 124 66 124 91M156 28C186 40 200 62 202 90" stroke="#ccd2e0" stroke-width="2.800" fill="none"/><ellipse cx="153" cy="27" rx="7" ry="4" fill="#fff" stroke="${INK}" stroke-width="3"/>
 <path transform="translate(166 68) scale(1.150)" d="${HEART}" fill="#c3b4ea"/>
 <path d="M118 97C146 82 196 78 224 90C246 99 259 111 256 119C254 124 246 121 238 118C202 105 160 104 126 111C113 113 109 103 118 97Z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
 <path d="M124 106C160 97 206 99 248 116" stroke="#d3d8e6" stroke-width="4" fill="none" stroke-linecap="round"/>
</g>
${limb('na')}<g id="bottle"><g transform="translate(2 -2)"><rect x="-8" y="-30" width="16" height="40" rx="6" fill="#bfe6f5" stroke="${INK}" stroke-width="3.200"/><rect x="-6.300" y="-12" width="12.600" height="11" fill="#8a7bd8"/><path d="M-5 -30V-36H5V-30Z" fill="#8a7bd8" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></g></g>${hand('nh')}
</g></g><g id="hearts"></g></g></svg>`;

const lerp = (a, b, k) => a + (b - a) * k, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = k => (k = cl(k), k * k * (3 - 2 * k)), TAU = Math.PI * 2, R = n => n.toFixed(1);
// 二段骨架：回傳兩段的角度（0 = 垂直向下，正 = 往前）
const ik = (dx, dy, a, b, side) => {
  const d = cl(Math.hypot(dx, dy), 6, a + b - .05), base = Math.atan2(dx, dy);
  const A = Math.acos(cl((a * a + d * d - b * b) / (2 * a * d), -1)), K = Math.acos(cl((a * a + b * b - d * d) / (2 * a * b), -1));
  return [base + side * A, -side * (Math.PI - K)];
};
const fk = (x, y, a, b, [t, f]) => { const ex = x + Math.sin(t) * a, ey = y + Math.cos(t) * a; return [ex, ey, ex + Math.sin(t + f) * b, ey + Math.cos(t + f) * b]; };
// 一步的腳軌跡：s 支撐比例、r 步幅半徑、h 抬腳高度
const step = (p, s, r, h) => {
  p = (p % 1 + 1) % 1;
  if (p < s) { const k = p / s; return [lerp(r, -r, k), 0, k < .18 ? -.28 * (1 - k / .18) : k > .7 ? (k - .7) * 1.5 : 0]; }
  const k = (p - s) / (1 - s); return [lerp(-r, r, ease(k)), -h * Math.sin(Math.PI * Math.pow(k, .8)), lerp(.75, -.28, ease(k)) + .35 * Math.sin(Math.PI * k) * (1 - k)];
};
const EYE = (x, open, w = 1) => open < .15 ? `<path d="M${x - 9} 139Q${x} 145 ${x + 9} 139" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`
  : `<g transform="translate(${x} 138) scale(${w} ${open * w})"><ellipse rx="8.600" ry="12" fill="#3a221d"/><ellipse cy="5" rx="5.600" ry="5" fill="#8a5440"/><circle cx="3" cy="-5" r="3.800" fill="#fff"/><circle cx="-3" cy="5" r="1.800" fill="#fff"/></g><path d="M${x - 10.5} ${R(138 - 3 * open)}C${x - 8} ${R(138 - 16 * open)} ${x + 7} ${R(138 - 17 * open)} ${x + 9.5} ${R(138 - 5 * open)}" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
const SMILE = x => `<path d="M${x - 10} 142Q${x} 128 ${x + 10} 142" stroke="${INK}" stroke-width="4.400" fill="none" stroke-linecap="round"/>`;
const MOUTH = {
  open: `<path d="M157 161Q170 165 184 160Q183 176 171 176.500Q159 176 157 161Z" fill="#b8434a" stroke="${INK}" stroke-width="3.200" stroke-linejoin="round"/><path d="M160 163.500Q171 166.500 181.500 162.500L180.500 166.500Q171 170 161 167.500Z" fill="#fff"/>`,
  oh: `<ellipse cx="172" cy="168" rx="6" ry="7" fill="#b8434a" stroke="${INK}" stroke-width="3.200"/>`,
  soft: `<path d="M160 164Q171 174 182 163" stroke="${INK}" stroke-width="3.800" fill="none" stroke-linecap="round"/>`,
  sip: `<ellipse cx="173" cy="166" rx="4.500" ry="4" fill="#b8434a" stroke="${INK}" stroke-width="3"/>`
};

class MiniLexie extends HTMLElement {
  static observedAttributes = ['state', 'facing', 'speed'];
  constructor() {
    super();
    const s = this.attachShadow({ mode: 'open' });
    s.innerHTML = `<style>:host{display:inline-block;width:220px;-webkit-tap-highlight-color:transparent}svg{display:block;width:100%;height:auto;overflow:visible}</style>${SVG}`;
    this.$ = {}; s.querySelectorAll('[id]').forEach(e => this.$[e.id] = e); this.ups = s.querySelectorAll('.up');
    this.ph = 0; this.t = 0; this.w = { walk: 0, run: 0 }; this.tail = [.2, .3, .4, .5]; this.tv = [0, 0, 0, 0]; this.blink = 2; this.cache = {}; this.act = null;
  }
  get state() { return this.getAttribute('state') || 'idle'; } set state(v) { this.setAttribute('state', v); }
  get facing() { return this.getAttribute('facing') === 'left' ? 'left' : 'right'; } set facing(v) { this.setAttribute('facing', v); }
  get speed() { const v = parseFloat(this.getAttribute('speed')); return v >= 0 ? v : 1; } set speed(v) { this.setAttribute('speed', v); }
  // 腳底往後推的速度（CSS px / 秒），背景用這個值捲動就不會滑步
  get groundSpeed() { return (this.w.walk * 73 * .95 + this.w.run * 140 * 1.3) * this.speed * (this.clientWidth || 220) / 300; }
  play(name) {
    if (!DUR[name]) return;
    this.act = { name, t: 0 };
    if (this.calm) { this.act.t = DUR[name] * .5; this.draw(0); clearTimeout(this.to); this.to = setTimeout(() => { this.act = null; this.draw(0); }, 1800); }
  }
  connectedCallback() {
    this.calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.w = { walk: +(this.state === 'walk'), run: +(this.state === 'run') };
    this.draw(0); if (this.calm) return;
    let last = performance.now();
    const loop = n => { const dt = Math.min(.05, (n - last) / 1000); last = n; this.draw(dt); this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
  }
  disconnectedCallback() { cancelAnimationFrame(this.raf); clearTimeout(this.to); }
  attributeChangedCallback(k) { if (this.calm && this.isConnected) { if (k === 'state') this.w = { walk: +(this.state === 'walk'), run: +(this.state === 'run') }; this.draw(0); } }
  html(id, v) { if (this.cache[id] !== v) { this.cache[id] = v; this.$[id].innerHTML = v; } }
  line(id, pts, w, ow) { const d = 'M' + pts.map(p => R(p[0]) + ' ' + R(p[1])).join('L'); for (const [i, k] of [[id, w], [id + 'o', ow]]) { this.$[i].setAttribute('d', d); this.$[i].setAttribute('stroke-width', k); } }
  hand(id, x, y, kind, rot = 0) { this.$[id].setAttribute('transform', `translate(${R(x)} ${R(y)}) rotate(${R(rot)})`); if (this.cache[id] !== kind) { this.cache[id] = kind; for (const g of this.$[id].children) g.style.display = g.dataset.h === kind ? '' : 'none'; } }

  draw(dt) {
    const $ = this.$, w = this.w, sp = this.speed, A = (e, k, v) => $[e].setAttribute(k, v);
    dt *= 1; this.t += dt; const t = this.t;
    for (const k of ['walk', 'run']) w[k] = dt ? lerp(w[k], +(this.state === k), 1 - Math.exp(-dt * 7)) : w[k];
    const mv = cl(w.walk + w.run), rest = 1 - mv;
    this.ph += dt * sp * (mv > .01 ? (w.walk * .95 + w.run * 1.3) / mv : 0); const p = this.ph;
    // 動作
    let a = '', e = 0, q = 0;
    if (this.act) { this.act.t += dt; const D = DUR[this.act.name]; q = this.act.t / D; if (q >= 1) this.act = null; else { a = this.act.name; e = ease(q * D / .28) * ease((1 - q) * D / .32); } }
    const kick = a === 'kick' ? [.16, .34].reduce((s, c) => s + Math.max(0, 1 - Math.abs(q - c) / .055), 0) : 0;

    // 身體起伏
    const breathe = Math.sin(t * 2.2);
    const bob = w.run * (-5 * Math.cos((p * 2 - .4) * TAU) + 1) + w.walk * (-2 * Math.cos((p * 2 - .1) * TAU)) + rest * breathe * .8;
    const lean = w.run * 3.4 + w.walk * .8 + (a === 'rub' ? -1.500 * e : 0) - rest * 1 + w.run * Math.sin(p * TAU) * .8;
    for (const g of this.ups) g.setAttribute('transform', `rotate(${R(lean)} 148 296)`);
    A('root', 'transform', `translate(0 ${R(bob)})`);
    A('flip', 'transform', this.facing === 'left' ? 'matrix(-1 0 0 1 300 0)' : '');
    A('txt', 'transform', this.facing === 'left' ? 'matrix(-1 0 0 1 320 0)' : '');
    A('shadow', 'rx', R(62 + bob * 1.2));

    // 腿
    const leg = (hx, off, L, S, tube) => {
      const wa = step(p + off, .6, 22, 13), ru = step(p + off, .4, 28, 30), m = i => wa[i] * w.walk + ru[i] * w.run;
      const fx = hx + m(0) + rest * (off ? 7 : -5), fy = 382 + m(1) - bob - Math.max(0, Math.sin(m(2))) * 27 - Math.max(0, -Math.sin(m(2))) * 13, rot = m(2), hy = 299;
      const j = fk(hx, hy, 44, 44, ik(fx - hx, fy - hy, 44, 44, 1));
      this.line(L, [[hx, hy], [j[0], j[1]], [j[2], j[3]]], 22, 29);
      A(S, 'transform', `translate(${R(j[2])} ${R(j[3])}) rotate(${R(rot * 57.300)})`);
      const at = k => [lerp(hx, j[0], k), lerp(hy, j[1], k)], d = (u, v) => `M${R(u[0])} ${R(u[1])}L${R(v[0])} ${R(v[1])}`;
      A(tube, 'd', d(at(0), at(.66))); A(tube + 'o', 'd', d(at(0), at(.74)));
      if (tube === 'nt') { const n = [-(j[1] - hy) / 44, (j[0] - hx) / 44], c = at(.6); $.ntl.setAttribute('d', d([c[0] + n[0] * 15, c[1] + n[1] * 15], [c[0] - n[0] * 15, c[1] - n[1] * 15])); }
    };
    leg(164, .5, 'fl', 'fs', 'ft'); leg(134, 0, 'nl', 'ns', 'nt');

    // 肚子：跟著步伐輕輕晃，寶寶踢的時候會鼓一下
    const b = rest * breathe * 1 + w.run * 1.800 * Math.sin((p * 2 - .2) * TAU) + w.walk * .8 * Math.sin(p * 2 * TAU), k = kick * 7, B = b + 5, v = w.run * 1.500 * Math.cos((p * 2 - .2) * TAU);
    A('torso', 'd', `M122 199C111 206 109 226 112 246C111 266 108 282 111 300L186 302C206 ${R(298 + v)} ${R(218 + B + k * .6)} ${R(284 + v)} ${R(218 + B + k * 1.300)} ${R(260 + v)}C${R(217 + B + k)} ${R(240 + v)} 204 232 187 228C190 216 188 206 181 199Z`);
    A('bshade', 'd', `M113 262C130 286 166 298 ${R(214 + B)} ${R(276 + v)}C208 296 196 301 186 301L112 300Z`);
    A('band', 'd', `M112 266C130 292 164 306 ${R(204 + B * .8)} ${R(290 + v)}`);
    A('tape1', 'd', `M160 240C${R(155 + b)} 258 ${R(157 + b)} 278 166 300`); A('tape2', 'd', `M190 234C${R(200 + B)} 250 ${R(203 + B)} 274 196 296`);
    A('navel', 'd', `M${R(178 + B)} ${R(264 + v)}q2.500 3 5 0`);
    A('kick', 'd', kick > .05 ? `M${R(236 + k)} 246l9 -6M${R(239 + k)} 260h11M${R(236 + k)} 274l9 6` : ''); A('kick', 'opacity', cl(kick * 1.6));

    // 手臂 [上臂角度, 手肘]
    const sw = Math.sin((p - .02) * TAU), mix = (x, y, c) => [lerp(x[0], y[0], c), lerp(x[1], y[1], c)];
    const base = s => { const i = s > 0 ? [-.3 + breathe * .03, .35] : [.22 - breathe * .03, .2], W = [s * -.42 * sw - (s > 0 ? .1 : -.25), .6], r = [s * -.62 * sw + (s > 0 ? -.3 : .1), 1.750 - s * .2 * sw]; return [0, 1].map(n => i[n] * rest + W[n] * w.walk + r[n] * w.run); };
    let far = base(-1), near = base(1), fk1 = 'fist', nk = 'fist', fr = 0, nr = 0;
    const NS = [121, 213], FS = [180, 213], on = e > .45;
    if (a === 'thumbs') { const u = Math.sin(q * DUR.thumbs * 9) * .05 * e; far = mix(far, [1.250 + u, 1.350], e); near = mix(near, [-.75 - u, -1.850], e); if (on) { fk1 = nk = 'thumb'; fr = 10; nr = -10; } }
    if (a === 'wave') { const u = Math.sin(q * DUR.wave * 11) * .26; far = mix(far, [1.720, .85 + u], e); if (on) { fk1 = 'palm'; fr = 14 + u * 60; } }
    if (a === 'rub' || a === 'kick') { const c = a === 'kick' ? e * ease((q - .36) / .1) : e, z = q * DUR[a] * 4.5; near = mix(near, ik(170 + Math.cos(z) * 7 - NS[0], 257 + Math.sin(z) * 8 - NS[1], 34, 32, -1), c); }
    if (a === 'drink') near = mix(near, ik(166 - NS[0], 190 - NS[1], 34, 32, -1), e);
    const F = fk(...FS, 34, 32, far), N = fk(...NS, 34, 32, near);
    this.line('fa', [FS, [F[0], F[1]], [F[2], F[3]]], 16, 23); this.line('na', [NS, [N[0], N[1]], [N[2], N[3]]], 17, 24);
    const wr = c => [lerp(F[0], F[2], c), lerp(F[1], F[3], c)], seg = (c, d) => `M${wr(c).map(R).join(' ')}L${wr(d).map(R).join(' ')}`;
    A('watch', 'd', seg(.44, .72)); A('watch2', 'd', seg(.5, .66));
    this.hand('fh', F[2], F[3], fk1, fr); this.hand('nh', N[2], N[3], nk, nr);
    $.bottle.style.display = a === 'drink' && on ? '' : 'none'; if (a === 'drink') A('bottle', 'transform', `translate(${R(N[2])} ${R(N[3])}) rotate(${R(lerp(-10, 16, ease((q - .15) * 6)))}) scale(.9)`);

    // 頭
    const nod = w.run * Math.sin((p * 2 - .1) * TAU) * 1.300 - lean * .55 + rest * Math.sin(t * 1.100) * 1.400 + (a === 'rub' ? 8 * e : a === 'kick' ? 7 * e * cl(q * 6) : a === 'drink' ? -7 * e : a === 'thumbs' || a === 'wave' ? -4 * e : 0);
    A('head', 'transform', `rotate(${R(nod)} 150 186)`);
    this.blink -= dt; if (this.blink < -.14) this.blink = 1.800 + Math.random() * 3;
    const lid = this.blink < 0 ? 0 : 1; let eyes = EYE(150, lid) + EYE(192, lid, .95), m = 'open';
    if (e > .3) {
      if (a === 'thumbs') eyes = EYE(150, 1) + SMILE(192); if (a === 'wave') eyes = SMILE(150) + SMILE(192);
      if (a === 'rub') { eyes = SMILE(150) + SMILE(192); m = 'soft'; } if (a === 'drink') { eyes = EYE(150, 0) + EYE(192, 0); m = 'sip'; }
      if (a === 'kick') { eyes = q < .46 ? EYE(150, 1.080, 1.080) + EYE(192, 1.080, 1.030) : SMILE(150) + SMILE(192); m = q < .46 ? 'oh' : 'open'; }
    }
    this.html('eyes', eyes); this.html('mouth', MOUTH[m]);

    // 馬尾：四節，一節拖著一節
    const want = -(.5 + w.run * .55 + w.walk * .15) + lean * .01; let prev = want - .25 + w.run * .22 * Math.sin((p * 2 + .1) * TAU);
    for (let i = 0; i < 4; i++) { const goal = lerp(prev, want + i * .16, .45); if (dt) { this.tv[i] += ((goal - this.tail[i]) * 130 - this.tv[i] * 11) * dt; this.tail[i] += this.tv[i] * dt; } else this.tail[i] = goal; prev = this.tail[i]; }
    const nr2 = nod / 57.3, rx = 90 - 150, ry = 106 - 186; let x = 150 + rx * Math.cos(nr2) - ry * Math.sin(nr2), y = 186 + rx * Math.sin(nr2) + ry * Math.cos(nr2);
    const W = [8, 17, 18, 13, 1], P = [[x, y]]; for (const g of this.tail) P.push([x += Math.sin(g) * 27, y += Math.cos(g) * 27]);
    const side = s => P.map((c, i) => { const g = this.tail[Math.min(i, 3)]; return [c[0] + s * Math.cos(g) * W[i], c[1] - s * Math.sin(g) * W[i]]; });
    const cur = c => { let d = ''; for (let i = 0; i < c.length - 1; i++) { const o = c[i - 1] || c[i], u = c[i], n = c[i + 1], z = c[i + 2] || n; d += `C${R(u[0] + (n[0] - o[0]) / 6)} ${R(u[1] + (n[1] - o[1]) / 6)} ${R(n[0] - (z[0] - u[0]) / 6)} ${R(n[1] - (z[1] - u[1]) / 6)} ${R(n[0])} ${R(n[1])}`; } return d; };
    const l = side(1), r = side(-1).reverse(); A('tail', 'd', `M${l[0].map(R).join(' ')}${cur(l)}L${r[0].map(R).join(' ')}${cur(r)}Z`);
    const mid = P.slice(1, 4).map((c, i) => [c[0] - 4 + i, c[1] - 3]); A('tailS', 'd', `M${mid[0].map(R).join(' ')}${cur(mid)}`);

    // 愛心
    let h = '';
    if (a === 'rub' || a === 'kick' || a === 'thumbs') for (let i = 0; i < 4; i++) { const s = a === 'kick' ? .42 : .18, u = (q - s - i * .09) / .36; if (u > 0 && u < 1) h += `<path transform="translate(${R((a === 'thumbs' ? 246 : 236) + i % 2 * 20 + Math.sin(u * 6 + i) * 5)} ${R((a === 'thumbs' ? 180 : 236) - u * 78)}) scale(${R(1 + Math.sin(u * 3.140) * .9)})" opacity="${R(cl((1 - u) * 3))}" d="${HEART}" fill="${i % 2 ? '#c3a9f0' : '#ff8fa3'}" stroke="${INK}" stroke-width="1.800"/>`; }
    this.html('hearts', h);
  }
}
customElements.get('mini-lexie') || customElements.define('mini-lexie', MiniLexie);
})();
