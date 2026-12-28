// <mini-anan> Q版跑者。屬性：state = idle | run | sprint，facing = right | left，speed = 0.25 ~ 2
// 方法：play('thumbs' | 'wave' | 'jump' | 'drink' | 'finish')
{
const LINE = '#2b1b1e', SKIN = '#e9ae80', SKIN_D = '#cf8a5e', HAIR = '#1e1b23', PURPLE = '#6a44b5', TEAL = '#1fbab5';
const GROUND = 560, THIGH = 45, SHIN = 45, SOLE = 25;
const rad = d => d * Math.PI / 180, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => t * t * (3 - 2 * t);
const f = n => n.toFixed(1);
// 角度：0 = 垂直向下，正 = 往前（右）
const go = (p, deg, len) => ({ x: p.x + Math.sin(rad(deg)) * len, y: p.y + Math.cos(rad(deg)) * len });

const shoe = `
  <path d="M-17,-9 L9,-10 C13,0 25,3 36,8 Q44,13 42,19 L-19,19 C-23,8 -21,-2 -17,-9Z" fill="${TEAL}" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M-21,12 Q-4,17 14,12 T43,14 Q46,25 36,25 L-16,25 Q-24,24 -21,12Z" fill="#fff" stroke="${LINE}" stroke-width="4.5" stroke-linejoin="round"/>
  <path d="M8,24 L34,24" stroke="#7be05a" stroke-width="4" stroke-linecap="round"/>
  <path d="M-10,9 L4,-3 M-1,10 L11,1" stroke="#c9fbf5" stroke-width="4" stroke-linecap="round"/>
  <path d="M12,-3 L18,-7 M19,0 L25,-3" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;

const leg = n => `<g id="${n}">
  <path class="o" stroke-width="35"/><path class="s" stroke="${n === 'legF' ? SKIN_D : SKIN}" stroke-width="26"/>
  <path class="sock" stroke="${LINE}" stroke-width="35" stroke-linecap="butt"/><path class="sock2" stroke="${n === 'legF' ? '#dcdce6' : '#fff'}" stroke-width="26" stroke-linecap="butt"/>
  <path class="rib" stroke="#b9b8c6" stroke-width="26" stroke-linecap="butt"/>
  <g class="foot">${shoe}</g>
  <path class="sho" stroke="${LINE}" stroke-width="45" stroke-linecap="butt"/><path class="sh2" stroke="${n === 'legF' ? '#1d1c24' : '#2c2a35'}" stroke-width="37" stroke-linecap="butt"/>
</g>`;

const arm = n => `<g id="${n}">
  <path class="o" stroke-width="30"/><path class="s" stroke="${n === 'armF' ? SKIN_D : SKIN}" stroke-width="21"/>
  ${n === 'armF' ? `<g class="watch"><rect x="-15" y="-7" width="30" height="14" rx="4" fill="#fff" stroke="${LINE}" stroke-width="4"/><rect x="-9" y="-9" width="18" height="18" rx="6" fill="#23242c" stroke="${LINE}" stroke-width="3"/><path d="M-4,2 L0,-3 L4,1" stroke="#7be05a" stroke-width="2.5" fill="none"/></g>` : ''}
  <g class="hand">
    <g class="cup"><path d="M-15,-36 L15,-36 L11,6 L-11,6Z" fill="#fff" stroke="${LINE}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-13.5,-22 L13.5,-22 L12.3,-9 L-12.3,-9Z" fill="${PURPLE}"/></g>
    <g class="open"><path d="M-9,-4 L-15,-20 M-3,-6 L-5,-26 M4,-6 L6,-25 M10,-3 L16,-18" stroke="${LINE}" stroke-width="15" stroke-linecap="round"/><path d="M-9,-4 L-15,-20 M-3,-6 L-5,-26 M4,-6 L6,-25 M10,-3 L16,-18" stroke="${SKIN}" stroke-width="8" stroke-linecap="round"/></g>
    <g class="thumb"><path d="M2,-6 L-3,-28" stroke="${LINE}" stroke-width="19" stroke-linecap="round"/></g>
    <circle r="15.5" fill="${n === 'armF' ? SKIN_D : SKIN}" stroke="${LINE}" stroke-width="4.5"/>
    <g class="thumb"><path d="M2,-3 L-3,-28" stroke="${SKIN}" stroke-width="10.5" stroke-linecap="round"/></g>
    <path class="fist" d="M3,-7 Q10,-6 11,-1 M3,0 Q9,1 10,6" stroke="${SKIN_D}" stroke-width="3" stroke-linecap="round" fill="none"/>
  </g></g>`;

const head = `
  <path d="M-98,24 C-118,-60 -78,-122 2,-122 C80,-122 112,-62 97,22 Q60,46 0,40 T-98,24Z" fill="${HAIR}" stroke="${LINE}" stroke-width="5"/>
  <g stroke="${LINE}" stroke-width="5"><ellipse cx="-88" cy="17" rx="14" ry="19" fill="${SKIN}"/><ellipse cx="91" cy="17" rx="10" ry="17" fill="${SKIN_D}"/></g>
  <path d="M-92,10 Q-82,14 -88,27" stroke="${SKIN_D}" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path id="face" d="M-87,-12 C-90,46 -50,88 8,88 C58,88 90,46 88,-12 C88,-72 50,-102 0,-102 C-50,-102 -87,-72 -87,-12Z" fill="${SKIN}" stroke="${LINE}" stroke-width="5"/>
  <g clip-path="url(#cf)">
    <path d="M-95,-60 C-84,50 -40,76 20,78 C-20,100 -110,90 -95,-60Z" fill="${SKIN_D}" opacity=".55"/>
    <path d="M-90,-10 C-60,-10 -40,-14 -26,-20 C2,-30 24,-52 32,-72 C44,-56 70,-40 92,-8 L92,-110 L-92,-110Z" fill="${SKIN_D}" opacity=".6"/>
  </g>
  <path d="M-87,-12 C-90,46 -50,88 8,88 C58,88 90,46 88,-12" fill="none" stroke="${LINE}" stroke-width="5"/>
  <g id="features">
    <g fill="#f0766a" opacity=".5"><ellipse cx="-46" cy="42" rx="17" ry="10"/><ellipse cx="62" cy="42" rx="13" ry="10"/></g>
    <g id="browL"><path d="M-46,-18 Q-28,-27 -7,-19" stroke="${HAIR}" stroke-width="8.5" stroke-linecap="round" fill="none"/></g>
    <g id="browR"><path d="M36,-19 Q54,-27 70,-18" stroke="${HAIR}" stroke-width="8.5" stroke-linecap="round" fill="none"/></g>
    ${[['L', -26, 1], ['R', 52, .92]].map(([s, x, k]) => `<g transform="translate(${x} 14) scale(${k} 1)">
      <g id="open${s}"><ellipse rx="14" ry="18.5" fill="#2a1a18"/><ellipse cy="6" rx="9.5" ry="10" fill="#7a4526"/><circle cx="5" cy="-7" r="5.5" fill="#fff"/><circle cx="-5" cy="8" r="2.8" fill="#fff" opacity=".85"/><path d="M-18,-9 Q-4,-24 17,-10" stroke="${LINE}" stroke-width="6" fill="none" stroke-linecap="round"/></g>
      <path id="shut${s}" d="M-16,1 Q0,9 16,0" stroke="${LINE}" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path id="joy${s}" d="M-16,7 Q0,-14 16,7" stroke="${LINE}" stroke-width="6.5" fill="none" stroke-linecap="round"/>
      <g id="wince${s}"><path d="${s === 'R' ? 'M15,-9 L-12,2 L15,11' : 'M-15,-9 L12,2 L-15,11'}" stroke="${LINE}" stroke-width="6.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
    </g>`).join('')}
    <path d="M13,28 Q20,33 25,27" stroke="${SKIN_D}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path id="m-smile" d="M-4,50 Q15,66 35,49" stroke="${LINE}" stroke-width="5.5" fill="none" stroke-linecap="round"/>
    <g id="m-grin"><path d="M-10,45 Q16,52 42,43 Q38,71 16,71 Q-6,71 -10,45Z" fill="#fff" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/><path d="M-6,57 Q16,62 38,55" stroke="#cfc9d2" stroke-width="2.5" fill="none"/></g>
    <g id="m-open"><path d="M-8,45 Q16,51 40,44 Q39,76 16,76 Q-7,76 -8,45Z" fill="#7d2430" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/><path d="M-4,49 Q16,54 36,48 L35,54 Q16,60 -2,55Z" fill="#fff"/><path d="M4,70 Q16,60 29,69 Q16,77 4,70Z" fill="#ef7b7b"/></g>
    <g id="m-puff"><ellipse cx="17" cy="57" rx="9" ry="8" fill="#7d2430" stroke="${LINE}" stroke-width="5"/></g>
  </g>
  <g id="hair">
    <path d="M-100,26 C-122,-62 -80,-128 0,-128 C84,-128 116,-66 99,22 C95,8 92,-8 84,-20 C80,-8 82,-4 80,2 C74,-30 54,-52 32,-78 C24,-52 0,-32 -24,-24 C-18,-32 -15,-38 -13,-46 C-30,-26 -54,-16 -74,-14 C-70,-20 -67,-25 -66,-31 C-78,-14 -88,2 -88,20 Q-94,14 -100,26Z" fill="${HAIR}" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M32,-80 C30,-96 24,-106 14,-114" stroke="#4d4859" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M-82,-52 C-72,-82 -48,-98 -22,-102 C-44,-88 -58,-74 -64,-50 Q-74,-60 -82,-52Z" fill="#5a5568"/>
    <path d="M58,-94 C74,-84 84,-68 87,-52 Q78,-60 73,-56 C72,-72 66,-84 58,-94Z" fill="#5a5568"/>
    <path d="M8,-66 C-4,-52 -20,-42 -36,-36 M22,-66 C16,-54 8,-46 0,-40 M46,-70 C60,-58 70,-46 76,-32" stroke="#3a3643" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <path id="tuft" d="M-2,-125 C-10,-142 -26,-148 -40,-144 C-28,-138 -24,-132 -22,-122Z" fill="${HAIR}" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/>
  </g>`;

const TOP = 'M-37,-104 C-34,-88 -40,-76 -49,-66 C-48,-40 -51,-14 -54,10 Q0,24 54,10 C51,-14 48,-40 49,-66 C40,-76 35,-88 38,-104 L20,-106 Q2,-78 -18,-106Z';
const torso = `
  <path d="M-45,-6 L45,-6 L41,26 Q0,34 -41,26Z" fill="#2c2a35" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M-15,-122 L-15,-104 Q-46,-102 -54,-84 L-46,-58 L46,-58 L54,-84 Q46,-102 17,-104 L17,-122Z" fill="${SKIN}" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M-15,-118 L17,-118 L17,-104 Q2,-92 -15,-102Z" fill="${SKIN_D}"/>
  <path d="${TOP}" fill="#fff"/>
  <g clip-path="url(#ct)">
    <path d="M-60,-2 Q-48,-16 -36,-4 Q-26,-22 -12,-6 Q0,-20 12,-5 Q24,-22 36,-5 Q46,-16 60,-4 L60,30 L-60,30Z" fill="${PURPLE}"/>
    <path d="M-52,8 Q-42,-4 -31,7 T-9,7 T13,7 T35,7 T57,7" stroke="#fff" stroke-width="3.5" fill="none"/>
    <path d="M-56,-110 L-38,-110 C-34,-60 -36,-10 -40,30 L-62,30Z" fill="#8f8bb8" opacity=".32"/>
    <path d="M49,-66 C46,-40 49,-20 52,0" stroke="${PURPLE}" stroke-width="7" fill="none"/>
  </g>
  <path d="${TOP}" fill="none" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/>
  <g transform="translate(6 -62)"><g class="txt"><text y="0" font-size="21" font-weight="900" font-style="italic" fill="${PURPLE}" text-anchor="middle" textLength="66" lengthAdjust="spacingAndGlyphs">42.195</text></g></g>
  <g transform="translate(5 -36) rotate(-3)"><g class="txt">
    <rect x="-36" y="-20" width="72" height="37" rx="3" fill="#fff" stroke="${LINE}" stroke-width="3.5"/>
    <rect x="-34" y="-18" width="68" height="11" fill="${PURPLE}"/>
    <text y="-8.6" font-size="10" font-weight="900" fill="#fff" text-anchor="middle">安安</text>
    <text y="11" font-size="18" font-weight="900" fill="#27336f" text-anchor="middle" textLength="62" lengthAdjust="spacingAndGlyphs">D10108</text>
  </g></g>`;

const css = `:host{display:inline-block;width:220px;aspect-ratio:420/600;-webkit-tap-highlight-color:transparent}
svg{display:block;width:100%;height:100%;overflow:visible;user-select:none;-webkit-user-select:none}
text{font-family:"Arial Black","Noto Sans TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif}
.o,.s,.sock,.sock2,.sho,.sh2,.rib{fill:none;stroke-linejoin:round}.o,.s{stroke-linecap:round}.o{stroke:${LINE}}`;

const DUR = { thumbs: 2.6, wave: 2.2, jump: 1.05, drink: 2.4, finish: 3 };
const CONF = Array.from({ length: 26 }, (_, i) => ({ x: (i * 73 % 100) / 100, d: (i * 37 % 100) / 100, r: i * 47, c: ['#6a44b5', '#1fbab5', '#ffd23f', '#ff7a6b', '#7be05a'][i % 5] }));

class MiniAnan extends HTMLElement {
  static observedAttributes = ['state', 'facing', 'speed'];
  constructor() {
    super();
    const r = this.attachShadow({ mode: 'open' });
    r.innerHTML = `<style>${css}</style><svg viewBox="0 0 420 600" role="img" aria-label="Q版跑者安安">
      <defs><clipPath id="cf"><path d="M-87,-12 C-90,46 -50,88 8,88 C58,88 90,46 88,-12 C88,-72 50,-102 0,-102 C-50,-102 -87,-72 -87,-12Z"/></clipPath><clipPath id="ct"><path d="${TOP}"/></clipPath></defs>
      <ellipse id="shadow" cx="210" cy="${GROUND + 3}" rx="80" ry="11" fill="#1a1420" opacity=".28"/>
      <g id="flip"><g id="root">
        ${arm('armF')}${leg('legF')}${leg('legN')}
        <g id="torso">${torso}<g id="ribbon"><path id="rb1" fill="none" stroke="${LINE}" stroke-width="19" stroke-linejoin="round"/><path id="rb2" fill="none" stroke="#ff5a5a" stroke-width="11" stroke-linejoin="round"/></g></g>
        <g id="head">${head}</g>
        <g id="sweat">${[0, 1, 2].map(() => `<path d="M0,-11 C7,-2 8,3 8,5 A8,8 0 0 1 -8,5 C-8,3 -7,-2 0,-11Z" fill="#8fdcf5" stroke="${LINE}" stroke-width="3.5"/>`).join('')}</g>
        ${arm('armN')}
        <g id="puffs">${[0, 1, 2].map(() => `<circle r="12" fill="#fff" stroke="${LINE}" stroke-width="3.5"/>`).join('')}</g>
      </g></g>
      <g id="conf">${CONF.map(c => `<rect x="-6" y="-4" width="12" height="8" rx="1.5" fill="${c.c}"/>`).join('')}</g></svg>`;
    this.$ = {}; r.querySelectorAll('[id]').forEach(e => this.$[e.id] = e);
    this.parts = {};
    for (const n of ['armN', 'armF', 'legN', 'legF']) { this.parts[n] = {}; this.$[n].querySelectorAll('[class]').forEach(e => (this.parts[n][e.getAttribute('class')] ??= []).push(e)); }
    this.txt = r.querySelectorAll('.txt');
    this.t = 0; this.ph = 0; this.run = 0; this.spr = 0; this.act = null; this.way = 1;
  }
  connectedCallback() { this.last = performance.now(); const tick = n => { this.step(Math.min(.05, (n - this.last) / 1000)); this.last = n; this.raf = requestAnimationFrame(tick); }; this.step(0); this.raf = requestAnimationFrame(tick); }
  disconnectedCallback() { cancelAnimationFrame(this.raf); }
  attributeChangedCallback(n, o, v) {
    if (n === 'facing') { this.way = v === 'left' ? -1 : 1; this.$.flip.setAttribute('transform', this.way < 0 ? 'translate(420 0) scale(-1 1)' : ''); this.txt.forEach(t => t.setAttribute('transform', `scale(${this.way} 1)`)); }
  }
  get state() { return this.getAttribute('state') || 'idle'; } set state(v) { this.setAttribute('state', v); }
  get facing() { return this.getAttribute('facing') || 'right'; } set facing(v) { this.setAttribute('facing', v); }
  get speed() { return clamp(+(this.getAttribute('speed') || 1) || 1, .1, 3); }
  // 目前跑速（畫面 px/秒），給背景捲動用
  get groundSpeed() { return mix(0, mix(400, 720, this.spr), this.run) * this.speed * (this.clientWidth || 220) / 420; }
  play(name) { if (DUR[name]) this.act = { name, t: 0 }; }

  step(dt) {
    dt *= this.speed; this.t += dt;
    const st = this.state, k = 1 - Math.exp(-dt * 7);
    this.run += ((st === 'idle' ? 0 : 1) - this.run) * k; this.spr += ((st === 'sprint' ? 1 : 0) - this.spr) * k;
    this.ph += dt * Math.PI * 2 * mix(1.45, 2.1, this.spr);
    let a = this.act; if (a) { a.t += dt; if (a.t >= DUR[a.name]) a = this.act = null; }
    this.draw(a && a.name, a ? a.t : 0);
  }

  draw(act, at) {
    const { t, ph, run, spr } = this, u = act ? at / DUR[act] : 0;
    const env = act ? ease(clamp(at / .22, 0, 1)) * ease(clamp((DUR[act] - at) / .28, 0, 1)) : 0;
    const w = n => act === n ? env : 0, breath = Math.sin(t * 2.4);
    const A = mix(36, 52, spr), B = mix(82, 112, spr);
    // 腿
    const legPose = (p, idle) => { const th = A * Math.sin(p) + mix(6, 14, spr), b = 10 + B * ((1 + Math.cos(p + .4)) / 2) ** 2; return { th: mix(idle, th, run), sh: mix(idle * .4, th - b, run) }; };
    let LN = legPose(ph, -5), LF = legPose(ph + Math.PI, 5);
    // 手
    const armPose = (p, idle) => { const up = -mix(38, 56, spr) * Math.sin(p) - 12; return { up: mix(idle, up, run), fo: mix(idle * .35, up + mix(88, 100, spr), run), ext: 1 }; };
    let AN = armPose(ph, -19 - breath * 1.5), AF = armPose(ph + Math.PI, 19 + breath * 1.5);
    let lean = mix(breath * .4, mix(7, 15, spr), run), tilt = mix(Math.sin(t * 1.2) * 1.8, -lean * .7 + Math.sin(ph * 2) * 1.6, run), fly = 0, squash = 0;
    const to = (o, up, fo, ext, e) => { o.up = mix(o.up, up, e); o.fo = mix(o.fo, fo, e); o.ext = mix(o.ext, ext, e); };
    if (act === 'thumbs') { const pop = Math.sin(clamp((at - .2) / .35, 0, 1) * Math.PI) * 9; to(AN, -58 - pop, -176, 1.08, env); tilt = mix(tilt, -11, env); lean = mix(lean, lean * .5 - 3, env); }
    if (act === 'wave') { to(AN, -112, -158 + Math.sin(at * 13) * 20, 1.2, env); tilt = mix(tilt, -6 + Math.sin(at * 6.5) * 2, env); }
    if (act === 'finish') { to(AN, -122, -160 + Math.sin(at * 9) * 6, 1.25, env); to(AF, 122, 160 - Math.sin(at * 9) * 6, 1.25, env); tilt = mix(tilt, 5 * Math.sin(at * 5), env); }
    let cupTilt = 0;
    if (act === 'drink') { const s = ease(clamp((at - .15) / .4, 0, 1)); to(AN, mix(60, 104, s), mix(150, 171, s), 1.18, env); cupTilt = 58 * ease(clamp((at - .5) / .5, 0, 1)); tilt = mix(tilt, -9 * s, env); }
    if (act === 'jump') {
      const c = clamp(at / .2, 0, 1), air = clamp((at - .2) / .6, 0, 1), land = clamp((at - .8) / .25, 0, 1);
      squash = at < .2 ? Math.sin(c * Math.PI / 2) : at > .8 ? Math.sin(land * Math.PI) * .7 : 0;
      const up = Math.sin(air * Math.PI); fly = up * 82;
      for (const [L, d] of [[LN, -1], [LF, 1]]) { const bend = Math.max(squash * 42, up * 40); L.th = mix(L.th, d * 6 + bend * (d > 0 ? 1.1 : .5), env); L.sh = mix(L.sh, d * 6 - bend * 1.15, env); }
      const h = Math.max(up, 0); to(AN, mix(-40, -118, h), mix(-20, -158, h), 1.15, env); to(AF, mix(40, 118, h), mix(20, 158, h), 1.15, env); tilt = mix(tilt, -4 * up, env); lean *= 1 - env;
    }
    // 骨架
    const hip = mix(19, 11, run), hN = { x: -hip, y: 14 }, hF = { x: hip, y: 14 };
    const solve = (h, L) => { const kn = go(h, L.th, THIGH), an = go(kn, L.sh, SHIN), rot = clamp(-L.sh * .8, -26, 80) * (act === 'jump' ? .5 : 1); const c = Math.cos(rad(rot)), s = Math.sin(rad(rot)); return { h, kn, an, rot, low: an.y + Math.max(SOLE * c + 40 * s, SOLE * c - 20 * s) }; };
    const N = solve(hN, LN), F = solve(hF, LF), low = Math.max(N.low, F.low);
    const hop = run * mix(7, 14, spr) * Math.max(0, Math.sin(ph * 2 - .5)) + fly;
    const y = GROUND - low - hop, sway = (1 - run) * Math.sin(t * 1.2) * 1.5;
    this.$.root.setAttribute('transform', `translate(${f(208 + sway)} ${f(y)})`);
    const sc = 1 - hop / 190; this.$.shadow.setAttribute('rx', f(mix(74, 84, run) * sc)); this.$.shadow.setAttribute('opacity', f(.3 * sc + .02));
    for (const [n, L] of [['legN', N], ['legF', F]]) {
      const P = this.parts[n], d = (a, b) => `M${f(a.x)},${f(a.y)} L${f(b.x)},${f(b.y)}`, l = (a, b, q) => ({ x: mix(a.x, b.x, q), y: mix(a.y, b.y, q) });
      const full = `M${f(L.h.x)},${f(L.h.y)} L${f(L.kn.x)},${f(L.kn.y)} L${f(L.an.x)},${f(L.an.y)}`;
      P.o[0].setAttribute('d', full); P.s[0].setAttribute('d', full);
      const c = l(L.kn, L.an, .34), c2 = l(L.kn, L.an, .43);
      P.sock[0].setAttribute('d', d(c, L.an)); P.sock2[0].setAttribute('d', d(c2, L.an)); P.rib[0].setAttribute('d', d(l(L.kn, L.an, .56), l(L.kn, L.an, .61)));
      const s1 = l(L.h, L.kn, .74), s0 = l(L.h, L.kn, .63);
      P.sho[0].setAttribute('d', d(L.h, s1)); P.sh2[0].setAttribute('d', d(l(L.h, L.kn, -.08), s0));
      P.foot[0].setAttribute('transform', `translate(${f(L.an.x)} ${f(L.an.y)}) rotate(${f(L.rot)})`);
    }
    // 上半身
    const tw = run * Math.sin(ph) * 2.5, by = breath * (1 - run) * 1.2, sq = 1 - squash * .06;
    this.$.torso.setAttribute('transform', `rotate(${f(lean + tw * .4)}) scale(${f((2 - sq) * 100) / 100} ${sq.toFixed(3)})`);
    const R = (x, yy) => { const c = Math.cos(rad(lean)), s = Math.sin(rad(lean)); return { x: x * c - yy * s, y: x * s + yy * c }; };
    const neck = R(1, -112 - by), bob = run * Math.sin(ph * 2 + .6) * 3 + squash * 8;
    this.$.head.setAttribute('transform', `translate(${f(neck.x)} ${f(neck.y + bob)}) rotate(${f(tilt)}) translate(4 -84)`);
    this.$.tuft.setAttribute('transform', `rotate(${f(run * Math.sin(ph * 2) * 9 - fly * .15 + breath * 2)} -12 -122)`);
    this.$.hair.setAttribute('transform', `translate(0 ${f(run * Math.sin(ph * 2 + 2) * 1.6)})`);
    const show = (e, v) => e.setAttribute('display', v ? 'inline' : 'none');
    for (const [n, P, sx] of [['armN', AN, -46], ['armF', AF, 46]]) {
      const s = R(sx + tw, -84 - by), el = go(s, P.up, 37 * P.ext), ha = go(el, P.fo, 35 * P.ext), E = this.parts[n], d = `M${f(s.x)},${f(s.y)} L${f(el.x)},${f(el.y)} L${f(ha.x)},${f(ha.y)}`;
      E.o[0].setAttribute('d', d); E.s[0].setAttribute('d', d);
      const up = env > .45 && n === 'armN', cup = act === 'drink' && n === 'armN' && env > .15, th = act === 'thumbs' && up, op = act === 'wave' && up;
      const rot = cup ? cupTilt : th ? -8 : 180 - P.fo;
      E.hand[0].setAttribute('transform', `translate(${f(ha.x)} ${f(ha.y)}) rotate(${f(rot)})`);
      show(E.cup[0], cup); show(E.open[0], op); E.thumb.forEach(e => show(e, th));
      if (E.watch) { const q = go(el, P.fo, 21 * P.ext); E.watch[0].setAttribute('transform', `translate(${f(q.x)} ${f(q.y)}) rotate(${f(-P.fo)})`); }
    }
    // 表情
    const on = env > .3, blink = t % 3.7 < .13;
    let eL = blink ? 'shut' : 'open', eR = eL, m = 'smile';
    if (run > .5) m = spr > .5 ? 'grin' : 'open';
    if (spr > .5 && run > .5) { eL = 'open'; eR = 'open'; }
    if (on) { if (act === 'thumbs') { eL = blink ? 'shut' : 'open'; eR = 'wince'; m = 'grin'; } if (act === 'wave' || act === 'jump' || act === 'finish') { eL = eR = 'joy'; m = 'open'; } if (act === 'drink') { eL = eR = 'shut'; m = 'puff'; } }
    for (const [s, v] of [['L', eL], ['R', eR]]) for (const q of ['open', 'shut', 'joy', 'wince']) show(this.$[q + s], q === v);
    for (const q of ['smile', 'grin', 'open', 'puff']) show(this.$['m-' + q], q === m);
    const fierce = run * spr * (on ? 0 : 1);
    this.$.browL.setAttribute('transform', `translate(0 ${f(on && act !== 'thumbs' ? -5 : 0)}) rotate(${f(fierce * 14 + (act === 'thumbs' ? -6 * env : 0))} -26 -20)`);
    this.$.browR.setAttribute('transform', `translate(0 ${f(act === 'thumbs' ? 7 * env : on ? -5 : 0)}) rotate(${f(-fierce * 14 - (act === 'thumbs' ? 9 * env : 0))} 53 -20)`);
    // 汗、塵、彩帶
    [...this.$.sweat.children].forEach((e, i) => { const q = (t * mix(.8, 1.5, spr) + i / 3) % 1; e.setAttribute('transform', `translate(${f(-112 - q * 50 + neck.x)} ${f(neck.y - 100 - i * 24 - Math.sin(q * Math.PI) * 22 + q * 26)}) rotate(${f(70 - q * 60)}) scale(${f(10 * (1 - q * .5)) / 10})`); e.setAttribute('opacity', run > .6 && !fly ? f(Math.sin(q * Math.PI) * 1.3) : 0); });
    [...this.$.puffs.children].forEach((e, i) => { const q = (ph / Math.PI + i / 3) % 1; e.setAttribute('cx', f(-52 - q * 62)); e.setAttribute('cy', f(GROUND - y - 8 - q * 20 - i * 3)); e.setAttribute('r', f(5 + q * 11)); e.setAttribute('opacity', f(spr * run * (1 - q) * .9)); });
    const fin = w('finish'); show(this.$.ribbon, fin > .05); show(this.$.conf, fin > .05);
    if (fin > .05) {
      const wv = (s, i) => Math.sin(at * 11 - i * 1.1) * i * 3.2 * s;
      let d = ''; for (let i = 5; i > 0; i--) d += `${d ? 'L' : 'M'}${f(-48 - i * 20 * fin)},${f(-66 + wv(1, i))} `;
      d += 'L-46,-68 Q4,-54 48,-68 '; for (let i = 1; i < 4; i++) d += `L${f(48 + i * 18 * fin)},${f(-68 + wv(-1, i))} `;
      this.$.rb1.setAttribute('d', d); this.$.rb2.setAttribute('d', d);
      [...this.$.conf.children].forEach((e, i) => { const c = CONF[i], q = (at * .55 + c.d) % 1; e.setAttribute('transform', `translate(${f(c.x * 460 - 20 + Math.sin(at * 3 + i) * 14)} ${f(q * 580 - 20)}) rotate(${f(c.r + at * 260)}) scale(1 ${f(Math.cos(at * 7 + i) * 10) / 10})`); e.setAttribute('opacity', f(fin * (1 - q ** 4))); });
    }
  }
}
customElements.define('mini-anan', MiniAnan);
}
