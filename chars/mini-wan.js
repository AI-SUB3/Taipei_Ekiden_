/*!
 * mini-wan.js — Wan Q版跑者（Web Component，純 SVG，零依賴，和 mini-aaron.js 同比例）
 *
 * 用法：
 *   <script src="mini-wan.js"></script>
 *   <mini-wan state="run" facing="right" style="width:180px"></mini-wan>
 *
 * 屬性：
 *   state   idle | run | sprint            （循環動作）
 *           peace | wave | jump | drink    （單次動作，做完自動回到原本的循環動作；
 *                                            比 YA、揮手、喝水時腳不會停）
 *   facing  right | left
 *   props   on | off                       （手機、水杯）
 *   speed   動畫速度倍率，預設 1
 *   CSS 變數 --band 可以換手環顏色，預設藍光
 *
 * JS：
 *   const wan = document.querySelector('mini-wan');
 *   wan.state = 'run';
 *   await wan.play('peace');               // 單次動作，回傳 Promise
 *   wan.groundSpeed                        // 腳掌相對地面的速度（CSS px/秒），背景照這個速度捲就不會滑步
 *   wan.addEventListener('actionend', e => console.log(e.detail.action));
 */
(() => {
  if (customElements.get('mini-wan')) return;

  const C = {
    line: '#3A2418', skin: '#F7D3B8', skinFar: '#E3B697', skinSh: '#E9B597',
    hair: '#231A1A', hairHi: '#6B4A42', cap: '#FBF8F2', capSh: '#DDD5CB', under: '#7A5A60',
    top: '#26262E', topFar: '#1A1A20', topHi: '#5C5C6C',
    sock: '#FFFFFF', sockFar: '#DAD9DE', shoe: '#FFFFFF', shoeFar: '#DEDDE2', sole: '#ECE7E0', soleFar: '#C9C5C4',
    red: '#D93F2B', coral: '#F0764C', lip: '#D9594C', mouth: '#8E2F2E', blush: '#F58E7C',
    eye: '#2A1814', eyeLo: '#8A5138', phone: '#26262B', bib: '#FFFFFF', bibTop: '#2F7FC4', bibLow: '#E98A5B', num: '#D22F2F'
  };
  const L = { thigh: 24, shin: 23, upper: 17, fore: 16.5, torso: 36 };
  const OL = 3.4, BLEND = .24, D2R = Math.PI / 180, TAU = Math.PI * 2;

  const dir = a => [Math.sin(a * D2R), Math.cos(a * D2R)];          // 角度：0 = 朝下，正值 = 朝前
  const add = (p, a, len) => { const d = dir(a); return [p[0] + d[0] * len, p[1] + d[1] * len]; };
  const rot = (x, y, deg) => { const r = deg * D2R, c = Math.cos(r), s = Math.sin(r); return [x * c - y * s, x * s + y * c]; };
  const plus = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const f1 = n => n.toFixed(1), pt = p => f1(p[0]) + ',' + f1(p[1]);
  // 兩條指令相同的路徑之間補間：t = 0 是 3/4 側臉，t = 1 是正面
  const morph = (a, b) => { const S = s => s.match(/[a-z]|-?[\d.]+/gi), A = S(a), B = S(b); return t => A.map((v, i) => isNaN(v) ? v : f1(lerp(+v, +B[i], t))).join(' '); };

  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const tone = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join()})`; };
  const FAR_LEG = [[C.skinFar, C.skin], [C.sockFar, C.sock], [C.shoeFar, C.shoe], [C.soleFar, C.sole], [C.topFar, C.top]];

  /* ---------- 步態：[週期, 大腿, 膝屈, 踝蹠屈]，0 = 著地，.38 = 離地 ---------- */
  const GAIT = [[0, 27, 15, 9], [.08, 22, 31, -9], [.19, 9, 39, -29], [.29, -8, 29, -21], [.38, -22, 17, 8], [.48, -19, 47, 20], [.58, 1, 88, 16], [.68, 26, 106, 8], [.78, 44, 92, 2], [.88, 45, 55, 0], [.95, 36, 24, 4], [1, 27, 15, 9]];
  const STANCE = .38, SOLE = [[-7, 8.4], [14, 8.4], [20, 6]];
  const gait = (x, i) => {
    x = ((x % 1) + 1) % 1; const n = GAIT.length; let k = 0; while (k < n - 2 && x > GAIT[k + 1][0]) k++;
    const g = j => GAIT[(j + n - 1) % (n - 1)][i], a = g(k - 1), b = GAIT[k][i], c = GAIT[k + 1][i], d = g(k + 2), t = (x - GAIT[k][0]) / (GAIT[k + 1][0] - GAIT[k][0]);
    return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  };
  const legAt = (p, A) => [gait(p, 1) * A, gait(p, 2) * lerp(1, A, .45), gait(p, 3)];
  const foot = (T, K, A) => {                                        // 踝關節 x 與鞋底最低點（相對髖）
    const e = add(add([0, 0], T, L.thigh), T - K, L.shin), r = (-(T - K) + A) * D2R;
    return { x: e[0], low: Math.max(...SOLE.map(([x, y]) => e[1] + x * Math.sin(r) + y * Math.cos(r))) };
  };

  /* ---------- 姿勢 ---------- */
  // turn = 臉轉向鏡頭，front = 上半身轉向鏡頭，hips = 下半身轉向鏡頭
  const KEYS = ['hip', 'air', 'lean', 'head', 'nT', 'nK', 'nA', 'fT', 'fK', 'fA', 'nU', 'nF', 'fU', 'fF', 'mouth', 'happy', 'wink', 'wind', 'sx', 'sy', 'turn', 'front', 'hips', 'v', 'open', 'cup', 'tip', 'reach'];
  const mix = (a, b, t) => { const o = {}; for (const k of KEYS) o[k] = lerp(a[k], b[k], t); return o; };
  const base = o => {
    const p = Object.assign({ air: 0, lean: 0, head: 0, nT: -3, nK: 0, fT: 3, fK: 0, nU: -17, nF: -7, fU: 19, fF: 12, mouth: 0, happy: 0, wink: 0, wind: .08, sx: 1, sy: 1, turn: 1, front: 1, hips: 1, v: 0, open: 0, cup: 0, tip: 0, reach: 1 }, o);
    p.nA ??= p.nT - p.nK; p.fA ??= p.fT - p.fK;
    p.hip = Math.max(foot(p.nT, p.nK, p.nA).low, foot(p.fT, p.fK, p.fA).low) + p.air; return p;
  };
  function idle(t) {
    const b = Math.sin(t * 2.1);
    return base({ head: 2.2 * Math.sin(t * 1.05), nU: -17 - b * 1.6, fU: 19 + b * 1.6, wind: .08 + .05 * b, sx: 1 - b * .006, sy: 1 + b * .008 });
  }
  function run(P, A) {
    const n = legAt(P, A), f = legAt(P + .5, A), c = Math.cos((P - .9) * TAU), q = P % .5, low = p => foot(...legAt(p, A)).low;
    let hip; if (q < STANCE) hip = low(q); else { const u = (q - STANCE) / (.5 - STANCE); hip = lerp(low(STANCE), low(0), u) + 4 * u * (1 - u) * (4 + 9 * (A - .8)); }
    const na = -14 - 38 * A * c, fa = -14 + 38 * A * c;
    return Object.assign(base({
      nT: n[0], nK: n[1], nA: n[2], fT: f[0], fK: f[1], fA: f[2], nU: na, nF: na + 100 - 12 * c, fU: fa, fF: fa + 100 + 12 * c,
      lean: 5 + 7 * (A - .7), head: -2 + 1.6 * Math.sin(P * TAU * 2), mouth: .35 + .8 * (A - .9), wind: .5 + .5 * A, turn: 0, front: 0, hips: 0, sy: 1 - .018 * Math.cos((P * 2 - .3) * TAU)
    }), { hip });
  }
  const hold = (u, a, b) => smooth(u / a) * (1 - smooth((u - b) / (1 - b)));
  const over = (b, o, k) => { const r = { ...b }; for (const i in o) r[i] = lerp(b[i], o[i], k); return r; };
  const peace = (b, t, u) => { const k = hold(u, .16, .84), s = Math.sin(t * 9); return over(b, { nU: -58, nF: -166 + 5 * s, fU: 58, fF: 166 + 5 * s, reach: 1.14, turn: 1, front: 1, v: 1, wink: smooth((u - .3) / .06) * (1 - smooth((u - .62) / .06)), head: 6 * Math.sin(t * 4.5), mouth: .75, lean: b.lean * .5 }, k); };
  const wave = (b, t, u) => { const k = hold(u, .18, .82); return over(b, { nU: -88, nF: -150 + 20 * Math.sin(t * 12), reach: 1.32, turn: 1, front: 1, open: 1, happy: 1, mouth: .6, head: 5, lean: b.lean * .5 }, k); };
  const drink = (b, t, u) => { const k = hold(u, .24, .8), s = smooth((u - .24) / .14) * (1 - smooth((u - .68) / .12)); return over(b, { nU: 62, nF: 146 + 6 * s, turn: 0, front: .1, cup: 1, tip: s, happy: s, mouth: .12, head: -9 * s }, k); };
  const J = o => base({ turn: 1, front: 1, hips: 0, ...o });
  const JUMP = [
    [0, base({})],
    [.18, J({ hips: .3, lean: 6, head: 4, nT: 40, nK: 78, fT: 34, fK: 72, nU: -40, nF: -30, fU: 40, fF: 30, mouth: .2, sx: 1.07, sy: .92 })],
    [.34, J({ head: -3, nT: -6, nK: 6, nA: 34, fT: -16, fK: 10, fA: 34, nU: -122, nF: -152, fU: 122, fF: 152, air: 18, mouth: 1, happy: 1, reach: 1.4, wind: .7, sx: .95, sy: 1.06, open: 1 })],
    [.54, J({ lean: -3, head: -5, nT: 40, nK: 96, nA: 18, fT: -14, fK: 78, fA: 26, nU: -112, nF: -146, fU: 112, fF: 146, air: 46, mouth: 1, happy: 1, reach: 1.4, wind: .3, open: 1 })],
    [.74, J({ nT: 14, nK: 20, nA: 12, fT: -2, fK: 16, fA: 14, nU: -110, nF: -140, fU: 110, fF: 140, air: 12, mouth: .8, happy: 1, reach: 1.3, wind: 1, open: 1, sy: 1.03 })],
    [.86, J({ hips: .3, lean: 5, nT: 36, nK: 68, fT: 30, fK: 62, nU: -60, nF: -60, fU: 60, fF: 60, mouth: .6, happy: 1, wind: .2, sx: 1.07, sy: .92 })],
    [1, base({ happy: .7, mouth: .3 })]
  ];
  const jump = (b, t, u) => { for (let i = 1; i < JUMP.length; i++) if (u <= JUMP[i][0]) return mix(JUMP[i - 1][1], JUMP[i][1], smooth((u - JUMP[i - 1][0]) / (JUMP[i][0] - JUMP[i - 1][0]))); return JUMP[JUMP.length - 1][1]; };

  const LOOPS = { idle: { rate: 0, A: 0 }, run: { rate: 1.45, A: .92 }, sprint: { rate: 1.85, A: 1.16 } };
  const SHOTS = { peace: { dur: 2.4, pose: peace, go: 1 }, wave: { dur: 2.1, pose: wave, go: 1 }, drink: { dur: 2.1, pose: drink, go: 1 }, jump: { dur: 1.15, pose: jump } };

  /* ---------- 臉、帽子、頭髮：左 = 3/4 側面，右 = 正面（原點在脖子） ---------- */
  const SHAPES = {
    hairBack: ['M -44 -60 C -50 -34 -38 -14 -20 -12 C 0 -10 24 -20 30 -40 C 34 -56 30 -70 20 -80 C -10 -90 -38 -84 -44 -60 Z', 'M -41 -58 C -46 -38 -40 -20 -30 -14 C -12 -10 12 -10 30 -14 C 40 -20 46 -38 41 -58 C 20 -84 -20 -84 -41 -58 Z'],
    face: ['M -34 -48 C -35 -22 -14 -5 9 -4 C 29 -4 42 -19 42 -41 C 42 -66 26 -80 4 -80 C -18 -80 -34 -68 -34 -48 Z', 'M -37 -45 C -37 -20 -19 -4 0 -4 C 19 -4 37 -20 37 -45 C 37 -68 21 -80 0 -80 C -21 -80 -37 -68 -37 -45 Z'],
    chin: ['M -31 -36 C -26 -14 -8 -4.5 10 -5 C 26 -5 38 -16 41 -32 C 36 -16 24 -9.500 9 -9.500 C -8 -9.500 -22 -18 -31 -36 Z', 'M -35 -34 C -30 -14 -15 -5 0 -5 C 15 -5 30 -14 35 -34 C 28 -16 14 -9.500 0 -9.500 C -14 -9.500 -28 -16 -35 -34 Z'],
    shade: ['M -30 -66 C -10 -60 20 -58 42 -56 C 42 -52 42 -50 42 -47 C 24 -54 2 -52 -14 -50 C -22 -50 -30 -54 -30 -66 Z', 'M -38 -62 C -20 -72 20 -72 38 -62 C 38 -56 38 -52 37 -46 C 26 -60 13 -62 0 -62 C -13 -62 -26 -60 -37 -46 Z'],
    lockN: ['M -45 -62 C -49 -40 -42 -22 -30 -15 C -23 -13 -18 -19 -16 -27 C -14 -36 -17 -48 -9 -60 Z', 'M -41 -60 C -44 -48 -42 -38 -39.500 -27 C -38 -24 -36.500 -27 -36.500 -32 C -36.500 -43 -31 -51 -25 -62 Z'],
    wisp: ['M -6 -61 C -1 -54 -4 -47 0 -40 C 2 -37 1 -34 -1 -32 C 5 -35 6 -40 4 -45 C 2 -50 5 -55 7 -61 Z', 'M -34 -60 C -33 -52 -36 -46 -35 -38 C -35 -34 -36 -31 -38 -29 C -33 -31 -31 -36 -31.500 -41 C -32 -48 -27 -53 -24 -61 Z'],
    lockF: ['M 42 -60 C 43.500 -54 43.500 -49 42.500 -43 C 42 -42 41.500 -44 41 -46 C 40 -52 37 -56 33 -60 Z', 'M 41 -60 C 44 -48 42 -38 39.500 -27 C 38 -24 36.500 -27 36.500 -32 C 36.500 -43 31 -51 25 -62 Z'],
    dome: ['M -45 -57 C -50 -86 -28 -101 -2 -101 C 24 -101 42 -88 42 -63 C 28 -66 14 -67 0 -66 C -16 -65 -32 -61 -45 -57 Z', 'M -43 -55 C -47 -87 -24 -101 0 -101 C 24 -101 47 -87 43 -55 C 30 -76 15 -79 0 -79 C -15 -79 -30 -76 -43 -55 Z'],
    domeSh: ['M -45 -57 C -48 -76 -40 -90 -26 -96 C -36 -86 -38 -74 -36 -66 C -16 -72 22 -75 42 -69 C 42 -67 42 -65 42 -63 C 14 -69 -16 -66 -45 -57 Z', 'M -43 -55 C -46 -76 -38 -89 -26 -95 C -35 -86 -37 -78 -36 -70 C -22 -90 22 -90 41 -66 C 43 -62 43 -58 43 -55 C 28 -82 -28 -82 -43 -55 Z'],
    under: ['M 4 -63 C 12 -59 22 -58 32 -58 C 46 -58 60 -54 69 -49 C 58 -51 48 -52 41 -51 C 26 -52 12 -54 4 -63 Z', 'M -39 -51 C -28 -67 -14 -71.500 0 -71.500 C 14 -71.500 28 -67 39 -51 C 29 -60 14 -63.500 0 -63.500 C -14 -63.500 -29 -60 -39 -51 Z'],
    brim: ['M 3 -70 C 18 -79 44 -78 57 -69 C 67 -62 72 -54 69.500 -49 C 58 -56 44 -60 30 -60 C 18 -60 8 -61 3 -65 Z', 'M -42 -57 C -31 -88 31 -88 42 -57 C 43 -53 42 -50 39 -51 C 28 -67 14 -71.500 0 -71.500 C -14 -71.500 -28 -67 -39 -51 Z'],
    brimSt: ['M 8 -68.500 C 22 -75 44 -74 55 -66.500 C 60 -63 64 -59 66 -55', 'M -37 -59 C -26 -80 -11 -80 0 -80 C 12 -80 26 -80 37 -59'],
    seam: ['M -2 -101 C 12 -94 20 -84 21 -72', 'M 0 -101 C 0 -94 0 -86 0 -77'],
    seam2: ['M -2 -101 C -20 -94 -28 -78 -27 -63', 'M 0 -101 C -14 -95 -24 -84 -26 -70'],
    seam3: ['M -2 -101 C 20 -98 34 -86 38 -70', 'M 0 -101 C 14 -95 24 -84 26 -70']
  };
  const MORPH = Object.fromEntries(Object.entries(SHAPES).map(([k, v]) => [k, morph(...v)]));

  const shoe = (f, s) => `<path d="M -6,-5 Q -8.500,3 -6,6 L 19,6 Q 21,3 18,0 Q 13,-1.500 9,-5 Q 6,-8 3,-6 Q -1,-4 -6,-5 Z" fill="${f}" stroke="${C.line}" stroke-width="1.6"/>
    <path d="M 5,-4.500 L 9,-1.500 M 8,-3.400 L 5.500,.5" stroke="#B9B4B8" stroke-width="1.100"/><path d="M -3,1 Q 2,4 8,2.500" stroke="#CFCBD0" stroke-width="1.300"/>
    <path d="M -7.500,4 Q -9.500,9 -4,9 L 16,9 Q 22,8.500 20.500,3.500 Q 8,6.500 -7.500,4 Z" fill="${s}" stroke="${C.line}" stroke-width="1.600"/>`;
  const leg = (s, skin, sock, sh, so, top) => `
    <path id="${s}LegO" stroke="${C.line}" stroke-width="${10.5 + OL}"/><path id="${s}Leg" stroke="${skin}" stroke-width="10.500"/>
    <path id="${s}Sock" stroke="${sock}" stroke-width="10.500" stroke-linecap="butt"/><path id="${s}Cuff" stroke="${C.line}" stroke-width="1.200" opacity=".55"/>
    <g id="${s}Shoe">${shoe(sh, so)}</g>
    <path id="${s}ShortO" stroke="${C.line}" stroke-width="${13 + OL}" stroke-linecap="butt"/><path id="${s}Short" stroke="${top}" stroke-width="13.200" stroke-linecap="butt"/>
    <path id="${s}Hem" stroke="${C.topHi}" stroke-width="1" stroke-linecap="butt" opacity="${s === 'n' ? .9 : .5}"/>`;
  const star = (x, y, r, c) => `<path d="M${Array.from({ length: 10 }, (_, i) => { const a = i * 36 * D2R, q = i % 2 ? r * .5 : r; return f1(x + Math.sin(a) * q) + ',' + f1(y - Math.cos(a) * q); }).join('L')}Z" fill="${c}" stroke="${c}" stroke-width=".9"/>`;
  // 臉彩：紅色亮片＋眼下小點，m = 左右鏡射
  const paint = m => `<g transform="scale(${.76 * m},.76)">${star(0, 0, 4.3, C.red)}${star(4.6, -5, 2.5, C.coral)}<circle cx="-4" cy="4.600" r="1.500" fill="${C.coral}"/><circle cx="1.600" cy="6" r="1" fill="${C.red}"/><circle cx="-5.200" cy="-2" r="1" fill="${C.red}"/><circle cx="-1.300" cy="-1.400" r=".8" fill="#FFD9C4"/></g>`;
  const dots = '<circle cx="-5.500" cy="-.6" r=".95"/><circle cx="-2" cy="1.200" r=".95"/><circle cx="2" cy="1.500" r=".95"/>';
  const eye = (s, m) => `<g id="eye${s}"><g id="ball${s}"><ellipse rx="5.400" ry="7.600" fill="url(#iris)"/><circle cx="1.700" cy="-3.200" r="2.200" fill="#fff"/><circle cx="-1.900" cy="3" r="1.100" fill="#fff" opacity=".85"/></g>
    <g id="lash${s}"><path d="M ${-6.4 * m},-3.500 Q ${-3 * m},-9.200 ${2 * m},-8.600 Q ${5.4 * m},-7.800 ${6.3 * m},-4.600" stroke="${C.eye}" stroke-width="2.300"/><path d="M ${-6 * m},-4 L ${-9.4 * m},-6.200 M ${-4.8 * m},-6 L ${-7.4 * m},-8.800" stroke="${C.eye}" stroke-width="1.500"/></g>
    <path id="shut${s}" d="M -6,1 Q 0,-6 6,1" stroke="${C.eye}" stroke-width="2.500" opacity="0"/></g>`;
  const ear = `<ellipse rx="5.600" ry="7.200" fill="${C.skin}" stroke="${C.line}" stroke-width="1.800"/><path d="M -1.500,-3.400 Q 2.600,-2 .4,2" stroke="${C.skinSh}" stroke-width="1.500"/>
    <path d="M .4,2 L 1.200,11" stroke="${C.line}" stroke-width="5"/><circle cx=".6" cy="1.600" r="3.600" fill="#fff" stroke="${C.line}" stroke-width="1.200"/><path d="M .5,2 L 1.200,11" stroke="#fff" stroke-width="2.900"/><circle cx="1.200" cy="1.200" r="1" fill="#8E8E98"/>`;
  const finger = (d, w, c) => `<path d="${d}" stroke="${C.line}" stroke-width="${w + 2.8}"/><path d="${d}" stroke="${c}" stroke-width="${w}"/>`;
  const hand = (s, c) => `<g id="${s}Hand"><g id="${s}V">${finger('M -1.500,3 L -5,13.500 M 1.500,3 L 5,13.500', 3.2, c)}</g><g id="${s}Open">${finger('M -3,3 L -5.500,9 M 0,4 L 0,10.500 M 3,3 L 5.500,9 M 4,0 L 8,3', 3, c)}</g>
    <circle r="5" fill="${c}" stroke="${C.line}" stroke-width="1.700"/><path id="${s}Thumb" d="M 3.400,1 Q .5,3 -2,1.500" stroke="${C.line}" stroke-width="1.200" opacity=".7"/></g>`;

  const SVG = `
<svg viewBox="-95 -212 190 222" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Wan Q版跑者">
  <defs><linearGradient id="iris" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="${C.eye}"/><stop offset="1" stop-color="${C.eyeLo}"/></linearGradient>
    <radialGradient id="halo"><stop offset="0" stop-color="var(--band,#58CBFF)" stop-opacity=".75"/><stop offset=".45" stop-color="var(--band,#58CBFF)" stop-opacity=".28"/><stop offset="1" stop-color="var(--band,#58CBFF)" stop-opacity="0"/></radialGradient></defs>
  <ellipse id="shadow" cx="0" cy="2" rx="32" ry="4.600" fill="rgba(20,18,30,.26)"/>
  <g id="char" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <g id="tail"><path id="tailB" fill="${C.hair}" stroke="${C.line}" stroke-width="1.800"/><path id="tailH" stroke="${C.hairHi}" stroke-width="1.700"/><path id="tailI" stroke="${C.hairHi}" stroke-width="1.100" opacity=".7"/></g>
    <path id="hairBack" fill="${C.hair}" stroke="${C.line}" stroke-width="2"/>
    <g id="fArmG"><path id="fArmO" stroke="${C.line}" stroke-width="${8.4 + OL}"/><path id="fArm" stroke="var(--a0)" stroke-width="8.400"/>
      <g id="phone" class="prop"><rect x="-4.200" y="-8" width="8.400" height="15.500" rx="2" fill="${C.phone}" stroke="${C.line}" stroke-width="1.200"/><path d="M -2.400,-5.500 L 1.500,-5.500" stroke="#5E5E6B" stroke-width="1.300"/><circle cx="-1.800" cy="-2.500" r="1" fill="#5E5E6B"/></g>${hand('f', 'var(--a0)')}</g>
    ${leg('f', 'var(--l0)', 'var(--l1)', 'var(--l2)', 'var(--l3)', 'var(--l4)')}
    ${leg('n', C.skin, C.sock, C.shoe, C.sole, C.top)}
    <g id="torso">
      <path d="M -4.600,-44 L -4.600,-37.500 C -8,-36.500 -12,-36 -12.600,-31 L -10,-23 L 10,-23 L 12.600,-31 C 12,-36 8,-36.500 4.600,-37.500 L 4.600,-44 Z" fill="${C.skin}" stroke="${C.line}" stroke-width="1.900"/>
      <path d="M -4,-40 L 4.200,-40 L 4.200,-37.400 Q 0,-34.500 -4,-37 Z" fill="${C.skinSh}"/>
      <path d="M -8,-29 L -7.200,-36.500 M 8,-29 L 7.200,-36.500" stroke="${C.top}" stroke-width="2.200" stroke-linecap="butt"/>
      <path d="M -10,-30.500 C -5,-27.500 5,-27.500 10,-30.500 C 11.600,-25 10.600,-18 9.400,-12.500 C 11.500,-7 13.400,-3 13.200,4 Q 0,8 -13.200,4 C -13.400,-3 -11.500,-7 -9.400,-12.500 C -10.600,-18 -11.600,-25 -10,-30.500 Z" fill="${C.top}" stroke="${C.line}" stroke-width="1.900"/>
      <path d="M -9.300,-29.400 C -5,-27 5,-27 9.300,-29.400 M -9.500,-9.500 Q 0,-7 9.500,-9.500" stroke="${C.topHi}" stroke-width="1"/>
      <g id="bib"><rect x="-10.500" y="-7.400" width="21" height="14.800" rx="1.400" fill="${C.bib}" stroke="${C.line}" stroke-width="1.300"/>
        <path d="M -9.900,-6.800 H 9.900 V -3.600 H -9.900 Z" fill="${C.bibTop}"/><path d="M -9.900,4.700 H 9.900 V 6.800 H -9.900 Z" fill="${C.bibLow}"/>
        <g id="bibText"><text y="3.500" text-anchor="middle" font-family="Arial Black,Arial,Helvetica,sans-serif" font-weight="900" font-size="6.600" fill="${C.num}" stroke="none">20503</text><text y="-4.200" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="2.800" fill="#fff" stroke="none">WAN</text></g></g>
    </g>
    <g id="head">
      <g id="earF">${ear}</g>
      <path id="face" fill="${C.skin}" stroke="${C.line}" stroke-width="2.200"/>
      <path id="chin" fill="${C.skinSh}" opacity=".55"/><path id="shade" fill="#B97A6A" opacity=".38"/>
      <path id="lockF" fill="${C.hair}" stroke="${C.line}" stroke-width="1.400"/>
      <path id="lockN" fill="${C.hair}" stroke="${C.line}" stroke-width="1.600"/><path id="wisp" fill="${C.hair}" stroke="${C.line}" stroke-width="1"/><path id="lockHi" stroke="${C.hairHi}" stroke-width="1.700"/>
      <g id="earN">${ear}</g>
      <g id="blN"><ellipse rx="7" ry="4" fill="${C.blush}" opacity=".42"/></g><g id="blF"><ellipse rx="7" ry="4" fill="${C.blush}" opacity=".42"/></g>
      <g id="ptN">${paint(1)}</g><g id="ptF">${paint(-1)}</g>
      <g id="dtN" fill="#7A3B2C">${dots}</g><g id="dtF" fill="#7A3B2C"><g transform="scale(-1,1)">${dots}</g></g>
      <path id="brN" d="M -5.500,1 Q 0,-2.600 5.500,-.4" stroke="#5A3A30" stroke-width="2"/><path id="brF" d="M 5.500,1 Q 0,-2.600 -5.500,-.4" stroke="#5A3A30" stroke-width="2"/>
      ${eye('N', 1)}${eye('F', -1)}
      <path id="nose" d="M -1.300,0 Q .4,1.500 1.800,0" stroke="#C07A62" stroke-width="1.700"/>
      <g id="lips"><g id="smile"><path d="M -5,-.6 Q 0,2.600 5,-.6 C 4,3.200 2,3.900 0,3.900 C -2,3.900 -4,3.200 -5,-.6 Z" fill="${C.lip}" stroke="${C.lip}" stroke-width="1"/><path d="M -7,-2 Q 0,3.400 7,-2" stroke="${C.mouth}" stroke-width="1.700"/></g>
        <g id="laugh"><path d="M -6.500,-2 Q 0,.4 6.500,-2 Q 6,7.500 0,7.500 Q -6,7.500 -6.500,-2 Z" fill="${C.mouth}" stroke="${C.lip}" stroke-width="2"/><path d="M -3.400,5 Q 0,2.400 3.400,5 Q 2,6.600 0,6.600 Q -2,6.600 -3.400,5 Z" fill="#F08A80"/><path d="M -4.800,-.9 Q 0,.8 4.800,-.9 L 4.300,1 Q 0,2.200 -4.300,1 Z" fill="#fff"/></g></g>
      <path id="under" fill="${C.under}" stroke="${C.line}" stroke-width="1.400"/>
      <path id="dome" fill="${C.cap}" stroke="${C.line}" stroke-width="2.200"/><path id="domeSh" fill="${C.capSh}" opacity=".75"/>
      <path id="seam2" stroke="${C.capSh}" stroke-width="1.300"/><path id="seam" stroke="${C.capSh}" stroke-width="1.300"/><path id="seam3" stroke="${C.capSh}" stroke-width="1.300"/>
      <ellipse id="button" cy="-101.500" rx="4" ry="2" fill="${C.cap}" stroke="${C.line}" stroke-width="1.500"/>
      <path id="brim" fill="${C.cap}" stroke="${C.line}" stroke-width="2"/><path id="brimSt" stroke="${C.capSh}" stroke-width="1.300"/>
      <g id="mark"><path d="M -5,-2.600 L -2.600,2.800 L 0,-1.600 L 2.600,2.800 L 5,-2.600" stroke="#77727A" stroke-width="1.800"/></g>
    </g>
    <g id="nArmG"><path id="nArmO" stroke="${C.line}" stroke-width="${8.4 + OL}"/><path id="nArm" stroke="${C.skin}" stroke-width="8.400"/>
      <circle id="glow" r="21" fill="url(#halo)"/><path id="bandO" stroke="${C.line}" stroke-width="13" stroke-linecap="butt"/><path id="band" stroke="var(--band,#58CBFF)" stroke-width="11" stroke-linecap="butt"/><path id="bandH" stroke="#EAFBFF" stroke-width="7" stroke-linecap="butt"/>
      <g id="cup" class="prop"><path d="M -5,-13 L 5,-13 L 3.800,3 L -3.800,3 Z" fill="#fff" stroke="${C.line}" stroke-width="1.400"/><path d="M -4.500,-8 L 4.500,-8 L 4.100,-3 L -4.100,-3 Z" fill="${C.bibTop}"/></g>${hand('n', C.skin)}</g>
  </g>
</svg>`;

  const CSS = `:host{display:inline-block;width:160px;line-height:0;-webkit-tap-highlight-color:transparent}
svg{width:100%;height:auto;overflow:visible;display:block}
:host([props="off"]) .prop{display:none}`;

  class MiniWan extends HTMLElement {
    static get observedAttributes() { return ['state', 'facing', 'speed']; }
    constructor() {
      super();
      const root = this.attachShadow({ mode: 'open' }); root.innerHTML = `<style>${CSS}</style>${SVG}`;
      this.$ = {}; root.querySelectorAll('[id]').forEach(e => { this.$[e.id] = e; });
      this.loop = 'idle'; this.cur = { name: 'idle', start: 0 }; this.prev = null; this.blendStart = -1;
      this.clock = 0; this.phase = 0; this.speed = 1; this.face = 1; this.faceTarget = 1;
      this.flow = .08; this.lag = 0; this.lastHip = 0; this.nextBlink = 2; this._res = [];
      this._tick = this._tick.bind(this);
    }
    connectedCallback() {
      if (this.hasAttribute('state')) this._apply(this.getAttribute('state'), true);
      this.face = this.faceTarget; this._last = performance.now(); this._raf = requestAnimationFrame(this._tick); this.step(0);
    }
    disconnectedCallback() { cancelAnimationFrame(this._raf); }
    attributeChangedCallback(n, _o, v) {
      if (n === 'state' && v && !this._reflecting) this._apply(v);
      if (n === 'facing') this.faceTarget = v === 'left' ? -1 : 1;
      if (n === 'speed') this.speed = parseFloat(v) || 1;
    }
    get state() { return this.cur.name in SHOTS ? this.cur.name : this.loop; }
    set state(v) { this.setAttribute('state', v); }
    get facing() { return this.faceTarget < 0 ? 'left' : 'right'; }
    set facing(v) { this.setAttribute('facing', v); }
    get groundSpeed() {
      const l = LOOPS[this.loop]; if (!l.rate) return 0;
      return (foot(...legAt(.04, l.A)).x - foot(...legAt(.32, l.A)).x) / .28 * l.rate * this.speed * this.clientWidth / 190;
    }
    play(name) { this._apply(name); return name in SHOTS ? new Promise(r => this._res.push(r)) : Promise.resolve(); }

    _apply(name, instant) {
      if (name in LOOPS) {
        if (this.cur.name in SHOTS) { this.loop = name; return; }      // 單次動作做完再接上
        this.loop = name; if (this.cur.name !== name) this._switch(name, instant);
      } else if (name in SHOTS) this._switch(name, instant);
      else console.warn('[mini-wan] 未知的 state：', name);
    }
    _switch(name, instant) { this.prev = instant ? null : { ...this.cur, end: this.clock }; this.cur = { name, start: this.clock }; this.blendStart = this.clock; }
    _loopPose(n) { return LOOPS[n].rate ? run(this.phase, LOOPS[n].A) : idle(this.clock); }
    _pose(e, now) { if (e.name in LOOPS) return this._loopPose(e.name); const o = SHOTS[e.name], t = now - e.start; return o.pose(this._loopPose(this.loop), t, clamp(t / o.dur)); }

    _tick(now) { this.step(Math.min(.05, (now - this._last) / 1000) * this.speed); this._last = now; this._raf = requestAnimationFrame(this._tick); }
    step(dt) {
      this.clock += dt;
      const r = e => e ? (LOOPS[e.name] || LOOPS[this.loop]).rate : 0;
      this.phase = (this.phase + dt * Math.max(r(this.cur), r(this.prev))) % 1;
      if (this.cur.name in SHOTS && this.clock - this.cur.start >= SHOTS[this.cur.name].dur) {
        const done = this.cur.name; this._switch(this.loop); this.prev.end = this.prev.start + SHOTS[done].dur;
        this._reflecting = true; this.setAttribute('state', this.loop); this._reflecting = false;
        this._res.splice(0).forEach(f => f()); this.dispatchEvent(new CustomEvent('actionend', { detail: { action: done } }));
      }
      let p = this._pose(this.cur, this.clock);
      if (this.prev) { const w = (this.clock - this.blendStart) / BLEND; if (w >= 1) this.prev = null; else p = mix(this._pose(this.prev, this.prev.name in SHOTS ? Math.min(this.clock, this.prev.end) : this.clock), p, smooth(w)); }
      this.face += (this.faceTarget - this.face) * Math.min(1, dt * 14);
      this.flow += (p.wind - this.flow) * Math.min(1, dt * 6);
      if (dt > 0) { const v = clamp((p.hip - this.lastHip) / dt, -260, 260); this.lag += (v * .11 - this.lag) * Math.min(1, dt * 14); }
      this.lastHip = p.hip; this._render(p);
    }

    _render(p) {
      const $ = this.$, t = this.clock, hip = [0, -p.hip], tn = clamp(p.turn), set = (e, k, v) => e.setAttribute(k, v), tf = (e, x, y, r = 0, s = 1, s2 = s) => set(e, 'transform', `translate(${f1(x)},${f1(y)}) rotate(${f1(r)}) scale(${s.toFixed(3)},${s2.toFixed(3)})`);

      if (p.hips !== this._hp) { this._hp = p.hips; FAR_LEG.forEach((c, i) => $.char.style.setProperty('--l' + i, tone(...c, clamp(p.hips)))); }
      if (p.front !== this._fr) { this._fr = p.front; $.char.style.setProperty('--a0', tone(C.skinFar, C.skin, clamp(p.front))); }

      // 腿
      for (const [s, T, K, A, m] of [['n', p.nT, p.nK, p.nA, -1], ['f', p.fT, p.fK, p.fA, 1]]) {
        const h = plus(hip, [5.1 * m * p.hips, 0]), knee = add(h, T, L.thigh), sa = T - K, an = add(knee, sa, L.shin), d = `M${pt(h)}L${pt(knee)}L${pt(an)}`;
        set($[s + 'LegO'], 'd', d); set($[s + 'Leg'], 'd', d);
        const c = add(knee, sa, L.shin * .66); set($[s + 'Sock'], 'd', `M${pt(c)}L${pt(an)}`); set($[s + 'Cuff'], 'd', `M${pt(add(c, sa + 90, 5))}L${pt(add(c, sa - 90, 5))}`);
        tf($[s + 'Shoe'], an[0], an[1], -sa + A, lerp(1, m < 0 ? -.72 : .72, p.hips), 1);
        const e = add(h, T, 14.5), sd = `M${pt(add(h, T, -4))}L${pt(e)}`;
        set($[s + 'ShortO'], 'd', `M${pt(add(h, T, -4))}L${pt(add(h, T, 16))}`); set($[s + 'Short'], 'd', sd);
        const q = add(h, T, 12.6); set($[s + 'Hem'], 'd', `M${pt(add(q, T + 90, 6.1))}L${pt(add(q, T - 90, 6.1))}`);
      }

      // 軀幹、號碼布
      set($.torso, 'transform', `translate(${pt(hip)}) rotate(${f1(p.lean)}) scale(${lerp(.93, 1, p.front).toFixed(3)},1)`);
      tf($.bib, lerp(2.6, 0, p.front), -19 + .5 * this.flow * Math.sin(t * 15), lerp(-3, 0, p.front) + this.flow * 1.6 * Math.sin(t * 13), lerp(.92, 1, p.front), 1);

      // 頭
      const neck = plus(hip, rot(0, -L.torso, p.lean)), hr = p.lean * .45 + p.head, H = (x, y) => plus(neck, rot(x, y, hr)), X = (a, b) => lerp(a, b, tn);
      set($.head, 'transform', `translate(${pt(neck)}) rotate(${f1(hr)})`); set($.hairBack, 'transform', `translate(${pt(neck)}) rotate(${f1(hr)})`);
      if (tn !== this._tn) {
        this._tn = tn; for (const k in MORPH) set($[k], 'd', MORPH[k](tn));
        tf($.earN, X(-10, -38), X(-31, -33), X(0, 6), X(1, -.86), X(1, .9)); tf($.earF, X(35, 38), -33, X(0, -6), .86, .9);
        tf($.blN, X(6, -24), -21); tf($.blF, X(37, 24), -21, 0, X(.6, 1), 1);
        tf($.ptN, X(2, -27), X(-24, -23), 0, 1); tf($.ptF, X(38, 26.5), X(-22, -23), 0, X(.55, 1), X(.9, 1));
        tf($.dtN, X(9, -18), X(-22.5, -22.500), 8); tf($.dtF, X(35, 18), -22.5, -8, X(.7, 1), 1);
        tf($.brN, X(12, -15), -48.5); tf($.brF, X(33, 15), -48.5, 0, X(.8, 1), 1);
        tf($.nose, X(27, 0), -23.5); tf($.lips, X(24, 0), -15.5, X(-3, 0), X(.92, 1), 1);
        set($.lockHi, 'd', `M ${f1(X(-36, -39))} -52 Q ${f1(X(-39, -40.5))} -36 ${f1(X(-29, -38.6))} ${f1(X(-23, -34))}`); set($.lockHi, 'opacity', f1(X(1, .5)));
        set($.button, 'cx', f1(X(-2, 0)));
      }
      set($.mark, 'transform', `translate(${f1(X(29, 0))},${f1(X(-84, -89))}) rotate(${f1(X(14, 0))}) scale(${(X(.8, 1) * (this.face < 0 ? -1 : 1)).toFixed(2)},1)`);

      // 眼睛、嘴
      if (t > this.nextBlink) this.nextBlink = t + 2.2 + Math.random() * 3;
      const bl = this.nextBlink - t < .13 ? 1 : 0;
      for (const [s, x, sx, w] of [['N', X(13, -15), 1, p.wink], ['F', X(33.5, 15), X(.8, 1), 0]]) {
        const shut = clamp(Math.max(p.happy, w) * 2 - .5), b = bl && shut < .5;
        tf($['eye' + s], x, -33.5, 0, sx, 1); set($['ball' + s], 'transform', `scale(1,${b ? .1 : 1})`); set($['lash' + s], 'transform', b ? 'translate(0,7)' : '');
        set($['ball' + s], 'opacity', f1(1 - shut)); set($['lash' + s], 'opacity', f1(1 - shut)); set($['shut' + s], 'opacity', f1(shut));
      }
      const m = clamp(p.mouth * 1.3 - .15); set($.smile, 'opacity', m > .12 ? 0 : 1); set($.laugh, 'opacity', m > .12 ? 1 : 0); set($.laugh, 'transform', `scale(${lerp(.62, 1, m).toFixed(2)},${lerp(.4, 1, m).toFixed(2)})`);

      // 馬尾
      const w = smooth(this.flow), root = H(X(-41, -22), X(-56, -26)), n = 8, pts = [root], len = 63; let c = root;
      const hang = X(-10, -16), fly = X(-66, -38);
      for (let i = 1; i <= n; i++) {
        const v = i / n, a = lerp(X(-72, -40), lerp(hang, fly, w), smooth(v * 2)) + Math.sin(t * (2 + 11 * w) - v * 3.6) * (3 + 24 * w) * v + this.lag * v * (.4 + w) + (1 - w) * 8 * v;
        c = add(c, a, len / n); pts.push(c);
      }
      const side = k => pts.map((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, v = i / n, r = (4 + 6.6 * Math.sin(Math.min(1, v * 1.25 + .1) * Math.PI * .62)) * (1 - v ** 3.2) * k; return [q[0] - (b[1] - a[1]) / l * r, q[1] + (b[0] - a[0]) / l * r]; });
      const curve = P => { let d = ''; for (let i = 1; i < P.length - 1; i++) d += `Q${pt(P[i])} ${pt([(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2])}`; return d + `L${pt(P[P.length - 1])}`; };
      const l = side(1), r = side(-1).reverse(); set($.tailB, 'd', `M${pt(l[0])}${curve(l)}L${pt(r[0])}${curve(r)}Z`);
      const h1 = side(.42).slice(1, 7), h2 = side(-.3).slice(2, 8); set($.tailH, 'd', `M${pt(h1[0])}${curve(h1)}`); set($.tailI, 'd', `M${pt(h2[0])}${curve(h2)}`);

      // 手臂：轉向鏡頭時遠側手臂移到最上層
      const top = p.front > .5; if (top !== this._top) { this._top = top; top ? $.char.insertBefore($.fArmG, $.nArmG) : $.char.insertBefore($.fArmG, $.hairBack.nextSibling); }
      for (const [s, U, F, m] of [['n', p.nU, p.nF, -1], ['f', p.fU, p.fF, 1]]) {
        const q = s === 'f' && (this.cur.name === 'wave' || this.prev?.name === 'wave') ? 1 : p.reach, up = L.upper * q, fo = L.fore * q, sh = plus(hip, rot(lerp(.5, 10.8 * m, p.front), -31.5, p.lean)), el = add(sh, U, up), wr = add(el, F, fo), hd = add(wr, F, 2.6), d = `M${pt(sh)}L${pt(el)}L${pt(wr)}`;
        set($[s + 'ArmO'], 'd', d); set($[s + 'Arm'], 'd', d);
        tf($[s + 'Hand'], hd[0], hd[1], -F, s === 'n' && p.front > .5 ? -1 : 1, 1);
        const v = clamp(p.v * 2 - 1), o = clamp(p.open * 2 - 1); set($[s + 'V'], 'transform', `scale(${v.toFixed(2)})`); set($[s + 'Open'], 'transform', `scale(${(s === 'f' && !(this.cur.name === 'jump' || this.prev?.name === 'jump') ? 0 : o).toFixed(2)})`);
        set($[s + 'V'], 'opacity', v > .05 ? 1 : 0); set($[s + 'Open'], 'opacity', o > .05 && !(s === 'f' && this.cur.name === 'wave') ? 1 : 0); set($[s + 'Thumb'], 'opacity', v > .3 ? .8 : 0);
        if (s === 'n') {
          const a = add(el, F, fo - 6.5), b = add(el, F, fo - 1.5), e = (x, y) => `M${pt(add(el, F, x))}L${pt(add(el, F, y))}`;
          set($.bandO, 'd', e(fo - 7.2, fo - .8)); set($.band, 'd', e(fo - 6.2, fo - 1.8)); set($.bandH, 'd', e(fo - 4.8, fo - 3.2));
          tf($.glow, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, lerp(.72, 1, p.front) + .08 * Math.sin(t * 5));
          const k = clamp(p.cup * 3 - 1); tf($.cup, hd[0] + 2 * k, hd[1], 8 - 52 * p.tip, k || .001); set($.cup, 'opacity', k > .02 ? 1 : 0);
        } else tf($.phone, hd[0], hd[1], -F + lerp(90, 62, p.v));
      }

      // 翻面、擠壓、影子（字保持正向）
      set($.bibText, 'transform', `scale(${this.face < 0 ? -1 : 1},1)`);
      set($.char, 'transform', `scale(${(this.face * p.sx).toFixed(3)},${p.sy.toFixed(3)})`);
      const air = clamp(p.air / 60); set($.shadow, 'rx', f1(32 * (1 - air * .45))); set($.shadow, 'opacity', f1(1 - air * .5));
    }
  }
  customElements.define('mini-wan', MiniWan);
})();
