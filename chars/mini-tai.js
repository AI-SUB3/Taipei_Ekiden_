/*!
 * mini-tai.js — 阿泰 Q 版動畫小人（Web Component，純 SVG，零依賴）
 * 與 mini-tai.js 同骨架、同 API，可以放在同一頁一起跑。
 *
 * 用法：
 *   <script src="mini-tai.js"></script>
 *   <mini-tai state="run" facing="right" style="width:180px"></mini-tai>
 *
 * 屬性：
 *   state   idle | run | sprint            （循環動作）
 *           yeah | wave | jump | drink     （單次動作，做完自動回到原本的循環動作）
 *           gel                            （吃能量膠；跟 yeah 一樣，跑步中腳不會停）
 *   outfit  cap | night                    （造型：白帽黑 T／夜跑藍背心，預設 cap）
 *   facing  right | left
 *   props   on | off                       （手機、紙杯、能量膠）
 *   speed   動畫速度倍率，預設 1
 *
 * JS：
 *   const tai = document.querySelector('mini-tai');
 *   tai.state = 'run';           // 切換循環動作（單次動作進行中也可以設，會在結束後接上）
 *   await tai.play('yeah');      // 比 YA；跑步中也能比，腳不會停。回傳 Promise
 *   tai.outfit = 'night';        // 換裝，動作不會中斷
 *   tai.facing = 'left';
 *   tai.groundSpeed              // 腳掌相對地面的速度（CSS px/秒），給背景捲動用
 *   tai.addEventListener('actionend', e => console.log(e.detail.action));
 */
(() => {
  if (customElements.get('mini-tai')) return;

  const BASE = {
    line: '#2E211B', skin: '#F0C3A0', skinFar: '#D9A27F',
    hair: '#1D1715', hairHi: '#5B4338',
    cap: '#F7F8F6', capShade: '#D3D8D9', brim: '#FFFFFF', brimUnder: '#B9C0C3',
    top: '#26272C', topFar: '#1A1B1F', topHi: '#6A6E7A', sleeve: '#35373F', print: '#FFFFFF',
    shorts: '#2B2C32', shortsFar: '#191A1E', shortsHi: '#62656F',
    bib: '#FFFFFF', bibBlue: '#2F6FD0', bibSky: '#A9D3F5', bibText: '#1F55B5',
    sock: '#1C1D21', sockFar: '#121316', shoe: '#EEF2F8', shoeFar: '#CDD4DE', lime: '#A4E234', limeFar: '#83B928', sole: '#FFFFFF', soleFar: '#DDE2E8', chip: '#E8564F',
    watch: '#1E2A26', watchFace: '#7FE0B0', phone: '#2B2B2E', cup: '#FFFFFF', sky: '#3FA9D6',
    mouth: '#8F3A35', lip: '#D27468', blush: '#F28C7C', eye: '#1A1210', pod: '#FFFFFF',
    gel: '#F6E21B', gelShade: '#D9BE0C', num: 22266, bibTop: '#A9D3F5', bibLow: '#2F6FD0'
  };
  const PAL = {
    cap: BASE,
    night: { ...BASE,
      hairHi: '#54433D', top: '#3B35E3', topHi: '#2822AE', red: '#E23A4E', arc: '#7FB2FF',
      shorts: '#86A9BC', shortsFar: '#5F8297', shortsHi: '#5C7F93',
      bibText: '#1B1B1E', num: 10266, bibTop: '#FFC91F', bibLow: '#FFC91F',
      sock: '#FFFFFF', sockFar: '#DDE1E6', shoe: '#FBF7F2', shoeFar: '#DFD9D2', lime: '#FF7D61', limeFar: '#E0654B', sole: '#FF8B70', soleFar: '#E27259', chip: '#F3EFEA',
      watch: '#1B1C20', watchFace: '#4B505C', lace: '#BDB6B0'
    }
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
  const KEYS = ['y', 'lean', 'head', 'nT', 'nK', 'fT', 'fK', 'nU', 'nF', 'fU', 'fF', 'nToe', 'fToe', 'mouth', 'happy', 'wind', 'sx', 'sy', 'bot', 'v', 'gel'];
  const mix = (a, b, t) => { const o = {}; for (const k of KEYS) o[k] = a[k] + (b[k] - a[k]) * t; return o; };
  const P = (o) => Object.assign({ y: 0, lean: 2, head: 0, nT: 5, nK: 7, fT: -4, fK: 5, nU: -5, nF: 30, fU: 7, fF: 36, nToe: 0, fToe: 0, mouth: 0, happy: 0, wind: .12, sx: 1, sy: 1, bot: 0, v: 0, gel: 0 }, o);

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
      mouth: .55 + .25 * A, happy: 0, wind: .6 + .5 * A, sx: 1, sy: 1 - .015 * Math.cos(2 * ph), bot: 0, v: 0, gel: 0
    };
  }
  const JUMP_KF = [
    [0, P({})],
    [.16, P({ y: 8, lean: 14, head: 4, nT: 30, nK: 62, fT: 24, fK: 56, nU: -45, nF: -20, fU: -38, fF: -15, mouth: .2, wind: .2, sx: 1.06, sy: .9 })],
    [.30, P({ y: -38, lean: -4, head: -4, nT: -8, nK: 10, fT: -14, fK: 14, nU: 80, nF: 112, fU: 86, fF: 120, nToe: 30, fToe: 30, mouth: 1, happy: 1, wind: 1, sx: .94, sy: 1.08 })],
    [.52, P({ y: -58, lean: -6, head: -6, nT: 40, nK: 85, fT: 20, fK: 95, nU: 78, nF: 116, fU: 86, fF: 122, nToe: 20, fToe: 25, mouth: 1, happy: 1, wind: .7 })],
    [.74, P({ y: -14, lean: 2, nT: 20, nK: 30, fT: 8, fK: 24, nU: 74, nF: 108, fU: 82, fF: 114, nToe: 10, fToe: 10, mouth: .8, happy: 1, wind: .9, sx: .97, sy: 1.04 })],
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
    return Object.assign(idle(t), { nU: 74 + 3 * Math.sin(t * 3), nF: 116 + 20 * Math.sin(t * 12), happy: 1, mouth: .3, head: 4 });
  }

  function drink(t, u) {
    const k = smooth(clamp(u / .25)) * (1 - smooth(clamp((u - .78) / .22)));   // 舉起 → 喝 → 放下
    const base = idle(t);
    return Object.assign(base, {
      nU: base.nU + (84 - base.nU) * k, nF: base.nF + (150 - base.nF) * k,
      head: base.head - 9 * k, lean: 2 - 3 * k, happy: k, mouth: .25 * k, bot: k
    });
  }

  function yeah(t, u, base) {                                // 比 YA：只動手和臉，腳照原本的動作走
    const k = smooth(clamp(u / .16)) * (1 - smooth(clamp((u - .86) / .14)));
    const w = Math.sin(t * 9) * 4;
    return Object.assign(base, {
      nU: base.nU + (64 - base.nU) * k, nF: base.nF + (134 + w - base.nF) * k,
      head: base.head + (-5 + w * .4) * k, happy: k, mouth: base.mouth + (.75 - base.mouth) * k, v: k
    });
  }

  function gel(t, u, base) {                                 // 邊跑邊擠能量膠
    const k = smooth(clamp(u / .18)) * (1 - smooth(clamp((u - .82) / .18)));
    const sq = Math.max(0, Math.sin(t * 9)) * k;
    return Object.assign(base, {
      nU: base.nU + (60 - base.nU) * k, nF: base.nF + (127 + 4 * sq - base.nF) * k,
      head: base.head + (-6 + 2 * sq) * k, happy: k, mouth: base.mouth + (.22 + .12 * sq - base.mouth) * k, gel: k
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
    drink: { dur: 1.7, pose: (t, ph, u) => drink(t, u) },
    yeah: { dur: 2.2, pose: (t, ph, u, loop) => yeah(t, u, LOOPS[loop].pose(t, ph)) },
    gel: { dur: 2, pose: (t, ph, u, loop) => gel(t, u, LOOPS[loop].pose(t, ph)) }
  };

  /* ---------- SVG ---------- */
  const TUFTS = [{ x: -24, y: -89, a: 38 }, { x: -37, y: -77, a: 20 }, { x: -40, y: -60, a: 4 }, { x: -36, y: -46, a: -12 }];   // 被風吹起來的髮尾

  /* 每套造型各自產生一份 SVG，骨架和動作共用 */
  const svgOf = outfit => {
  const C = PAL[outfit], night = outfit === 'night';
  const shoe = (fill, sole, lime, chip) => `
      <path d="M -6.5,-4 Q -8.5,4 -5,5.5 L 21,5.5 Q 23,4.5 21.5,1 Q 19,-2.5 12,-3.5 Q 6,-4.5 3,-7 Q -2,-8 -6.5,-4 Z" fill="${fill}" stroke="${C.line}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M -5.6,-1 L -1.5,3 M 3.5,2.8 L 7,-2.6 M 8.4,3 L 11.4,-1.8" stroke="${night ? C.lace : lime}" stroke-width="2" stroke-linecap="round"/>
      ${night ? `<path d="M 12,-3.5 Q 19,-2.5 21.5,1 Q 23,4.5 21,5.5 L 14,5.5 Q 16,.5 12,-3.5 Z" fill="${lime}"/>` : ''}
      ${chip ? `<circle cx="6.4" cy="-4.6" r="2.7" fill="${C.chip}" stroke="${C.line}" stroke-width="1"/>` : ''}
      <path d="M -7,3 Q -9,9.5 -3,9.5 L 17,9.5 Q 23.5,8 23,3 Q 10,6 -7,3 Z" fill="${sole}" stroke="${C.line}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M 9,8.2 L 17,8.2 Q 21,7.4 21.8,5" stroke="${lime}" stroke-width="2" stroke-linecap="round"/>`;
  const leg = (s, skin, sock, shoeArgs, shorts) => `
    <path id="${s}LegO" stroke="${C.line}" stroke-width="${12 + OL}"/>
    <path id="${s}Leg" stroke="${skin}" stroke-width="12"/>
    <path id="${s}Sock" stroke="${sock}" stroke-width="12" stroke-linecap="butt"/>
    <g id="${s}Shoe">${shoe(...shoeArgs)}</g>
    <path id="${s}Short" fill="${shorts}" stroke="${C.line}" stroke-width="2"/>
    ${s === 'n' ? `<path id="seam" stroke="${C.shortsHi}" stroke-width="1.3"/><path id="holes" ${night ? 'display="none"' : ''} stroke="${C.shortsHi}" stroke-width="1.5" stroke-dasharray=".1 2.9"/>` : ''}`;
  const FONT = 'text-anchor="middle" font-family="Arial Black,Arial,Helvetica,sans-serif" font-weight="900"';

  return `
<svg viewBox="-95 -212 190 222" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="阿泰 Q 版動畫小人">
  <ellipse id="shadow" cx="0" cy="2" rx="34" ry="5" fill="rgba(40,30,20,.18)"/>
  <g id="char" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <!-- 遠側手臂（左手・手錶・手機） -->
    <path id="fArmO" stroke="${C.line}" stroke-width="${10 + OL}"/>
    <path id="fArm" stroke="${C.skinFar}" stroke-width="10"/>
    <path id="fSlv" ${night ? 'display="none"' : ''} fill="${C.topFar}" stroke="${C.line}" stroke-width="2"/>
    <g id="watch"><rect x="-6.4" y="-2.4" width="12.8" height="4.8" rx="1.2" fill="${C.watch}" stroke="${C.line}" stroke-width="1"/><rect x="-2.6" y="-2" width="5.2" height="4" rx="1" fill="${C.watchFace}"/></g>
    <g id="phone" class="prop"><rect x="-4" y="-9" width="8" height="16" rx="2" fill="${C.phone}" stroke="${C.line}" stroke-width="1.2"/><circle cx="-1.2" cy="-6" r="1.2" fill="#777B85"/></g>
    <circle id="fHand" r="5.2" fill="${C.skinFar}" stroke="${C.line}" stroke-width="1.8"/>

    <!-- 腿 -->
    ${leg('f', C.skinFar, C.sockFar, [C.shoeFar, C.soleFar, C.limeFar, false], C.shortsFar)}
    ${leg('n', C.skin, C.sock, [C.shoe, C.sole, C.lime, !night], C.shorts)}

    <!-- 軀幹 -->
    <g id="torso">
      <rect x="-5" y="-53" width="11" height="13" rx="2" fill="${C.skin}" stroke="${C.line}" stroke-width="2"/>
      <path id="tee" fill="${C.top}" stroke="${C.line}" stroke-width="2"/>
      ${night ? `
      <path d="M -8,-44.6 Q 2,-31 10.4,-44.6" fill="${C.skin}" stroke="${C.topHi}" stroke-width="1.8"/>
      <path d="M -15.6,-22 L -11.4,-13 M 9.4,5 L 16.4,-5" stroke="${C.red}" stroke-width="1.7"/>
      <path d="M 1,1 Q 12,-5 16.6,3 M -14.6,-9 Q -13,-2 -14.6,3" stroke="${C.arc}" stroke-width="1.2"/>
      <path d="M 13,-39 l 0,4.4 M 11,-37.9 l 4,2.2 M 15,-37.9 l -4,2.2" stroke="#fff" stroke-width=".9"/>` : `
      <path d="M -7.5,-44.5 Q 1,-37.5 9,-44.5" fill="${C.skin}" stroke="${C.topHi}" stroke-width="1.6"/>
      <path d="M -12,-18 Q -13,-8 -12,1 M 15,-7 Q 15.5,-3 14.5,1" stroke="${C.topHi}" stroke-width="1.3"/>`}
      <g id="teeText"><text y="0" ${FONT} font-size="7.6" fill="${C.print}">TAI</text></g>
      <g transform="translate(5,-14.5) rotate(-2)">
        <rect x="-12" y="-8" width="24" height="16.5" rx="1.4" fill="${C.bib}" stroke="${C.line}" stroke-width="1"/>
        <path d="M -11.4,-7.4 H 11.4 V -4.6 H -11.4 Z" fill="${C.bibTop}"/>
        <path d="M -11.4,5 H 11.4 V 7.9 H -11.4 Z" fill="${C.bibLow}"/>
        <g id="bibText"><text y="3" ${FONT} font-size="7" textLength="21" lengthAdjust="spacingAndGlyphs" fill="${C.bibText}">${C.num}</text></g>
      </g>
    </g>

    <!-- 頭 -->
    <g id="head">
      ${night ? TUFTS.map((f, i) => `<path id="tuft${i}" d="M 6,-6 C 0,-9 -5,-4 -9,-6 C -11,-7 -13,-6.5 -15,-4 C -12,-4 -11,1 -6,2 C -3,3 0,5 3,8 Z" fill="${C.hair}" stroke="${C.line}" stroke-width="1.6"/>`).join('') : ''}
      <path d="M -37,-62 C -40,-50 -38,-40 -32,-31 L -12,-30 L -8,-60 Z" fill="${C.hair}" stroke="${C.line}" stroke-width="2"/>
      <path d="M -34,-58 C -33,-30 -20,-4 6,-3 C 26,-3 41,-20 41.5,-42 C 42,-60 30,-74 4,-74 C -18,-74 -34,-68 -34,-58 Z" fill="${C.skin}" stroke="${C.line}" stroke-width="2.2"/>
      ${night ? `
      <path d="M 41,-51 C 45,-61 45,-71 39,-77 C 41,-82 37,-87 30,-87 C 22,-96 6,-98 -4,-93 C -12,-98 -24,-95 -28,-87 C -36,-86 -42,-78 -40,-70 C -45,-64 -44,-55 -39,-50 C -40,-42 -35,-35 -28,-32 C -23,-30 -20,-32 -19,-36 C -17,-42 -13,-45 -6,-46 L -4,-37 C 0,-45 1,-51 5,-56 C 10,-62 17,-65 23,-63.5 L 21.6,-68 C 31,-68 38,-62 41,-51 Z" fill="${C.hair}" stroke="${C.line}" stroke-width="2"/>
      <path d="M 6,-58 C 13,-59 10,-50 14,-48.5" stroke="${C.hair}" stroke-width="2"/>
      <path d="M 19,-72 C 14,-80 6,-79 0,-83 C -5,-86 -11,-86 -16,-83 M 8,-67 C 0,-74 -8,-70 -15,-74 C -20,-77 -26,-76 -30,-71 M -9,-54 C -15,-60 -21,-56 -26,-59 C -29,-61 -33,-60 -35,-57 M 34,-70 C 36,-75 33,-79 28,-80" stroke="${C.hairHi}" stroke-width="1.7"/>` : `
      <path d="M -38,-62 C -41,-51 -39,-41 -32,-32 C -27,-26 -21,-25 -19,-30 C -18,-37 -14,-43 -5,-45 L -2,-36 L 3,-46 L 6,-62 Z" fill="${C.hair}" stroke="${C.line}" stroke-width="1.6"/>
      <path d="M -33,-53 Q -33,-44 -28,-36 M -25,-54 Q -25,-47 -22,-41" stroke="${C.hairHi}" stroke-width="1.5"/>
      <path d="M 2,-56 Q 26,-59 41,-50 L 41.4,-44 Q 24,-51.5 3,-48 Z" fill="#A9684A" opacity=".28"/>
      <path d="M 24,-56 Q 25,-48 29.5,-43.5 M 27.5,-56 Q 27.5,-51 30,-48" stroke="${C.hair}" stroke-width="1.5"/>`}
      <ellipse cx="-9" cy="-33" rx="6.6" ry="8.6" fill="${C.skin}" stroke="${C.line}" stroke-width="2"/>
      <path d="M -11,-37.5 Q -7,-34 -10,-29" stroke="${C.skinFar}" stroke-width="1.6"/>
      <path d="M -5.4,-33.5 L -4,-22.5" stroke="${C.line}" stroke-width="5.4"/><circle cx="-6" cy="-34" r="4.6" fill="${C.pod}" stroke="${C.line}" stroke-width="1.3"/><path d="M -5.4,-33.5 L -4,-22.5" stroke="${C.pod}" stroke-width="3.2"/>
      <path d="M 12.5,-45.6 Q 18.5,-48.8 25,-45.8 M 31.5,-45.8 Q 35.5,-48.4 39.4,-45.4" stroke="${C.hair}" stroke-width="3"/>
      <g id="eyes">
        <ellipse id="eyeN" cx="19" cy="-35.5" rx="4.2" ry="5.6" fill="${C.eye}"/>
        <ellipse id="eyeF" cx="35" cy="-35.5" rx="3.3" ry="5.1" fill="${C.eye}"/>
        <path d="M 13.6,-38.4 Q 18.5,-42.6 24,-39.4 M 31.2,-39.4 Q 35.2,-42.2 38.8,-38.8" stroke="${C.eye}" stroke-width="1.9"/>
        <circle id="hlN" cx="20.6" cy="-37.6" r="1.6" fill="#fff"/>
        <circle id="hlF" cx="36.1" cy="-37.4" r="1.2" fill="#fff"/>
      </g>
      <path id="happyEyes" d="M 14.3,-34.2 Q 19,-40.6 23.7,-34.2 M 31.2,-34.2 Q 35,-39.8 38.6,-34.2" stroke="${C.eye}" stroke-width="2.6" opacity="0"/>
      <path d="M 29.4,-31 Q 32.4,-27.6 28.6,-26.6" stroke="${C.line}" stroke-width="1.6"/>
      <ellipse cx="11.5" cy="-25.5" rx="5.2" ry="2.7" fill="${C.blush}" opacity=".45"/>
      <ellipse cx="35.4" cy="-25.6" rx="2.6" ry="2.2" fill="${C.blush}" opacity=".45"/>
      <path id="smile" d="M 20.5,-19.6 Q 26,-15 31,-19.6" stroke="${C.line}" stroke-width="1.9"/>
      <g id="mouthO"><path d="M 19.6,-20.6 Q 26,-22.4 32,-20.6 Q 31.4,-11.6 25.8,-11.4 Q 20.4,-11.6 19.6,-20.6 Z" fill="${C.mouth}" stroke="${C.line}" stroke-width="1.5"/><path d="M 21,-20 Q 26,-21.4 30.8,-20 L 30.2,-17.6 Q 26,-18.4 21.4,-17.6 Z" fill="#fff"/><path d="M 22.6,-13.6 Q 26,-16 29.2,-13.6 Q 26,-11.6 22.6,-13.6 Z" fill="${C.lip}"/></g>
      ${night ? `
      <g id="sweat"><path d="M 0,0 C 3,4 3,7 0,7 C -3,7 -3,4 0,0 Z" transform="translate(6,-31)" fill="#BFE6FF" stroke="${C.line}" stroke-width="1"/></g>` : `
      <!-- 白帽 -->
      <path d="M -42,-57 C -48,-85 -26,-101 2,-101 C 28,-101 44,-84 42,-59 C 22,-66 -14,-66 -42,-57 Z" fill="${C.cap}" stroke="${C.line}" stroke-width="2.2"/>
      <path d="M -40.4,-59 C -44,-78 -33,-92 -17,-97 C -30,-86 -32,-72 -28,-62 Z" fill="${C.capShade}" opacity=".75"/>
      <path d="M -2,-100 C -14,-92 -20,-78 -19,-63.5 M 8,-100 C 22,-93 29,-80 29,-65" stroke="${C.capShade}" stroke-width="1.6"/>
      <circle cx="3" cy="-101.4" r="2.6" fill="${C.cap}" stroke="${C.line}" stroke-width="1.6"/>
      <path d="M 4,-90 l 0,.1 M 11,-89 l 0,.1 M -8,-84 l 0,.1" stroke="${C.capShade}" stroke-width="2.4"/>
      <path d="M 1,-54 C 20,-57.5 47,-56 60.5,-47 C 47,-58 20,-61 0,-58 Z" fill="${C.brimUnder}" stroke="${C.line}" stroke-width="2"/>
      <path d="M -3,-63.5 C 13,-70 35,-69 45,-63 C 54,-58 60.5,-52.5 61.5,-46.5 C 48,-55.5 20,-58.5 1,-54.5 C -5,-55 -6,-61 -3,-63.5 Z" fill="${C.brim}" stroke="${C.line}" stroke-width="2.2"/>
      <path d="M 3,-58.2 Q 32,-63 54,-53.6" stroke="${C.capShade}" stroke-width="1.5"/>`}
    </g>

    <!-- 近側手臂（右手・比 YA、喝水） -->
    <path id="nArmO" stroke="${C.line}" stroke-width="${10 + OL}"/>
    <path id="nArm" stroke="${C.skin}" stroke-width="10"/>
    <path id="nSlv" ${night ? 'display="none"' : ''} fill="${C.sleeve}" stroke="${C.line}" stroke-width="2"/><path id="cuff" ${night ? 'display="none"' : ''} stroke="${C.topHi}" stroke-width="1.4"/>
    <g id="cup" class="prop" opacity="0"><path d="M -5.6,-10 L 5.6,-10 L 4,5 L -4,5 Z" fill="${C.cup}" stroke="${C.line}" stroke-width="1.5"/><path d="M -5,-5.4 L 5,-5.4 L 4.6,-1.6 L -4.6,-1.6 Z" fill="${C.sky}"/></g>
    <g id="gel" class="prop"><path d="M -4.6,-10 L -2.2,-12.5 L -2.2,-16 L 2.2,-16 L 2.2,-12.5 L 4.6,-10 L 5,7 L -5,7 Z" fill="${C.gel}" stroke="${C.line}" stroke-width="1.5"/><path d="M -2.4,-13.4 H 2.4 M -2.6,-7 H 2.6" stroke="${C.gelShade}" stroke-width="1.6"/></g>
    <g id="vee" opacity="0"><path d="M -2,2 L -5.4,15 M 2,2 L 5.4,15" stroke="${C.line}" stroke-width="7.6"/><path d="M -2,2 L -5.4,15 M 2,2 L 5.4,15" stroke="${C.skin}" stroke-width="4.4"/></g>
    <circle id="nHand" r="5.6" fill="${C.skin}" stroke="${C.line}" stroke-width="1.8"/>
    <path id="thumb" stroke="${C.line}" stroke-width="1.5" d="M -3.4,1.2 Q 0,3.6 3.2,1" opacity="0"/>
  </g>
</svg>`;
  };

  const CSS = `:host{display:inline-block;width:160px;line-height:0;-webkit-tap-highlight-color:transparent}
svg{width:100%;height:auto;overflow:visible;display:block}
:host([props="off"]) .prop{display:none}`;

  class MiniTai extends HTMLElement {
    static get observedAttributes() { return ['state', 'facing', 'speed', 'outfit']; }

    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._dress('cap');
      this.loop = 'idle';
      this.cur = { name: 'idle', start: 0 };
      this.prev = null;
      this.blendStart = -1;
      this.clock = 0; this.phase = 0; this.speed = 1;
      this.face = 1; this.faceTarget = 1;
      this.nextBlink = 2; this._resolvers = [];
      this._tick = this._tick.bind(this);
    }

    _dress(o) {
      this._outfit = o in PAL ? o : 'cap';
      this.shadowRoot.innerHTML = `<style>${CSS}</style>${svgOf(this._outfit)}`;
      this.$ = {};
      this.shadowRoot.querySelectorAll('[id]').forEach(el => { this.$[el.id] = el; });
    }

    connectedCallback() {
      if (this.hasAttribute('state')) this._apply(this.getAttribute('state'), true);
      this._last = performance.now();
      this._raf = requestAnimationFrame(this._tick);
    }
    disconnectedCallback() { cancelAnimationFrame(this._raf); }

    attributeChangedCallback(name, _old, val) {
      if (name === 'state' && val && !this._reflecting) this._apply(val);
      if (name === 'outfit' && (val || 'cap') !== this._outfit) this._dress(val || 'cap');
      if (name === 'facing') this.faceTarget = val === 'left' ? -1 : 1;
      if (name === 'speed') this.speed = parseFloat(val) || 1;
    }

    get state() { return this.cur.name in ONESHOTS ? this.cur.name : this.loop; }
    set state(v) { this.setAttribute('state', v); }
    get facing() { return this.faceTarget < 0 ? 'left' : 'right'; }
    set facing(v) { this.setAttribute('facing', v); }

    get outfit() { return this._outfit; }
    set outfit(v) { this.setAttribute('outfit', v); }

    get groundSpeed() {                                    // 腳掌往後蹬的速度，換算成畫面上的 px
      const r = LOOPS[this.loop].rate; if (!r || this.cur.name === 'jump' || this.cur.name === 'wave' || this.cur.name === 'drink') return 0;
      return 36 * D2R * (L.thigh + L.shin) * r * (this.loop === 'sprint' ? 1.25 : 1) * this.speed * this.clientWidth / 190;
    }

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
        console.warn('[mini-tai] 未知的 state：', name);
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
      return o.pose(t, this.phase, clamp(t / o.dur), this.loop);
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
      const $ = this.$, t = this.clock, night = this._outfit === 'night';
      const hip = [0, L.hipY + p.y];

      // 腿
      for (const [s, T, K, toe] of [['n', p.nT, p.nK, p.nToe], ['f', p.fT, p.fK, p.fToe]]) {
        const knee = add(hip, T, L.thigh), shinA = T - K, ankle = add(knee, shinA, L.shin);
        const d = `M${pt(hip)}L${pt(knee)}L${pt(ankle)}`;
        $[s + 'LegO'].setAttribute('d', d); $[s + 'Leg'].setAttribute('d', d);
        $[s + 'Sock'].setAttribute('d', `M${pt(add(knee, shinA, L.shin * (night ? .5 : .72)))}L${pt(ankle)}`);
        $[s + 'Shoe'].setAttribute('transform', `translate(${pt(ankle)}) rotate(${f1(-shinA + toe)})`);
        // 寬鬆短褲：褲口比腿寬，跑起來後擺會飄
        const u = dir(T), n = [u[1], -u[0]], fw = p.wind * (1.2 + Math.sin(t * 14 + (s === 'n' ? 0 : 2)));
        const q = (a, b) => pt([hip[0] + u[0] * a + n[0] * b, hip[1] + u[1] * a + n[1] * b]);
        $[s + 'Short'].setAttribute('d', `M${q(-8, 12)}L${q(20, 12.4)}Q${q(23, 2)} ${q(22.5 + fw * .3, -12.5 - fw * 1.2)}L${q(-8, -12)}Z`);
        if (s === 'n') {
          $.seam.setAttribute('d', `M${q(2, -7)}L${q(18, -8.5 - fw)}`);
          $.holes.setAttribute('d', `M${q(17, 9)}L${q(17.8, -3)}M${q(13.6, 9)}L${q(14, 1)}`);
        }
      }

      // 軀幹
      $.torso.setAttribute('transform', `translate(${pt(hip)}) rotate(${f1(p.lean)})`);
      const fl = p.wind * (1.6 + 1.4 * Math.sin(t * 15));
      if (night) $.tee.setAttribute('d', `M -10.5,-44 C -11,-36 -16.5,-30 ${f1(-17 - fl * .5)},-14 L ${f1(-18 - fl)},${f1(5 + fl * .3)} Q 1,${f1(9 + fl * .3)} 18.5,4 C 19,-12 17.5,-30 13.5,-44 C 7,-46.5 -5,-46.5 -10.5,-44 Z`);
      else $.tee.setAttribute('d', `M -14,-43 C -17,-30 ${f1(-18 - fl * .5)},-10 ${f1(-18 - fl)},${f1(5 + fl * .3)} Q 1,${f1(9 + fl * .3)} 18.5,4 C 19,-12 18,-30 15,-43 C 8,-46.5 -6,-46.5 -14,-43 Z`);

      // 頭
      const neck = plus(hip, rot(0, -44, p.lean));
      $.head.setAttribute('transform', `translate(${pt(neck)}) rotate(${f1(p.lean * .5 + p.head)})`);
      if (night) {
        TUFTS.forEach((f, i) => $['tuft' + i].setAttribute('transform', `translate(${f.x},${f.y}) rotate(${f1(f.a + p.wind * (8 * Math.sin(t * 15 + i * 1.4) - 5))}) scale(${f1(.9 + .3 * p.wind)},1)`));
        const w = (t * .7) % 1;                                      // 跑起來才流汗
        $.sweat.setAttribute('transform', `translate(${f1(-w * 3)},${f1(w * 13)})`);
        $.sweat.setAttribute('opacity', f1(clamp((p.wind - .5) * 4) * (1 - p.gel) * Math.sin(w * Math.PI)));
      }

      // 眨眼
      if (t > this.nextBlink) this.nextBlink = t + 2.4 + Math.random() * 3;
      const bl = this.nextBlink - t < .13 ? .12 : 1;
      $.eyeN.setAttribute('ry', 5.6 * bl); $.eyeF.setAttribute('ry', 5.1 * bl);
      $.hlN.setAttribute('opacity', bl < 1 ? 0 : 1); $.hlF.setAttribute('opacity', bl < 1 ? 0 : 1);
      $.eyes.setAttribute('opacity', f1(1 - p.happy));
      $.happyEyes.setAttribute('opacity', f1(p.happy));
      const m = clamp(p.mouth);
      $.smile.setAttribute('opacity', f1(clamp(1 - m * 4)));
      $.mouthO.setAttribute('opacity', f1(clamp(m * 4 - .2)));
      $.mouthO.setAttribute('transform', `translate(0,-20.6) scale(1,${(.25 + .8 * m).toFixed(2)}) translate(0,20.6)`);

      // 手臂
      for (const [s, U, F] of [['f', p.fU, p.fF], ['n', p.nU, p.nF]]) {
        const sh = plus(hip, rot(s === 'n' ? -5 : 5, -36, p.lean));
        const el = add(sh, U, L.upper), wr = add(el, F, L.fore), hand = add(wr, F, 2.5);
        const d = `M${pt(sh)}L${pt(el)}L${pt(wr)}`;
        $[s + 'ArmO'].setAttribute('d', d); $[s + 'Arm'].setAttribute('d', d);
        $[s + 'Hand'].setAttribute('cx', f1(hand[0])); $[s + 'Hand'].setAttribute('cy', f1(hand[1]));
        // 袖子：肩膀圓、袖口微開
        const u = dir(U), q = (a, b) => pt([sh[0] + u[0] * a + u[1] * b, sh[1] + u[1] * a - u[0] * b]);
        $[s + 'Slv'].setAttribute('d', `M${q(16, 8.6)}L${q(0, 7.4)}A7.4,7.4 0 0 0 ${q(0, -7.4)}L${q(16.6, -8.6)}Z`);
        if (s === 'f') {
          $.phone.setAttribute('transform', `translate(${pt(hand)}) rotate(${f1(-F + 90)})`);
          $.watch.setAttribute('transform', `translate(${pt(add(el, F, L.fore - 6))}) rotate(${f1(-F)})`);
        } else {
          $.cuff.setAttribute('d', `M${q(13.4, 7)}L${q(13.8, -7)}`);
          $.cup.setAttribute('transform', `translate(${pt(hand)}) rotate(${f1(-62 * p.bot)}) translate(0,-5) scale(1.25)`);
          $.cup.setAttribute('opacity', f1(clamp(p.bot * 5)));
          $.gel.setAttribute('transform', `translate(${pt(hand)}) rotate(${f1(p.lean - (20 + p.lean) * p.gel)}) translate(0,-2) scale(1.18)`);
          $.gel.setAttribute('opacity', f1(night ? clamp(1 - p.v * 3 - p.bot * 6) : clamp(p.gel * 5)));
          $.vee.setAttribute('transform', `translate(${pt(hand)}) rotate(${f1(-F)}) scale(1,${Math.max(.01, p.v).toFixed(2)})`);
          $.vee.setAttribute('opacity', p.v > .05 ? 1 : 0);
          $.thumb.setAttribute('transform', `translate(${pt(hand)}) rotate(${f1(-F)})`);
          $.thumb.setAttribute('opacity', f1(p.v));
        }
      }

      // 整體翻面／擠壓、影子（號碼布文字保持正向）
      const fx = this.face < 0 ? -1 : 1;
      $.bibText.setAttribute('transform', `scale(${fx},1)`);
      $.teeText.setAttribute('transform', `translate(7.4,-26) scale(${fx},1)`);
      $.char.setAttribute('transform', `scale(${(this.face * p.sx).toFixed(3)},${p.sy.toFixed(3)})`);
      const air = clamp(-p.y / 70);
      $.shadow.setAttribute('rx', f1(34 * (1 - air * .45)));
      $.shadow.setAttribute('opacity', f1(1 - air * .5));
    }
  }

  customElements.define('mini-tai', MiniTai);
})();
