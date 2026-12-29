/*!
 * cast.js — 我們的台北驛傳 Q 版選手陣容
 * 頁面上放 <button class="cast" data-name="Lulu" data-state="idle" data-h="120"></button>，
 * 這支程式會在它捲進畫面時載入對應的小人偶（mini-*.js），離開畫面時拿掉，省電。
 * 點一下會做一個動作（比 YA、揮手、跳…）。還沒有人偶的選手顯示剪影。
 */
(() => {
  if (window.EkidenCast) return;
  const me = document.currentScript;
  const base = me && me.src ? me.src.replace(/[?#].*$/, '').replace(/[^/]*$/, '') : '';
  const ver = me && me.src && me.src.includes('?') ? me.src.slice(me.src.indexOf('?')).replace(/#.*$/, '') : '';

  // k：每 1px 人物高度要給元件多少寬度；dx、dy：把人物移到框的正中、腳踩框底（相對寬度）
  const CAST = {
    'Lulu':  { tag: 'mini-lulu',  file: 'mini-lulu.js',  k: 1.047, dx: -.012, dy: .022, acts: ['ya', 'wave', 'jump', 'drink'] },
    '岑':    { tag: 'mini-cen',   file: 'mini-cen.js',   k: .930,  dx: .015,  dy: .017, acts: ['peace', 'wave', 'jump', 'drink'] },
    'CT':    { tag: 'mini-ct',    file: 'mini-ct.js',    k: .930,  dx: .022,  dy: .017, acts: ['shades', 'wave', 'peace', 'jump', 'drink'] },
    '岢昕':  { tag: 'mini-kexin', file: 'mini-kexin.js', k: .930,  dx: .005,  dy: .017, acts: ['wave', 'peace', 'jump', 'drink'] },
    'Wan':   { tag: 'mini-wan',   file: 'mini-wan.js',   k: .930,  dx: -.008, dy: .017, acts: ['peace', 'wave', 'jump', 'drink'] },
    'Aaron': { tag: 'mini-aaron', file: 'mini-aaron.js', k: .844,  dx: .055,  dy: .013, acts: ['wave', 'jump', 'drink'] },
    'Lexie': { tag: 'mini-lexie', file: 'mini-lexie.js', k: .772,  dx: .010,  dy: .021, acts: ['thumbs', 'wave', 'drink'] },
    'Anna':  { tag: 'mini-anna',  file: 'mini-anna.js',  k: .935,  dx: -.065, dy: .022, acts: ['cheer', 'wave', 'jump', 'drink'] },
    '安安':  { tag: 'mini-anan',  file: 'mini-anan.js',  k: .855,  dx: -.012, dy: .042, acts: ['thumbs', 'wave', 'jump', 'finish'] },
    '阿泰':  { tag: 'mini-tai',   file: 'mini-tai.js',   k: .866,  dx: .003,  dy: .013, attrs: { outfit: 'night' }, acts: ['yeah', 'gel', 'wave', 'jump', 'drink'] }
  };
  const ALIAS = { 'CT（Christina）': 'CT', 'Christina': 'CT', 'Leixe': 'Lexie', 'wan': 'Wan', 'aaron': 'Aaron', 'lulu': 'Lulu', 'anna': 'Anna' };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const loaded = {};
  // 載入失敗（例如網站剛更新、檔案還沒上線）不會一直卡住：先顯示剪影，之後再試
  const load = c => loaded[c.file] ||= new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = base + c.file + ver; s.onload = ok;
    s.onerror = () => { s.remove(); delete loaded[c.file]; no(); }; document.head.appendChild(s);
  });

  const css = `
.cast{--h:120px;position:relative;display:inline-block;vertical-align:bottom;height:var(--h);width:calc(var(--h) * .92);padding:0;margin:0;border:0;background:none;cursor:pointer;color:inherit;font:inherit;-webkit-tap-highlight-color:transparent;overflow:visible}
.cast:focus-visible{outline:3px solid #0f8a6e;outline-offset:2px;border-radius:12px}
.cast>.cast-fig{position:absolute;left:50%;bottom:0;pointer-events:none}
.cast.none{cursor:default}
.cast.none svg{position:absolute;left:50%;bottom:0;transform:translateX(-50%);height:88%;width:auto;color:light-dark(#c9cdd3,#4a4f58)}
.cast.none span{position:absolute;left:50%;top:0;transform:translateX(-50%);white-space:nowrap;font-size:11px;font-weight:700;line-height:1;padding:3px 7px;border-radius:999px;background:light-dark(#ffffff,#1a1d22);border:1px solid light-dark(#d9dce1,#3a3f47);color:light-dark(#5d6470,#9aa2ae)}
.cast.none svg{height:76%!important}
@media print{.cast{display:none!important}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const SIL = '<svg viewBox="0 0 60 100" aria-hidden="true"><ellipse cx="30" cy="97" rx="18" ry="3" fill="currentColor" opacity=".5"/><circle cx="31" cy="18" r="14" fill="currentColor"/><path d="M19 38q11-6 22 0l3 30H16Z" fill="currentColor"/><path d="M22 66l-4 28h9l3-22 3 22h9l-4-28Z" fill="currentColor"/><path d="M19 40l-8 20M41 40l8 20" stroke="currentColor" stroke-width="7" stroke-linecap="round"/></svg>';

  const key = el => { const n = (el.dataset.name || '').trim(); return ALIAS[n] || n; };

  function show(el) {
    const c = CAST[key(el)];
    if (!c || el._fig) return;
    load(c).then(() => {
      if (el._fig || !el._seen) return;
      const h = parseFloat(getComputedStyle(el).height) || 120, w = h * c.k;
      const fig = document.createElement(c.tag);
      fig.className = 'cast-fig';
      if (c.attrs) for (const a in c.attrs) fig.setAttribute(a, c.attrs[a]);
      fig.setAttribute('state', calm.matches ? 'idle' : (el.dataset.state || 'idle'));
      fig.setAttribute('facing', el.dataset.facing || 'right');
      if (el.dataset.speed) fig.setAttribute('speed', el.dataset.speed);
      fig.style.width = w + 'px';
      fig.style.transform = `translate(${-50 + c.dx * 100}%, ${c.dy * 100}%)`;
      el.classList.remove('none'); el.innerHTML = ''; el._fig = fig; el.appendChild(fig);
    }).catch(() => {
      if (!el._fig) { el.classList.add('none'); el.innerHTML = SIL + '<span>載入中</span>'; }
      clearTimeout(el._retry); el._retry = setTimeout(() => { if (el._seen) show(el); }, 4000);
    });
  }
  function hide(el) { if (el._fig) { el._fig.remove(); el._fig = null; } }

  function act(el) {
    const c = CAST[key(el)]; if (!c || !el._fig || calm.matches) return;
    el._i = ((el._i ?? -1) + 1) % c.acts.length;
    el._fig.play && el._fig.play(c.acts[el._i]);
  }

  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    e.target._seen = e.isIntersecting; e.isIntersecting ? show(e.target) : hide(e.target);
  }), { rootMargin: '160px 0px' }) : null;

  function prep(el) {
    if (el._prep) return; el._prep = true;
    if (el.dataset.h) el.style.setProperty('--h', el.dataset.h + 'px');
    const c = CAST[key(el)], name = el.dataset.name || '';
    if (!c) {
      el.classList.add('none'); el.innerHTML = SIL + '<span>製作中</span>';
      el.setAttribute('aria-label', name + '的 Q 版人偶製作中'); el.disabled = true; return;
    }
    el.setAttribute('aria-label', name + '的 Q 版人偶，點一下做動作');
    el.addEventListener('click', () => act(el));
    if (io) io.observe(el); else { el._seen = true; show(el); }
  }
  // 由外部改變狀態（成績中心用）
  function set(el, o = {}) {
    if (o.name && o.name !== el.dataset.name) { hide(el); el._prep = false; el.classList.remove('none'); el.disabled = false; el.innerHTML = ''; el.dataset.name = o.name; if (io) io.unobserve(el); }
    if (o.state) { el.dataset.state = o.state; if (el._fig && !calm.matches) el._fig.setAttribute('state', o.state); }
    prep(el); if (!io && !el._fig) show(el);
    if (o.play && el._fig && !calm.matches) el._fig.play && el._fig.play(o.play);
  }
  function scan(root = document) { root.querySelectorAll('.cast').forEach(prep); }

  window.EkidenCast = { scan, set, has: n => !!CAST[ALIAS[n] || n] };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => scan()); else scan();
  new MutationObserver(() => scan()).observe(document.documentElement, { childList: true, subtree: true });
})();
