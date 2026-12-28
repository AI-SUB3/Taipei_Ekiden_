// <mini-lulu> Q版小跑者。單檔、不需要其他素材，用 SVG 即時畫，放大不會糊。
// 屬性：state="idle|run|sprint"  facing="left|right"  speed="1"  makeup="on|off"
// 方法：play('ya'|'wave'|'jump'|'drink')   唯讀：groundSpeed（畫面 px/秒，給背景捲動用）
{
const LINE='#40283a',SKIN='#ffe1d0',SKIN2='#f7c3ae',HAIR='#3d2a31',HAIR2='#6b4847',TEE='#d3cec8',TEE2='#b5aeaa',
  SHORT='#343643',SHORT2='#23242f',CAP='#97a1c2',CAP2='#7680a5',SOCK='#c9c8e4',SHOE='#fff1ec',CORAL='#ff8d78',BAND='#ffb400';
const GROUND=352,SVG='http://www.w3.org/2000/svg';
const lerp=(a,b,k)=>a+(b-a)*k,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=k=>(k=clamp(k),k*k*(3-2*k)),TAU=Math.PI*2;
const mix=(p,q,k)=>[lerp(p[0],q[0],k),lerp(p[1],q[1],k)],n=v=>v.toFixed(1),pt=p=>n(p[0])+' '+n(p[1]);
const deg=(p,q)=>Math.atan2(q[1]-p[1],q[0]-p[0])*180/Math.PI;
// 兩段骨頭：給起點、終點和長度，求中間關節。side 決定往哪邊彎
const joint=(a,b,l1,l2,side)=>{const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.max(.01,Math.hypot(dx,dy)),r=Math.min(d,l1+l2-.01);
  const x=(l1*l1-l2*l2+r*r)/(2*r),h=Math.sqrt(Math.max(0,l1*l1-x*x)),ux=dx/d,uy=dy/d;
  return[[a[0]+ux*x+uy*h*side,a[1]+uy*x-ux*h*side],[a[0]+ux*r,a[1]+uy*r]]};

const shoe=`<path d="M-15 -7C-17 3 -17 9 -14 12L24 12C31 12 32 5 27 1C21 -3 14 -5 9 -11L-11 -11Z" fill="${SHOE}" stroke="${LINE}" stroke-width="2.6" stroke-linejoin="round"/>
<path d="M9 -11C13 -5 21 -3 27 1C30 4 30 6 29 7C20 7 10 2 3 -6Z" fill="${CORAL}"/><path d="M-15 0C-10 0 -8 -5 -9 -10L-13 -9Z" fill="${CORAL}"/>
<path d="M-15 7L30 7C30 10 28 12 24 12L-14 12C-15 11 -15.500 9 -15 7Z" fill="#fff"/><path d="M-14 12.500L24 12.500" stroke="#5a5566" stroke-width="2.600" stroke-linecap="round"/>
<path d="M5 -6L11 -9M9 -3L15 -6" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`;
const leg=k=>`<g id="${k}leg"><path class="o" id="${k}lo" stroke-width="26"/><path class="o" id="${k}l" stroke="${k==='f'?SKIN2:SKIN}" stroke-width="21"/>
<path class="o" id="${k}so" stroke-width="22"/><path class="o" id="${k}s" stroke="${SOCK}" stroke-width="17"/><path id="${k}cuff" stroke="#aaa8cf" stroke-width="2" fill="none"/>
<g id="${k}shoe">${shoe}</g><path id="${k}short" fill="${k==='f'?SHORT2:SHORT}" stroke="${LINE}" stroke-width="2.600" stroke-linejoin="round"/></g>`;
const arm=k=>`<g id="${k}arm"><path class="o" id="${k}ao" stroke-width="19"/><path class="o" id="${k}a" stroke="${k==='f'?SKIN2:SKIN}" stroke-width="14"/>
<path class="o" id="${k}to" stroke-width="27"/><path class="o" id="${k}t" stroke="${k==='f'?TEE2:TEE}" stroke-width="22"/>
<g id="${k}hand"><g id="${k}fing" stroke-linecap="round" fill="none"></g><circle r="9.500" fill="${k==='f'?SKIN2:SKIN}" stroke="${LINE}" stroke-width="2.600"/>
${k==='n'?`<g id="thumb"><path d="M-3 3Q3 -1 6 3" fill="none" stroke="${LINE}" stroke-width="2" stroke-linecap="round"/></g>
<g id="cup"><path d="M-9 -20L11 -20L8 7L-6 7Z" fill="#fff" stroke="${LINE}" stroke-width="2.400" stroke-linejoin="round"/><path d="M-8.300 -13L10.300 -13L9.200 -4L-7.400 -4Z" fill="${CORAL}"/><path d="M-7 5Q1 -2 8 4" stroke="${LINE}" stroke-width="2.200" fill="${SKIN}"/></g>`:''}</g>
<g id="${k}wrist">${k==='n'?`<ellipse id="glow" rx="22" ry="22" fill="url(#gl)"/><rect x="-5" y="-10.500" width="10" height="21" rx="4.500" fill="${BAND}" stroke="${LINE}" stroke-width="2.200"/><rect x="-2" y="-6" width="4" height="12" rx="2" fill="#fff3b0"/>`
:`<rect x="-4" y="-9.500" width="8" height="19" rx="3" fill="#fff" stroke="${LINE}" stroke-width="2.200"/><rect x="-5" y="-5" width="10" height="10" rx="3" fill="#2b2d38" stroke="${LINE}" stroke-width="1.500"/>`}</g></g>`;
const eye=(id,x,w)=>`<g transform="translate(${x} 13)"><g id="${id}"><ellipse rx="${w}" ry="15" fill="#3a2024"/><ellipse cy="5" rx="${w-2.5}" ry="8.500" fill="#8a4f3c"/><ellipse cy="9" rx="${w-5}" ry="3.600" fill="#d38b62"/>
<circle cx="3" cy="-6" r="4.600" fill="#fff"/><circle cx="-4" cy="5" r="2.200" fill="#fff"/><path d="M${-w-2} -8Q0 -21 ${w+2} -9" fill="none" stroke="${LINE}" stroke-width="4" stroke-linecap="round"/></g>
<path id="${id}h" d="M${-w-1} 4Q0 -13 ${w+1} 4" fill="none" stroke="${LINE}" stroke-width="4.200" stroke-linecap="round"/></g>`;

const ART=`<svg viewBox="0 0 320 372" role="img" aria-label="Mini Lulu"><defs>
<radialGradient id="gl"><stop offset="0" stop-color="#ffc21a" stop-opacity=".85"/><stop offset="1" stop-color="#ffb000" stop-opacity="0"/></radialGradient>
<linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${HAIR}"/><stop offset="1" stop-color="#573a3d"/></linearGradient>
<linearGradient id="cg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#abb5d3"/><stop offset="1" stop-color="${CAP}"/></linearGradient>
<clipPath id="fc"><path d="M-46 -34L-46 14C-42 46 -12 66 18 67C46 67 70 48 74 18L74 -34Z"/></clipPath></defs>
<g id="flip"><ellipse id="shadow" cx="160" cy="${GROUND+4}" rx="58" ry="6.500" fill="#1b1230" opacity=".28"/>
<g id="all"><g id="up0"><g id="h0"><path id="tail" fill="url(#hg)" stroke="${LINE}" stroke-width="2.800" stroke-linejoin="round"/><path id="tail2" fill="none" stroke="${HAIR2}" stroke-width="3" stroke-linecap="round"/></g>${arm('f')}</g>
${leg('f')}<path id="hip" fill="${SHORT}" stroke="${LINE}" stroke-width="2.600"/>${leg('n')}<path id="hip2" fill="${SHORT}"/>
<g id="up1"><path d="M-27 -50C-32 -30 -31 -12 -31 4Q0 13 32 4C33 -14 32 -34 26 -50Q0 -60 -27 -50Z" fill="${TEE}" stroke="${LINE}" stroke-width="2.800" stroke-linejoin="round"/>
<path d="M-26 -46C-30 -28 -29.500 -10 -29.500 3Q-22 6 -15 6.500C-20 -10 -20 -30 -17 -50Z" fill="${TEE2}" opacity=".7"/>
<g transform="translate(11 -15) skewY(2)"><rect x="-20" y="-16" width="38" height="31" rx="2.500" fill="#fff" stroke="${LINE}" stroke-width="2"/><path d="M-19 -15H17V-7H-19Z" fill="#f6b51e"/><path d="M-19 10H17V14H-19Z" fill="#f6b51e"/>
<g id="bib" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900"><text x="-1" y="-8.400" font-size="7" fill="#7a2230" letter-spacing="1">LULU</text><text x="-1" y="7" font-size="14.500" fill="#d3203f" textLength="32" lengthAdjust="spacingAndGlyphs">1031</text></g>
<g fill="#ff5a4d"><circle cx="-17" cy="-13" r="1.600"/><circle cx="15" cy="-13" r="1.600"/><circle cx="-17" cy="12" r="1.600"/><circle cx="15" cy="12" r="1.600"/></g></g>
<g id="head"><path d="M-70 -26C-80 14 -66 48 -34 52C-20 40 -10 0 -10 -30Z" fill="url(#hg)" stroke="${LINE}" stroke-width="2.800"/>
<path d="M-46 -34L-46 14C-42 46 -12 66 18 67C46 67 70 48 74 18L74 -34Z" fill="${SKIN}" stroke="${LINE}" stroke-width="2.800" stroke-linejoin="round"/>
<g clip-path="url(#fc)"><path d="M-50 -40H80V-10Q30 -26 -50 -4Z" fill="${SKIN2}" opacity=".75"/><ellipse cx="-14" cy="36" rx="13" ry="8" fill="#ff9d94" opacity=".6"/><ellipse cx="64" cy="35" rx="11" ry="8" fill="#ff9d94" opacity=".6"/></g>
${eye('e1',5,10.5)}${eye('e2',53,9)}
<path id="brows" d="M-8 -12Q4 -18 15 -13M45 -13Q55 -18 63 -12" fill="none" stroke="${HAIR}" stroke-width="3" stroke-linecap="round"/>
<path d="M32 27Q35 29 37 26" fill="none" stroke="#d98873" stroke-width="2.600" stroke-linecap="round"/>
<g id="mouth" transform="translate(32 37)"><path id="mo" d="M-14 0Q0 4 14 -1Q12 16 0 16Q-12 16 -14 0Z" fill="#94303f" stroke="${LINE}" stroke-width="2.400" stroke-linejoin="round"/><path d="M-12 1.500Q0 5 12 .6L10.800 5.500Q0 9 -10.500 6Z" fill="#fff"/><path d="M-7 13Q0 8 7 12.500Q3 15 0 14.900Q-4 14.900 -7 13Z" fill="#ff8a86"/></g>
<path id="sip" d="M27 42Q32 39 37 42" fill="none" stroke="${LINE}" stroke-width="3" stroke-linecap="round"/>
<g id="mk"><path d="M-3 31L10 31L3 42Z" fill="#e0283c"/><circle cx="3" cy="47" r="1.900" fill="#e0283c"/><path d="M25 19Q34 15 43 19M29 14.500L30 21M34 13.500V20M39 14.500L38.300 21" fill="none" stroke="#3a2024" stroke-width="1.900" stroke-linecap="round"/><path d="M49 32L55 32L52 37ZM59 31L65 30L63 35Z" fill="#2c1c26"/><circle cx="57" cy="40" r="1.800" fill="#e0283c"/></g>
<path d="M-52 -30C-54 -4 -52 22 -43 42C-39 30 -35 18 -36 4C-28 -6 -22 -18 -18 -34Z" fill="${HAIR}"/>
<ellipse cx="-43" cy="19" rx="10" ry="13" fill="${SKIN}" stroke="${LINE}" stroke-width="2.600"/><path d="M-46 14Q-39 14 -41 23" fill="none" stroke="#dc937c" stroke-width="2.200" stroke-linecap="round"/>
<path d="M-41 18C-34 16 -33 25 -38 26L-37 38Q-40 41 -43 38L-44 24Q-45 19 -41 18Z" fill="#fff" stroke="${LINE}" stroke-width="2" stroke-linejoin="round"/>
<path d="M-38 -36C-40 -20 -38 -6 -31 6C-28 -4 -22 -10 -15 -15C-13 -9 -11 -6 -7 -3C-6 -10 -2 -15 3 -18C6 -11 10 -7 15 -5C15 -12 19 -17 24 -19C28 -12 33 -8 38 -7C37 -13 41 -18 45 -20C49 -14 54 -10 60 -8C60 -14 62 -18 65 -20C67 -12 70 -4 74 4C78 -10 78 -24 74 -38Z" fill="${HAIR}"/>
<path d="M-24 -26Q-26 -16 -26 -10M8 -28Q10 -20 12 -14M48 -28Q52 -20 55 -15" fill="none" stroke="${HAIR2}" stroke-width="2.600" stroke-linecap="round"/>
<path d="M-74 -18C-82 -66 -46 -94 6 -93C52 -92 80 -66 78 -32C40 -46 -16 -44 -74 -18Z" fill="url(#cg)" stroke="${LINE}" stroke-width="2.800" stroke-linejoin="round"/>
<path d="M-74 -20C-79 -50 -66 -74 -42 -85C-56 -66 -58 -44 -52 -27Z" fill="${CAP2}" opacity=".55"/><path d="M10 -92C24 -78 32 -62 34 -42M-14 -91C-24 -74 -26 -54 -22 -36" fill="none" stroke="${CAP2}" stroke-width="2" opacity=".8"/>
<ellipse cx="8" cy="-93" rx="7" ry="3.500" fill="${CAP2}" stroke="${LINE}" stroke-width="2.200"/>
<path d="M2 -44C30 -62 72 -58 96 -36C106 -27 104 -20 94 -21C64 -30 34 -32 6 -27C-4 -26 -6 -38 2 -44Z" fill="${CAP}" stroke="${LINE}" stroke-width="2.800" stroke-linejoin="round"/>
<path d="M6 -28C34 -33 64 -31 94 -22C99 -21 102 -23 101 -27C70 -38 32 -40 1 -33C1 -30 3 -28 6 -28Z" fill="${CAP2}"/><path d="M12 -45C36 -56 66 -52 86 -38" fill="none" stroke="#c4cce3" stroke-width="2.400" stroke-linecap="round" stroke-dasharray="5 4"/>
<g id="sweat" fill="#a9e2ff" stroke="${LINE}" stroke-width="1.800"><path d="M-58 -2C-66 6 -66 14 -59 14C-53 14 -53 6 -58 -2Z"/><path d="M-84 -14C-90 -8 -90 -2 -85 -2C-80 -2 -80 -8 -84 -14Z"/></g></g>${arm('n')}</g></g>
<g id="spark" fill="#ffd23e" stroke="${LINE}" stroke-width="1.800" stroke-linejoin="round"><path d="M0 -10L2.500 -2.500L10 0L2.500 2.500L0 10L-2.500 2.500L-10 0L-2.500 -2.500Z"/><path transform="translate(20 -20) scale(.6)" d="M0 -10L2.500 -2.500L10 0L2.500 2.500L0 10L-2.500 2.500L-10 0L-2.500 -2.500Z"/></g></g></svg>`;

const DUR={ya:2.4,wave:2,jump:.95,drink:2.4};
class MiniLulu extends HTMLElement{
  static observedAttributes=['state','facing','speed','makeup'];
  #e={};#ph=.1;#t=0;#run=0;#spr=0;#act=null;#raf=0;#last=0;#gs=0;#blink=2;#lift=0;
  constructor(){super();const r=this.attachShadow({mode:'open'});
    r.innerHTML=`<style>:host{display:inline-block;width:220px}svg{display:block;width:100%;height:auto;overflow:visible}.o{fill:none;stroke-linecap:round;stroke-linejoin:round}path.o:not([stroke]){stroke:${LINE}}</style>`+ART;
    r.querySelectorAll('[id]').forEach(x=>this.#e[x.id]=x)}
  get state(){return this.getAttribute('state')||'idle'} set state(v){this.setAttribute('state',v)}
  get facing(){return this.getAttribute('facing')||'right'} set facing(v){this.setAttribute('facing',v)}
  get makeup(){return this.getAttribute('makeup')||'on'} set makeup(v){this.setAttribute('makeup',v)}
  get speed(){const s=parseFloat(this.getAttribute('speed'));return s>=0?s:1} set speed(v){this.setAttribute('speed',v)}
  get groundSpeed(){return this.#gs*(this.clientWidth||220)/320}
  play(name){if(DUR[name])this.#act={name,t:0}}
  connectedCallback(){this.#run=this.state==='idle'?0:1;this.#spr=this.state==='sprint'?1:0;this.#last=performance.now();
    const go=now=>{const dt=Math.min(.05,(now-this.#last)/1000);this.#last=now;this.step(dt);this.#raf=requestAnimationFrame(go)};this.step(0);this.#raf=requestAnimationFrame(go)}
  disconnectedCallback(){cancelAnimationFrame(this.#raf)}
  step(dt){
    const E=this.#e,set=(k,a,v)=>E[k].setAttribute(a,v),show=(k,v)=>E[k].style.display=v?'':'none';
    dt*=this.speed;this.#t+=dt;const t=this.#t,go=1-Math.exp(-dt*9);
    this.#run+=((this.state==='idle'?0:1)-this.#run)*go;this.#spr+=((this.state==='sprint'?1:0)-this.#spr)*go;
    const R=this.#run,S=this.#spr,hz=lerp(1.4,2.05,S),A=lerp(24,34,S)*R,D=lerp(.42,.36,S);
    this.#ph=(this.#ph+dt*hz)%1;const ph=this.#ph;this.#gs=2*A*hz/D;
    // 單次動作
    let act='',k=0,env=0;if(this.#act){this.#act.t+=dt;k=this.#act.t/DUR[this.#act.name];if(k>=1)this.#act=null;else{act=this.#act.name;env=smooth(k/.14)*smooth((1-k)/.14)}}
    let lift=0,sq=0;if(act==='jump'){const a=clamp((k-.2)/.56);lift=4*a*(1-a)*52;sq=k<.2?Math.sin(k/.2*Math.PI/2):k<.26?1-(k-.2)/.06:k>.76?Math.sin((k-.76)/.24*Math.PI):0}
    const air=clamp(lift/26),yay=act==='ya'?env:0,joy=act==='jump'?air:yay;
    // 骨盆
    const bob=Math.cos((ph*2-D)*TAU)*lerp(4,5.500,S)*R,breath=Math.sin(t*2.300)*(1-R);
    const hip=[160,lerp(272,271,R)+bob+sq*11-lift+breath*.4];
    const legs={n:ph,f:(ph+.5)%1};
    for(const s of['n','f']){const u=legs[s];let x,y,a;
      if(u<D){const q=u/D;x=A*(1-2*q);y=0;a=lerp(-10,0,smooth(q*4))+38*Math.pow(q,3)}
      else{const q=(u-D)/(1-D);x=lerp(-A,A,smooth(q))-Math.sin(q*Math.PI)*8;y=Math.sin(Math.PI*Math.pow(q,.72))*lerp(24,36,S);a=lerp(38,-10,smooth(q))+Math.sin(Math.PI*Math.pow(q,.6))*42}
      x=lerp(s==='n'?-11:12,x+2,R);y*=R;a*=R;
      // 跳起來時小腿往後收
      const ax=lerp(x,s==='n'?-22:4,air),ay=lerp(y,s==='n'?16:4,air);a=lerp(a,s==='n'?52:28,air);
      const rise=Math.sin(Math.max(0,a)*Math.PI/180)*9,h=[hip[0]+(s==='n'?-9:9),hip[1]],g=[160+ax,GROUND-12-ay-rise-lift];
      const[kn,an]=joint(h,g,37,36,1),cut=mix(kn,an,.6),dir=deg(h,kn)*Math.PI/180;
      set(s+'lo','d',`M${pt(h)}L${pt(kn)}L${pt(an)}`);set(s+'l','d',`M${pt(h)}L${pt(kn)}L${pt(an)}`);
      set(s+'so','d',`M${pt(cut)}L${pt(an)}`);set(s+'s','d',`M${pt(cut)}L${pt(an)}`);
      const w=deg(kn,an)*Math.PI/180,cx=[-Math.sin(w)*7,Math.cos(w)*7],c2=mix(kn,an,.68);set(s+'cuff','d',`M${n(c2[0]+cx[0])} ${n(c2[1]+cx[1])}L${n(c2[0]-cx[0])} ${n(c2[1]-cx[1])}`);
      set(s+'shoe','transform',`translate(${pt(an)}) rotate(${n(a)})`);
      const m=[h[0]+Math.cos(dir)*24,h[1]+Math.sin(dir)*24],px=-Math.sin(dir),py=Math.cos(dir);
      set(s+'short','d',`M${n(h[0]+px*16)} ${n(h[1]+py*16)}L${n(m[0]+px*18)} ${n(m[1]+py*18)}L${n(m[0]-px*18)} ${n(m[1]-py*18)}L${n(h[0]-px*16)} ${n(h[1]-py*16)}Z`)}
    const hp=(w,b)=>`M${160-w} ${n(hip[1]-12)}C${158-w} ${n(hip[1]+b)} ${162+w} ${n(hip[1]+b)} ${160+w} ${n(hip[1]-12)}Z`;set('hip','d',hp(29,22));set('hip2','d',hp(27,14));
    // 上半身
    const lean=lerp(0,lerp(6,14,S),R)*(1-yay*.6)+sq*9-air*5,tr=`translate(${pt(hip)}) rotate(${n(lean)}) scale(${(1+breath*.006).toFixed(3)} ${(1-breath*.008-sq*.05).toFixed(3)})`;
    set('up0','transform',tr);set('up1','transform',tr);
    const nod=Math.sin((ph*2-D+.12)*TAU)*1.800*R+breath*.8,hr=-lean*.75+nod+(act==='drink'?-9*env:0)-yay*7+(act==='wave'?-5*env:0);
    const hy=-119+Math.cos((ph*2-D-.13)*TAU)*1.800*R+breath,ht=`translate(5 ${n(hy)}) rotate(${n(hr)} 0 60)`;set('head','transform',ht);set('h0','transform',ht);
    // 馬尾：一節一節往後甩
    {const L=6,seg=lerp(17,18,S);let p=[-66,-24],a=lerp(118,172+S*10,R)-joy*(act==='jump'?-34:0);const c=[p],as=[];
      for(let i=0;i<L;i++){const wave=Math.sin((ph*2-i*.13)*TAU)*lerp(13,10,S)*R*(.4+i*.2)+Math.sin(t*1.700-i*.6)*3*(1-R);const aa=(a+wave-i*lerp(4,7,R)*(1-S*.4))*Math.PI/180;as.push(aa);p=[p[0]+Math.cos(aa)*seg,p[1]+Math.sin(aa)*seg];c.push(p)}
      as.push(as[L-1]);const W=[9,17,20,18,14,8,0],up=[],dn=[];c.forEach((q,i)=>{const x=-Math.sin(as[i])*W[i],y=Math.cos(as[i])*W[i];up.push([q[0]+x,q[1]+y]);dn.unshift([q[0]-x,q[1]-y])});
      const curve=q=>q.slice(1).map((v,i)=>{const p0=q[i-1]||q[i],p3=q[i+2]||v;return`C${n(q[i][0]+(v[0]-p0[0])/6)} ${n(q[i][1]+(v[1]-p0[1])/6)} ${n(v[0]-(p3[0]-q[i][0])/6)} ${n(v[1]-(p3[1]-q[i][1])/6)} ${pt(v)}`}).join('');
      set('tail','d',`M${pt(up[0])}${curve(up)}${curve(dn)}Z`);const m1=c.slice(1,6).map((q,i)=>mix(q,up[i+1],.4)),m2=c.slice(1,5).map((q,i)=>mix(q,dn[L-i-1],.45));set('tail2','d',`M${pt(m1[0])}${curve(m1)}M${pt(m2[0])}${curve(m2)}`)}
    // 手臂
    for(const s of['n','f']){const sh=s==='n'?[-20,-42]:[21,-43],sw=Math.cos(((s==='n'?ph+.5:ph)-.04)*TAU),L=27;
      const up=lerp(s==='n'?-9:12,-14+sw*lerp(38,50,S),R)*Math.PI/180,fl=lerp(18,98+sw*12,R)*Math.PI/180;
      let el=[sh[0]+Math.sin(up)*L,sh[1]+Math.cos(up)*L],ha=[el[0]+Math.sin(up+fl)*L,el[1]+Math.cos(up+fl)*L],to=null,turn=0,f=0;
      if(s==='n'){if(act==='ya'){to=[-74,-84];f=1}if(act==='wave'){to=[-78+Math.sin(t*13)*8,-88];turn=Math.sin(t*13)*16;f=2}if(act==='drink')to=[30,-66]}
      if(act==='jump'){to=s==='n'?[-76,-86]:[78,-74];f=2}
      const m=act==='jump'?Math.max(air,0):env;
      if(to){const l=act==='drink'?31:36,[e2,h2]=joint(sh,to,l,l,act==='drink'?1:s==='n'?-1:1);el=mix(el,e2,m);ha=mix(ha,h2,m)}
      const d=`M${pt(sh)}L${pt(el)}L${pt(ha)}`;set(s+'ao','d',d);set(s+'a','d',d);const cuff=mix(sh,el,.55),td=`M${pt(sh)}L${pt(cuff)}`;set(s+'to','d',td);set(s+'t','d',td);
      const an=deg(el,ha);set(s+'wrist','transform',`translate(${pt(mix(el,ha,.62))}) rotate(${n(an)})`);
      const open=to&&m>.35?f:0,up2=open?(s==='n'?-14:16)+turn:0;
      set(s+'hand','transform',`translate(${pt(ha)}) rotate(${n(open||act==='drink'&&s==='n'?up2-lean+(act==='drink'?lean+24*env:0):an+90)})`);
      if(this['_f'+s]!==open){this['_f'+s]=open;const F=open===1?[[-3,-6,-9,-25],[3,-6,8,-25]]:open===2?[[-6,-4,-13,-15],[-2,-7,-5,-20],[3,-7,4,-20],[6,-4,12,-15]]:[];
        E[s+'fing'].innerHTML=[[LINE,11],[s==='f'?SKIN2:SKIN,6.200]].map(([c,w])=>`<path stroke="${c}" stroke-width="${w}" d="${F.map(q=>`M${q[0]} ${q[1]}L${q[2]} ${q[3]}`).join('')}"/>`).join('')}}
    show('cup',act==='drink'&&env>.2);show('thumb',!(act==='drink'&&env>.2));set('glow','opacity',(.6+.4*Math.sin(t*5)).toFixed(2));
    // 表情
    this.#blink-=dt;if(this.#blink<-.14)this.#blink=1.800+Math.random()*2.800;const shut=this.#blink<0?.12:1,happy=joy>.5||act==='drink'&&env>.6;
    for(const q of['e1','e2']){set(q,'transform',`scale(1 ${shut})`);show(q,!happy);show(q+'h',happy)}
    const sip=act==='drink'&&env>.3;show('mouth',!sip);show('sip',sip);
    set('mouth','transform',`translate(32 37) scale(${n(1+joy*.15)} ${(lerp(.72,.95,R)+S*.15+joy*.15).toFixed(2)})`);set('brows','transform',`translate(0 ${n(-joy*3+S*2)})`);
    show('sweat',S>.5);E.sweat.style.opacity=(.55+.45*Math.sin(ph*TAU*2)).toFixed(2);show('mk',this.makeup!=='off');
    show('spark',yay>.4);if(yay>.4)set('spark','transform',`translate(52 ${n(hip[1]-128)}) scale(${(.8+.3*Math.sin(t*9)).toFixed(2)}) rotate(${n(Math.sin(t*4)*14)})`);
    const h=GROUND-12-hip[1];set('shadow','rx',n(clamp(62-lift*.5-bob,28,66)));set('shadow','opacity',(.3-lift*.003).toFixed(2));
    const left=this.facing==='left';set('flip','transform',left?'translate(320 0) scale(-1 1)':'');set('bib','transform',left?'translate(-2 0) scale(-1 1)':'');
  }
}
customElements.get('mini-lulu')||customElements.define('mini-lulu',MiniLulu);
}
