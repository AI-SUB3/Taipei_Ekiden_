/*!
 * mini-aaron.js — Aaron 劉恩龍 動畫小人（Web Component，純 SVG，零依賴）
 *
 * 用法：
 *   <script src="mini-aaron.js"></script>
 *   <mini-aaron state="run" facing="right" style="width:180px"></mini-aaron>
 *
 * 屬性：
 *   state   idle | run | sprint            （循環動作）
 *           wave | jump | drink            （單次動作，做完自動回到原本的循環動作）
 *   facing  right | left
 *   look    day | night                    （白天版／夜跑版：灰頭帶、臂帶心率帶、汗濕背心、咬牙表情）
 *   props   on | off                       （手上的水瓶、手機）
 *   speed   動畫速度倍率，預設 1
 *
 * JS：
 *   const me = document.querySelector('mini-aaron');
 *   me.state = 'run';            // 切換循環動作（單次動作進行中也可以設，會在結束後接上）
 *   await me.play('jump');       // 單次動作，回傳 Promise
 *   me.facing = 'left';
 *   me.addEventListener('actionend', e => console.log(e.detail.action));
 */
(() => {
  if (customElements.get('mini-aaron')) return;

  const C = {
    line: '#3A2418', skin: '#E8B791', skinFar: '#CF9A73',
    hair: '#1C1714', hairHi: '#7A5238', band: '#2F3645', bandHi: '#4D576C',
    top: '#FCF5F3', topShade: '#E6D7D4', shorts: '#F0E4CD', shortsFar: '#D8C8AA',
    bib: '#BFE4F4', bibEdge: '#86B7CC', bibText: '#18455E',
    sock: '#1F2A44', sockFar: '#161E33', shoe: '#FBFBF9', shoeFar: '#E2E0DA', sole: '#DCCFB9',
    watch: '#141414', bottle: '#8ED0EA', cap: '#2E7DB2', phone: '#2B2B2E',
    mouth: '#8A3B32', blush: '#F09A8A', eye: '#1A1210', pod: '#232323'
  };
  const L = { thigh: 29, shin: 29, upper: 21, fore: 20, hipY: -67 };
  const OL = 3.6;               // 外框粗細
  const BLEND = 0.22;           // 動作切換淡入秒數
  const D2R = Math.PI / 180;

  const dir = a => [Math.sin(a * D2R), Math.cos(a * D2R)];          // 角度：0 = 朝下，正值 = 朝前
  const add = (p, a, len) => { const d = dir(a); return [p[0] + d[0] * len, p[1] + d[1] * len]; };
  const rot = (x, y, deg) => { const r = deg * D2R, c = Math.cos(r), s = Math.sin(r); return [x * c - y * s, x * s + y * c]; };
  const plus = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = t => t * t * (3 - 2 * t);
  const f1 = n => n.toFixed(1);
  const pt = p => f1(p[0]) + ',' + f1(p[1]);

  /* ---------- 姿勢 ---------- */
  const KEYS = ['y', 'lean', 'head', 'nT', 'nK', 'fT', 'fK', 'nU', 'nF', 'fU', 'fF', 'nToe', 'fToe', 'mouth', 'happy', 'wind', 'sx', 'sy', 'bot'];
  const mix = (a, b, t) => { const o = {}; for (const k of KEYS) o[k] = a[k] + (b[k] - a[k]) * t; return o; };
  const P = (o) => Object.assign({ y: 0, lean: 2, head: 0, nT: 5, nK: 7, fT: -4, fK: 5, nU: -5, nF: 30, fU: 7, fF: 36, nToe: 0, fToe: 0, mouth: 0, happy: 0, wind: .12, sx: 1, sy: 1, bot: 0 }, o);

  function idle(t) {
    const b = Math.sin(t * 2.2);
    return P({ y: b * 1.1, head: b * 1.5, nU: -5 + b * 2, fU: 7 - b * 2, wind: .12 + .05 * b, sx: 1 + b * .006, sy: 1 - b * .006 });
  }
  function runPose(ph, A) {
    const sw = x => Math.pow(Math.max(0, Math.cos(x + .35)), 1.3);
    const s = Math.sin(ph), s2 = Math.sin(ph + Math.PI);
    return {
      y: -7 * A * Math.abs(s), lean: 6 + 5 * A, head: -2 * A + 1.5 * Math.sin(2 * ph),
      nT: 4 + 36 * A * s, nK: 16 + 88 * A * sw(ph),
      fT: 4 + 36 * A * s2, fK: 16 + 88 * A * sw(ph + Math.PI),
      nU: -40 * A * s, nF: -40 * A * s + 95,
      fU: -40 * A * s2, fF: -40 * A * s2 + 95,
      nToe: 22 * sw(ph), fToe: 22 * sw(ph + Math.PI),
      mouth: .55 + .25 * A, happy: 0, wind: .6 + .5 * A, sx: 1, sy: 1 - .015 * Math.cos(2 * ph), bot: 0
    };
  }
  const JUMP_KF = [
    [0, P({})],
    [.16, P({ y: 8, lean: 14, head: 4, nT: 30, nK: 62, fT: 24, fK: 56, nU: -45, nF: -20, fU: -38, fF: -15, mouth: .2, wind: .2, sx: 1.06, sy: .9 })],
    [.30, P({ y: -38, lean: -4, head: -4, nT: -8, nK: 10, fT: -14, fK: 14, nU: 104, nF: 136, fU: 94, fF: 126, nToe: 30, fToe: 30, mouth: 1, happy: 1, wind: 1, sx: .94, sy: 1.08 })],
    [.52, P({ y: -58, lean: -6, head: -6, nT: 40, nK: 85, fT: 20, fK: 95, nU: 100, nF: 135, fU: 90, fF: 125, nToe: 20, fToe: 25, mouth: 1, happy: 1, wind: .7 })],
    [.74, P({ y: -14, lean: 2, nT: 20, nK: 30, fT: 8, fK: 24, nU: 95, nF: 128, fU: 85, fF: 118, nToe: 10, fToe: 10, mouth: .8, happy: 1, wind: .9, sx: .97, sy: 1.04 })],
    [.85, P({ y: 7, lean: 10, head: 3, nT: 26, nK: 55, fT: 20, fK: 50, nU: 60, nF: 100, fU: 50, fF: 95, mouth: .5, happy: 1, wind: .3, sx: 1.07, sy: .91 })],
    [1, P({ lean: 3, happy: .6 })]
  ];
  function jump(u) {
    for (let i = 1; i < JUMP_KF.length; i++) {
      const [t1, b] = JUMP_KF[i], [t0, a] = JUMP_KF[i - 1];
      if (u <= t1) return mix(a, b, smooth((u - t0) / (t1 - t0)));
    }
    return JUMP_KF[JUMP_KF.length - 1][1];
  }
  function wave(t) {
    return Object.assign(idle(t), { nU: 95 + 3 * Math.sin(t * 3), nF: 135 + 22 * Math.sin(t * 12), happy: 1, mouth: .3, head: 4 });
  }

  function drink(t, u) {
    const k = smooth(clamp(u / .25)) * (1 - smooth(clamp((u - .78) / .22)));   // 舉起 → 喝 → 放下
    const base = idle(t);
    return Object.assign(base, {
      nU: base.nU + (76 - base.nU) * k, nF: base.nF + (160 - base.nF) * k,
      head: base.head - 9 * k, lean: 2 - 3 * k, happy: k, mouth: .25 * k, bot: 125 * k
    });
  }

  const LOOPS = {
    idle: { rate: 0, pose: (t) => idle(t) },
    run: { rate: 9.4, pose: (t, ph) => runPose(ph, 1) },
    sprint: { rate: 12, pose: (t, ph) => runPose(ph, 1.25) }
  };
  const ONESHOTS = {
    wave: { dur: 1.8, pose: (t) => wave(t) },
    jump: { dur: 1.05, pose: (t, ph, u) => jump(u) },
    drink: { dur: 1.7, pose: (t, ph, u) => drink(t, u) }
  };

  /* ---------- SVG ---------- */
  const shoe = (fill) => `
      <path d="M -6.5,-4 Q -8.5,4 -5,5.5 L 21,5.5 Q 23,4.5 21.5,1 Q 19,-2.5 12,-3.5 Q 6,-4.5 3,-7 Q -2,-8 -6.5,-4 Z" fill="${fill}" stroke="${C.line}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M 4,-4 L 11,-1.5" stroke="#CFC9BE" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M -7,3 Q -8,9 -3,9 L 18,9 Q 23,8.5 22.5,4 Z" fill="${C.sole}" stroke="${C.line}" stroke-width="1.6" stroke-linejoin="round"/>`;
  const leg = (s, skin, sock, shoeFill, shorts) => `
    <path id="${s}LegO" stroke="${C.line}" stroke-width="${12 + OL}"/>
    <path id="${s}Leg" stroke="${skin}" stroke-width="12"/>
    <path id="${s}Sock" stroke="${sock}" stroke-width="12" stroke-linecap="butt"/>
    <g id="${s}Shoe">${shoe(shoeFill)}</g>
    <path id="${s}ShortO" stroke="${C.line}" stroke-width="${20 + OL}" stroke-linecap="butt"/>
    <path id="${s}Short" stroke="${shorts}" stroke-width="20" stroke-linecap="butt"/>`;
  const strand = (i, extra = '') => `<g id="strand${i}"><path d="M 0,-6 C -12,-10 -24,-8 -34,-1 C -22,-1 -12,3 0,7 Z" fill="${C.hair}" stroke="${C.line}" stroke-width="1.4" stroke-linejoin="round"/>${extra}</g>`;

  const STRANDS = [
    { x: -6, y: -86, a: 42 }, { x: -24, y: -86, a: 22 }, { x: -36, y: -74, a: 6 },
    { x: -40, y: -60, a: -8 }, { x: -36, y: -46, a: -24 }
  ];

  const SVG = `
<svg viewBox="-95 -212 190 222" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Aaron 動畫小人">
  <ellipse id="shadow" cx="0" cy="2" rx="34" ry="5" fill="rgba(40,30,20,.18)"/>
  <g id="char" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <!-- 遠側手臂（右手・手機） -->
    <path id="fArmO" stroke="${C.line}" stroke-width="${10 + OL}"/>
    <path id="fArm" stroke="${C.skinFar}" stroke-width="10"/>
    <g id="phone" class="prop"><rect x="-3.4" y="-7" width="6.8" height="12.5" rx="1.8" fill="${C.phone}" stroke="${C.line}" stroke-width="1.2"/><circle cx="0" cy="-2" r="1.7" fill="#5A5A60"/></g>
    <circle id="fHand" r="5.2" fill="${C.skinFar}" stroke="${C.line}" stroke-width="1.8"/>

    <!-- 腿 -->
    ${leg('f', C.skinFar, C.sockFar, C.shoeFar, C.shortsFar)}
    ${leg('n', C.skin, C.sock, C.shoe, C.shorts)}

    <!-- 軀幹 -->
    <g id="torso">
      <rect x="-5" y="-53" width="11" height="13" rx="2" fill="${C.skin}" stroke="${C.line}" stroke-width="2"/>
      <path d="M -16,-7 L 16,-7 L 18,9 Q 1,13 -17,9 Z" fill="${C.shorts}" stroke="${C.line}" stroke-width="2"/>
      <path id="singlet" class="singlet" fill="${C.top}" stroke="${C.line}" stroke-width="2"/>
      <path d="M 8,-22 Q 10,-10 7,1 M -8,-30 Q -11,-16 -10,-2" stroke="${C.topShade}" stroke-width="1.6"/>
      <path class="n" d="M -11,-40 Q -3,-33 -7,-20 Q 0,-26 3,-38 Z M 5,-41 Q 13,-35 10,-27 Q 15,-31 12,-42 Z M -14,-14 Q -8,-8 -12,0 Q -5,-5 -6,-14 Z" fill="#D8CDC6" opacity=".6"/>
      <g transform="translate(6,-25) rotate(-3)">
        <rect x="-10.5" y="-8" width="21" height="15" rx="1.6" fill="${C.bib}" stroke="${C.bibEdge}" stroke-width="1"/>
        <g id="bibText"><text x="0" y="1.2" text-anchor="middle" font-family="Arial Black,Arial,Helvetica,sans-serif" font-weight="900" font-size="7" fill="${C.bibText}">21616</text>
        <text x="-6.8" y="5.6" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="3.1" fill="${C.bibText}">21K</text></g>
        <circle cx="-8.6" cy="-6.1" r=".8" fill="#999"/><circle cx="8.6" cy="-6.1" r=".8" fill="#999"/>
      </g>
    </g>

    <!-- 頭 -->
    <g id="head">
      ${STRANDS.map((s, i) => strand(i, i === 1 ? `<path d="M -8,-4 Q -18,-6 -26,-2" stroke="${C.hairHi}" stroke-width="1.6"/>` : '')).join('')}
      <ellipse cx="3" cy="-40" rx="39" ry="37" fill="${C.skin}" stroke="${C.line}" stroke-width="2.2"/>
      <path d="M 34,-62 C 36,-80 20,-92 0,-93 C -22,-94 -40,-84 -45,-66 C -48,-54 -44,-40 -36,-28 C -32,-22 -26,-22 -24,-26 C -22,-34 -18,-44 -12,-50 L 34,-56 Z" fill="${C.hair}" stroke="${C.line}" stroke-width="2"/>
      <path d="M -6,-90 Q -28,-88 -38,-72 M 8,-90 Q 22,-86 28,-74" stroke="${C.hairHi}" stroke-width="2.2"/>
      <path class="n" d="M -16,-90 L -22,-101 L -10,-95 L -6,-106 L 1,-95 L 10,-103 L 11,-92 L 22,-96 L 17,-86 Z" fill="${C.hair}" stroke="${C.line}" stroke-width="1.6" stroke-linejoin="round"/>
      <ellipse cx="-8" cy="-34" rx="6.5" ry="8.5" fill="${C.skin}" stroke="${C.line}" stroke-width="2"/>
      <path d="M -9,-38 Q -5,-34 -9,-30" stroke="${C.skinFar}" stroke-width="1.6"/>
      <path d="M 0,-41 Q -12,-50 -20,-36 Q -24,-26 -30,-22" stroke="${C.pod}" stroke-width="2.6"/>
      <rect x="-2" y="-43" width="6.5" height="10" rx="3.2" fill="${C.pod}"/>
      <path class="band" d="M -44,-66 Q 2,-76 40,-64 L 40,-53 Q 2,-63 -42,-55 Z" fill="${C.band}" stroke="${C.line}" stroke-width="1.8"/>
      <path class="bandHi" d="M -36,-63.5 Q 2,-71.5 34,-61.5" stroke="${C.bandHi}" stroke-width="1.4"/>
      <path d="M 37,-64 C 44,-78 34,-90 18,-93 C 28,-84 30,-74 25,-65 Z" fill="${C.hair}" stroke="${C.line}" stroke-width="1.6"/>
      <path class="d" d="M 13,-47 Q 19,-50 25,-47 M 31,-47 Q 35,-49 39,-46.5" stroke="${C.hair}" stroke-width="2.6"/>
      <path class="n" d="M 13,-49.5 Q 19,-50 25,-46.5 M 31,-46.5 Q 35,-48.5 39,-49.5" stroke="${C.hair}" stroke-width="2.8"/>
      <g id="eyes">
        <ellipse id="eyeN" cx="19" cy="-36" rx="4.3" ry="6.2" fill="${C.eye}"/>
        <ellipse id="eyeF" cx="35" cy="-36" rx="3.3" ry="5.6" fill="${C.eye}"/>
        <circle id="hlN" cx="20.6" cy="-38.6" r="1.7" fill="#fff"/>
        <circle id="hlF" cx="36.1" cy="-38.4" r="1.2" fill="#fff"/>
      </g>
      <path id="happyEyes" d="M 14.5,-35 Q 19,-41 23.5,-35 M 31.5,-35 Q 35,-40 38.5,-35" stroke="${C.eye}" stroke-width="2.6" opacity="0"/>
      <path d="M 41,-31 Q 44.5,-28 40.5,-26" stroke="${C.line}" stroke-width="1.6"/>
      <ellipse cx="12" cy="-26" rx="5" ry="2.6" fill="${C.blush}" opacity=".45"/>
      <ellipse cx="36" cy="-26" rx="3" ry="2.2" fill="${C.blush}" opacity=".45"/>
      <path id="smile" d="M 26,-21 Q 30,-17 34,-21" stroke="${C.line}" stroke-width="1.8"/>
      <ellipse id="mouthO" cx="30" cy="-19.5" rx="3.6" ry="2" fill="${C.mouth}" stroke="${C.line}" stroke-width="1.4"/>
      <ellipse id="tongue" class="n" cx="30" cy="-17" rx="2.6" ry="1.5" fill="#E58A7E"/>
      <ellipse class="n" cx="25" cy="-29" rx="3.2" ry="1.3" fill="#fff" opacity=".55"/>
      <ellipse class="n" cx="41.5" cy="-29.5" rx="1.2" ry=".9" fill="#fff" opacity=".7"/>
      <ellipse class="n" cx="-2" cy="-24" rx="2.6" ry="1.1" fill="#fff" opacity=".4"/>
      ${[0, 1, 2].map(i => `<path id="drop${i}" class="n" d="M 0,-5 Q 4,0 0,4 Q -4,0 0,-5 Z" fill="#DDF3FF" stroke="${C.line}" stroke-width=".8" opacity="0"/>`).join('')}
    </g>

    <!-- 近側手臂（左手・手錶・水瓶） -->
    <path id="nArmO" stroke="${C.line}" stroke-width="${10 + OL}"/>
    <path id="nArm" stroke="${C.skin}" stroke-width="10"/>
    <path id="nBandO" class="n" stroke="${C.line}" stroke-width="13.4" stroke-linecap="butt"/>
    <path id="nBand" class="n" stroke="#CDD1D5" stroke-width="10.6" stroke-linecap="butt"/>
    <path id="watch" stroke="${C.watch}" stroke-width="11.5" stroke-linecap="butt"/>
    <g id="bottle" class="prop">
      <rect x="-3.8" y="-12" width="7.6" height="20" rx="2.6" fill="${C.bottle}" stroke="${C.line}" stroke-width="1.4"/>
      <rect x="-3.8" y="-3" width="7.6" height="4" fill="#fff" opacity=".75"/>
      <rect x="-2.6" y="-15.5" width="5.2" height="4.2" rx="1" fill="${C.cap}" stroke="${C.line}" stroke-width="1.2"/>
    </g>
    <circle id="nHand" r="5.4" fill="${C.skin}" stroke="${C.line}" stroke-width="1.8"/>
  </g>
</svg>`;

  const CSS = `:host{display:inline-block;width:160px;line-height:0;-webkit-tap-highlight-color:transparent}
svg{width:100%;height:auto;overflow:visible;display:block}
:host([props="off"]) .prop{display:none}
.n{display:none}
:host([look="night"]) .n{display:inline}
:host([look="night"]) .d{display:none}
:host([look="night"]) .band{fill:#5B6068}
:host([look="night"]) .bandHi{stroke:#80868F}
:host([look="night"]) .singlet{fill:#F2EDE7}`;

  class MiniAaron extends HTMLElement {
    static get observedAttributes() { return ['state', 'facing', 'speed', 'look']; }

    constructor() {
      super();
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = `<style>${CSS}</style>${SVG}`;
      this.$ = {};
      root.querySelectorAll('[id]').forEach(el => { this.$[el.id] = el; });
      this.loop = 'idle';
      this.cur = { name: 'idle', start: 0 };
      this.prev = null;
      this.blendStart = -1;
      this.clock = 0; this.phase = 0; this.speed = 1;
      this.face = 1; this.faceTarget = 1; this.night = false;
      this.nextBlink = 2; this._resolvers = [];
      this._tick = this._tick.bind(this);
    }

    connectedCallback() {
      if (this.hasAttribute('state')) this._apply(this.getAttribute('state'), true);
      this._last = performance.now();
      this._raf = requestAnimationFrame(this._tick);
    }
    disconnectedCallback() { cancelAnimationFrame(this._raf); }

    attributeChangedCallback(name, _old, val) {
      if (name === 'state' && val && !this._reflecting) this._apply(val);
      if (name === 'facing') this.faceTarget = val === 'left' ? -1 : 1;
      if (name === 'speed') this.speed = parseFloat(val) || 1;
      if (name === 'look') this.night = val === 'night';
    }

    get state() { return this.cur.name in ONESHOTS ? this.cur.name : this.loop; }
    set state(v) { this.setAttribute('state', v); }
    get facing() { return this.faceTarget < 0 ? 'left' : 'right'; }
    set facing(v) { this.setAttribute('facing', v); }

    play(name) {
      this._apply(name);
      if (!(name in ONESHOTS)) return Promise.resolve();
      return new Promise(r => this._resolvers.push(r));
    }

    _apply(name, instant) {
      if (name in LOOPS) {
        this.loop = name;
        if (this.cur.name in ONESHOTS) return;             // 單次動作做完再接上
        if (this.cur.name !== name) this._switch(name, instant);
      } else if (name in ONESHOTS) {
        this._switch(name, instant);
      } else {
        console.warn('[mini-aaron] 未知的 state：', name);
      }
    }
    _switch(name, instant) {
      this.prev = instant ? null : { ...this.cur, end: this.clock };
      this.cur = { name, start: this.clock };
      this.blendStart = this.clock;
    }
    _reflect(v) { this._reflecting = true; this.setAttribute('state', v); this._reflecting = false; }

    _poseOf(e, clampAt) {
      if (e.name in LOOPS) return LOOPS[e.name].pose(this.clock, this.phase);
      const o = ONESHOTS[e.name];
      const t = (clampAt ?? this.clock) - e.start;
      return o.pose(t, this.phase, clamp(t / o.dur));
    }

    _tick(now) {
      const dt = Math.min(.05, (now - this._last) / 1000) * this.speed;
      this._last = now;
      this.clock += dt;

      const rate = Math.max(LOOPS[this.cur.name]?.rate ?? 0, this.prev ? (LOOPS[this.prev.name]?.rate ?? 0) : 0, LOOPS[this.loop].rate * (this.cur.name in ONESHOTS ? 1 : 0));
      this.phase = (this.phase + dt * rate) % (Math.PI * 2);

      // 單次動作結束 → 回到循環動作
      if (this.cur.name in ONESHOTS && this.clock - this.cur.start >= ONESHOTS[this.cur.name].dur) {
        const done = this.cur.name;
        this._switch(this.loop);
        this.prev.end = this.prev.start + ONESHOTS[done].dur;
        this._reflect(this.loop);
        this._resolvers.splice(0).forEach(r => r());
        this.dispatchEvent(new CustomEvent('actionend', { detail: { action: done } }));
      }

      let pose = this._poseOf(this.cur);
      if (this.prev) {
        const w = (this.clock - this.blendStart) / BLEND;
        if (w >= 1) this.prev = null;
        else {
          const pp = this.prev.name in ONESHOTS ? this._poseOf(this.prev, Math.min(this.clock, this.prev.end)) : this._poseOf(this.prev);
          pose = mix(pp, pose, smooth(clamp(w)));
        }
      }

      this.face += (this.faceTarget - this.face) * Math.min(1, dt * 14);
      this._render(pose);
      this._raf = requestAnimationFrame(this._tick);
    }

    _render(p) {
      const $ = this.$, t = this.clock;
      const hip = [0, L.hipY + p.y];

      // 腿
      for (const [s, T, K, toe] of [['n', p.nT, p.nK, p.nToe], ['f', p.fT, p.fK, p.fToe]]) {
        const knee = add(hip, T, L.thigh), shinA = T - K, ankle = add(knee, shinA, L.shin);
        const d = `M${pt(hip)}L${pt(knee)}L${pt(ankle)}`;
        $[s + 'LegO'].setAttribute('d', d); $[s + 'Leg'].setAttribute('d', d);
        $[s + 'Sock'].setAttribute('d', `M${pt(add(knee, shinA, L.shin * .7))}L${pt(ankle)}`);
        $[s + 'Shoe'].setAttribute('transform', `translate(${pt(ankle)}) rotate(${f1(-shinA + toe)})`);
        const sd = `M${pt(add(hip, T, -5))}L${pt(add(hip, T, 14))}`;
        $[s + 'ShortO'].setAttribute('d', sd); $[s + 'Short'].setAttribute('d', sd);
      }

      // 軀幹
      $.torso.setAttribute('transform', `translate(${pt(hip)}) rotate(${f1(p.lean)})`);
      const fl = p.wind * (1.6 + 1.4 * Math.sin(t * 15));
      $.singlet.setAttribute('d', `M -13,-43 C -16,-28 ${f1(-17 - fl * .5)},-12 ${f1(-17 - fl)},${f1(4 + fl * .3)} Q 1,${f1(7 + fl * .3)} 18,3 C 18,-12 17,-28 14,-43 C 8,-46 -6,-46 -13,-43 Z`);

      // 頭
      const neck = plus(hip, rot(0, -44, p.lean));
      $.head.setAttribute('transform', `translate(${pt(neck)}) rotate(${f1(p.lean * .5 + p.head)})`);
      STRANDS.forEach((s, i) => {
        const a = s.a + p.wind * (7 * Math.sin(t * 16 + i * 1.3)) - p.wind * 4 + (this.night ? 14 - i * 3 : 0);
        const k = this.night ? .62 + .14 * p.wind : .85 + .25 * p.wind;
        $['strand' + i].setAttribute('transform', `translate(${s.x},${s.y}) rotate(${f1(a)}) scale(${f1(k)},1)`);
      });

      // 眨眼
      if (t > this.nextBlink) this.nextBlink = t + 2.4 + Math.random() * 3;
      const bl = this.nextBlink - t < .13 ? .12 : 1;
      const sq = this.night ? 1 - .22 * clamp(p.wind) : 1;
      $.eyeN.setAttribute('ry', f1(6.2 * bl * sq)); $.eyeF.setAttribute('ry', f1(5.6 * bl * sq));
      $.hlN.setAttribute('opacity', bl < 1 ? 0 : 1); $.hlF.setAttribute('opacity', bl < 1 ? 0 : 1);
      $.eyes.setAttribute('opacity', f1(1 - p.happy));
      $.happyEyes.setAttribute('opacity', f1(p.happy));
      const m = clamp(p.mouth);
      $.smile.setAttribute('opacity', f1(clamp(1 - m * 4)));
      $.mouthO.setAttribute('opacity', f1(clamp(m * 4 - .2)));
      const mr = (.8 + 3.4 * m) * (this.night ? 1.3 : 1);
      $.mouthO.setAttribute('ry', f1(mr)); $.mouthO.setAttribute('rx', this.night ? 4.6 : 3.6);
      $.tongue.setAttribute('cy', f1(-19.5 + mr * .45)); $.tongue.setAttribute('opacity', f1(clamp(m * 4 - .6)));
      for (let i = 0; i < 3; i++) {                       // 汗珠往後飛
        const c = (t * 1.7 + i / 3) % 1, st = [[-30, -62], [-36, -40], [-18, -80]][i];
        $['drop' + i].setAttribute('transform', `translate(${f1(st[0] - 34 * c)},${f1(st[1] - 8 * c + 34 * c * c)}) rotate(${f1(-70 + 90 * c)})`);
        $['drop' + i].setAttribute('opacity', f1(clamp((p.wind - .45) * 3) * (1 - c)));
      }

      // 手臂
      const sh = plus(hip, rot(1, -37, p.lean));
      for (const [s, U, F] of [['n', p.nU, p.nF], ['f', p.fU, p.fF]]) {
        const el = add(sh, U, L.upper), wr = add(el, F, L.fore), hand = add(wr, F, 2.5);
        const d = `M${pt(sh)}L${pt(el)}L${pt(wr)}`;
        $[s + 'ArmO'].setAttribute('d', d); $[s + 'Arm'].setAttribute('d', d);
        $[s + 'Hand'].setAttribute('cx', f1(hand[0])); $[s + 'Hand'].setAttribute('cy', f1(hand[1]));
        const prop = s === 'n' ? $.bottle : $.phone;
        prop.setAttribute('transform', `translate(${pt(hand)}) rotate(${f1(-F + 90 + (s === 'n' ? p.bot : 0))})`);
        if (s === 'n') { const bd = `M${pt(add(sh, U, 6))}L${pt(add(sh, U, 12))}`; $.nBandO.setAttribute('d', bd); $.nBand.setAttribute('d', bd); }
        if (s === 'n') $.watch.setAttribute('d', `M${pt(add(el, F, L.fore - 7.5))}L${pt(add(el, F, L.fore - 2.5))}`);
      }

      // 整體翻面／擠壓、影子（號碼布文字保持正向）
      $.bibText.setAttribute('transform', `scale(${this.face < 0 ? -1 : 1},1)`);
      $.char.setAttribute('transform', `scale(${(this.face * p.sx).toFixed(3)},${p.sy.toFixed(3)})`);
      const air = clamp(-p.y / 70);
      $.shadow.setAttribute('rx', f1(34 * (1 - air * .45)));
      $.shadow.setAttribute('opacity', f1(1 - air * .5));
    }
  }

  customElements.define('mini-aaron', MiniAaron);
})();
