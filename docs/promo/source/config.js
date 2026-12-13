// 全息卡牌屋 × 名画对决 — 宣传片配置
// 120 BPM：1 拍 = 0.5s。end 之前场景拍数合计 70。
(() => {
/* ---------------- 卡牌数据（取自游戏卡池） ---------------- */
const D = {
  'knight-armor': ['白银板甲骑士', 'R', '骑士', '#0c1220', '#1e293b', 2],
  'snow-cranes': ['雪松双鹤', 'SR', '浮世绘', '#071d18', '#0d3b32', 3],
  'great-wave': ['神奈川巨浪', 'SSR', '浮世绘', '#071629', '#123456', 5],
  'st-george': ['圣乔治屠龙', 'UR', '神话', '#241706', '#4a2e08', 6],
  hydra: ['九头蛇与神明', 'PR', '神话', '#180b29', '#3b1557', 7],
  tiger: ['荒原猛虎', 'SR', '野兽', '#210c07', '#4f1d0f', 3],
  'nocturne-gold': ['蓝金港湾夜曲', 'SR', '幻境', '#06101f', '#102a47', 3],
  'water-lilies': ['莫奈星光睡莲', 'UR', '幻境', '#081a24', '#164e63', 6],
  'iron-dragon': ['冥铁机关神龙', 'UR', '野兽', '#10131a', '#293245', 8],
  'pharaoh-mask': ['法老黄金圣面', 'UR', '珍宝', '#241704', '#593909', 5],
  'day-of-god': ['诸神之日·圣岛', 'PR', '幻境', '#1d0c24', '#5c1f49', 8],
  'fuji-storm': ['赤雷富士·山下白雨', 'PR', '浮世绘', '#240905', '#6b1c0e', 8],
  'lion-hunt': ['荒漠狮王狩猎', 'SSR', '野兽', '#241106', '#5c2a0c', 5],
  'samurai-blade': ['绯铠江户武士', 'SR', '骑士', '#1f0a0e', '#4d141d', 3],
  'winged-figure': ['白翼圣灵降临', 'SSR', '神话', '#0f172a', '#1e3a5f', 4],
  'snow-lancer': ['雪原长枪轻骑', 'SR', '骑士', '#0f172a', '#26344d', 4],
  'gods-giants': ['众神与巨人之战', 'PR', '神话', '#1e0d24', '#4f1d45', 9],
  'apollo-chariot': ['太阳神阿波罗战车', 'PR', '神话', '#261404', '#6b3b09', 7],
  'kandinsky-cannons': ['炮火狂想曲', 'UR', '幻境', '#1f0b1c', '#4a1b3d', 7],
  'gold-tourney': ['鎏金御前骑士甲', 'SSR', '骑士', '#17151c', '#3d3321', 5],
  'munch-scream': ['呐喊·血色黄昏', 'UR', '幻境', '#240c08', '#5e1f12', 6],
  'archangel-michael': ['大天使米迦勒裁决', 'UR', '神话', '#1e1024', '#4d1b3b', 6],
  'utamaro-goldfish': ['游锦金鱼·浮世珍玩', 'SSR', '浮世绘', '#1f0b10', '#541822', 4],
};
const RC = { R: '#60a5fa', SR: '#34d399', SSR: '#c084fc', UR: '#fbbf24', PR: '#f472b6' };
const TG = { 神话: '☀', 浮世绘: '≋', 幻境: '✧', 野兽: '♞', 骑士: '⛨', 珍宝: '◈' };
const IMGF = { 'apollo-chariot': 'apollo-chariot.jpg' };
const img = (id) => `img/${IMGF[id] || id + '.jpg'}`;

/** 卡面：w=宽度，foil=全息工艺 class */
function face(id, w, foil = '') {
  const [name, rar, theme, b0, b1, cost] = D[id];
  return `<div class="pc" style="--w:${w}px;--r:${RC[rar]};--b0:${b0};--b1:${b1}">
    <img src="${img(id)}" alt="">
    <div class="co">${cost}</div><div class="ra">${rar}</div>
    <div class="pl"><div class="nm">${name}</div><div class="th">${TG[theme]} ${theme}</div></div>
    <div class="bars"><i></i><i></i><i></i></div>
    ${foil ? `<div class="holo f-${foil}"></div>` : ''}<div class="glare"></div></div>`;
}
const back = (w) => `<div class="pb" style="--w:${w}px"><b>◈</b></div>`;
const flip = (id, w, foil, cls = '') => `<div class="fl ${cls}" style="--w:${w}px">${face(id, w, foil)}${back(w)}</div>`;

/** 拱形随从 */
function minion(id, atk, hp, cls = '', extra = '') {
  const rar = D[id][1];
  return `<div class="mw ${cls}" style="--r:${RC[rar]}"><div class="mn"><img src="${img(id)}" alt=""></div>${extra}<b class="ma">${atk}</b><b class="mh">${hp}</b></div>`;
}

/* 绝对定位工具：元素 left/top=0，以中心点放置 */
const at = (el, x, y, more = '') => { if (el) el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) ${more}`; };
const sweep = (el, k) => { if (el) { el.style.opacity = k > 0 && k < 1 ? Math.sin(Math.PI * k) : 0; el.style.backgroundPosition = `${130 - k * 160}% 0`; } };
const holoPos = (el, s, sp = 40) => { if (el) el.style.backgroundPosition = `${50 + Math.sin(s * 2.2) * sp}% ${50 + Math.cos(s * 1.7) * sp}%`; };

const CSS = `
:root{--gold:#e9c46a}
.card.dark{background:#1d1629!important;border-color:#3a2f4d!important}
.t-tiles .card.dark .ds{color:#a99c86}
.st .lab{color:#cbbfa8!important}
.pc{position:absolute;left:0;top:0;width:var(--w);height:calc(var(--w)/.7);font-size:calc(var(--w)/14);border-radius:.8em;overflow:hidden;
 background:linear-gradient(160deg,var(--b1),var(--b0) 70%);border:.16em solid var(--r);box-shadow:0 .9em 2.2em rgba(0,0,0,.6);color:#fff}
.pc img{position:absolute;left:.45em;top:.45em;width:calc(100% - .9em);height:56%;object-fit:cover;object-position:center 28%;border-radius:.5em .5em .3em .3em}
.pc .co{position:absolute;top:.2em;left:.2em;width:1.2em;height:1.2em;font:900 1.45em/1.2em var(--serif);text-align:center;border-radius:50%;
 background:radial-gradient(circle at 35% 30%,#a6d8ff,#4ea8ff 45%,#1d4f9a);border:.07em solid #d8ecff;z-index:3}
.pc .ra{position:absolute;top:.75em;right:.75em;font:900 .62em var(--latin);padding:.1em .45em;border-radius:.35em;background:rgba(0,0,0,.6);color:var(--r);z-index:3}
.pc .pl{position:absolute;left:.3em;right:.3em;top:53%;padding:.32em .4em;text-align:center;background:linear-gradient(180deg,#1b1424,#0d0a12);border:.08em solid rgba(255,236,200,.35);border-radius:.35em;z-index:3}
.pc .nm{font:900 .98em/1.2 var(--serif);white-space:nowrap;overflow:hidden}
.pc .th{font-size:.56em;color:#e9c46a;margin-top:.15em;letter-spacing:.1em}
.pc .bars{position:absolute;left:1.2em;right:1.2em;top:72%;display:flex;flex-direction:column;gap:.45em;z-index:2}
.pc .bars i{display:block;height:.32em;border-radius:.2em;background:rgba(255,255,255,.14)}
.pc .bars i:nth-child(2){width:80%;margin:0 auto}.pc .bars i:nth-child(3){width:55%;margin:0 auto}
.holo{position:absolute;inset:0;z-index:4;mix-blend-mode:color-dodge;opacity:.62;background-size:260% 260%;pointer-events:none}
.f-reverse{background-image:repeating-linear-gradient(115deg,#555 0 6px,#ddd 9px,#555 14px);opacity:.3}
.f-regular{background-image:repeating-linear-gradient(110deg,#f80e35 0,#eedf10 4%,#21e985 8%,#0dbde9 12%,#c929f1 16%,#f80e35 20%);opacity:.5;mix-blend-mode:overlay}
.f-cosmos{background-image:radial-gradient(circle at 20% 30%,#c084fc 0,transparent 30%),radial-gradient(circle at 75% 60%,#38bdf8 0,transparent 35%),radial-gradient(circle at 40% 85%,#f472b6 0,transparent 30%),radial-gradient(#fff 1px,transparent 1.6px);background-size:260% 260%,260% 260%,260% 260%,18px 18px}
.f-prism{background-image:conic-gradient(from 45deg,#60a5fa,#f0abfc,#fde68a,#86efac,#60a5fa),repeating-linear-gradient(45deg,transparent 0 18px,rgba(255,255,255,.5) 19px 20px),repeating-linear-gradient(-45deg,transparent 0 18px,rgba(255,255,255,.5) 19px 20px);background-size:200% 200%,auto,auto}
.f-gold{background-image:linear-gradient(120deg,#5c3b06,#fbbf24 30%,#fff3c4 45%,#d69e2e 60%,#5c3b06);opacity:.6;mix-blend-mode:overlay}
.f-rainbow{background-image:linear-gradient(115deg,#ff4d8d,#ffd23f,#4dffb0,#4dc3ff,#b44dff,#ff4d8d);opacity:.6;mix-blend-mode:overlay}
.glare{position:absolute;inset:-10%;z-index:5;pointer-events:none;opacity:0;background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.75) 50%,transparent 65%);background-size:300% 100%;mix-blend-mode:overlay}
.pb{position:absolute;left:0;top:0;width:var(--w);height:calc(var(--w)/.7);font-size:calc(var(--w)/14);border-radius:.8em;border:.16em solid #b4646d;
 background:radial-gradient(circle at 50% 50%,rgba(233,196,106,.35) 0 2.2em,transparent 2.3em),repeating-linear-gradient(45deg,rgba(233,196,106,.12) 0 .25em,transparent .25em .9em),linear-gradient(160deg,#5c1820,#23090f);
 display:flex;align-items:center;justify-content:center;color:#e9c46a;box-shadow:0 .9em 2.2em rgba(0,0,0,.6)}
.pb b{font-size:3.2em}
.fl{position:absolute;left:0;top:0;width:var(--w);height:calc(var(--w)/.7);transform-style:preserve-3d}
.fl>.pc,.fl>.pb{backface-visibility:hidden;-webkit-backface-visibility:hidden}
.fl>.pb{transform:rotateY(180deg)}
.dk{background:radial-gradient(ellipse 70% 60% at 50% 50%,#2a1f3a,#0b0811 80%)}
.lbl{position:absolute;left:0;top:0;font:800 34px var(--sans);padding:10px 24px;border-radius:30px;white-space:nowrap;color:#120e1d}
/* 卡包 */
.pack{position:absolute;left:0;top:0;width:440px;height:640px}
.pack .half{position:absolute;left:0;width:440px;overflow:hidden;border-radius:18px;background:linear-gradient(150deg,#f7dc8f,#b8862f 40%,#5c3b06 75%,#f3cf7a);box-shadow:0 30px 60px rgba(0,0,0,.6)}
.pack .top{top:0;height:110px;border-radius:18px 18px 4px 4px}
.pack .bot{top:104px;height:536px;border-radius:4px 4px 18px 18px}
.pack .bot::before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(115deg,rgba(255,255,255,0) 0 30px,rgba(255,255,255,.25) 34px,rgba(255,255,255,0) 40px)}
.pack h3{position:absolute;left:0;right:0;top:170px;text-align:center;font:900 64px var(--serif);color:#2a1a05;letter-spacing:6px}
.pack p{position:absolute;left:0;right:0;top:262px;text-align:center;font:700 22px var(--latin);color:#3a2408;letter-spacing:6px}
.pack .gem{position:absolute;left:170px;top:340px;width:100px;height:100px;transform:rotate(45deg);border:6px solid #2a1a05;border-radius:10px}
/* PSA */
.slab{position:absolute;left:0;top:0;width:520px;height:860px;border-radius:26px;background:linear-gradient(160deg,rgba(255,255,255,.28),rgba(255,255,255,.06));border:4px solid rgba(255,255,255,.55);box-shadow:0 40px 80px rgba(0,0,0,.55),inset 0 0 40px rgba(255,255,255,.15)}
.slab .lab{position:absolute;left:26px;right:26px;top:24px;height:140px;border-radius:10px;background:#fff;border:5px solid #c8102e;color:#111;padding:16px 22px}
.slab .lab .a{font:900 34px var(--latin);color:#c8102e;letter-spacing:2px}
.slab .lab .b{font:600 22px var(--sans);margin-top:8px}
.slab .lab .c{position:absolute;right:20px;top:14px;text-align:right;font:900 76px/1 var(--latin)}
.slab .lab .c small{display:block;font-size:18px;letter-spacing:2px}
.stamp{position:absolute;left:0;top:0;font:900 120px var(--latin);color:#e5484d;border:12px solid #e5484d;border-radius:20px;padding:4px 36px;letter-spacing:6px;white-space:nowrap;background:rgba(10,8,16,.35)}
.stamp small{display:block;font-size:34px;letter-spacing:10px;text-align:center;margin-top:-6px}
/* 对战 */
.mw{position:absolute;left:0;top:0;width:150px;height:188px}
.mn{position:absolute;inset:0;border-radius:50% 50% 14% 14%/36% 36% 10% 10%;overflow:hidden;border:5px solid var(--r);background:#111;box-shadow:0 14px 30px rgba(0,0,0,.6)}
.mn img{width:100%;height:100%;object-fit:cover}
.mw .ma,.mw .mh{position:absolute;bottom:-12px;width:52px;height:52px;display:flex;align-items:center;justify-content:center;font:900 32px var(--serif);color:#fff;text-shadow:0 2px 3px #000;z-index:3}
.mw .ma{left:-10px;border-radius:28%;background:radial-gradient(circle at 35% 30%,#ffe08a,#f0a830 50%,#8a4b05);border:3px solid #ffe9b0}
.mw .mh{right:-10px;border-radius:50% 50% 50% 50%/40% 40% 60% 60%;background:radial-gradient(circle at 35% 30%,#ff9a9a,#e5484d 50%,#7a1418);border:3px solid #ffc4c4}
.mw .ma.up{color:#86efac}
.mw.taunt .mn{border-color:#d6dbe4;box-shadow:0 0 0 5px #4b5563,0 0 0 8px #9ca3af}
.shd{position:absolute;inset:-14px;border-radius:50%;background:radial-gradient(ellipse at 50% 40%,transparent 55%,rgba(255,220,120,.45) 72%,rgba(255,240,190,.85) 76%,transparent 80%);z-index:2}
.hero{position:absolute;left:0;top:0;width:170px;height:170px;border-radius:50%;padding:6px;background:conic-gradient(from 200deg,#f7dc8f,#9b6a1f,#f7dc8f,#9b6a1f,#f7dc8f);box-shadow:0 10px 30px rgba(0,0,0,.6)}
.hero.en{background:conic-gradient(from 200deg,#e48a92,#5c1820,#e48a92,#5c1820,#e48a92)}
.hero img{width:100%;height:100%;border-radius:50%;object-fit:cover}
.hero b{position:absolute;right:-8px;bottom:-6px;min-width:62px;height:62px;display:flex;align-items:center;justify-content:center;font:900 34px var(--serif);color:#fff;text-shadow:0 2px 3px #000;border-radius:50% 50% 50% 50%/40% 40% 60% 60%;background:radial-gradient(circle at 35% 30%,#ff9a9a,#e5484d 50%,#7a1418);border:3px solid #ffc4c4}
.dmg{position:absolute;left:0;top:0;font:900 110px var(--serif);color:#ff5a5f;text-shadow:0 4px 0 #000,0 0 20px rgba(0,0,0,.8);white-space:nowrap}
.dmg.sm{font-size:44px;color:#fde68a}
.felt{position:absolute;left:120px;right:120px;top:280px;bottom:250px;border-radius:50px;border:2px solid rgba(233,196,106,.16);box-shadow:inset 0 0 120px rgba(0,0,0,.5)}
.divd{position:absolute;left:240px;right:240px;top:540px;height:2px;background:linear-gradient(90deg,transparent,rgba(233,196,106,.45),transparent)}
.mana{position:absolute;right:150px;top:878px;font:900 40px var(--serif);color:#a6d8ff}
.arrow{position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none}
.arrow path{fill:none;stroke:#fbbf24;stroke-width:12;stroke-linecap:round;stroke-dasharray:4 22;filter:drop-shadow(0 0 10px rgba(251,191,36,.9))}
/* 标题二 */
.t2pre{position:absolute;left:0;right:0;top:470px;text-align:center;font:400 72px var(--serif);color:#cbbfa8;letter-spacing:10px}
.t2{position:absolute;left:960px;top:470px;text-align:center;white-space:nowrap}
.t2 h1{font:900 210px/1 var(--serif);letter-spacing:30px;margin-right:-30px;background:linear-gradient(180deg,#fff4d6 10%,#e9c46a 55%,#a8742a);-webkit-background-clip:text;background-clip:text;color:transparent}
.t2 p{font:600 36px var(--latin);letter-spacing:22px;color:#e9c46a;margin-top:26px}
/* 流派 */
.tl{position:absolute;left:0;top:0;text-align:center;white-space:nowrap}
.tl b{display:block;font:900 48px var(--serif);color:#fff}
.tl span{display:block;font:500 26px var(--sans);color:#cbbfa8;margin-top:6px;letter-spacing:4px}
/* 落版 */
.elk{position:absolute;left:960px;top:430px;text-align:center;white-space:nowrap;color:#fff}
.elk h1{font:900 128px/1.1 var(--serif);letter-spacing:12px}
.elk h1 em{font-style:normal;color:#e9c46a;margin:0 26px;font-family:var(--latin);font-weight:300}
.elk .sub{position:static;margin-top:34px;font:400 40px var(--serif);color:#cbbfa8;letter-spacing:10px}
.ecta2{position:absolute;left:960px;top:760px;font:700 32px var(--sans);color:#2a1a05;background:linear-gradient(180deg,#f3d488,#c9973a);padding:18px 46px;border-radius:44px;white-space:nowrap}
`;

/* ---------------- 自定义场景 ---------------- */

// 撕包：卡包撕开 → 5 张卡飞出 → 逐拍翻开 → 彩虹异画特写
const RIP = ['knight-armor', 'snow-cranes', 'great-wave', 'st-george', 'hydra'];
const RIPF = ['reverse', 'regular', 'cosmos', 'gold', 'rainbow'];
const RX = (i) => 960 + (i - 2) * 330;
const rip = {
  type: 'custom', beats: 8, tr: 'zoom', bg: '#0b0811', hero: 3.6, css: CSS,
  html: `<div class="dk abs" style="inset:0"></div>
    ${RIP.map((id, i) => flip(id, 290, RIPF[i], 'rc')).join('')}
    <div class="pack"><div class="half bot"><h3>鎏金典藏包</h3><p>GILDED · 5 CARDS</p><div class="gem"></div></div><div class="half top"></div></div>`,
  cap: [[0.15, 2.9, '进货拆包', '撕开一包，逐张翻开']],
  render(q, s, A) {
    A.cam(q, [[0, 960, 540, 1.35], [0.42, 960, 540, 1.3], [0.62, 960, 560, 1], [0.9, RX(0), 560, 1.35], [1.38, RX(1), 560, 1.35], [1.88, RX(2), 560, 1.35], [2.38, RX(3), 560, 1.35], [2.88, RX(3), 560, 1.3], [3.0, RX(4), 560, 1.7], [3.5, RX(4), 520, 2.05], [4, RX(4), 520, 2.1]], s, [0.5, 3.0]);
    // 卡包：抖动 → 撕开 → 下沉消失
    const pk = q('.pack'), tear = A.ex(A.P(s, 0.5, 0.3)), drop = A.eo(A.P(s, 0.62, 0.3));
    const jit = s < 0.5 ? Math.sin(s * 60) * 4 * A.P(s, 0, 0.5) : 0;
    at(pk, 960 + jit, 540 + drop * 700, `rotate(${jit * 0.4}deg)`);
    pk.style.opacity = 1 - A.P(s, 0.8, 0.12);
    q('.pack .top').style.transform = `translate(${tear * 260}px,${-tear * 320}px) rotate(${tear * 28}deg)`;
    if (s >= 0.5 && s < 0.6) A.FLASH((0.6 - s) * 6);
    // 卡牌飞出排开，逐拍翻面
    q.all('.rc').forEach((el, i) => {
      const out = A.ex(A.P(s, 0.5 + i * 0.04, 0.4));
      const fa = i < 4 ? 1 + i * 0.5 : 3.0;
      const fk = A.ex(A.P(s, fa, 0.28));
      const lift = Math.sin(Math.PI * A.P(s, fa, 0.28)) * 40;
      const big = i === 4 ? A.ex(A.P(s, 3.0, 0.4)) : 0;
      at(el, A.lerp(960, RX(i), out), A.lerp(600, 560, out) - lift, `perspective(1400px) rotateY(${180 - fk * 180}deg) rotate(${(1 - out) * (i - 2) * 8}deg) scale(${A.lerp(0.4, 1, out) * (1 + big * 0.12)})`);
      el.style.opacity = s < 0.5 ? 0 : 1;
      el.style.zIndex = i === 4 ? 6 : 2;
      holoPos(el.querySelector('.holo'), s * 1.4 + i);
      sweep(el.querySelector('.glare'), A.P(s, fa + 0.1, 0.5));
      if (i === 4) {
        sweep(el.querySelector('.glare'), A.P(s, 3.2, 0.6));
        el.querySelector('.pc').style.boxShadow = `0 0 ${big * 90}px ${big * 20}px rgba(244,114,182,${big * 0.6}),0 .9em 2.2em rgba(0,0,0,.6)`;
      }
    });
    if (s >= 3.0 && s < 3.12) A.FLASH((3.12 - s) * 7);
  },
};

// 六种工艺
const FO = [['tiger', 'reverse', '暗面金属', '#94a3b8'], ['nocturne-gold', 'regular', '经典镭射', '#38bdf8'], ['water-lilies', 'cosmos', '宇宙星云', '#c084fc'],
  ['iron-dragon', 'prism', '棱镜碎钻', '#60a5fa'], ['pharaoh-mask', 'gold', '烫金典藏', '#fbbf24'], ['day-of-god', 'rainbow', '彩虹秘罕', '#f472b6']];
const FX = (i) => 960 + (i - 2.5) * 292;
const foils = {
  type: 'custom', beats: 8, tr: 'whipL', bg: '#0b0811', hero: 3.6,
  html: `<div class="dk abs" style="inset:0"></div>${FO.map(([id, f]) => `<div class="fc">${face(id, 250, f)}</div>`).join('')}
    ${FO.map(([, , n, c]) => `<div class="lbl fl2" style="background:${c}">${n}</div>`).join('')}
    <div class="abs ftitle" style="left:0;right:0;top:120px;text-align:center;font:900 64px var(--serif);color:#fff;letter-spacing:12px">同一张卡 · 六种光</div>`,
  cap: [[0.1, 3.85, '全息工艺', '6 种全息工艺']],
  render(q, s, A) {
    const keys = [[0, FX(0), 520, 1.7]];
    FO.forEach((_, i) => { keys.push([0.5 + i * 0.5, FX(i), 520, 1.7], [0.84 + i * 0.5, FX(i), 520, 1.66]); });
    keys.push([3.4, 960, 560, 1], [4, 960, 560, 0.98]);
    A.cam(q, keys, s);
    q.all('.fc').forEach((el, i) => {
      const a = 0.5 + i * 0.5, act = A.P(s, a - 0.05, 0.5), on = s >= a - 0.05;
      const tilt = Math.sin(act * Math.PI * 2) * 16 * (1 - act * 0.4);
      const k = A.ex(A.P(s, a - 0.05, 0.25));
      at(el.firstElementChild, FX(i), 560, `perspective(1200px) rotateY(${on ? tilt : 0}deg) scale(${1 + 0.06 * Math.sin(Math.PI * A.P(s, a - 0.05, 0.3))})`);
      el.firstElementChild.style.filter = on ? 'none' : `grayscale(.85) brightness(.55)`;
      const h = el.querySelector('.holo');
      h.style.opacity = on ? 0.25 + 0.2 * k : 0;
      holoPos(h, s * 2 + i * 1.3, 50);
      sweep(el.querySelector('.glare'), A.P(s, a, 0.45));
    });
    q.all('.fl2').forEach((el, i) => {
      const k = A.ex(A.P(s, 0.5 + i * 0.5, 0.3));
      at(el, FX(i), 330, `scale(${A.lerp(1.5, 1, k)})`);
      el.style.opacity = A.cl(k * 2);
    });
    const t = q('.ftitle'), kt = A.eo(A.P(s, 3.3, 0.35));
    t.style.opacity = kt; t.style.transform = `translateY(${(1 - kt) * 30}px)`;
  },
};

// PSA 评级
const psa = {
  type: 'custom', beats: 4, tr: 'whipU', bg: '#0b0811', hero: 1.6,
  html: `<div class="dk abs" style="inset:0"></div>
    <div class="slab"><div class="lab"><div class="a">PSA</div><div class="b">赤雷富士·山下白雨<br><span style="color:#777">彩虹秘罕 · #008/999</span></div><div class="c">10<small>GEM MT</small></div></div></div>
    <div class="pcard">${face('fuji-storm', 430, 'rainbow')}</div>
    <div class="stamp">10<small>GEM MINT</small></div>`,
  cap: [[0.08, 0.95, 'PSA 评级所', '封装送检'], [1.12, 1.95, 'PSA 10', '搏一个满分', 'top']],
  render(q, s, A) {
    A.cam(q, [[0, 1180, 560, 1.25], [0.45, 960, 600, 1.15], [0.9, 960, 600, 1.1], [1.0, 960, 560, 1.35], [1.45, 960, 520, 1.45], [2, 960, 520, 1.5]], s, [0.5, 1.0]);
    at(q('.slab'), 960, 560, `scale(${A.lerp(0.9, 1, A.eo(A.P(s, 0, 0.3)))})`);
    const k = A.eq(A.P(s, 0, 0.5));
    at(q('.pcard').firstElementChild, A.lerp(1700, 960, k), 640, `rotate(${(1 - k) * 18}deg)`);
    holoPos(q('.pcard .holo'), s * 2);
    sweep(q('.pcard .glare'), A.P(s, 1.1, 0.6));
    const st = q('.stamp'), ks = A.ex(A.P(s, 1.0, 0.22));
    at(st, 960, 760, `rotate(-12deg) scale(${A.lerp(3, 1, ks)})`);
    st.style.opacity = s < 1.0 ? 0 : A.cl(ks * 3);
    if (s >= 1.0 && s < 1.1) A.FLASH((1.1 - s) * 6);
  },
};

// 第二个品牌：名画对决
const title2 = {
  type: 'custom', beats: 4, tr: 'fade', bg: '#0b0811',
  html: `<div class="dk abs" style="inset:0"></div>
    <div class="bk">${minion('munch-scream', 5, 6)}</div><div class="bk">${minion('archangel-michael', 5, 4)}</div><div class="bk">${minion('utamaro-goldfish', 3, 3)}</div>
    <div class="t2pre">收藏之后——</div>
    <div class="t2"><h1>名画对决</h1><p>MASTERPIECE DUEL</p></div>`,
  render(q, s, A) {
    A.cam(q, [[0, 960, 540, 1.15], [0.42, 960, 540, 1.1], [0.55, 960, 540, 1.3], [2, 960, 540, 1]], s, [0.5]);
    const pre = q('.t2pre');
    pre.style.opacity = A.eo(A.P(s, 0, 0.15)) * (1 - A.P(s, 0.42, 0.08));
    pre.style.letterSpacing = `${10 + s * 16}px`;
    const t = q('.t2'), k = A.ex(A.P(s, 0.5, 0.35));
    t.style.opacity = s < 0.5 ? 0 : A.cl(k * 2);
    t.style.transform = `translate(-50%,-50%) scale(${A.lerp(2.2, 1, k)})`;
    t.style.filter = k < 1 ? `blur(${(1 - k) * 6}px)` : 'none';
    if (s >= 0.5 && s < 0.6) A.FLASH((0.6 - s) * 7);
    q.all('.bk').forEach((el, i) => {
      const kk = A.ex(A.P(s, 1.0 + i * 0.5, 0.35));
      at(el.firstElementChild, [560, 960, 1360][i], 860, `scale(${A.lerp(0.4, 1.15, kk)}) rotate(${(i - 1) * (1 - kk) * 20}deg)`);
      el.firstElementChild.style.opacity = A.cl(kk * 2) * 0.9;
    });
  },
};

// 对战演示
const PM = [['lion-hunt', 5, 5, 'up'], ['samurai-blade', 3, 2, 'shield'], ['winged-figure', 3, 4, 'taunt shield']];
const EM = [['snow-lancer', 4, 3], ['tiger', 3, 2], ['snow-cranes', 2, 3]];
const PX = (i) => 760 + i * 200, EX = (i) => 760 + i * 200;
const battle = {
  type: 'custom', beats: 8, tr: 'whipL', bg: '#0b0811', hero: 2.6,
  html: `<div class="dk abs" style="inset:0"></div><div class="felt"></div><div class="divd"></div>
    <div class="hero en ehero"><img src="${img('gods-giants')}" alt=""><b class="ehp">30</b></div>
    <div class="hero phero"><img src="${img('apollo-chariot')}" alt=""><b>30</b></div>
    ${EM.map(([id, a, h]) => `<div class="em">${minion(id, a, h)}</div>`).join('')}
    ${PM.map(([id, a, h, f]) => `<div class="pm">${minion(id, a, h, f.includes('taunt') ? 'taunt' : '', f.includes('shield') ? '<div class="shd"></div>' : '')}</div>`).join('')}
    <div class="pm new">${minion('st-george', 5, 5, '', '<div class="shd"></div>')}</div>
    <div class="hand">${['knight-armor', 'great-wave', 'st-george', 'tiger', 'hydra'].map((id) => `<div class="hc">${face(id, 150)}</div>`).join('')}</div>
    <div class="mana">6/8</div>
    <svg class="arrow"><path d=""/></svg>
    <div class="dmg d1">-5</div><div class="dmg d2">-3</div><div class="dmg sm d3">护盾破碎</div>`,
  cap: [[1.0, 3.85, '名画对决', '回合制策略对战', 'top']],
  render(q, s, A) {
    A.cam(q, [[0, 1080, 880, 1.55], [0.45, 1080, 860, 1.5], [0.62, 1200, 650, 1.3], [1.0, 1200, 640, 1.25], [1.4, 960, 450, 1.05], [1.9, 960, 400, 1.15], [2.38, 960, 320, 1.45], [2.6, 960, 300, 1.5], [2.9, 1000, 480, 1.3], [3.4, 1000, 480, 1.35], [3.6, 960, 540, 1], [4, 960, 540, 0.98]], s, [1.0, 2.5, 3.5]);
    at(q('.ehero'), 960, 160);
    at(q('.phero'), 230, 900);
    const ehp = s < 2.5 ? 30 : 25;
    q('.ehp').textContent = ehp;
    // 手牌：第 3 张（圣乔治）在第 1 拍飞上场
    q.all('.hc').forEach((el, i) => {
      const off = i - 2, fly = i === 2 ? A.eq(A.P(s, 0.45, 0.5)) : 0;
      const x = A.lerp(1080 + off * 120, PX(3), fly), y = A.lerp(960 + off * off * 6, 690, fly);
      at(el.firstElementChild, x, y, `rotate(${off * 5 * (1 - fly)}deg) scale(${A.lerp(1, 0.6, fly)})`);
      el.firstElementChild.style.opacity = i === 2 ? 1 - A.P(s, 0.9, 0.1) : 1;
      el.firstElementChild.style.zIndex = i === 2 ? 5 : 1;
    });
    const nw = q('.new');
    const kn = A.ex(A.P(s, 0.95, 0.3));
    at(nw.firstElementChild, PX(3), 690, `scale(${A.lerp(0.4, 1, kn)})`);
    nw.firstElementChild.style.opacity = s < 0.95 ? 0 : 1;
    // 敌方随从：猛虎在 3.5 被击杀
    q.all('.em').forEach((el, i) => {
      at(el.firstElementChild, EX(i), 390);
      if (i === 1) {
        const d = A.P(s, 3.5, 0.4);
        el.firstElementChild.style.opacity = 1 - d;
        el.firstElementChild.style.filter = d > 0 ? `brightness(${1 + d * 2}) saturate(${1 - d})` : 'none';
        el.querySelector('.mh').textContent = s < 3.5 ? 2 : -1;
      }
    });
    // 己方随从：狮王 2.0 冲向英雄；武士 3.0 冲向猛虎
    q.all('.pm:not(.new)').forEach((el, i) => {
      let x = PX(i), y = 690, sc = 1;
      if (i === 0) {
        const go = A.P(s, 2.0, 0.5), k = go < 1 ? Math.sin(Math.PI * go) : 0;
        const kk = A.eq(A.P(s, 2.0, 0.5)) - A.eq(A.P(s, 2.5, 0.3));
        x = A.lerp(PX(0), 960, kk); y = A.lerp(690, 250, kk); sc = 1 + k * 0.12;
      }
      if (i === 1) {
        const kk = A.eq(A.P(s, 3.0, 0.5)) - A.eq(A.P(s, 3.5, 0.3));
        x = A.lerp(PX(1), EX(1), kk); y = A.lerp(690, 470, kk);
        el.querySelector('.shd').style.opacity = s < 3.5 ? 1 : 0;
      }
      at(el.firstElementChild, x, y, `scale(${sc})`);
      el.firstElementChild.style.zIndex = (i === 0 && s > 1.9 && s < 2.9) || (i === 1 && s > 2.9) ? 8 : 2;
    });
    // 箭头：1.5 拉出，2.0 收起
    const ar = q('.arrow path'), ka = A.eo(A.P(s, 1.5, 0.35));
    if (s >= 1.5 && s < 2.0) {
      const x1 = PX(0), y1 = 690, x2 = A.lerp(x1, 960, ka), y2 = A.lerp(y1, 200, ka);
      ar.setAttribute('d', `M${x1},${y1} Q${(x1 + x2) / 2},${Math.min(y1, y2) - 120} ${x2},${y2}`);
      ar.style.strokeDashoffset = -s * 120;
    } else ar.setAttribute('d', '');
    // 飘字
    const fl = (el, a, x, y) => { const k = A.P(s, a, 0.6); el.style.opacity = k > 0 && k < 1 ? Math.min(1, (1 - k) * 2.5) : 0; at(el, x, y - k * 90, `scale(${A.lerp(1.6, 1, A.ex(A.cl(k * 4)))})`); };
    fl(q('.d1'), 2.5, 960, 170);
    fl(q('.d2'), 3.5, EX(1), 380);
    fl(q('.d3'), 3.5, PX(1), 640);
  },
};

// 六大流派
const TH = [['apollo-chariot', '神话', '护盾 · 治疗'], ['fuji-storm', '浮世绘', '冻结 · 隐匿'], ['kandinsky-cannons', '幻境', '群伤 · 成长'],
  ['lion-hunt', '野兽', '冲锋 · 抢血'], ['gold-tourney', '骑士', '守护 · 列阵'], ['pharaoh-mask', '珍宝', '法术 · 宝物']];
const TX = (i) => 960 + (i - 2.5) * 292;
const themes = {
  type: 'custom', beats: 8, tr: 'zoom', bg: '#0b0811', hero: 3.7,
  html: `<div class="dk abs" style="inset:0"></div>${TH.map(([id]) => flip(id, 250, '', 'tc')).join('')}
    ${TH.map(([, t, d]) => `<div class="tl"><b>${TG[t]} ${t}</b><span>${d}</span></div>`).join('')}`,
  cap: [[0.1, 3.85, '六大流派', '各有各的打法']],
  render(q, s, A) {
    const keys = [[0, TX(0), 480, 1.6]];
    TH.forEach((_, i) => keys.push([0.5 + i * 0.5, TX(i), 480, 1.6], [0.84 + i * 0.5, TX(i), 480, 1.56]));
    keys.push([3.4, 960, 540, 1], [4, 960, 540, 0.98]);
    A.cam(q, keys, s);
    q.all('.tc').forEach((el, i) => {
      const k = A.ex(A.P(s, 0.5 + i * 0.5, 0.3));
      at(el, TX(i), 500 - Math.sin(Math.PI * A.P(s, 0.5 + i * 0.5, 0.3)) * 40, `perspective(1200px) rotateY(${180 - k * 180}deg)`);
      sweep(el.querySelector('.glare'), A.P(s, 0.6 + i * 0.5, 0.5));
    });
    q.all('.tl').forEach((el, i) => {
      const k = A.eo(A.P(s, 0.6 + i * 0.5, 0.3));
      at(el, TX(i), 250 - (1 - k) * 30);
      el.style.opacity = k;
    });
  },
};

// 落版（两款产品并列）
const end = {
  type: 'custom', until: 39.2, tr: 'fade', bg: '#08060e',
  html: `<canvas width="1920" height="1080" style="position:absolute;inset:0"></canvas>
    <div class="elk"><h1>全息卡牌屋<em>×</em>名画对决</h1><div class="sub">76 幅馆藏名画 · 收藏与对战</div></div>
    <div class="ecta2">浏览器打开，即刻开玩</div>`,
  render(q, s, A) {
    const c = q('canvas').getContext('2d');
    c.fillStyle = '#08060e'; c.fillRect(0, 0, 1920, 1080);
    [[700 + Math.sin(s) * 90, 420, 760, 'rgba(233,196,106,.30)'], [1300, 700 + Math.cos(s) * 60, 620, 'rgba(244,114,182,.18)']].forEach(([x, y, r, col]) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 1920, 1080);
    });
    A.cam(q, [[0, 960, 540, 1.2], [0.6, 960, 540, 1], [2, 960, 540, 0.98]], s);
    const k = A.ex(A.P(s, 0, 0.5)), e = q('.elk');
    e.style.opacity = k; e.style.transform = `translate(-50%,-50%) scale(${A.lerp(1.3, 1, k)})`;
    const kc = A.eo(A.P(s, 0.6, 0.35)), b = q('.ecta2');
    b.style.opacity = kc; b.style.transform = `translateX(-50%) translateY(${(1 - kc) * 18}px)`;
  },
};

window.PROMO = {
  bpm: 120, offset: 0.12,
  duration: 39.2, fadeAt: 38.7,
  brand: {
    name: '全息卡牌屋', nameEn: '', short: '卡牌屋', tagline: '76 幅馆藏名画，化身全息卡牌',
    logoSvg: `<svg viewBox="0 0 64 64"><rect x="14" y="4" width="36" height="56" rx="6" fill="none" stroke="currentColor" stroke-width="3.4"/>
      <polygon points="32,16 43,32 32,48 21,32" fill="currentColor"/></svg>`,
  },
  theme: {
    navy: '#140f22', deep: '#08060e', blue: '#b8862f', blue2: '#8f6420', sky: '#f3cf7a', tint: '#f1e3c2',
    cream: '#f2ebdf', paper: '#fbf7ef', ink: '#15111c', mute: '#857b6c', line: '#ddd2bf', slamBg: '#e7dccb',
    serif: '"Songti SC","STSong","Noto Serif SC",serif',
  },
  scenes: [
    { type: 'hook', words: ['撕开', '卡包', '心跳', '加速', '全息', '闪光', '神包', '降临'] }, // 8
    { type: 'logo', pre: '欢迎光临', sub: '76 幅馆藏名画，化身全息卡牌' }, // 4
    rip, // 8
    foils, // 8
    psa, // 4
    { type: 'tiles', cap: [[0.08, 1.82, '经营玩法', '开店、淘货、拍卖、熔炼']], // 4
      items: [['进店淘货 · 暗箱捡漏', '砍价 · 捡漏'], ['晚间全息拍卖行', '竞价 · 落槌'], ['5 合 1 升阶熔炉', '熔炼 · 升阶'], ['全息工艺洗练台', '洗练 · 工艺'],
        ['展柜主题羁绊', '展柜 · 加成'], ['隐藏神包 GOD PACK', '彩蛋 · 欧皇'], ['闪卡擂台 3v3', '对战 · 赏金'], ['图鉴里程碑', '收集 · 永久加成']] },
    title2, // 4
    battle, // 8
    themes, // 8
    { type: 'slam', ask: '今天玩什么？', cap: [[0.08, 1.82, '玩法模式', '单人、联机、轮抽']], // 4
      cards: [
        { bg: '#140f22', kicker: 'SOLO', title: '单人挑战', foot: '8 位对手 · 从画廊学徒到馆长' },
        { bg: '#fbf7ef', title: '联机对战', lines: ['快速匹配', '好友开房 · 房间码'] },
        { bg: '#fbf7ef', title: '轮抽竞技', lines: ['现场抽卡组牌', '3 胜夺冠 · 2 负出局'] },
        { bg: '#e9c46a', title: '牌组构筑', lines: ['20 张自由组合', '流派 · 曲线 · 英雄技能'] }] },
    { type: 'stats', items: [[76, '张', '馆藏名画卡'], [6, '种', '全息工艺'], [6, '个', '对战流派'], [8, '位', '单人挑战对手']] }, // 4
    { type: 'recap', words: ['撕包', '评级', '熔炼', '拍卖', '对决', '联机'], previews: [[2, 3.6], [3, 3.7], [7, 2.6], [8, 3.8]] }, // 6
    { type: 'quote', until: 37.3, lines: ['每一幅名画，', '都值得一次全息闪光。'] },
    end,
  ],
};
})();
