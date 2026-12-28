/*!
 * mini-kexin.js — 岢昕 Q版跑者（Web Component，純 SVG，零依賴，和 mini-aaron.js 同比例）
 *
 * 用法：
 *   <script src="mini-kexin.js"></script>
 *   <mini-kexin state="run" facing="right" style="width:180px"></mini-kexin>
 *
 * 屬性：
 *   state   idle | run | sprint            （循環動作）
 *           wave | peace | jump | drink    （單次動作，做完自動回到原本的循環動作；
 *                                            打招呼、比 YA、喝水時腳不會停）
 *   facing  right | left
 *   props   on | off                       （水杯）
 *   speed   動畫速度倍率，預設 1
 *   CSS 變數 --band 可以換手環顏色，預設天藍
 *
 * JS：
 *   const kexin = document.querySelector('mini-kexin');
 *   kexin.state = 'run';
 *   await kexin.play('wave');              // 單次動作，回傳 Promise
 *   kexin.groundSpeed                      // 腳掌相對地面的速度（CSS px/秒），背景照這個速度捲就不會滑步
 *   kexin.addEventListener('actionend', e => console.log(e.detail.action));
 */
(() => {
  if (customElements.get('mini-kexin')) return;

  const C = {
    line: '#33222A', skin: '#FBDCC6', skinFar: '#E6BDA4', skinSh: '#EDBCA2',
    hair: '#1D181D', hairHi: '#5B4B58', cap: '#F6F5FC', capSh: '#CDCBE0', under: '#8D8AA6',
    tee: '#FFFFFF', teeFar: '#DCDBEA', teeSh: '#D6D6EA', print: '#2C4DB0', pink: '#D6336C', sky: '#7DBDF2',
    top: '#232229', topFar: '#17161C', topHi: '#5A5866',
    sock: '#FFFFFF', sockFar: '#DAD9DE', shoe: '#FBFAF7', shoeFar: '#DAD9DC', sole: '#FFFFFF', soleFar: '#CFCDD2',
    red: '#C22A3E', lip: '#D93A4C', mouth: '#8E2A33', blush: '#F58E8A',
    eye: '#231716', eyeLo: '#7A4836', bib: '#FFFFFF', bibTop: '#2F62C9', bibLow: '#2B86CF', num: '#D3264F'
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
  const KEYS = ['hip', 'air', 'lean', 'head', 'nT', 'nK', 'nA', 'fT', 'fK', 'fA', 'nU', 'nF', 'fU', 'fF', 'mouth', 'happy', 'wink', 'wind', 'sx', 'sy', 'turn', 'front', 'hips', 'v', 'open', 'openF', 'cup', 'tip', 'reach'];
  const mix = (a, b, t) => { const o = {}; for (const k of KEYS) o[k] = lerp(a[k], b[k], t); return o; };
  const base = o => {
    const p = Object.assign({ air: 0, lean: 0, head: 0, nT: -3, nK: 0, fT: 3, fK: 0, nU: -17, nF: -7, fU: 19, fF: 12, mouth: 0, happy: 0, wink: 0, wind: .08, sx: 1, sy: 1, turn: 1, front: 1, hips: 1, v: 0, open: 0, openF: 0, cup: 0, tip: 0, reach: 1 }, o);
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
      lean: 5 + 7 * (A - .7), head: -2 + 1.6 * Math.sin(P * TAU * 2), mouth: .1 + 2.6 * Math.max(0, A - .92), wind: .5 + .5 * A, turn: 0, front: 0, hips: 0, sy: 1 - .018 * Math.cos((P * 2 - .3) * TAU)
    }), { hip });
  }
  const hold = (u, a, b) => smooth(u / a) * (1 - smooth((u - b) / (1 - b)));
  const over = (b, o, k) => { const r = { ...b }; for (const i in o) r[i] = lerp(b[i], o[i], k); return r; };
  const peace = (b, t, u) => { const k = hold(u, .16, .84), s = Math.sin(t * 9); return over(b, { nU: -58, nF: -166 + 5 * s, fU: 58, fF: 166 + 5 * s, reach: 1.14, turn: 1, front: 1, v: 1, wink: smooth((u - .3) / .06) * (1 - smooth((u - .62) / .06)), head: 6 * Math.sin(t * 4.5), mouth: .75, lean: b.lean * .5 }, k); };
  // 招牌動作：兩手張開舉在臉旁邊，掌心朝前
  const wave = (b, t, u) => { const k = hold(u, .14, .86), s = Math.sin(t * 11); return over(b, { nU: -84 + 3 * s, nF: -158 + 11 * s, fU: 84 + 3 * s, fF: 158 + 11 * s, reach: 1.46, turn: 1, front: 1, open: 1, openF: 1, happy: smooth((u - .42) / .06) * (1 - smooth((u - .72) / .06)), mouth: 0, head: 4 * Math.sin(t * 5.5), lean: b.lean * .4 }, k); };
  const drink = (b, t, u) => { const k = hold(u, .24, .8), s = smooth((u - .24) / .14) * (1 - smooth((u - .68) / .12)); return over(b, { nU: 62, nF: 146 + 6 * s, turn: 0, front: .1, cup: 1, tip: s, happy: s, mouth: .12, head: -9 * s }, k); };
  const J = o => base({ turn: 1, front: 1, hips: 0, ...o });
  const JUMP = [
    [0, base({})],
    [.18, J({ hips: .3, lean: 6, head: 4, nT: 40, nK: 78, fT: 34, fK: 72, nU: -40, nF: -30, fU: 40, fF: 30, mouth: .2, sx: 1.07, sy: .92 })],
    [.34, J({ head: -3, nT: -6, nK: 6, nA: 34, fT: -16, fK: 10, fA: 34, nU: -122, nF: -152, fU: 122, fF: 152, air: 18, mouth: 1, happy: 1, reach: 1.4, wind: .7, sx: .95, sy: 1.06, open: 1, openF: 1 })],
    [.54, J({ lean: -3, head: -5, nT: 40, nK: 96, nA: 18, fT: -14, fK: 78, fA: 26, nU: -112, nF: -146, fU: 112, fF: 146, air: 46, mouth: 1, happy: 1, reach: 1.4, wind: .3, open: 1, openF: 1 })],
    [.74, J({ nT: 14, nK: 20, nA: 12, fT: -2, fK: 16, fA: 14, nU: -110, nF: -140, fU: 110, fF: 140, air: 12, mouth: .8, happy: 1, reach: 1.3, wind: 1, open: 1, openF: 1, sy: 1.03 })],
    [.86, J({ hips: .3, lean: 5, nT: 36, nK: 68, fT: 30, fK: 62, nU: -60, nF: -60, fU: 60, fF: 60, mouth: .6, happy: 1, wind: .2, sx: 1.07, sy: .92 })],
    [1, base({ happy: .7, mouth: .3 })]
  ];
  const jump = (b, t, u) => { for (let i = 1; i < JUMP.length; i++) if (u <= JUMP[i][0]) return mix(JUMP[i - 1][1], JUMP[i][1], smooth((u - JUMP[i - 1][0]) / (JUMP[i][0] - JUMP[i - 1][0]))); return JUMP[JUMP.length - 1][1]; };

  const LOOPS = { idle: { rate: 0, A: 0 }, run: { rate: 1.45, A: .92 }, sprint: { rate: 1.85, A: 1.16 } };
  const SHOTS = { peace: { dur: 2.4, pose: peace, go: 1 }, wave: { dur: 2.6, pose: wave, go: 1 }, drink: { dur: 2.1, pose: drink, go: 1 }, jump: { dur: 1.15, pose: jump } };

  /* ---------- 臉、帽子、頭髮：左 = 3/4 側面，右 = 正面（原點在脖子） ---------- */
  const SHAPES = {
    hairBack: ['M -44 -60 C -50 -34 -38 -14 -20 -12 C 0 -10 24 -20 30 -40 C 34 -56 30 -70 20 -80 C -10 -90 -38 -84 -44 -60 Z', 'M -41 -58 C -46 -38 -40 -20 -30 -14 C -12 -10 12 -10 30 -14 C 40 -20 46 -38 41 -58 C 20 -84 -20 -84 -41 -58 Z'],
    face: ['M -34 -48 C -35 -22 -14 -5 9 -4 C 29 -4 42 -19 42 -41 C 42 -66 26 -80 4 -80 C -18 -80 -34 -68 -34 -48 Z', 'M -37 -45 C -37 -20 -19 -4 0 -4 C 19 -4 37 -20 37 -45 C 37 -68 21 -80 0 -80 C -21 -80 -37 -68 -37 -45 Z'],
    chin: ['M -31 -36 C -26 -14 -8 -4.5 10 -5 C 26 -5 38 -16 41 -32 C 36 -16 24 -9.500 9 -9.500 C -8 -9.500 -22 -18 -31 -36 Z', 'M -35 -34 C -30 -14 -15 -5 0 -5 C 15 -5 30 -14 35 -34 C 28 -16 14 -9.500 0 -9.500 C -14 -9.500 -28 -16 -35 -34 Z'],
    shade: ['M -30 -66 C -10 -60 20 -58 42 -56 C 42 -52 42 -50 42 -47 C 24 -54 2 -52 -14 -50 C -22 -50 -30 -54 -30 -66 Z', 'M -38 -62 C -20 -72 20 -72 38 -62 C 38 -56 38 -52 37 -46 C 26 -60 13 -62 0 -62 C -13 -62 -26 -60 -37 -46 Z'],
    lockN: ['M -45 -62 C -49 -40 -42 -22 -30 -15 C -23 -13 -18 -19 -16 -27 C -14 -36 -17 -48 -9 -60 Z', 'M -41 -60 C -44 -48 -42 -38 -39.500 -27 C -38 -24 -36.500 -27 -36.500 -32 C -36.500 -43 -31 -51 -25 -62 Z'],
    bangs: ['M -13 -62 C -8 -54 0 -50 7 -53 C 14 -46 27 -44 38 -46 C 41 -46 42 -49 42.5 -53 L 42 -62 C 24 -72 0 -70 -13 -62 Z', 'M -24 -64 C -18 -57 -10 -53 -1 -55.500 C 5 -47 17 -42.500 30 -40.500 C 35 -39.800 38.500 -42 40 -48 L 40 -62 C 20 -74 -14 -73 -24 -64 Z'],
    bangHi: ['M 8 -58 C 16 -51 26 -48.5 37 -50', 'M 2 -59 C 9 -51 20 -46.500 34 -44.500'],
    curl: ['M -7 -61 C -4 -53 1 -48.5 8 -48', 'M -19 -62 C -16 -54 -10 -49.500 -3 -50.500'],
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
    <path d="M 5,-4.500 L 9,-1.500 M 8,-3.400 L 5.500,.5" stroke="#B9B4B8" stroke-width="1.100"/><path d="M -4.800,-2.600 L -5,2.500" stroke="${C.print}" stroke-width="1.700"/><path d="M 1,3.200 Q 3,-.6 6.500,2 Q 4.500,4 1,3.200 Z" fill="#4F8FC4"/>
    <path d="M -7.500,4 Q -9.500,9 -4,9 L 16,9 Q 22,8.500 20.500,3.500 Q 8,6.500 -7.500,4 Z" fill="${s}"/><path d="M -7.800,5 Q -2,7 4,6.900 L 1,9 L -4,9 Q -8.500,8.800 -7.800,5 Z" fill="#6FAEDB"/><path d="M 4,9 Q 8,5.600 12,9 Z" fill="${C.top}"/>
    <path d="M -7.500,4 Q -9.500,9 -4,9 L 16,9 Q 22,8.500 20.500,3.500 Q 8,6.500 -7.500,4 Z" stroke="${C.line}" stroke-width="1.600"/>`;
  const leg = (s, skin, sock, sh, so, top) => `
    <path id="${s}LegO" stroke="${C.line}" stroke-width="${10.5 + OL}"/><path id="${s}Leg" stroke="${skin}" stroke-width="10.500"/>
    <path id="${s}Sock" stroke="${sock}" stroke-width="10.500" stroke-linecap="butt"/><path id="${s}Cuff" stroke="${C.line}" stroke-width="1.200" opacity=".55"/>
    <g id="${s}Shoe">${shoe(sh, so)}</g>
    <path id="${s}ShortO" stroke="${C.line}" stroke-width="${14.6 + OL}" stroke-linecap="butt"/><path id="${s}Short" stroke="${top}" stroke-width="14.800" stroke-linecap="butt"/>
    <path id="${s}Hem" stroke="${C.topHi}" stroke-width="1" stroke-linecap="butt" opacity="${s === 'n' ? .9 : .5}"/>`;
  const star = (x, y, r, c) => `<path d="M${Array.from({ length: 10 }, (_, i) => { const a = i * 36 * D2R, q = i % 2 ? r * .5 : r; return f1(x + Math.sin(a) * q) + ',' + f1(y - Math.cos(a) * q); }).join('L')}Z" fill="${c}" stroke="${c}" stroke-width=".9"/>`;
  // 臉彩：顴骨上一排紅色小碎片，m = 左右鏡射
  const paint = m => `<g transform="scale(${m},1)" fill="${C.red}" stroke="${C.red}"><path d="M -6.500,-3 L -5,.4 M -2.600,-1.200 L -3.200,1.200" stroke-width="1.200"/><g stroke="none"><circle cx="1" cy="-.4" r="1"/><circle cx="4.600" cy="1" r=".85"/><circle cx="-7.200" cy="3.600" r=".9"/><circle cx="-.6" cy="3.400" r=".75"/></g><circle cx="7.600" cy="-.8" r=".7" stroke="none" fill="#F7A84A"/></g>`;
  const eye = (s, m) => `<g id="eye${s}"><g id="ball${s}"><ellipse rx="5.400" ry="7.600" fill="url(#iris)"/><circle cx="1.700" cy="-3.200" r="2.200" fill="#fff"/><circle cx="-1.900" cy="3" r="1.100" fill="#fff" opacity=".85"/></g>
    <g id="lash${s}"><path d="M ${-6.4 * m},-3.500 Q ${-3 * m},-9.200 ${2 * m},-8.600 Q ${5.4 * m},-7.800 ${6.3 * m},-4.600" stroke="${C.eye}" stroke-width="2.300"/><path d="M ${-6 * m},-4 L ${-9.4 * m},-6.200 M ${-4.8 * m},-6 L ${-7.4 * m},-8.800" stroke="${C.eye}" stroke-width="1.500"/></g>
    <path id="shut${s}" d="M -6,1 Q 0,-6 6,1" stroke="${C.eye}" stroke-width="2.500" opacity="0"/></g>`;
  const ear = `<ellipse rx="5.600" ry="7.200" fill="${C.skin}" stroke="${C.line}" stroke-width="1.800"/><path d="M -1.500,-3.400 Q 2.600,-2 .4,2" stroke="${C.skinSh}" stroke-width="1.500"/>`;
  const finger = (d, w, c) => `<path d="${d}" stroke="${C.line}" stroke-width="${w + 2.8}"/><path d="${d}" stroke="${c}" stroke-width="${w}"/>`;
  const hand = (s, c) => `<g id="${s}Hand"><g id="${s}V">${finger('M -1.500,3 L -5,13.500 M 1.500,3 L 5,13.500', 3.2, c)}</g><g id="${s}Open">${finger('M -3.400,3 L -6.200,10.200 M -1.200,4 L -2.200,12.400 M 1.300,4 L 2,12.600 M 3.500,3 L 6,10.800 M 4,-1 L 9.600,2.600', 2.700, c)}</g>
    <circle r="5" fill="${c}" stroke="${C.line}" stroke-width="1.700"/><path id="${s}Thumb" d="M 3.400,1 Q .5,3 -2,1.500" stroke="${C.line}" stroke-width="1.200" opacity=".7"/></g>`;

  // 短袖：原點在肩膀，+y 沿著上臂
  const sleeve = (s, c) => `<g id="${s}Sleeve"><path d="M -6.200,-1 C -6.600,4 -7.400,8 -8,12.500 Q 0,15 8,12.500 C 7.400,8 6.600,4 6.200,-1 C 5,-6.500 -5,-6.500 -6.200,-1 Z" fill="${c}" stroke="${C.line}" stroke-width="1.800"/>
    <path d="M -3.500,1.500 L -.8,5.600 M 3.600,8 L 6,10.600" stroke="${C.pink}" stroke-width="1.300"/><path d="M 1.200,2.600 L 4.600,4 M -5.600,8.200 L -1.600,9.400" stroke="${C.sky}" stroke-width="1.400"/><path d="M -.6,8 L 1.800,11.200" stroke="${C.print}" stroke-width="1"/></g>`;

  const SVG = `
<svg viewBox="-95 -212 190 222" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="岢昕 Q版跑者">
  <defs><linearGradient id="iris" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="${C.eye}"/><stop offset="1" stop-color="${C.eyeLo}"/></linearGradient>
    <linearGradient id="bibG"><stop offset="0" stop-color="#2C4DB0"/><stop offset=".55" stop-color="#3E9BE0"/><stop offset="1" stop-color="#7A5BC8"/></linearGradient></defs>
  <ellipse id="shadow" cx="0" cy="2" rx="32" ry="4.600" fill="rgba(20,18,30,.26)"/>
  <g id="char" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <g id="tail"><path id="strands" stroke="${C.hair}" stroke-width="1.200"/><path id="tailB" fill="${C.hair}" stroke="${C.line}" stroke-width="1.800"/><path id="tailH" stroke="${C.hairHi}" stroke-width="1.700"/><path id="tailI" stroke="${C.hairHi}" stroke-width="1.100" opacity=".7"/></g>
    <path id="hairBack" fill="${C.hair}" stroke="${C.line}" stroke-width="2"/>
    <g id="fArmG"><path id="fArmO" stroke="${C.line}" stroke-width="${8.4 + OL}"/><path id="fArm" stroke="var(--a0)" stroke-width="8.400"/>
      <path id="bandO" stroke="${C.line}" stroke-width="12.600" stroke-linecap="butt"/><path id="band" stroke="var(--band,#4DB9F3)" stroke-width="10.400" stroke-linecap="butt"/><path id="bandH" stroke="#fff" stroke-width="1.200" opacity=".7" stroke-linecap="butt"/>${hand('f', 'var(--a0)')}${sleeve('f', 'var(--a1)')}</g>
    ${leg('f', 'var(--l0)', 'var(--l1)', 'var(--l2)', 'var(--l3)', 'var(--l4)')}
    ${leg('n', C.skin, C.sock, C.shoe, C.sole, C.top)}
    <g id="torso">
      <path d="M -4.600,-44 L -4.600,-36 L -7,-31 L 7,-31 L 4.600,-36 L 4.600,-44 Z" fill="${C.skin}" stroke="${C.line}" stroke-width="1.900"/>
      <path d="M -4,-40 L 4.200,-40 L 4.200,-35.500 Q 0,-32.500 -4,-35 Z" fill="${C.skinSh}"/>
      <path d="M -7,-36.500 C -10.500,-35.800 -13.200,-34 -13.600,-30 C -13.400,-20 -14.200,-8 -15.400,6.500 Q 0,10.500 15.400,6.500 C 14.200,-8 13.400,-20 13.600,-30 C 13.200,-34 10.500,-35.800 7,-36.500 C 5.500,-29.500 -5.500,-29.500 -7,-36.500 Z" fill="${C.tee}" stroke="${C.line}" stroke-width="1.900"/>
      <path d="M 12.700,-26 C 12.500,-14 13.200,-4 14.300,5.800 Q 11.500,6.900 9.400,7.200 C 11.400,-3 11.800,-14 12.700,-26 Z" fill="${C.teeSh}"/><path d="M -8.200,-35.400 C -6,-27.700 6,-27.700 8.200,-35.400" stroke="${C.teeSh}" stroke-width="1.200"/>
      <path d="M -11.800,-31.500 L -10,-28 M 10.800,-32 L 9.600,-29.500" stroke="${C.pink}" stroke-width="1.100"/><path d="M -12,-26 L -9.600,-25.200 M 11.900,-27 L 10,-25.800" stroke="${C.sky}" stroke-width="1.100"/>
      <path d="M -2,8.800 L -1.300,13 M 1.800,8.800 L 3.400,12.600" stroke="#fff" stroke-width="1.300"/>
      <g id="bib"><g id="bibText" text-anchor="middle" stroke="none"><g fill="${C.print}" font-family="Arial,Helvetica,sans-serif" font-weight="700"><text y="-12.800" font-size="3.400" textLength="13.800" lengthAdjust="spacingAndGlyphs">MARATHON</text><text y="-9.300" font-size="2.900" letter-spacing=".5">2026</text></g></g>
        <rect x="-10.800" y="-7.600" width="21.600" height="14.800" rx="1" fill="${C.bib}" stroke="${C.line}" stroke-width="1.200"/>
        <path d="M -10.200,-7 H 10.200 V -3.300 H -10.200 Z M -10.200,4.300 H 10.200 V 6.600 H -10.200 Z" fill="url(#bibG)"/>
        <g id="bibNum" text-anchor="middle" stroke="none"><text y="3.200" font-family="Arial Black,Arial,Helvetica,sans-serif" font-weight="900" font-size="6.600" fill="${C.num}">20565</text><text y="-3.950" font-family="Noto Sans TC,PingFang TC,Microsoft JhengHei,sans-serif" font-weight="700" font-size="3.100" fill="#fff">岢昕</text></g></g>
    </g>
    <g id="head">
      <g id="earF">${ear}</g>
      <path id="face" fill="${C.skin}" stroke="${C.line}" stroke-width="2.200"/>
      <path id="chin" fill="${C.skinSh}" opacity=".55"/><path id="shade" fill="#B97A6A" opacity=".38"/>
      <path id="curl" stroke="${C.hair}" stroke-width="1.500"/><path id="bangs" fill="${C.hair}" stroke="${C.line}" stroke-width="1.200"/><path id="bangHi" stroke="${C.hairHi}" stroke-width="1.400"/>
      <path id="lockF" fill="${C.hair}" stroke="${C.line}" stroke-width="1.400"/>
      <path id="lockN" fill="${C.hair}" stroke="${C.line}" stroke-width="1.600"/><path id="wisp" fill="${C.hair}" stroke="${C.line}" stroke-width="1"/><path id="lockHi" stroke="${C.hairHi}" stroke-width="1.700"/>
      <g id="earN">${ear}</g>
      <g id="blN"><ellipse rx="7" ry="4" fill="${C.blush}" opacity=".42"/></g><g id="blF"><ellipse rx="7" ry="4" fill="${C.blush}" opacity=".42"/></g>
      <g id="ptN">${paint(1)}</g><g id="ptF">${paint(-1)}</g>
      <path id="brN" d="M -5.500,1 Q 0,-2.600 5.500,-.4" stroke="#5A3A30" stroke-width="2"/><path id="brF" d="M 5.500,1 Q 0,-2.600 -5.500,-.4" stroke="#5A3A30" stroke-width="2"/>
      ${eye('N', 1)}${eye('F', -1)}
      <path id="nose" d="M -1.300,0 Q .4,1.500 1.800,0" stroke="#C07A62" stroke-width="1.700"/>
      <g id="lips"><g id="smile"><path d="M -6,-1.200 C -4,-2.400 -1.600,-2.600 0,-1.700 C 1.600,-2.600 4,-2.400 6,-1.200 C 4.600,2.800 2.400,4 0,4 C -2.400,4 -4.600,2.800 -6,-1.200 Z" fill="${C.lip}" stroke="${C.lip}" stroke-width=".8"/><path d="M -8.200,-2.600 Q -6.600,-1 -5.600,-.8 Q 0,1.500 5.600,-.8 Q 6.600,-1 8.200,-2.600" stroke="${C.mouth}" stroke-width="1.500"/><path d="M -2,2.600 Q 0,3.200 2,2.600" stroke="#F58C92" stroke-width="1"/></g>
        <g id="laugh"><path d="M -6.500,-2 Q 0,.4 6.500,-2 Q 6,7.500 0,7.500 Q -6,7.500 -6.500,-2 Z" fill="${C.mouth}" stroke="${C.lip}" stroke-width="2"/><path d="M -3.400,5 Q 0,2.400 3.400,5 Q 2,6.600 0,6.600 Q -2,6.600 -3.400,5 Z" fill="#F08A80"/><path d="M -4.800,-.9 Q 0,.8 4.800,-.9 L 4.300,1 Q 0,2.200 -4.300,1 Z" fill="#fff"/></g></g>
      <path id="under" fill="${C.under}" stroke="${C.line}" stroke-width="1.400"/>
      <path id="dome" fill="${C.cap}" stroke="${C.line}" stroke-width="2.200"/><path id="domeSh" fill="${C.capSh}" opacity=".75"/>
      <path id="seam2" stroke="${C.capSh}" stroke-width="1.300"/><path id="seam" stroke="${C.capSh}" stroke-width="1.300"/><path id="seam3" stroke="${C.capSh}" stroke-width="1.300"/>
      <ellipse id="button" cy="-101.500" rx="4" ry="2" fill="${C.cap}" stroke="${C.line}" stroke-width="1.500"/>
      <path id="brim" fill="${C.cap}" stroke="${C.line}" stroke-width="2"/><path id="brimSt" stroke="${C.capSh}" stroke-width="1.300"/>
    </g>
    <g id="nArmG"><path id="nArmO" stroke="${C.line}" stroke-width="${8.4 + OL}"/><path id="nArm" stroke="${C.skin}" stroke-width="8.400"/>
      <g id="ink" stroke="#5B5560" stroke-width=".9"><circle cx="-1.300" r="1.700"/><circle cx="1.900" cy=".5" r="1.300"/><path d="M -4,-1.300 L -2.800,-.7 M 3.200,.9 L 4.200,1.600"/></g>
      <g id="cup" class="prop"><path d="M -5,-13 L 5,-13 L 3.800,3 L -3.800,3 Z" fill="#fff" stroke="${C.line}" stroke-width="1.400"/><path d="M -4.500,-8 L 4.500,-8 L 4.100,-3 L -4.100,-3 Z" fill="${C.bibTop}"/></g>${hand('n', C.skin)}${sleeve('n', C.tee)}</g>
  </g>
</svg>`;

  const CSS = `:host{display:inline-block;width:160px;line-height:0;-webkit-tap-highlight-color:transparent}
svg{width:100%;height:auto;overflow:visible;display:block}
:host([props="off"]) .prop{display:none}`;

  class MiniKexin extends HTMLElement {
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
      else console.warn('[mini-kexin] 未知的 state：', name);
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
      if (p.front !== this._fr) { this._fr = p.front; $.char.style.setProperty('--a0', tone(C.skinFar, C.skin, clamp(p.front))); $.char.style.setProperty('--a1', tone(C.teeFar, C.tee, clamp(p.front))); }

      // 腿
      for (const [s, T, K, A, m] of [['n', p.nT, p.nK, p.nA, -1], ['f', p.fT, p.fK, p.fA, 1]]) {
        const h = plus(hip, [5.1 * m * p.hips, 0]), knee = add(h, T, L.thigh), sa = T - K, an = add(knee, sa, L.shin), d = `M${pt(h)}L${pt(knee)}L${pt(an)}`;
        set($[s + 'LegO'], 'd', d); set($[s + 'Leg'], 'd', d);
        const c = add(knee, sa, L.shin * .66); set($[s + 'Sock'], 'd', `M${pt(c)}L${pt(an)}`); set($[s + 'Cuff'], 'd', `M${pt(add(c, sa + 90, 5))}L${pt(add(c, sa - 90, 5))}`);
        tf($[s + 'Shoe'], an[0], an[1], -sa + A, lerp(1, m < 0 ? -.72 : .72, p.hips), 1);
        const e = add(h, T, 17), sd = `M${pt(add(h, T, -4))}L${pt(e)}`;
        set($[s + 'ShortO'], 'd', `M${pt(add(h, T, -4))}L${pt(add(h, T, 18.6))}`); set($[s + 'Short'], 'd', sd);
        const q = add(h, T, 15); set($[s + 'Hem'], 'd', `M${pt(add(q, T + 90, 6.8))}L${pt(add(q, T - 90, 6.8))}`);
      }

      // 軀幹、號碼布
      set($.torso, 'transform', `translate(${pt(hip)}) rotate(${f1(p.lean)}) scale(${lerp(.93, 1, p.front).toFixed(3)},1)`);
      tf($.bib, lerp(2.2, 0, p.front), -8 + .5 * this.flow * Math.sin(t * 15), lerp(-2, 0, p.front) + this.flow * 1.2 * Math.sin(t * 13), lerp(.92, 1, p.front), 1);

      // 頭
      const neck = plus(hip, rot(0, -L.torso, p.lean)), hr = p.lean * .45 + p.head, H = (x, y) => plus(neck, rot(x, y, hr)), X = (a, b) => lerp(a, b, tn);
      set($.head, 'transform', `translate(${pt(neck)}) rotate(${f1(hr)})`); set($.hairBack, 'transform', `translate(${pt(neck)}) rotate(${f1(hr)})`);
      if (tn !== this._tn) {
        this._tn = tn; for (const k in MORPH) set($[k], 'd', MORPH[k](tn));
        tf($.earN, X(-10, -38), X(-31, -33), X(0, 6), X(1, -.86), X(1, .9)); tf($.earF, X(35, 38), -33, X(0, -6), .86, .9);
        tf($.blN, X(6, -24), -21); tf($.blF, X(37, 24), -21, 0, X(.6, 1), 1);
        tf($.ptN, X(4, -25), X(-24, -24), 8, 1); tf($.ptF, X(36, 25), X(-23, -24), -8, X(.42, 1), X(.9, 1));
        tf($.brN, X(12, -15), -48.5); tf($.brF, X(33, 15), -48.5, 0, X(.8, 1), 1);
        tf($.nose, X(27, 0), -23.5); tf($.lips, X(24, 0), -15.5, X(-3, 0), X(.92, 1), 1);
        set($.lockHi, 'd', `M ${f1(X(-36, -39))} -52 Q ${f1(X(-39, -40.5))} -36 ${f1(X(-29, -38.6))} ${f1(X(-23, -34))}`); set($.lockHi, 'opacity', f1(X(1, .5)));
        set($.button, 'cx', f1(X(-2, 0)));
      }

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
      const w = smooth(this.flow), root = H(X(-41, -22), X(-56, -26)), n = 8, pts = [root], len = 57; let c = root;
      const hang = X(-10, -16), fly = X(-66, -38);
      for (let i = 1; i <= n; i++) {
        const v = i / n, a = lerp(X(-72, -40), lerp(hang, fly, w), smooth(v * 2)) + Math.sin(t * (2 + 11 * w) - v * 3.6) * (3 + 24 * w) * v + this.lag * v * (.4 + w) + (1 - w) * 8 * v;
        c = add(c, a, len / n); pts.push(c);
      }
      const side = k => pts.map((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, v = i / n, r = (3.6 + 5 * Math.sin(Math.min(1, v * 1.25 + .1) * Math.PI * .62)) * (1 - v ** 3.2) * k; return [q[0] - (b[1] - a[1]) / l * r, q[1] + (b[0] - a[0]) / l * r]; });
      const curve = P => { let d = ''; for (let i = 1; i < P.length - 1; i++) d += `Q${pt(P[i])} ${pt([(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2])}`; return d + `L${pt(P[P.length - 1])}`; };
      const l = side(1), r = side(-1).reverse(); set($.tailB, 'd', `M${pt(l[0])}${curve(l)}L${pt(r[0])}${curve(r)}Z`);
      const h1 = side(.42).slice(1, 7), h2 = side(-.3).slice(2, 8); set($.tailH, 'd', `M${pt(h1[0])}${curve(h1)}`); set($.tailI, 'd', `M${pt(h2[0])}${curve(h2)}`);

      // 被風吹散的髮絲
      let sd = ''; for (const [o, q, z] of [[-15, .92, .5], [-7, 1.12, 1.4], [9, 1.16, 2.3], [18, .86, 3.1]]) {
        let e = pts[2]; const P = [e]; for (let i = 1; i <= 6; i++) { const v = i / 6, a = lerp(X(-68, -36), lerp(hang, fly, w), smooth(v * 2)) + o * v * (.45 + .8 * w) + Math.sin(t * (2.4 + 11 * w) - v * 3.6 - z * .35) * (3 + 26 * w) * v + this.lag * v * (.4 + w); e = add(e, a, len * .75 * q / 6); P.push(e); }
        sd += `M${pt(P[0])}${curve(P)}`;
      }
      set($.strands, 'd', sd);

      // 手臂：轉向鏡頭時遠側手臂移到最上層
      const top = p.front > .5; if (top !== this._top) { this._top = top; top ? $.char.insertBefore($.fArmG, $.nArmG) : $.char.insertBefore($.fArmG, $.hairBack.nextSibling); }
      for (const [s, U, F, m] of [['n', p.nU, p.nF, -1], ['f', p.fU, p.fF, 1]]) {
        const q = p.reach, up = L.upper * q, fo = L.fore * q, sh = plus(hip, rot(lerp(.5, 12.6 * m, p.front), -31.5, p.lean)), el = add(sh, U, up), wr = add(el, F, fo), o = clamp((s === 'n' ? p.open : p.openF) * 2 - 1), hd = add(wr, F, 2.6 + 1.5 * o), d = `M${pt(sh)}L${pt(el)}L${pt(wr)}`;
        set($[s + 'ArmO'], 'd', d); set($[s + 'Arm'], 'd', d);
        tf($[s + 'Hand'], hd[0], hd[1], -F, (s === 'n' && p.front > .5 ? -1 : 1) * (1 + .22 * o), 1 + .22 * o); tf($[s + 'Sleeve'], sh[0], sh[1], -U, 1, lerp(.94, 1.08, clamp((q - 1) * 2.5)));
        const v = clamp(p.v * 2 - 1); set($[s + 'V'], 'transform', `scale(${v.toFixed(2)})`); set($[s + 'Open'], 'transform', `scale(${o.toFixed(2)})`);
        set($[s + 'V'], 'opacity', v > .05 ? 1 : 0); set($[s + 'Open'], 'opacity', o > .05 ? 1 : 0); set($[s + 'Thumb'], 'opacity', v > .3 ? .8 : 0);
        if (s === 'n') {
          const a = add(el, F, fo - 5.4); tf($.ink, a[0], a[1], -F);
          const k = clamp(p.cup * 3 - 1); tf($.cup, hd[0] + 2 * k, hd[1], 8 - 52 * p.tip, k || .001); set($.cup, 'opacity', k > .02 ? 1 : 0);
        } else {
          const e = (x, y) => `M${pt(add(el, F, x))}L${pt(add(el, F, y))}`;
          set($.bandO, 'd', e(fo - 7.8, fo - 2)); set($.band, 'd', e(fo - 6.9, fo - 2.9)); set($.bandH, 'd', e(fo - 6.2, fo - 5.4));
        }
      }

      // 翻面、擠壓、影子（字保持正向）
      for (const e of [$.bibText, $.bibNum]) set(e, 'transform', `scale(${this.face < 0 ? -1 : 1},1)`);
      set($.char, 'transform', `scale(${(this.face * p.sx).toFixed(3)},${p.sy.toFixed(3)})`);
      const air = clamp(p.air / 60); set($.shadow, 'rx', f1(32 * (1 - air * .45))); set($.shadow, 'opacity', f1(1 - air * .5));
    }
  }
  customElements.define('mini-kexin', MiniKexin);
})();
