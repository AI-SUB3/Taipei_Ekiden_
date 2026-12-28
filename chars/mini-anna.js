/*!
 * mini-anna.js — Anna Q 版跑者（Web Component，SVG，零依賴）
 *
 * 用法：
 *   <script src="mini-anna.js"></script>
 *   <mini-anna state="run" facing="right" style="width:220px"></mini-anna>
 *
 * 屬性：
 *   state   idle | run | sprint          （循環動作）
 *   facing  right | left
 *   props   on | off                     （號碼布）
 *   speed   動畫速度倍率，預設 1
 *
 * JS（跟 mini-ellie 同一套介面）：
 *   const anna = document.querySelector('mini-anna');
 *   anna.state = 'sprint';
 *   await anna.play('wave');             // wave | jump | drink | cheer，回傳 Promise
 *   anna.groundSpeed                     // 腳掌相對地面的速度（CSS px/秒），背景照這個速度捲就不會滑步
 *   anna.addEventListener('actionend', e => console.log(e.detail.action));
 */
(() => {
  if (customElements.get('mini-anna')) return;

  const TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const f = n => n.toFixed(2);

  /* ---------- 配色 ---------- */
  const INK = '#4b2e39', SKIN = '#ffdcc6', SKIN2 = '#f3bfa6', HAIR = '#3a2529',
    TOP = '#efe8f8', TOP2 = '#d3c6ea', BLK = '#34313c', PURPLE = '#4d3aa6', PINK = '#ff4f7f';

  /* ---------- 骨架尺寸 ---------- */
  const GROUND = 380, THIGH = 34, SHIN = 33, ANKLE = 15, UARM = 27, FARM = 25;

  /* ---------- 循環動作：同一組參數，切換時平滑過渡 ---------- */
  const GAIT = {
    idle:   { w: 0,    leg: 0,   off: 0,   k0: .04, k1: 0,    arm: 0,   aoff: -.12, el: .3,  lean: 0,   hop: 0 },
    run:    { w: 8.6,  leg: .66, off: .14, k0: .22, k1: 1.15, arm: .62, aoff: -.3,  el: 1.95, lean: .06, hop: 9 },
    sprint: { w: 12.4, leg: .95, off: .22, k0: .26, k1: 1.6,  arm: .95, aoff: -.3,  el: 1.8, lean: .2,  hop: 13 }
  };
  const ACT = { wave: 2.2, jump: 1.15, drink: 2.8, cheer: 2.3 };

  const shoe = far => `
    <path d="M-12-9C-15 0-15 6-13 9L25 9C29 6 26 0 18-2C11-4 9-8 8-11Z" fill="${far ? '#e6e0ea' : '#fff'}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-2-4L5 6M5-4L11 5" stroke="${BLK}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M-14 7.5H26Q30 8 28 12Q26 15 21 15H-9Q-15 15-14 7.5Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-12.4 9H-1L-5 13.5H-9Q-12.6 13-12.4 9ZM14 9H26.6Q27 13.4 21 13.5H10Z" fill="${PINK}"/>`;

  const hand = far => {
    const s = far ? SKIN2 : SKIN;
    return `<g class="fist"><circle r="9.5" fill="${s}" stroke="${INK}" stroke-width="3"/><path d="M1-6Q7-6 7-1M0-1Q6 0 5 4" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/></g>
    <g class="open" display="none"><path d="M-7 3Q-15 1-14-4Q-11-7-6-3L-7-13Q-6-17-3-13L-1-7L0-17Q3-20 4-16L4-7L8-14Q12-16 11-11L8-3Q10 8 0 9Q-6 9-7 3Z" fill="${s}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/></g>`;
  };

  /* 左手才有手錶和手機臂套，轉向時會換到另一隻手臂 */
  const arm = (n, far) => `<g id="a${n}">
    <path id="a${n}o" class="ln" stroke="${INK}" stroke-width="20"/><path id="a${n}i" class="ln" stroke="${far ? SKIN2 : SKIN}" stroke-width="14.5"/>
    <g id="a${n}p"><rect x="-10.5" y="-6.5" width="21" height="13" rx="2.5" fill="${BLK}" stroke="${INK}" stroke-width="2.4"/><rect x="${far ? -1 : -9}" y="-12" width="15" height="24" rx="3.5" fill="#23212a" stroke="${INK}" stroke-width="2.4"/><rect x="${far ? 2 : -6}" y="-8.6" width="9" height="17" rx="1.8" fill="#6d6a7c"/></g>
    <g id="a${n}w"><rect x="-9.5" y="-3.6" width="19" height="7.2" rx="2.4" fill="#fff" stroke="${INK}" stroke-width="2.2"/><circle r="6.2" fill="#dfe3ea" stroke="${INK}" stroke-width="2.2"/><circle r="3.4" fill="#3d4656"/></g>
    <g id="a${n}b" display="none"><rect x="-8" y="-20" width="16" height="31" rx="5" fill="#8fdcf2" stroke="${INK}" stroke-width="2.8"/><rect x="-8" y="-7" width="16" height="10" fill="#fff" stroke="${INK}" stroke-width="2"/><rect x="-5" y="-28" width="10" height="8" rx="2.4" fill="${PINK}" stroke="${INK}" stroke-width="2.6"/></g>
    <g id="a${n}h">${hand(far)}</g></g>`;
  const leg = (n, far) => `<g id="l${n}">
    <path id="l${n}o" class="ln" stroke="${INK}" stroke-width="25"/><path id="l${n}i" class="ln" stroke="${far ? SKIN2 : SKIN}" stroke-width="19.5"/>
    <path id="l${n}so" class="ln" stroke="${INK}" stroke-width="24" style="stroke-linecap:butt"/><path id="l${n}si" class="ln" stroke="${far ? '#e6e0ea' : '#fff'}" stroke-width="18.5" style="stroke-linecap:butt"/><path id="l${n}sr" stroke="#cfc6d8" stroke-width="1.6"/>
    <g id="l${n}f">${shoe(far)}</g>
    <path id="l${n}c" fill="${far ? '#26242d' : BLK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></g>`;

  const eye = (x, rx) => `<g transform="translate(${x} -47)"><g class="lid"><ellipse rx="${rx}" ry="11.5" fill="#35201f"/><ellipse cy="4" rx="${rx - 2.2}" ry="6.4" fill="#8a5238"/><ellipse cy="6.6" rx="${rx - 4}" ry="3" fill="#c98a5c"/><circle cx="${rx * .32}" cy="-5" r="3.6" fill="#fff"/><circle cx="${-rx * .35}" cy="4" r="1.7" fill="#fff"/><path d="M${-rx - 1}-7Q0-15 ${rx + 1}-7" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/></g>
    <path class="joy" display="none" d="M${-rx - .5} 3Q0-10 ${rx + .5} 3" fill="none" stroke="${INK}" stroke-width="3.8" stroke-linecap="round"/></g>`;

  const HTML = `<style>
    :host{display:inline-block;width:220px;line-height:0}svg{width:100%;height:auto;overflow:visible;display:block}
    .ln{fill:none;stroke-linecap:round;stroke-linejoin:round}
  </style>
  <svg viewBox="0 0 300 400" role="img" aria-label="Mini Anna"><defs>
    <clipPath id="ct"><path id="ctp"/></clipPath>
    <clipPath id="cm"><path d="M7-29Q21-24 36-30Q35-10 21-10Q9-11 7-29Z"/></clipPath>
    <clipPath id="cc"><path d="M-66-80C-70-132-34-152 6-152C50-152 75-126 73-86C40-100-20-100-66-80Z"/></clipPath>
    <clipPath id="cf"><path d="M-52-78C-56-40-40-7 4-4C46-2 67-28 67-60C67-100 40-124 4-124C-36-124-50-100-52-78Z"/></clipPath></defs>
  <ellipse id="sh" cx="150" cy="384" rx="52" ry="7" fill="#2b1f3a" opacity=".22"/>
  <g id="flip">
    ${leg('F', true)}
    <g id="up1"><path id="tail" fill="${HAIR}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>${arm('F', true)}</g>
    ${leg('N', false)}
    <g id="up2">
      <path d="M-24-12L27-12L29 6Q3 14-26 6Z" fill="${BLK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round" id="waist"/>
      <path d="M-8-82H13V-60Q3-52-8-60Z" fill="${SKIN2}" stroke="${INK}" stroke-width="3"/>
      <path id="top" fill="${TOP}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
      <g clip-path="url(#ct)"><path id="topS" fill="${TOP2}"/><path id="ribs" stroke="${TOP2}" stroke-width="1.5" fill="none"/></g>
      <path d="M-10-69Q3-55 16-69" fill="${SKIN}" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M-12-66Q3-50 18-66" fill="none" stroke="${TOP2}" stroke-width="2"/>
      <g id="bib"><rect x="-23" y="-16" width="46" height="33" rx="2" fill="#fff" stroke="${INK}" stroke-width="2.4"/><rect x="-21" y="-8" width="42" height="17" fill="${PURPLE}"/>
        <g id="bibT"><text y="5.4" text-anchor="middle" font-family="Arial Rounded MT Bold,Nunito,Arial,sans-serif" font-weight="900" font-size="13.5" letter-spacing=".4" fill="#fff">ANNA</text><rect x="-21" y="9" width="11" height="6.5" fill="#ffe23d"/><path d="M-6 12.4H17" stroke="#c9c2dc" stroke-width="2"/><path d="M-13-12.2H13" stroke="${PURPLE}" stroke-width="2.6"/></g>
        <g fill="#8d879c"><circle cx="-20" cy="-13" r="1.3"/><circle cx="20" cy="-13" r="1.3"/></g></g>
      <g id="head">
        <path d="M-52-78C-56-40-40-7 4-4C46-2 67-28 67-60C67-100 40-124 4-124C-36-124-50-100-52-78Z" fill="${SKIN}" stroke="${INK}" stroke-width="3.4"/>
        <g clip-path="url(#cf)"><path d="M-60-100H80V-74Q30-88-60-66Z" fill="${SKIN2}" opacity=".75"/><path d="M-44-20Q0 8 60-22L50 10H-40Z" fill="${SKIN2}" opacity=".45"/></g>
        <ellipse cx="-22" cy="-28" rx="10.5" ry="6.5" fill="#ff9a9a" opacity=".55"/><ellipse cx="55" cy="-29" rx="8" ry="6" fill="#ff9a9a" opacity=".55"/>
        ${eye(-6, 8.6)}${eye(43, 7.8)}
        <g id="brow" fill="none" stroke="${HAIR}" stroke-width="3.2" stroke-linecap="round"><path d="M-17-65Q-8-70 2-66"/><path d="M37-67Q45-70 52-66"/></g>
        <path d="M22-37Q25-35 22-34" fill="none" stroke="#d98d78" stroke-width="2.6" stroke-linecap="round"/>
        <g id="smile"><path d="M7-29Q21-24 36-30Q35-10 21-10Q9-11 7-29Z" fill="#a83246"/><g clip-path="url(#cm)"><path d="M4-32H40V-22Q22-17 4-22Z" fill="#fff"/><ellipse cx="22" cy="-9" rx="9" ry="5" fill="#ff8791"/></g><path d="M7-29Q21-24 36-30Q35-10 21-10Q9-11 7-29Z" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></g>
        <ellipse id="sip" display="none" cx="22" cy="-22" rx="5" ry="5" fill="#a83246" stroke="${INK}" stroke-width="2.8"/>
        <path d="M-36-100C-72-98-74-44-60-14C-54-5-40-3-36-12C-42-24-42-34-38-44C-32-56-32-70-26-88Z" fill="${HAIR}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M-62-62C-62-44-58-28-52-16M-54-70C-54-54-52-46-50-40" stroke="#6d4a48" stroke-width="2.6" fill="none" stroke-linecap="round"/>
        <path id="wisp" fill="none" stroke="${HAIR}" stroke-width="4.4" stroke-linecap="round"/>
        <path d="M-32-60C-46-64-50-50-46-41C-43-33-34-33-32-40Z" fill="${SKIN}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M-50-38C-56-62-40-72-34-60" fill="none" stroke="#1f1d26" stroke-width="5" stroke-linecap="round"/>
        <rect x="-41" y="-57" width="14" height="19" rx="6.5" fill="#2c2a35" stroke="${INK}" stroke-width="2.4"/><path d="M-36.5-52V-46" stroke="#8a8799" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M-66-80C-70-132-34-152 6-152C50-152 75-126 73-86C40-100-20-100-66-80Z" fill="#fff" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
        <g clip-path="url(#cc)"><path d="M-72-70C-74-120-50-140-34-148C-54-122-50-104-40-88Z" fill="#dcd5ea"/><path d="M-60-88C-20-108 40-108 76-94V-80H-60Z" fill="#e9e4f2"/><path d="M14-153C-8-138-14-118-12-98M14-153C40-142 52-122 52-98" fill="none" stroke="#cdc4de" stroke-width="2.2"/></g><path d="M-66-80C-70-132-34-152 6-152C50-152 75-126 73-86" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
        <circle cx="13" cy="-152" r="4.4" fill="#fff" stroke="${INK}" stroke-width="2.8"/>
        <text id="capT" x="30" y="-111" text-anchor="middle" font-family="Arial Rounded MT Bold,Nunito,Arial,sans-serif" font-weight="900" font-size="17" fill="${BLK}">A</text>
        <path d="M-18-94C8-103 48-103 72-91C94-86 109-74 107-65C86-77 44-83 6-80C-10-81-20-87-18-94Z" fill="#fff" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/><path d="M-10-88C20-94 66-92 98-74" fill="none" stroke="#d6cee4" stroke-width="2.4" stroke-linecap="round"/>
      </g>
      ${arm('N', false)}
    </g>
    <g id="fx" display="none">${[[52, 120, 9], [262, 96, 11], [78, 62, 7], [236, 40, 8], [36, 190, 6], [272, 178, 7]].map(([x, y, r], i) => `<path data-x="${x}" data-y="${y}" d="M0 ${-r}Q${r * .2} ${-r * .2} ${r} 0Q${r * .2} ${r * .2} 0 ${r}Q${-r * .2} ${r * .2} ${-r} 0Q${-r * .2} ${-r * .2} 0 ${-r}Z" fill="${['#ffd84a', PINK, '#8a78e0'][i % 3]}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`).join('')}</g>
  </g></svg>`;

  /* 兩段骨頭畫成一條圓潤的線；角度從正下方起算，往前（右）為正 */
  const joint = (x, y, a, l) => [x + Math.sin(a) * l, y + Math.cos(a) * l];
  const bend = (A, B, C, r = .35) => {
    const m = (P, Q, t) => [lerp(P[0], Q[0], t), lerp(P[1], Q[1], t)];
    const p = m(B, A, r), q = m(B, C, r);
    return `M${f(A[0])} ${f(A[1])}L${f(p[0])} ${f(p[1])}Q${f(B[0])} ${f(B[1])} ${f(q[0])} ${f(q[1])}L${f(C[0])} ${f(C[1])}`;
  };
  const deg = a => a * 180 / Math.PI;

  class MiniAnna extends HTMLElement {
    static get observedAttributes() { return ['state', 'facing', 'speed', 'props']; }
    constructor() {
      super();
      const r = this.attachShadow({ mode: 'open' });
      r.innerHTML = HTML;
      this.$ = {};
      r.querySelectorAll('[id]').forEach(e => this.$[e.id] = e);
      this._all = c => r.querySelectorAll(c);
      this._g = { ...GAIT.idle }; this._p = 0; this._t = 0; this._act = null; this._sway = 0; this._sv = 0; this._ly = 0;
    }
    connectedCallback() {
      this._g = { ...GAIT[this.state] };
      this._calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
      this._last = performance.now();
      const loop = n => { this._raf = requestAnimationFrame(loop); this.step(Math.min(.05, (n - this._last) / 1000)); this._last = n; };
      this.step(0);
      this._raf = requestAnimationFrame(loop);
    }
    disconnectedCallback() { cancelAnimationFrame(this._raf); }
    attributeChangedCallback() { if (this.isConnected) this.step(0); }

    get state() { const s = this.getAttribute('state'); return GAIT[s] ? s : 'idle'; }
    set state(v) { ACT[v] ? this.play(v) : this.setAttribute('state', v); }
    get facing() { return this.getAttribute('facing') === 'left' ? 'left' : 'right'; }
    set facing(v) { this.setAttribute('facing', v); }
    get speed() { const v = parseFloat(this.getAttribute('speed')); return v > 0 ? v : 1; }
    set speed(v) { this.setAttribute('speed', v); }
    get groundSpeed() { return (THIGH + SHIN + ANKLE) * this._g.leg * this._g.w * this.speed * (this.clientWidth || 220) / 300; }

    play(name) {
      if (!ACT[name]) return Promise.resolve();
      if (this._act) this._act.done();
      return new Promise(res => { this._act = { name, t: 0, done: res }; });
    }

    /* 往前推 dt 秒並重畫 */
    step(dt) {
      dt *= this.speed;
      const T = GAIT[this.state], g = this._g, k = 1 - Math.exp(-dt * 7);
      for (const i in g) g[i] = lerp(g[i], T[i], k);
      this._t += dt; this._p = (this._p + g.w * dt) % TAU;
      let a = this._act;
      if (a) {
        a.t += dt;
        if (a.t >= ACT[a.name]) { this._act = null; a.done(); this.dispatchEvent(new CustomEvent('actionend', { detail: { action: a.name } })); a = null; }
      }
      this._draw(a, dt);
    }

    _draw(a, dt) {
      const $ = this.$, g = this._g, p = this._p, t = this._t, calm = this._calm ? 0 : 1;
      const u = a ? a.t / ACT[a.name] : 0, is = n => a && a.name === n;
      const env = a ? smooth(Math.min(u / .16, (1 - u) / .16)) : 0;
      const still = 1 - clamp(g.w / 8.6), br = Math.sin(t * 2.3) * still * calm;

      /* 腿 */
      const L = {};
      for (const [n, ph] of [['N', p], ['F', p + Math.PI]]) {
        let th = g.off + g.leg * Math.sin(ph) + still * (n === 'N' ? -.07 : .09);
        let kn = g.k0 + g.k1 * Math.pow(Math.max(0, Math.cos(ph - .25)), 1.3);
        L[n] = { th, kn };
      }
      let jy = 0, sq = 0;
      if (is('jump')) {
        const c = smooth(u / .16) * (1 - smooth((u - .16) / .1)) + smooth((u - .76) / .08) * (1 - smooth((u - .84) / .16));
        const h = clamp((u - .2) / .6); jy = 4 * h * (1 - h) * 74; sq = c * .75;
        const air = smooth(h * 5) * smooth((1 - h) * 5);
        L.N.th = lerp(L.N.th, -.35, air); L.N.kn = lerp(L.N.kn, 1.35, air);
        L.F.th = lerp(L.F.th, .95, air); L.F.kn = lerp(L.F.kn, 1.25, air);
      }
      if (is('cheer')) { const b = Math.abs(Math.sin(a.t * 6.2)) * env * still; jy = b * 13; }
      for (const n of ['N', 'F']) { L[n].th += sq; L[n].kn += sq * 2; }
      let depth = 0;
      for (const n of ['N', 'F']) {
        const q = L[n]; q.sh = q.th - q.kn; q.fa = clamp(-q.sh * .8, -.5, 1.25);
        const toe = Math.max(Math.sin(q.fa) * 26, -Math.sin(q.fa) * 13);
        depth = Math.max(depth, Math.cos(q.th) * THIGH + Math.cos(q.sh) * SHIN + Math.cos(q.fa) * ANKLE + toe * .85);
      }
      const hop = g.hop * (1 - Math.cos(2 * p + .3)) / 2;
      const hx = 147, hy = GROUND - depth - hop - jy, lean = g.lean + (is('jump') ? sq * .25 : 0);
      for (const [n, dx] of [['N', -9], ['F', 12]]) {
        const q = L[n], H = [hx + dx, hy], K = joint(...H, q.th, THIGH), A = joint(...K, q.sh, SHIN);
        const d = bend(H, K, A); $['l' + n + 'o'].setAttribute('d', d); $['l' + n + 'i'].setAttribute('d', d);
        const S = joint(...K, q.sh, SHIN * .46), sd = `M${f(S[0])} ${f(S[1])}L${f(A[0])} ${f(A[1])}`;
        const S0 = joint(...K, q.sh, SHIN * .46 - 2.6);
        $['l' + n + 'so'].setAttribute('d', `M${f(S0[0])} ${f(S0[1])}L${f(A[0])} ${f(A[1])}`); $['l' + n + 'si'].setAttribute('d', sd);
        const nx = Math.cos(q.sh), ny = -Math.sin(q.sh), R = joint(...K, q.sh, SHIN * .6);
        $['l' + n + 'sr'].setAttribute('d', `M${f(R[0] - nx * 8)} ${f(R[1] - ny * 8)}L${f(R[0] + nx * 8)} ${f(R[1] + ny * 8)}`);
        $['l' + n + 'f'].setAttribute('transform', `translate(${f(A[0])} ${f(A[1])}) rotate(${f(deg(q.fa))})`);
        /* 開衩短褲：跟著大腿走，下襬外張 */
        const cx = Math.cos(q.th), cy = -Math.sin(q.th), at = (l, w) => { const P = joint(...H, q.th, l); return `${f(P[0] + cx * w)} ${f(P[1] + cy * w)}`; };
        const fl = 3 * Math.sin(p * 2 + (n === 'N' ? 0 : 1)) * (1 - still);
        $['l' + n + 'c'].setAttribute('d', `M${at(-9, -14)}L${at(-9, 14)}L${at(17, 17)}Q${at(24, 6)} ${at(22, -8)}Q${at(22, -19 - fl)} ${at(15, -20 - fl)}Z`);
      }

      /* 上半身 */
      const tf = `translate(${hx} ${f(hy)}) rotate(${f(deg(lean))})`;
      $.up1.setAttribute('transform', tf); $.up2.setAttribute('transform', tf);
      /* 衣襬、頭髮：慢半拍的彈簧 */
      const vy = dt ? clamp((hy - this._ly) / dt, -260, 260) : 0; this._ly = hy;
      if (dt) { this._sv += ((-vy * .05 - g.w * .55 - this._sway) * 120 - this._sv * 13) * dt; this._sway = clamp(this._sway + this._sv * dt, -20, 14); }
      const s = this._sway * calm, w = Math.sin(p * 2) * 2 * (1 - still);
      const topD = `M-19-70L-12-70Q3-54 18-70L25-70Q24-56 29-46Q30-24 ${f(33 + w)} ${f(-1 + s * .12)}Q14 ${f(8 + w)} 0 ${f(6 - w)}Q-18 ${f(8 + w)} ${f(-32 + s * .55)} ${f(-1 + s * .3)}Q-24-24-24-46Q-19-56-19-70Z`;
      $.top.setAttribute('d', topD); $.ctp.setAttribute('d', topD);
      $.topS.setAttribute('d', `M-40-60L-19-60Q-20-20 ${f(-14 + s * .4)} 14L-50 14ZM-40 4Q0-6 40 3V16H-40Z`);
      $.ribs.setAttribute('d', [-10, -2, 6, 14, 22].map(x => `M${x}-62L${f(x * 1.2 + s * .12)} 8`).join(''));
      $.bib.setAttribute('transform', `translate(${f(5 + s * .06)} ${f(-24 + br * .4)}) rotate(${f(-5 + s * .22)})`);
      $.bib.setAttribute('display', this.getAttribute('props') === 'off' ? 'none' : 'inline');
      const nod = -lean * .75 + Math.sin(p * 2 + .6) * .025 * (1 - still) + Math.sin(t * 1.15) * .025 * still * calm + (is('drink') ? -.16 * env : 0) + (is('wave') ? .07 * Math.sin(a.t * 6) * env : 0);
      $.head.setAttribute('transform', `translate(2 ${f(-68 + br * .8 - s * .1)}) rotate(${f(deg(nod))})`);
      $.wisp.setAttribute('d', `M-28-84Q-24-66 ${f(-27 + s * .35)} -58`);
      const tx = -50 + s * 1.1, ty = -58 - s * .7;
      $.tail.setAttribute('d', `M-34-94Q${f(-58 + s * .4)} -90 ${f(tx - 8)} ${f(ty)}Q${f(tx - 4)} ${f(ty + 9)} ${f(tx + 6)} ${f(ty + 3)}Q${f(tx + 9)} ${f(ty + 10)} ${f(tx + 17)} ${f(ty)}Q-28-70-26-80Z`);

      /* 手臂 */
      const left = this.facing === 'left';
      for (const [n, sx, ph] of [['N', -18, p + Math.PI], ['F', 23, p]]) {
        const near = n === 'N';
        let up = g.aoff + g.arm * Math.sin(ph) + still * (near ? -.1 : .34), el = g.el + .25 * Math.sin(ph) * (1 - still) + br * .03, open = false, bottle = false;
        const to = (U, E) => { up = lerp(up, U, env); el = lerp(el, E, env); };
        if (is('wave') && near) { to(-2, -.3 + Math.sin(a.t * 11) * .42); open = env > .4; }
        if (is('cheer')) { const z = Math.sin(a.t * 12.4) * .1; near ? to(-2.05 + z, -.5) : to(1.85 - z, .55); }
        if (is('jump')) { near ? to(-1.95, -.4) : to(1.75, .5); open = env > .5; }
        if (is('drink') && near) { const lift = smooth((u - .14) / .14) * smooth((.88 - u) / .12); up = lerp(up, 1.08, lift); el = lerp(el, 1.13, lift); bottle = u > .06 && u < .95; }
        const S = [sx, -61 + br * .5], E = joint(...S, up, UARM), W = joint(...E, up + el, FARM), id = 'a' + n;
        const d = bend(S, E, W); $[id + 'o'].setAttribute('d', d); $[id + 'i'].setAttribute('d', d);
        const isL = left === near, M = joint(...S, up, UARM * .52), V = joint(...E, up + el, FARM * .5), fa = up + el;
        $[id + 'p'].setAttribute('display', isL ? 'inline' : 'none'); $[id + 'w'].setAttribute('display', isL ? 'inline' : 'none');
        $[id + 'p'].setAttribute('transform', `translate(${f(M[0])} ${f(M[1])}) rotate(${f(-deg(up))})`);
        $[id + 'w'].setAttribute('transform', `translate(${f(V[0])} ${f(V[1])}) rotate(${f(-deg(fa))})`);
        const P = joint(...W, fa, 3);
        $[id + 'h'].setAttribute('transform', `translate(${f(P[0])} ${f(P[1])}) rotate(${f(open ? 180 - deg(fa) : -deg(fa) + 90)})`);
        const [fi, op] = $[id + 'h'].children; fi.setAttribute('display', open ? 'none' : 'inline'); op.setAttribute('display', open ? 'inline' : 'none');
        $[id + 'b'].setAttribute('display', bottle ? 'inline' : 'none');
        if (bottle) { const lift = smooth((u - .2) / .12) * smooth((.84 - u) / .1); $[id + 'b'].setAttribute('transform', `translate(${f(P[0] + 2)} ${f(P[1])}) rotate(${f(lerp(12, -14, lift))})`); }
      }

      /* 表情 */
      const sip = is('drink') && u > .24 && u < .8, joy = is('cheer') || is('jump') && u > .15 || is('drink') && u > .3 && u < .95 || is('wave') && u > .3 && u < .7;
      const bl = (t % 3.4) / .16, lid = bl < 1 && calm ? Math.max(.08, Math.abs(bl * 2 - 1)) : 1;
      this._all('.lid').forEach(e => { e.setAttribute('display', joy ? 'none' : 'inline'); e.setAttribute('transform', `scale(1 ${f(lid)})`); });
      this._all('.joy').forEach(e => e.setAttribute('display', joy ? 'inline' : 'none'));
      $.smile.setAttribute('display', sip ? 'none' : 'inline'); $.sip.setAttribute('display', sip ? 'inline' : 'none');

      /* 星星、影子、轉向 */
      $.fx.setAttribute('display', is('cheer') ? 'inline' : 'none');
      if (is('cheer')) [...$.fx.children].forEach((e, i) => { const z = env * (.75 + .35 * Math.sin(a.t * 9 + i * 1.7)); e.setAttribute('transform', `translate(${lerp(150, +e.dataset.x, .6 + .4 * env)} ${lerp(170, +e.dataset.y, .6 + .4 * env)}) scale(${f(z)}) rotate(${f(a.t * 40 + i * 20)})`); });
      const up = clamp((hop + jy) / 90); $.sh.setAttribute('rx', f(54 - up * 22)); $.sh.setAttribute('opacity', f(.22 - up * .1));
      $.flip.setAttribute('transform', left ? 'translate(300 0) scale(-1 1)' : '');
      $.bibT.setAttribute('transform', left ? 'scale(-1 1)' : ''); $.capT.setAttribute('transform', left ? 'translate(60 0) scale(-1 1)' : '');
    }
  }
  customElements.define('mini-anna', MiniAnna);
})();
