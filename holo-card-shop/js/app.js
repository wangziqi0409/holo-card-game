import { initHoloTextures } from './textures.js';
import { sound } from './audio.js';
import {
  CARD_POOL,
  PACK_CATALOG,
  RARITY_CONFIG,
  MARKET_TRENDS,
  UPGRADES,
  SHOWCASE_SYNERGIES,
  NEXT_RARITY,
  REFORGE_COST,
  AUCTION_LISTING_FEE,
  loadState,
  saveState,
  createInitialState,
  getCardTemplate,
  getFoilInfo,
  getCurrentTrend,
  getUpgradeCost,
  getShowcaseCapacity,
  getActiveShowcaseSynergies,
  computeCardValue,
  computeShowcaseIncomePerTick,
  rollPackInstances,
  gradeCardInstance,
  generateBuyerOrder,
  getBuyerOrderSpec,
  isDexComplete,
  getDexBonus,
  generateWalkInOffer,
  haggleWalkIn,
  craftUpgradeCards,
  reforgeCardFoil,
  createAuctionSession,
  stepAuctionAction,
  computeBattleStats,
  generateArenaOpponent,
} from './gameData.js';

// ============================================================================
// 1. Particle FX (On-Demand Canvas 2D — 0% CPU/GPU when idle)
// ============================================================================

class ParticleFX {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.rafId = null;
    this.isDirtySize = true;
    this.maxParticles = 180;
    this.loop = this.loop.bind(this);

    window.addEventListener('resize', () => {
      this.isDirtySize = true;
      if (this.rafId !== null) this.resize();
    }, { passive: true });
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.isDirtySize = false;
  }

  burst(x, y, count = 40, colors = ['#38bdf8', '#c084fc', '#fbbf24', '#ffffff']) {
    if (document.hidden) return;
    if (this.isDirtySize) this.resize();

    const available = Math.max(0, this.maxParticles - this.particles.length);
    const spawnCount = Math.min(count, available);
    for (let i = 0; i < spawnCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.2 + Math.random() * 8.2;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.8,
        size: 2 + Math.random() * 4.2,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1,
        decay: 0.017 + Math.random() * 0.022,
        shape: Math.random() < 0.45 ? 'star' : 'circle',
      });
    }

    if (this.particles.length > 0 && this.rafId === null) {
      this.canvas.style.display = 'block';
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  loop() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.96;
      p.vy = p.vy * 0.96 + 0.14;
      p.life -= p.decay;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      ctx.fillStyle = p.color;
      if (p.shape === 'star') {
        ctx.globalAlpha = p.life;
        const s = p.size * 1.4;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - s);
        ctx.lineTo(p.x + s * 0.35, p.y - s * 0.35);
        ctx.lineTo(p.x + s, p.y);
        ctx.lineTo(p.x + s * 0.35, p.y + s * 0.35);
        ctx.lineTo(p.x, p.y + s);
        ctx.lineTo(p.x - s * 0.35, p.y + s * 0.35);
        ctx.lineTo(p.x - s, p.y);
        ctx.lineTo(p.x - s * 0.35, p.y - s * 0.35);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.globalAlpha = p.life * 0.28;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 2.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = p.life;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    if (this.particles.length > 0 && !document.hidden) {
      this.rafId = requestAnimationFrame(this.loop);
    } else {
      this.particles.length = 0;
      ctx.clearRect(0, 0, this.w, this.h);
      this.canvas.style.display = 'none';
      this.rafId = null;
    }
  }
}

// ============================================================================
// 2. Spring 3D Holo Card Controller (On-Demand rAF — 0% CPU when settled)
// ============================================================================

const runningControllers = new Set();
let springRafId = null;
let lastFrame = 0;

function ensureSpringLoop() {
  if (springRafId === null && runningControllers.size > 0 && !document.hidden) {
    lastFrame = performance.now();
    springRafId = requestAnimationFrame(springLoop);
  }
}

function springLoop(now) {
  if (document.hidden || runningControllers.size === 0) {
    springRafId = null;
    return;
  }
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
  lastFrame = now;

  for (const c of runningControllers) {
    c.tick(dt);
  }

  if (runningControllers.size > 0) {
    springRafId = requestAnimationFrame(springLoop);
  } else {
    springRafId = null;
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (springRafId !== null) {
      cancelAnimationFrame(springRafId);
      springRafId = null;
    }
  } else {
    ensureSpringLoop();
  }
});

class HoloCardController {
  constructor(el, { orbit = false } = {}) {
    this.el = el;
    this.orbit = orbit;
    this.hovering = false;
    this.isInteracting = false;
    this.rect = null;
    this.t = Math.random() * 10;
    this.orbitAccum = 0;
    this.cur = { rx: 0, ry: 0, px: 50, py: 50, bgx: 50, bgy: 50 };
    this.tgt = { rx: 0, ry: 0, px: 50, py: 50, bgx: 50, bgy: 50 };

    this.onEnter = this.onEnter.bind(this);
    this.onMove = this.onMove.bind(this);
    this.onLeave = this.onLeave.bind(this);
    el.addEventListener('pointerenter', this.onEnter, { passive: true });
    el.addEventListener('pointermove', this.onMove, { passive: true });
    el.addEventListener('pointerleave', this.onLeave, { passive: true });

    if (this.orbit) {
      this.setInteracting(true);
      runningControllers.add(this);
      ensureSpringLoop();
    }
  }

  setInteracting(active) {
    if (this.isInteracting !== active) {
      this.isInteracting = active;
      this.el.classList.toggle('is-interacting', active);
    }
  }

  onEnter() {
    this.rect = this.el.getBoundingClientRect();
  }

  onMove(e) {
    this.hovering = true;
    this.setInteracting(true);
    const rect = this.rect || (this.rect = this.el.getBoundingClientRect());
    if (!rect.width || !rect.height) return;

    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const px = x * 100;
    const py = y * 100;
    this.tgt.rx = -((px - 50) * 0.42);
    this.tgt.ry = (py - 50) * 0.42;
    this.tgt.px = px;
    this.tgt.py = py;
    this.tgt.bgx = 37 + x * 26;
    this.tgt.bgy = 33 + y * 34;

    if (!runningControllers.has(this)) {
      runningControllers.add(this);
      ensureSpringLoop();
    }
  }

  onLeave() {
    this.hovering = false;
    this.rect = null;
    if (!this.orbit) {
      this.tgt.rx = 0;
      this.tgt.ry = 0;
      this.tgt.px = 50;
      this.tgt.py = 50;
      this.tgt.bgx = 50;
      this.tgt.bgy = 50;
      if (!runningControllers.has(this)) {
        runningControllers.add(this);
        ensureSpringLoop();
      }
    }
  }

  applyStyles() {
    const fromCenter = Math.min(1, Math.hypot((this.cur.px - 50) / 50, (this.cur.py - 50) / 50));
    const s = this.el.style;
    s.setProperty('--rotate-x', `${this.cur.rx.toFixed(2)}deg`);
    s.setProperty('--rotate-y', `${this.cur.ry.toFixed(2)}deg`);
    s.setProperty('--pointer-x', `${this.cur.px.toFixed(1)}%`);
    s.setProperty('--pointer-y', `${this.cur.py.toFixed(1)}%`);
    s.setProperty('--background-x', `${this.cur.bgx.toFixed(1)}%`);
    s.setProperty('--background-y', `${this.cur.bgy.toFixed(1)}%`);
    s.setProperty('--pointer-from-center', fromCenter.toFixed(3));
    s.setProperty('--pointer-from-left', (this.cur.px / 100).toFixed(3));
    s.setProperty('--pointer-from-top', (this.cur.py / 100).toFixed(3));
  }

  tick(dt) {
    if (this.el.classList.contains('is-flipping')) return;

    if (this.orbit && !this.hovering) {
      // Gentle auto-orbit capped to ~30fps to cut GPU shader repaints in half
      this.orbitAccum += dt;
      if (this.orbitAccum < 0.032) return;
      const stepDt = this.orbitAccum;
      this.orbitAccum = 0;

      this.t += stepDt * 1.1;
      const nx = Math.sin(this.t) * 0.7;
      const ny = Math.sin(this.t * 1.6) * 0.52;
      const px = 50 + nx * 42;
      const py = 50 + ny * 42;
      this.tgt.rx = -nx * 16;
      this.tgt.ry = ny * 16;
      this.tgt.px = px;
      this.tgt.py = py;
      this.tgt.bgx = 37 + (px / 100) * 26;
      this.tgt.bgy = 33 + (py / 100) * 34;
      this.setInteracting(true);
    }

    const drx = this.tgt.rx - this.cur.rx;
    const dry = this.tgt.ry - this.cur.ry;
    const dpx = this.tgt.px - this.cur.px;
    const dpy = this.tgt.py - this.cur.py;

    if (Math.abs(drx) < 0.04 && Math.abs(dry) < 0.04 && Math.abs(dpx) < 0.08 && Math.abs(dpy) < 0.08) {
      if (!this.hovering && !this.orbit) {
        this.cur.rx = 0;
        this.cur.ry = 0;
        this.cur.px = 50;
        this.cur.py = 50;
        this.cur.bgx = 50;
        this.cur.bgy = 50;
        this.applyStyles();
        this.setInteracting(false);
        runningControllers.delete(this);
      }
      return;
    }

    const lerp = this.orbit && !this.hovering ? 0.22 : 0.16;
    this.cur.rx += drx * lerp;
    this.cur.ry += dry * lerp;
    this.cur.px += dpx * lerp;
    this.cur.py += dpy * lerp;
    this.cur.bgx += (this.tgt.bgx - this.cur.bgx) * lerp;
    this.cur.bgy += (this.tgt.bgy - this.cur.bgy) * lerp;
    this.applyStyles();
  }

  destroy() {
    this.el.removeEventListener('pointerenter', this.onEnter);
    this.el.removeEventListener('pointermove', this.onMove);
    this.el.removeEventListener('pointerleave', this.onLeave);
    this.rect = null;
    runningControllers.delete(this);
  }
}

window.addEventListener('scroll', () => {
  for (const c of runningControllers) c.rect = null;
}, { passive: true });

// ============================================================================
// 3. Card & PSA Slab DOM Builders
// ============================================================================

function renderCardBackSVG() {
  return `
  <svg viewBox="0 0 300 418" xmlns="http://www.w3.org/2000/svg">
    <rect width="300" height="418" fill="#090e1f"/>
    <rect x="12" y="12" width="276" height="394" rx="14" fill="none" stroke="#38bdf8" stroke-opacity="0.48" stroke-width="2"/>
    <circle cx="150" cy="209" r="68" fill="none" stroke="#c084fc" stroke-opacity="0.52" stroke-width="2"/>
    <polygon points="150,148 194,209 150,270 106,209" fill="#1e293b" stroke="#fde68a" stroke-width="2"/>
    <circle cx="150" cy="209" r="13" fill="#38bdf8"/>
    <text x="150" y="336" text-anchor="middle" fill="#7dd3fc" font-family="monospace" font-size="11" letter-spacing="4">HOLO SHOP</text>
  </svg>`;
}

function createCardElement(cardInst, { flipped = false, withSlab = true, compact = false, includeBack = flipped } = {}) {
  const tpl = getCardTemplate(cardInst.cardId);
  const rarityCfg = RARITY_CONFIG[tpl.rarity] || RARITY_CONFIG.R;
  const [, , accent, light] = tpl.palette;

  const holo = document.createElement('div');
  holo.className = `holo-card ambient-holo${compact ? ' holo-card--grid' : ''}${flipped ? ' is-flipped' : ''}`;
  holo.dataset.foil = cardInst.foil;

  const serialHtml = cardInst.serial
    ? `<span class="fullart-card__serial">#${String(cardInst.serial).padStart(3, '0')}/999</span>`
    : '';
  const backHtml = includeBack ? `<div class="holo-card__back">${renderCardBackSVG()}</div>` : '';

  holo.innerHTML = `
    <div class="holo-card__translater">
      <div class="holo-card__rotator">
        <div class="holo-card__flipper">
          <div class="holo-card__front">
            <div class="holo-card__art">
              <div class="fullart-card" style="--c-accent:${accent};--c-light:${light};--c-rarity:${rarityCfg.color}">
                <img class="fullart-card__img" src="${tpl.image}" alt="${tpl.name}" draggable="false" loading="lazy" decoding="async" />
                <div class="fullart-card__vignette"></div>
                <div class="fullart-card__frame"></div>
                <div class="fullart-card__header">
                  <span class="fullart-card__rarity">${tpl.rarity}</span>
                  <span class="fullart-card__name">${tpl.name}</span>
                </div>
                ${serialHtml}
                <div class="fullart-card__footer-panel">
                  <div class="fullart-card__sub">
                    <span>${tpl.theme}系</span>
                    <span>${tpl.number}</span>
                  </div>
                  <div class="fullart-card__skill-row">
                    <span class="fullart-card__skill-name">◆ ${tpl.skill}</span>
                    <span class="fullart-card__atk">${tpl.atk}</span>
                  </div>
                  <div class="fullart-card__desc">${tpl.skillDesc}</div>
                </div>
              </div>
            </div>
            <div class="holo-card__shine"></div>
            <div class="holo-card__glare"></div>
          </div>
          ${backHtml}
        </div>
      </div>
    </div>
  `;

  if (withSlab && cardInst.grade) {
    const slab = document.createElement('div');
    slab.className = `psa-slab${cardInst.grade === 10 ? ' psa-slab--10' : ''}`;
    const labelText = cardInst.grade === 10 ? 'GEM MINT' : cardInst.grade === 9 ? 'MINT' : 'NM-MT';
    const certNum = String(cardInst.uid.replace(/\D/g, '').slice(-7) || '8942103').padStart(7, '0');
    slab.innerHTML = `
      <div class="psa-slab__label">
        <div>
          <div>PSA ${labelText}</div>
          <span class="psa-slab__cert">CERT #${certNum}</span>
        </div>
        <span class="psa-slab__score">${cardInst.grade}</span>
      </div>
    `;
    slab.appendChild(holo);
    return { root: slab, holo };
  }

  return { root: holo, holo };
}

// ============================================================================
// 4. Global State, Helpers & Visual Feedback
// ============================================================================

initHoloTextures();

let state = loadState();
const fx = new ParticleFX(document.getElementById('fx-canvas'));
const screenFlash = document.getElementById('screen-flash');
const mainEl = document.querySelector('.main');
const toastStack = document.getElementById('toast-stack');
const hudMoneyChip = document.getElementById('hud-money-chip');
const hudMoneyEl = document.getElementById('hud-money');
const hudIncomeEl = document.getElementById('hud-income');
const hudDayEl = document.getElementById('hud-day');
const navCountEl = document.getElementById('nav-count');
const hudTrendEl = document.getElementById('hud-trend');
const bailoutBtn = document.getElementById('btn-bailout');
let shakeTimer = null;

function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  toastStack.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

function spawnFloatText(text, x, y, kind = 'plus') {
  if (document.hidden) return;
  const el = document.createElement('div');
  el.className = `float-num ${kind}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1180);
}

let displayedMoney = state.money;
let moneyAnimId = null;

function animateMoneyDisplay(target, showDelta = true) {
  const delta = target - displayedMoney;
  if (delta === 0) {
    hudMoneyEl.textContent = displayedMoney.toLocaleString();
    return;
  }

  if (document.hidden) {
    cancelAnimationFrame(moneyAnimId);
    displayedMoney = target;
    hudMoneyEl.textContent = displayedMoney.toLocaleString();
    return;
  }

  if (showDelta && hudMoneyChip) {
    const r = hudMoneyChip.getBoundingClientRect();
    spawnFloatText(
      delta > 0 ? `+¥${delta.toLocaleString()}` : `-¥${Math.abs(delta).toLocaleString()}`,
      r.left + r.width / 2,
      r.bottom + 4,
      delta >= 200 ? 'gold' : delta > 0 ? 'plus' : 'minus'
    );
  }

  cancelAnimationFrame(moneyAnimId);
  const startVal = displayedMoney;
  const startTime = performance.now();
  const duration = 340;

  const step = (now) => {
    const t = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    displayedMoney = Math.round(startVal + (target - startVal) * eased);
    hudMoneyEl.textContent = displayedMoney.toLocaleString();
    if (t < 1) {
      moneyAnimId = requestAnimationFrame(step);
    } else {
      moneyAnimId = null;
    }
  };
  moneyAnimId = requestAnimationFrame(step);
}

function triggerFlash(color) {
  screenFlash.style.background = `radial-gradient(circle at 50% 50%, rgba(255,255,255,0.92) 0%, ${color} 42%, transparent 74%)`;
  screenFlash.classList.add('active');
  setTimeout(() => screenFlash.classList.remove('active'), 110);
}

function triggerShake() {
  mainEl.classList.remove('screen-shake');
  clearTimeout(shakeTimer);
  requestAnimationFrame(() => {
    mainEl.classList.add('screen-shake');
    shakeTimer = setTimeout(() => mainEl.classList.remove('screen-shake'), 440);
  });
}

let stateDirty = false;
const btnClaimFreePack = document.getElementById('btn-claim-free-pack');

function persistAndRefresh() {
  stateDirty = false;
  saveState(state);
  renderHUD();
  renderOrderBanner();
  renderPackShelf();
  renderWalkInPanel();
}

function renderHUD(showDelta = true) {
  animateMoneyDisplay(state.money, showDelta);
  hudIncomeEl.textContent = computeShowcaseIncomePerTick(state);
  hudDayEl.textContent = state.day;
  navCountEl.textContent = state.inventory.length;
  hudTrendEl.textContent = getCurrentTrend(state).label;

  if (btnClaimFreePack) {
    const freeCount = state.freePacks || 0;
    btnClaimFreePack.style.display = freeCount > 0 ? 'inline-flex' : 'none';
    btnClaimFreePack.textContent = `🎁 拆免费鎏金包 (${freeCount})`;
  }

  // Bailout safeguard if broke and empty
  const canAffordCheapest = state.money >= 80;
  bailoutBtn.style.display = !canAffordCheapest && state.inventory.length === 0 ? 'inline-block' : 'none';
}

if (btnClaimFreePack) {
  btnClaimFreePack.addEventListener('click', () => {
    if ((state.freePacks || 0) <= 0) return;
    state.freePacks -= 1;
    const gildedPack = PACK_CATALOG.find((p) => p.id === 'gilded') || PACK_CATALOG[0];
    if (currentView !== 'shop') {
      document.querySelector('.nav-tab[data-view="shop"]').click();
    }
    buyPack(gildedPack, true);
  });
}

// Passive showcase income every 3s (in-place updates, throttled localStorage save)
let passiveTickCount = 0;
setInterval(() => {
  const inc = computeShowcaseIncomePerTick(state);
  if (inc > 0) {
    state.money += inc;
    state.totalEarned += inc;
    stateDirty = true;
    passiveTickCount += 1;
    if (passiveTickCount % 5 === 0) {
      saveState(state);
      stateDirty = false;
    }
    renderHUD(!document.hidden);
    renderPackShelf();
  }
}, 3000);

function flushDirtyState() {
  if (stateDirty) {
    saveState(state);
    stateDirty = false;
  }
}
window.addEventListener('pagehide', flushDirtyState);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) flushDirtyState();
});

function teardownInactiveViews(nextView) {
  if (nextView !== 'binder' && binderControllers.length > 0) {
    binderControllers.forEach((c) => c.destroy());
    binderControllers = [];
    document.getElementById('showcase-grid').innerHTML = '';
    document.getElementById('binder-grid').innerHTML = '';
  }
  if (nextView !== 'grading' && gradingControllers.length > 0) {
    gradingControllers.forEach((c) => c.destroy());
    gradingControllers = [];
    gradingPreviewEl.innerHTML = '';
    document.getElementById('grading-candidates').innerHTML = '';
  }
  if (nextView !== 'forge' && forgeControllers.length > 0) {
    forgeControllers.forEach((c) => c.destroy());
    forgeControllers = [];
    document.getElementById('craft-candidates').innerHTML = '';
    document.getElementById('reforge-candidates').innerHTML = '';
    document.getElementById('reforge-target-preview').innerHTML = '';
    document.getElementById('reforge-sac-preview').innerHTML = '';
  }
  if (nextView !== 'arena' && arenaControllers.length > 0) {
    arenaControllers.forEach((c) => c.destroy());
    arenaControllers = [];
    document.getElementById('arena-roster').innerHTML = '';
    document.getElementById('fighter-left').innerHTML = '';
    document.getElementById('fighter-right').innerHTML = '';
  }
}

// Navigation
let currentView = 'shop';
document.querySelectorAll('.nav-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    const nextView = tab.dataset.view;
    if (nextView === currentView) return;
    currentView = nextView;
    teardownInactiveViews(currentView);

    document.querySelectorAll('.nav-tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`view-${currentView}`).classList.add('active');

    if (currentView === 'binder') {
      binderLimit = BINDER_PAGE_SIZE;
      renderBinderView();
    }
    if (currentView === 'grading') {
      gradingLimit = GRADING_PAGE_SIZE;
      renderGradingView();
    }
    if (currentView === 'forge') renderForgeView();
    if (currentView === 'arena') renderArenaView();
    if (currentView === 'upgrades') renderUpgradesView();
  });
});

// Theme toggle (Dark / Light persisted in localStorage)
const THEME_KEY = 'holo_card_shop_theme';
const btnTheme = document.getElementById('btn-theme');
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  if (btnTheme) {
    btnTheme.textContent = theme === 'light' ? '🌙' : '☀️';
    btnTheme.title = theme === 'light' ? '切换到深色模式' : '切换到浅色模式';
  }
  localStorage.setItem(THEME_KEY, theme);
}
applyTheme(localStorage.getItem(THEME_KEY) || 'dark');
if (btnTheme) {
  btnTheme.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    applyTheme(next);
  });
}

document.getElementById('btn-sound').addEventListener('click', (e) => {
  sound.enabled = !sound.enabled;
  e.currentTarget.textContent = sound.enabled ? '🔊' : '🔇';
});

document.getElementById('btn-next-day').addEventListener('click', () => {
  state.day += 1;
  state.trendIndex = (state.trendIndex + 1) % MARKET_TRENDS.length;
  state.buyerOrder = generateBuyerOrder(state.day);
  state.walkIn = generateWalkInOffer(state);
  toast(`📅 进入第 ${state.day} 天，市场行情与进店来客已刷新！`);
  persistAndRefresh();
  if (currentView === 'binder') renderBinderView();
});

document.getElementById('btn-bailout').addEventListener('click', () => {
  state.money += 100;
  toast('🆘 已领取 ¥100 店铺周转补贴，东山再起！');
  persistAndRefresh();
});

// ============================================================================
// 5. Buyer Order Banner (High-Premium Instant Sale)
// ============================================================================

function findBestOrderMatch() {
  const spec = getBuyerOrderSpec(state.buyerOrder);
  const candidates = state.inventory.filter((c) => {
    if (state.showcaseIds.includes(c.uid)) return false;
    return spec.match(c, getCardTemplate(c.cardId));
  });
  if (candidates.length === 0) return null;
  // Pick highest value match for maximum payout
  candidates.sort((a, b) => computeCardValue(b, state).value - computeCardValue(a, state).value);
  return { card: candidates[0], spec };
}

function renderOrderBanner() {
  const spec = getBuyerOrderSpec(state.buyerOrder);
  const avatarMatch = spec.buyer.match(/^(\S+)\s+(.*)$/);
  const avatarEl = document.getElementById('order-avatar');
  if (avatarEl && avatarMatch) {
    avatarEl.textContent = avatarMatch[1];
    document.getElementById('order-buyer').textContent = avatarMatch[2];
  } else {
    document.getElementById('order-buyer').textContent = spec.buyer;
  }
  document.getElementById('order-desc').textContent = spec.desc;

  const btn = document.getElementById('btn-fulfill-order');
  const match = findBestOrderMatch();
  if (match) {
    const baseVal = computeCardValue(match.card, state).value;
    const payout = Math.round(baseVal * spec.mult);
    const tpl = getCardTemplate(match.card.cardId);
    btn.disabled = false;
    btn.textContent = `⚡ 出货「${tpl.name}」赚 ¥${payout}`;
  } else {
    btn.disabled = true;
    btn.textContent = '暂无可售匹配卡（展柜中除外）';
  }
}

document.getElementById('btn-fulfill-order').addEventListener('click', () => {
  const match = findBestOrderMatch();
  if (!match) return;
  const baseVal = computeCardValue(match.card, state).value;
  const payout = Math.round(baseVal * match.spec.mult);

  state.inventory = state.inventory.filter((c) => c.uid !== match.card.uid);
  state.money += payout;
  state.totalEarned += payout;
  state.buyerOrder = generateBuyerOrder(state.day + Math.floor(Math.random() * 5));

  sound.playReveal(4);
  fx.burst(window.innerWidth / 2, 120, 55, ['#fbbf24', '#34d399', '#ffffff']);
  toast(`🎉 订单成交！血赚 ¥${payout}，新金主已进场！`);
  persistAndRefresh();
  if (currentView === 'binder') renderBinderView();
});

document.getElementById('btn-skip-order').addEventListener('click', () => {
  state.buyerOrder = generateBuyerOrder(state.day + Math.floor(Math.random() * 5) + 1);
  persistAndRefresh();
});

// ============================================================================
// 6. View 1: Pack Shop & Interactive Rip Stage
// ============================================================================

let pendingPack = null; // { pack, cost }
let currentPulledCards = [];
let revealedCount = 0;
let ripControllers = [];

const packShelfEl = document.getElementById('pack-shelf');
const ripEmptyEl = document.getElementById('rip-empty');
const packWrapperEl = document.getElementById('pack-wrapper');
const boosterPackEl = document.getElementById('booster-pack');
const packSealEl = document.getElementById('pack-seal');
const packBodyEl = document.getElementById('pack-body');
const tearProgressEl = document.getElementById('tear-progress');
const cardsStageEl = document.getElementById('cards-stage');
const cardsGridEl = document.getElementById('cards-grid');
const profitBannerEl = document.getElementById('profit-banner');
const btnSellBulk = document.getElementById('btn-sell-bulk');
const btnBuyAgain = document.getElementById('btn-buy-again');

let packShelfBuilt = false;
const packShelfButtons = [];

function initPackShelf() {
  if (packShelfBuilt) return;
  packShelfBuilt = true;
  packShelfEl.innerHTML = '';
  const packMeta = {
    classic: { icon: '✦', code: 'SER.01', glow: 'rgba(56, 189, 248, 0.22)' },
    gilded: { icon: '♛', code: 'GOLD.02', glow: 'rgba(245, 196, 81, 0.26)' },
    oracle: { icon: '❖', code: 'MYTH.03', glow: 'rgba(244, 114, 182, 0.28)' },
  };
  PACK_CATALOG.forEach((pack) => {
    const meta = packMeta[pack.id] || packMeta.classic;
    const card = document.createElement('div');
    card.className = 'pack-offer';
    card.style.setProperty('--pack-glow', meta.glow);
    card.innerHTML = `
      <div class="mini-pack" style="--pack-bg:${pack.gradient}">
        <div class="mini-pack__sheen"></div>
        <div class="mini-pack__emblem">${meta.icon}</div>
        <span class="mini-pack__code">${meta.code}</span>
      </div>
      <div class="pack-offer__body">
        <div class="pack-offer__top">
          <span class="pack-offer__badge">${pack.badge}</span>
          <span class="pack-offer__price">¥${pack.price}</span>
        </div>
        <div class="pack-offer__name">${pack.name}</div>
        <div class="pack-offer__desc">${pack.desc}</div>
        <button class="btn"></button>
      </div>
    `;
    const btn = card.querySelector('button');
    btn.addEventListener('click', () => buyPack(pack));
    packShelfButtons.push({ pack, btn, lastCanBuy: null });
    packShelfEl.appendChild(card);
  });
}

function renderPackShelf() {
  if (!packShelfBuilt) initPackShelf();
  for (const entry of packShelfButtons) {
    const canBuy = state.money >= entry.pack.price;
    if (entry.lastCanBuy === canBuy) continue;
    entry.lastCanBuy = canBuy;
    entry.btn.disabled = !canBuy;
    entry.btn.classList.toggle('btn--gold', canBuy);
    entry.btn.textContent = canBuy
      ? `进货撕包 · ¥${entry.pack.price}`
      : `金币不足 (需 ¥${entry.pack.price})`;
  }
}

function buyPack(pack, isFree = false) {
  const actualCost = isFree ? 0 : pack.price;
  if (!isFree && state.money < pack.price) {
    toast('💰 金币不足，先去卡册卖几张卡或去擂台赛赚赏金吧！');
    return;
  }

  state.money -= actualCost;
  state.packsOpened += 1;
  pendingPack = { pack, cost: actualCost, isFree };
  persistAndRefresh();

  // Reset stage to show physical booster pack
  ripControllers.forEach((c) => c.destroy());
  ripControllers = [];
  ripEmptyEl.style.display = 'none';
  cardsStageEl.classList.remove('active');
  profitBannerEl.classList.remove('active', 'win', 'loss');
  btnSellBulk.style.display = 'none';
  btnBuyAgain.style.display = 'none';

  packBodyEl.style.background = pack.gradient;
  document.getElementById('pack-stage-title').textContent = pack.name;
  document.getElementById('pack-stage-sub').textContent = `${pack.en} · 5 张全息卡`;

  boosterPackEl.classList.remove('ripping', 'ripped');
  tearProgressEl.style.width = '0%';
  packWrapperEl.classList.add('active');
}

// Pack hover tilt & swipe-to-rip (cached rect to avoid per-move reflow)
let boosterPackRect = null;
boosterPackEl.addEventListener('pointerenter', () => {
  boosterPackRect = boosterPackEl.getBoundingClientRect();
}, { passive: true });

boosterPackEl.addEventListener('pointermove', (e) => {
  if (boosterPackEl.classList.contains('ripping')) return;
  const rect = boosterPackRect || (boosterPackRect = boosterPackEl.getBoundingClientRect());
  if (!rect.width || !rect.height) return;
  const x = (e.clientX - rect.left) / rect.width;
  const y = (e.clientY - rect.top) / rect.height;
  boosterPackEl.style.setProperty('--px', `${(x * 100).toFixed(1)}%`);
  boosterPackEl.style.setProperty('--py', `${(y * 100).toFixed(1)}%`);
  boosterPackEl.style.setProperty('--rx', `${((x - 0.5) * -22).toFixed(1)}deg`);
  boosterPackEl.style.setProperty('--ry', `${((y - 0.5) * 18).toFixed(1)}deg`);
}, { passive: true });

boosterPackEl.addEventListener('pointerleave', () => {
  boosterPackRect = null;
  boosterPackEl.style.setProperty('--rx', '0deg');
  boosterPackEl.style.setProperty('--ry', '0deg');
}, { passive: true });

let draggingTear = false;
let tearStartX = 0;

packSealEl.addEventListener('pointerdown', (e) => {
  if (boosterPackEl.classList.contains('ripping')) return;
  draggingTear = true;
  tearStartX = e.clientX;
  packSealEl.setPointerCapture(e.pointerId);
});

packSealEl.addEventListener('pointermove', (e) => {
  if (!draggingTear) return;
  const dx = Math.max(0, e.clientX - tearStartX);
  const pct = Math.min(100, (dx / 145) * 100);
  tearProgressEl.style.width = `${pct}%`;
  if (pct > 15 && Math.random() < 0.35) {
    fx.burst(e.clientX, e.clientY, 4, ['#fef08a', '#38bdf8', '#f472b6']);
  }
  if (pct >= 88) {
    draggingTear = false;
    ripPendingPack();
  }
});

packSealEl.addEventListener('pointerup', () => {
  if (!draggingTear) return;
  draggingTear = false;
  tearProgressEl.style.width = '0%';
});

boosterPackEl.addEventListener('click', () => {
  if (!boosterPackEl.classList.contains('ripping')) ripPendingPack();
});

function ripPendingPack() {
  if (!pendingPack || boosterPackEl.classList.contains('ripping')) return;
  boosterPackEl.classList.add('ripping', 'ripped');
  tearProgressEl.style.width = '100%';
  sound.playRip();

  currentPulledCards = rollPackInstances(pendingPack.pack.id, state);
  revealedCount = 0;

  if (currentPulledCards.isGodPack) {
    state.godPacksFound = (state.godPacksFound || 0) + 1;
    toast('🌈 传说触发！隐藏神包 GOD PACK！5 张全员 SSR+ 稀有工艺！');
  }

  // Immediately add to inventory & dex so progress is never lost
  currentPulledCards.forEach((c) => {
    state.inventory.unshift(c);
    if (!state.discoveredIds.includes(c.cardId)) {
      state.discoveredIds.push(c.cardId);
    }
  });
  persistAndRefresh();

  const maxTier = Math.max(...currentPulledCards.map((c) => RARITY_CONFIG[getCardTemplate(c.cardId).rarity].tier));
  const rect = boosterPackEl.getBoundingClientRect();
  fx.burst(
    rect.left + rect.width / 2,
    rect.top + 60,
    currentPulledCards.isGodPack ? 140 : maxTier >= 4 ? 95 : 46,
    currentPulledCards.isGodPack
      ? ['#f472b6', '#fbbf24', '#38bdf8', '#34d399', '#c084fc', '#ffffff']
      : maxTier >= 4
      ? ['#fbbf24', '#f472b6', '#ffffff']
      : ['#38bdf8', '#c084fc', '#ffffff']
  );
  if (currentPulledCards.isGodPack || maxTier >= 4) {
    triggerFlash(currentPulledCards.isGodPack || maxTier === 5 ? 'rgba(244,114,182,0.58)' : 'rgba(251,191,36,0.5)');
    triggerShake();
  }

  setTimeout(() => {
    packWrapperEl.classList.remove('active');
    renderPulledCardsStage();
  }, 440);
}

function renderPulledCardsStage() {
  ripControllers.forEach((c) => c.destroy());
  ripControllers = [];
  cardsGridEl.innerHTML = '';
  cardsStageEl.classList.add('active');

  currentPulledCards.forEach((cardInst, idx) => {
    const tpl = getCardTemplate(cardInst.cardId);
    const rarityCfg = RARITY_CONFIG[tpl.rarity];
    const foilInfo = getFoilInfo(cardInst.foil);
    const { value, trendActive } = computeCardValue(cardInst, state);

    const slot = document.createElement('div');
    slot.className = 'card-slot unflipped';
    slot.dataset.tier = String(rarityCfg.tier);
    slot.style.animationDelay = `${idx * 85}ms`;

    const { root, holo } = createCardElement(cardInst, { flipped: true, withSlab: false });
    ripControllers.push(new HoloCardController(holo));

    const meta = document.createElement('div');
    meta.className = 'card-meta';
    meta.innerHTML = `<span>点击翻开 · #${idx + 1}</span>`;

    const reveal = () => {
      if (!slot.classList.contains('unflipped')) {
        openInspectModal(cardInst);
        return;
      }

      slot.classList.remove('unflipped');
      holo.classList.remove('is-flipped');

      const animClass =
        rarityCfg.tier >= 4 ? 'flip-anim-epic' : rarityCfg.tier === 3 ? 'flip-anim-ssr' : 'flip-anim-normal';
      const impactDelay = rarityCfg.tier >= 4 ? 540 : rarityCfg.tier === 3 ? 360 : 200;
      const animDur = rarityCfg.tier >= 4 ? 1140 : rarityCfg.tier === 3 ? 850 : 600;

      holo.classList.add('is-flipping', animClass);
      sound.playFlip();

      setTimeout(() => holo.classList.remove('is-flipping'), Math.max(impactDelay + 120, animDur - 120));

      setTimeout(() => {
        sound.playReveal(rarityCfg.tier);

        const ring = document.createElement('div');
        ring.className = 'reveal-ring';
        ring.style.setProperty('--ring-color', rarityCfg.color);
        slot.appendChild(ring);
        setTimeout(() => ring.remove(), 700);

        const r = holo.getBoundingClientRect();
        fx.burst(
          r.left + r.width / 2,
          r.top + r.height / 2,
          rarityCfg.particles,
          rarityCfg.tier >= 4 ? ['#fbbf24', '#f472b6', '#38bdf8', '#ffffff'] : [rarityCfg.color, '#ffffff']
        );
        spawnFloatText(
          `¥${value}${trendActive ? ' 🔥' : ''}`,
          r.left + r.width / 2,
          r.top + 16,
          value >= 250 ? 'gold' : 'plus'
        );
        if (rarityCfg.shake) {
          triggerShake();
          triggerFlash(rarityCfg.glow);
        }

        meta.innerHTML = `
          <span class="tag" style="background:${rarityCfg.color}28;color:${rarityCfg.color}">${tpl.rarity}</span>
          <span class="tag" style="background:${foilInfo.color}24;color:${foilInfo.color}">${foilInfo.name}</span>
          <span class="price-tag">¥${value}${trendActive ? ' 🔥' : ''}</span>
        `;

        revealedCount += 1;
        if (revealedCount >= currentPulledCards.length) {
          showPackProfitSummary();
        }
      }, impactDelay);
    };

    holo.addEventListener('click', reveal);
    slot._reveal = reveal;
    slot.appendChild(root);
    slot.appendChild(meta);
    cardsGridEl.appendChild(slot);
  });
}

function showPackProfitSummary() {
  if (!pendingPack) return;
  const totalVal = currentPulledCards.reduce((sum, c) => sum + computeCardValue(c, state).value, 0);
  const diff = totalVal - pendingPack.cost;
  const isWin = diff >= 0;

  const isGod = Boolean(currentPulledCards.isGodPack);
  profitBannerEl.className = `profit-banner active ${isGod ? 'godpack' : isWin ? 'win' : 'loss'}`;
  profitBannerEl.innerHTML = `
    <span>${isGod ? '🌈 GOD PACK 神包降临！' : ''}本包总估值：<strong>¥${totalVal}</strong>（成本 ¥${pendingPack.cost}）</span>
    <span>${isWin ? `🔥 血赚 +¥${diff}！` : `💧 小亏 -¥${Math.abs(diff)}`}</span>
  `;

  btnSellBulk.style.display = 'inline-block';
  btnBuyAgain.style.display = 'inline-block';
  btnBuyAgain.textContent = `🔁 再拆一包「${pendingPack.pack.name}」(¥${pendingPack.pack.price})`;
  btnBuyAgain.disabled = state.money < pendingPack.pack.price;
}

document.getElementById('btn-flip-all').addEventListener('click', () => {
  const unflipped = Array.from(cardsGridEl.querySelectorAll('.card-slot.unflipped'));
  unflipped.forEach((slot, i) => {
    setTimeout(() => slot._reveal && slot._reveal(), i * 220);
  });
});

btnSellBulk.addEventListener('click', () => {
  const uids = new Set(currentPulledCards.map((c) => c.uid));
  let soldCount = 0;
  let earned = 0;
  state.inventory = state.inventory.filter((c) => {
    if (!uids.has(c.uid) || state.showcaseIds.includes(c.uid)) return true;
    const { value } = computeCardValue(c, state);
    if (value < 80) {
      soldCount += 1;
      earned += value;
      return false;
    }
    return true;
  });

  if (soldCount === 0) {
    toast('本包没有低于 ¥80 的低价卡，全是好货！');
    return;
  }

  state.money += earned;
  state.totalEarned += earned;
  sound.playReveal(2);
  toast(`💸 一键卖出 ${soldCount} 张低价卡，回血 ¥${earned}！`);
  btnSellBulk.style.display = 'none';
  persistAndRefresh();
  if (pendingPack) btnBuyAgain.disabled = state.money < pendingPack.cost;
});

btnBuyAgain.addEventListener('click', () => {
  if (pendingPack) buyPack(pendingPack.pack);
});

// ============================================================================
// 7. View 2: Binder & Showcase
// ============================================================================

const BINDER_PAGE_SIZE = 24;
let binderFilter = 'all';
let binderLimit = BINDER_PAGE_SIZE;
let binderControllers = [];

document.querySelectorAll('#binder-filters [data-filter]').forEach((btn) => {
  btn.addEventListener('click', () => {
    binderFilter = btn.dataset.filter;
    binderLimit = BINDER_PAGE_SIZE;
    document.querySelectorAll('#binder-filters [data-filter]').forEach((b) => b.classList.remove('btn--primary'));
    btn.classList.add('btn--primary');
    renderBinderView();
  });
});

document.getElementById('btn-sell-all-low').addEventListener('click', () => {
  let sold = 0;
  let earned = 0;
  state.inventory = state.inventory.filter((c) => {
    if (state.showcaseIds.includes(c.uid)) return true;
    const { value } = computeCardValue(c, state);
    if (value < 60) {
      sold += 1;
      earned += value;
      return false;
    }
    return true;
  });
  if (sold === 0) {
    toast('没有低于 ¥60 的可卖低价卡');
    return;
  }
  state.money += earned;
  state.totalEarned += earned;
  toast(`💸 清仓卖出 ${sold} 张低价卡，到账 ¥${earned}`);
  persistAndRefresh();
  renderBinderView();
});

function renderBinderView() {
  binderControllers.forEach((c) => c.destroy());
  binderControllers = [];

  const cap = getShowcaseCapacity(state);
  const showcaseCards = state.showcaseIds
    .map((uid) => state.inventory.find((c) => c.uid === uid))
    .filter(Boolean);

  document.getElementById('showcase-used').textContent = showcaseCards.length;
  document.getElementById('showcase-cap').textContent = cap;

  const synStrip = document.getElementById('showcase-synergies');
  if (synStrip) {
    const activeSyns = new Set(getActiveShowcaseSynergies(state).map((s) => s.id));
    synStrip.innerHTML = SHOWCASE_SYNERGIES.map((syn) => {
      const on = activeSyns.has(syn.id);
      return `<span class="synergy-pill${on ? ' active' : ''}" title="${syn.desc}">${syn.name} +${Math.round(syn.bonus * 100)}%${on ? ' ✓' : ''}</span>`;
    }).join('');
  }

  const showcaseGrid = document.getElementById('showcase-grid');
  showcaseGrid.innerHTML = '';
  showcaseCards.forEach((c) => showcaseGrid.appendChild(createOwnedCardTile(c, true)));
  for (let i = showcaseCards.length; i < cap; i++) {
    const emptySlot = document.createElement('div');
    emptySlot.className = 'showcase-empty-slot';
    emptySlot.innerHTML = `
      <div style="font-size:24px;opacity:0.55">✦</div>
      <div style="font-weight:700;color:#94a3b8">空展位 #${i + 1}</div>
      <div>从下方卡册点「放进展柜」<br/>自动赚取门票收益</div>
    `;
    showcaseGrid.appendChild(emptySlot);
  }

  // Filter & sort binder
  let list = state.inventory.filter((c) => !state.showcaseIds.includes(c.uid));
  if (binderFilter === 'raw') list = list.filter((c) => !c.grade);
  if (binderFilter === 'graded') list = list.filter((c) => Boolean(c.grade));

  list.sort((a, b) => computeCardValue(b, state).value - computeCardValue(a, state).value);

  const totalVal = state.inventory.reduce((s, c) => s + computeCardValue(c, state).value, 0);
  document.getElementById('binder-total').textContent = state.inventory.length;
  document.getElementById('binder-value').textContent = totalVal.toLocaleString();

  const binderGrid = document.getElementById('binder-grid');
  binderGrid.innerHTML = '';
  if (list.length === 0) {
    binderGrid.innerHTML = `<div style="color:#94a3b8;font-size:13px;grid-column:1/-1">当前筛选下没有卡牌，快去「进货拆包」开几包吧！</div>`;
  } else {
    const frag = document.createDocumentFragment();
    const visible = list.slice(0, binderLimit);
    visible.forEach((c) => frag.appendChild(createOwnedCardTile(c, false)));
    if (list.length > binderLimit) {
      const moreWrap = document.createElement('div');
      moreWrap.style.cssText = 'grid-column:1/-1;display:flex;justify-content:center;padding:8px 0';
      const moreBtn = document.createElement('button');
      moreBtn.className = 'btn btn--primary';
      moreBtn.textContent = `加载更多卡牌（还有 ${list.length - binderLimit} 张）`;
      moreBtn.addEventListener('click', () => {
        binderLimit += BINDER_PAGE_SIZE;
        renderBinderView();
      });
      moreWrap.appendChild(moreBtn);
      frag.appendChild(moreWrap);
    }
    binderGrid.appendChild(frag);
  }
}

function createOwnedCardTile(cardInst, inShowcase) {
  const tpl = getCardTemplate(cardInst.cardId);
  const foil = getFoilInfo(cardInst.foil);
  const { value, trendActive } = computeCardValue(cardInst, state);

  const item = document.createElement('div');
  item.className = 'owned-card-item';

  const { root, holo } = createCardElement(cardInst, {
    flipped: false,
    withSlab: true,
    compact: !inShowcase,
    includeBack: false,
  });
  binderControllers.push(new HoloCardController(holo));
  holo.addEventListener('click', () => openInspectModal(cardInst));
  item.appendChild(root);

  const info = document.createElement('div');
  info.className = 'owned-card__info';
  info.innerHTML = `
    <div class="owned-card__row">
      <strong style="color:${foil.color}">${foil.name}</strong>
      <span class="price-tag">¥${value}${trendActive ? ' 🔥' : ''}</span>
    </div>
    <div class="owned-card__row" style="color:#94a3b8;font-size:11px">
      <span>${cardInst.grade ? `已封装 PSA ${cardInst.grade}` : `未评级 · 潜力:${cardInst.rawPotential}`}</span>
      <span>${cardInst.serial ? `#${String(cardInst.serial).padStart(3, '0')}` : ''}</span>
    </div>
  `;
  item.appendChild(info);

  const actions = document.createElement('div');
  actions.className = 'owned-card__actions';

  if (inShowcase) {
    const btnRemove = document.createElement('button');
    btnRemove.className = 'btn btn--sm';
    btnRemove.style.gridColumn = '1 / -1';
    btnRemove.textContent = '撤下展柜';
    btnRemove.addEventListener('click', () => {
      state.showcaseIds = state.showcaseIds.filter((id) => id !== cardInst.uid);
      persistAndRefresh();
      renderBinderView();
    });
    actions.appendChild(btnRemove);
  } else {
    const btnShow = document.createElement('button');
    btnShow.className = 'btn btn--sm';
    btnShow.textContent = '放进展柜';
    btnShow.addEventListener('click', () => {
      if (state.showcaseIds.length >= getShowcaseCapacity(state)) {
        toast('展柜已满！请先撤下旧卡或在「升级」里扩充展位');
        return;
      }
      state.showcaseIds.push(cardInst.uid);
      toast(`🏛️ 「${tpl.name}」已上架全息展柜！`);
      persistAndRefresh();
      renderBinderView();
    });

    const btnSell = document.createElement('button');
    btnSell.className = 'btn btn--sm btn--green';
    btnSell.textContent = `卖 ¥${value}`;
    btnSell.addEventListener('click', () => {
      state.inventory = state.inventory.filter((c) => c.uid !== cardInst.uid);
      state.money += value;
      state.totalEarned += value;
      sound.playFlip();
      toast(`💰 卖出「${tpl.name}」到账 ¥${value}`);
      persistAndRefresh();
      renderBinderView();
    });

    actions.appendChild(btnShow);
    actions.appendChild(btnSell);

    if (value >= 80) {
      const btnAuc = document.createElement('button');
      btnAuc.className = 'btn btn--sm btn--gold';
      btnAuc.style.gridColumn = cardInst.grade ? '1 / -1' : '';
      btnAuc.textContent = '🔨 送拍搏高价';
      btnAuc.addEventListener('click', () => openAuctionModal(cardInst));
      actions.appendChild(btnAuc);
    }

    if (!cardInst.grade) {
      const btnGoGrade = document.createElement('button');
      btnGoGrade.className = 'btn btn--sm btn--primary';
      btnGoGrade.style.gridColumn = value >= 80 ? '' : '1 / -1';
      btnGoGrade.textContent = '🔬 PSA 评级';
      btnGoGrade.addEventListener('click', () => {
        selectedGradeUid = cardInst.uid;
        document.querySelector('.nav-tab[data-view="grading"]').click();
      });
      actions.appendChild(btnGoGrade);
    }
  }

  item.appendChild(actions);
  return item;
}

// ============================================================================
// 8. View 3: PSA Grading Lab
// ============================================================================

const GRADING_PAGE_SIZE = 24;
let selectedGradeUid = null;
let gradingLimit = GRADING_PAGE_SIZE;
let gradingControllers = [];
let isGradingBusy = false;

const gradingPreviewEl = document.getElementById('grading-preview');
const gradingInfoEl = document.getElementById('grading-info');
const btnGradeStd = document.getElementById('btn-grade-std');
const btnGradePro = document.getElementById('btn-grade-pro');

function renderGradingView() {
  gradingControllers.forEach((c) => c.destroy());
  gradingControllers = [];

  const rawCards = state.inventory
    .filter((c) => !c.grade)
    .sort((a, b) => computeCardValue(b, state).value - computeCardValue(a, state).value);

  const selected = state.inventory.find((c) => c.uid === selectedGradeUid);
  gradingPreviewEl.innerHTML = '';

  if (selected) {
    const { root, holo } = createCardElement(selected, { flipped: false, withSlab: true, includeBack: false });
    gradingPreviewEl.appendChild(root);
    gradingControllers.push(new HoloCardController(holo, { orbit: true }));

    const { value } = computeCardValue(selected, state);
    if (selected.grade) {
      gradingInfoEl.innerHTML = `✅ 封装完成！<strong>PSA ${selected.grade}</strong> · 当前估值 <strong style="color:#fde68a">¥${value}</strong>`;
      btnGradeStd.disabled = true;
      btnGradePro.disabled = true;
    } else {
      gradingInfoEl.innerHTML = `裸卡估值 <strong>¥${value}</strong> · 品相潜力：<strong style="color:#38bdf8">${selected.rawPotential}</strong><br/>若中 PSA 10 预计飙升至 <strong style="color:#fde68a">¥${Math.round(value * 4.5)}</strong>！`;
      btnGradeStd.disabled = isGradingBusy || state.money < 60;
      btnGradePro.disabled = isGradingBusy || state.money < 150;
    }
  } else {
    gradingPreviewEl.innerHTML = `
      <div style="aspect-ratio:0.72;border:1.5px dashed rgba(148,163,184,0.35);border-radius:14px;display:grid;place-items:center;color:#94a3b8;font-size:13px;text-align:center;padding:16px">
        从右侧选一张「未评级」卡牌<br/>放上检测台
      </div>`;
    gradingInfoEl.innerHTML = `PSA 10 满分价值 <strong>×4.5</strong> · PSA 9 <strong>×2.1</strong> · PSA 6~7 可能贬值！`;
    btnGradeStd.disabled = true;
    btnGradePro.disabled = true;
  }

  const candGrid = document.getElementById('grading-candidates');
  candGrid.innerHTML = '';
  if (rawCards.length === 0) {
    candGrid.innerHTML = `<div style="color:#94a3b8;font-size:13px;grid-column:1/-1">没有待评级的裸卡，去拆几包新卡吧！</div>`;
    return;
  }

  const frag = document.createDocumentFragment();
  rawCards.slice(0, gradingLimit).forEach((c) => {
    const tpl = getCardTemplate(c.cardId);
    const foil = getFoilInfo(c.foil);
    const { value } = computeCardValue(c, state);
    const box = document.createElement('div');
    box.className = 'owned-card-item';
    if (c.uid === selectedGradeUid) {
      box.style.borderColor = '#38bdf8';
    }
    const { root, holo } = createCardElement(c, {
      flipped: false,
      withSlab: false,
      compact: true,
      includeBack: false,
    });
    gradingControllers.push(new HoloCardController(holo));
    box.appendChild(root);

    const meta = document.createElement('div');
    meta.className = 'owned-card__info';
    meta.innerHTML = `
      <div class="owned-card__row">
        <strong style="color:${foil.color}">${foil.name}</strong>
        <span class="price-tag">¥${value}</span>
      </div>
      <div class="owned-card__row" style="color:#94a3b8;font-size:11px">
        <span>${tpl.name}</span>
        <span>潜力:${c.rawPotential}</span>
      </div>
    `;
    box.appendChild(meta);

    const pickBtn = document.createElement('button');
    pickBtn.className = 'btn btn--sm btn--primary';
    pickBtn.textContent = c.uid === selectedGradeUid ? '✓ 已在检测台' : '放上检测台';
    pickBtn.addEventListener('click', () => {
      selectedGradeUid = c.uid;
      renderGradingView();
    });
    box.appendChild(pickBtn);
    frag.appendChild(box);
  });

  if (rawCards.length > gradingLimit) {
    const moreWrap = document.createElement('div');
    moreWrap.style.cssText = 'grid-column:1/-1;display:flex;justify-content:center;padding:8px 0';
    const moreBtn = document.createElement('button');
    moreBtn.className = 'btn btn--primary';
    moreBtn.textContent = `加载更多裸卡（还有 ${rawCards.length - gradingLimit} 张）`;
    moreBtn.addEventListener('click', () => {
      gradingLimit += GRADING_PAGE_SIZE;
      renderGradingView();
    });
    moreWrap.appendChild(moreBtn);
    frag.appendChild(moreWrap);
  }
  candGrid.appendChild(frag);
}

function runGrading(mode) {
  const cost = mode === 'premium' ? 150 : 60;
  const card = state.inventory.find((c) => c.uid === selectedGradeUid);
  if (!card || card.grade || isGradingBusy || state.money < cost) return;

  isGradingBusy = true;
  state.money -= cost;
  persistAndRefresh();

  const gradeDialEl = document.getElementById('grade-dial');
  const oldVal = computeCardValue(card, state).value;
  btnGradeStd.disabled = true;
  btnGradePro.disabled = true;
  gradingPreviewEl.classList.add('scanning');
  gradingInfoEl.innerHTML = '激光扫描居中度、边角磨损与镭射表面中...';
  sound.playFlip();

  // Suspenseful grade dial roll
  const rollInterval = setInterval(() => {
    const fakeGrade = 6 + Math.floor(Math.random() * 5);
    if (gradeDialEl) gradeDialEl.textContent = `PSA ${fakeGrade}`;
  }, 75);

  setTimeout(() => {
    clearInterval(rollInterval);
    gradingPreviewEl.classList.remove('scanning');
    const grade = gradeCardInstance(card, mode, state);
    card.grade = grade;
    isGradingBusy = false;

    const newVal = computeCardValue(card, state).value;
    if (gradeDialEl) {
      gradeDialEl.textContent = grade === 10 ? '★ PSA 10 ★' : `PSA ${grade}`;
    }
    persistAndRefresh();
    renderGradingView();

    const r = gradingPreviewEl.getBoundingClientRect();
    if (grade === 10) {
      sound.playReveal(5);
      triggerFlash('rgba(251,191,36,0.6)');
      triggerShake();
      fx.burst(r.left + r.width / 2, r.top + r.height / 2, 130, ['#fbbf24', '#fef08a', '#f472b6', '#ffffff']);
      toast(`🏆 炸裂！开出 PSA 10 GEM MINT！身价 ¥${oldVal} → ¥${newVal}`);
    } else if (grade === 9) {
      sound.playReveal(3);
      fx.burst(r.left + r.width / 2, r.top + r.height / 2, 55, ['#38bdf8', '#c084fc', '#ffffff']);
      toast(`✨ 漂亮！开出 PSA 9 MINT！身价 ¥${oldVal} → ¥${newVal}`);
    } else {
      sound.playReveal(1);
      toast(`开出 PSA ${grade}，身价变为 ¥${newVal}`);
    }
  }, 1050);
}

btnGradeStd.addEventListener('click', () => runGrading('standard'));
btnGradePro.addEventListener('click', () => runGrading('premium'));

// ============================================================================
// 9. View 4: Upgrades & Museum Dex
// ============================================================================

function renderUpgradesView() {
  const upGrid = document.getElementById('upgrades-grid');
  upGrid.innerHTML = '';

  UPGRADES.forEach((up) => {
    const lvl = state.upgrades[up.id] || 0;
    const isMax = lvl >= up.maxLevel;
    const cost = getUpgradeCost(up.id, lvl);
    const canBuy = !isMax && state.money >= cost;

    const barsHtml = Array.from({ length: up.maxLevel }, (_, i) =>
      `<span class="upgrade-bar${i < lvl ? ' filled' : ''}"></span>`
    ).join('');

    const card = document.createElement('div');
    card.className = 'upgrade-card';
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <strong>${up.name}</strong>
        <span class="tag" style="background:rgba(56,189,248,0.16);color:#7dd3fc">Lv.${lvl} / ${up.maxLevel}</span>
      </div>
      <div class="upgrade-bars">${barsHtml}</div>
      <div style="font-size:12.5px;color:#94a3b8;line-height:1.45;flex:1">${up.desc}</div>
      <button class="btn ${canBuy ? 'btn--gold' : ''}" ${canBuy ? '' : 'disabled'}>
        ${isMax ? '已满级 MAX' : `升级 · ¥${cost}`}
      </button>
    `;
    card.querySelector('button').addEventListener('click', () => {
      if (isMax || state.money < cost) return;
      state.money -= cost;
      state.upgrades[up.id] = lvl + 1;
      sound.playReveal(3);
      toast(`⬆️ ${up.name} 升至 Lv.${lvl + 1}！`);
      persistAndRefresh();
      renderUpgradesView();
    });
    upGrid.appendChild(card);
  });

  // Dex
  document.getElementById('dex-progress').textContent = state.discoveredIds.length;
  const dexTotalEl = document.getElementById('dex-total');
  if (dexTotalEl) dexTotalEl.textContent = CARD_POOL.length;
  const dexBonusPct = Math.round(getDexBonus(state) * 100);
  document.getElementById('dex-bonus-text').textContent = isDexComplete(state)
    ? `🏆 全图鉴 ${CARD_POOL.length}/${CARD_POOL.length} 已达成！已永久激活全店卡牌估值 +50%！`
    : `当前图鉴加成：+${dexBonusPct}%（10张 +10% · 25张 +20% · 45张 +30% · 集齐 ${CARD_POOL.length} 张 +50% 全店估值）`;

  const dexGrid = document.getElementById('dex-grid');
  dexGrid.innerHTML = '';
  const dexList = dexThemeFilter === 'all' ? CARD_POOL : CARD_POOL.filter((t) => t.theme === dexThemeFilter);
  const frag = document.createDocumentFragment();
  dexList.forEach((tpl) => {
    const owned = state.discoveredIds.includes(tpl.id);
    const rCfg = RARITY_CONFIG[tpl.rarity];
    const el = document.createElement('div');
    el.className = `dex-item${owned ? '' : ' locked'}`;
    el.innerHTML = `
      <img class="dex-thumb" src="${tpl.image}" alt="${tpl.name}" loading="lazy" decoding="async" />
      <div style="font-size:12.5px;font-weight:800">${owned ? tpl.name : '??? 未解锁'}</div>
      <div style="font-size:11px;color:${rCfg.color}">${tpl.rarity} · ${tpl.theme}系 · ${tpl.number}</div>
    `;
    frag.appendChild(el);
  });
  dexGrid.appendChild(frag);
}

let dexThemeFilter = 'all';
document.querySelectorAll('#dex-filters [data-dex-theme]').forEach((btn) => {
  btn.addEventListener('click', () => {
    dexThemeFilter = btn.dataset.dexTheme;
    document.querySelectorAll('#dex-filters [data-dex-theme]').forEach((b) => b.classList.remove('btn--primary'));
    btn.classList.add('btn--primary');
    renderUpgradesView();
  });
});

let resetArmed = false;
let resetArmTimer = null;
const btnResetSave = document.getElementById('btn-reset-save');
btnResetSave.addEventListener('click', () => {
  if (!resetArmed) {
    resetArmed = true;
    btnResetSave.textContent = '再次点击确认清空';
    clearTimeout(resetArmTimer);
    resetArmTimer = setTimeout(() => {
      resetArmed = false;
      btnResetSave.textContent = '重置存档';
    }, 3000);
    return;
  }
  resetArmed = false;
  btnResetSave.textContent = '重置存档';
  state = createInitialState();
  displayedMoney = state.money;
  selectedGradeUid = null;
  pendingPack = null;
  currentOpponent = null;
  selectedArenaUids = [];
  craftSelectedUids = [];
  reforgeTargetUid = null;
  reforgeSacUid = null;
  persistAndRefresh();
  renderUpgradesView();
  toast('存档已重置，祝新店开业大吉！');
});

// ============================================================================
// 10. 3D Inspect Modal
// ============================================================================

const inspectModal = document.getElementById('inspect-modal');
const inspectWrap = document.getElementById('inspect-wrap');
const inspectCaption = document.getElementById('inspect-caption');
let inspectCtrl = null;

function openInspectModal(cardInst, extraHtml = '') {
  if (inspectCtrl) inspectCtrl.destroy();
  inspectWrap.innerHTML = '';
  const { root, holo } = createCardElement(cardInst, { flipped: false, withSlab: true, includeBack: false });
  inspectWrap.appendChild(root);
  inspectCtrl = new HoloCardController(holo, { orbit: true });

  const tpl = getCardTemplate(cardInst.cardId);
  const foil = getFoilInfo(cardInst.foil);
  const { value } = computeCardValue(cardInst, state);
  const stats = computeBattleStats(cardInst);
  inspectCaption.innerHTML = `
    ${extraHtml ? `<div style="margin-bottom:6px;font-size:14px">${extraHtml}</div>` : ''}
    <strong>${tpl.name}</strong> · ${tpl.rarity} · ${foil.name}${cardInst.grade ? ` · PSA ${cardInst.grade}` : ' · 裸卡'} · 估值 <strong style="color:#fde68a">¥${value}</strong> · 战力 <strong style="color:#7dd3fc">${stats.power}</strong>
  `;
  inspectModal.classList.add('open');
}

function closeInspectModal() {
  inspectModal.classList.remove('open');
  if (inspectCtrl) {
    inspectCtrl.destroy();
    inspectCtrl = null;
  }
  inspectWrap.innerHTML = '';
}

document.getElementById('btn-close-inspect').addEventListener('click', closeInspectModal);
inspectModal.addEventListener('click', (e) => {
  if (e.target === inspectModal) closeInspectModal();
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeInspectModal();
    closeAuctionModal();
  }
});

// ============================================================================
// 11. Walk-In Customer Haggle (进店淘货 · 暗箱捡漏)
// ============================================================================

const walkInAvatarEl = document.getElementById('walkin-avatar');
const walkInSellerEl = document.getElementById('walkin-seller');
const walkInQuoteEl = document.getElementById('walkin-quote');
const walkInCluesEl = document.getElementById('walkin-clues');
const walkInPriceEl = document.getElementById('walkin-price');
const btnWalkInBuy = document.getElementById('btn-walkin-buy');
const btnWalkInHaggle = document.getElementById('btn-walkin-haggle');
const btnWalkInNext = document.getElementById('btn-walkin-next');

function renderWalkInPanel() {
  if (!walkInPriceEl) return;
  if (!state.walkIn) {
    state.walkIn = generateWalkInOffer(state);
  }
  const offer = state.walkIn;
  walkInAvatarEl.textContent = offer.avatar;
  walkInSellerEl.textContent = offer.sellerName;

  if (offer.status === 'walked') {
    walkInQuoteEl.textContent = '「太狠了！这价我宁愿留着自己收藏，走了！」（点右侧换一位来客）';
    walkInCluesEl.innerHTML = '';
    walkInPriceEl.textContent = '已离店';
    btnWalkInBuy.disabled = true;
    btnWalkInHaggle.disabled = true;
    btnWalkInHaggle.textContent = '砍价失败';
    return;
  }

  if (offer.status === 'bought') {
    walkInQuoteEl.textContent = '「痛快！祝老板开出好品相，下次有货再来找你！」';
    walkInCluesEl.innerHTML = '';
    walkInPriceEl.textContent = '已成交';
    btnWalkInBuy.disabled = true;
    btnWalkInHaggle.disabled = true;
    btnWalkInHaggle.textContent = '已成交';
    return;
  }

  walkInQuoteEl.textContent = `「${offer.quote}」`;
  walkInCluesEl.innerHTML = offer.clues.map((c) => `<span class="walkin-clue">🔍 ${c}</span>`).join('');
  walkInPriceEl.textContent = `¥${offer.askPrice}`;
  btnWalkInBuy.disabled = state.money < offer.askPrice;
  btnWalkInBuy.textContent =
    state.money >= offer.askPrice ? `当场拿下 · ¥${offer.askPrice}` : `金币不足 (需 ¥${offer.askPrice})`;
  btnWalkInHaggle.disabled = offer.hagglesLeft <= 0;
  btnWalkInHaggle.textContent = offer.hagglesLeft > 0 ? `砍价 (剩${offer.hagglesLeft}次)` : '底价不可再砍';
}

btnWalkInHaggle.addEventListener('click', () => {
  const offer = state.walkIn;
  if (!offer || offer.status !== 'active') return;
  const res = haggleWalkIn(offer);
  if (res.outcome === 'walked') {
    sound.playFlip();
    toast('💨 砍得太狠了！卖家脸色一变直接收卡走人！');
  } else if (res.outcome === 'success') {
    sound.playReveal(2);
    toast(`🤝 砍价成功！卖家松口降至 ¥${res.newPrice}（省了 ¥${res.saved}）`);
  }
  persistAndRefresh();
});

btnWalkInBuy.addEventListener('click', () => {
  const offer = state.walkIn;
  if (!offer || offer.status !== 'active') return;
  if (state.money < offer.askPrice) {
    toast('💰 金币不足，买不下这张神秘卡！');
    return;
  }
  const paid = offer.askPrice;
  state.money -= paid;
  offer.status = 'bought';

  const card = offer.card;
  state.inventory.unshift(card);
  if (!state.discoveredIds.includes(card.cardId)) {
    state.discoveredIds.push(card.cardId);
  }
  const { value: realVal } = computeCardValue(card, state);
  const diff = realVal - paid;

  sound.playReveal(diff >= 100 ? 4 : diff >= 0 ? 3 : 1);
  if (diff >= 100) {
    fx.burst(window.innerWidth / 2, window.innerHeight / 2, 85, ['#fbbf24', '#34d399', '#38bdf8', '#ffffff']);
    triggerFlash('rgba(251,191,36,0.45)');
  }
  const verdict =
    diff >= 0
      ? `<strong style="color:#6ee7b7">🎉 捡大漏！实付 ¥${paid}，当前估值 ¥${realVal}（净赚 +¥${diff}）</strong>`
      : `<strong style="color:#fda4af">💧 略微看走眼！实付 ¥${paid}，当前估值 ¥${realVal}（浮亏 -¥${Math.abs(diff)}）</strong>`;

  persistAndRefresh();
  openInspectModal(card, verdict);
});

btnWalkInNext.addEventListener('click', () => {
  state.walkIn = generateWalkInOffer(state);
  toast(`🚪 新顾客「${state.walkIn.sellerName}」推门进店了！`);
  persistAndRefresh();
});

// ============================================================================
// 12. Evening Auction House Modal (晚间全息拍卖行)
// ============================================================================

const auctionModal = document.getElementById('auction-modal');
const auctionCardWrap = document.getElementById('auction-card-wrap');
const auctionValHint = document.getElementById('auction-val-hint');
const auctionCurrentBidEl = document.getElementById('auction-current-bid');
const auctionLeaderEl = document.getElementById('auction-leader');
const auctionBiddersEl = document.getElementById('auction-bidders');
const auctionLogsEl = document.getElementById('auction-logs');
const btnAucShowcase = document.getElementById('btn-auc-showcase');
const btnAucHype = document.getElementById('btn-auc-hype');
const btnAucGavel = document.getElementById('btn-auc-gavel');

let auctionSession = null;
let auctionCtrl = null;

function openAuctionModal(cardInst) {
  if (state.showcaseIds.includes(cardInst.uid)) {
    toast('展柜中的锁定卡不能送拍，请先撤下展柜');
    return;
  }
  if (auctionCtrl) auctionCtrl.destroy();
  auctionSession = createAuctionSession(cardInst, state);

  auctionCardWrap.innerHTML = '';
  const { root, holo } = createCardElement(cardInst, { flipped: false, withSlab: true, includeBack: false });
  auctionCardWrap.appendChild(root);
  auctionCtrl = new HoloCardController(holo, { orbit: true });

  const tpl = getCardTemplate(cardInst.cardId);
  const foil = getFoilInfo(cardInst.foil);
  auctionValHint.innerHTML = `<strong>${tpl.name}</strong> · ${foil.name}<br/>参考估值 ¥${auctionSession.baseVal}`;

  renderAuctionModal();
  auctionModal.classList.add('open');
}

function renderAuctionModal() {
  if (!auctionSession) return;
  const s = auctionSession;
  auctionCurrentBidEl.textContent = `¥${s.currentBid.toLocaleString()}`;
  const pct = Math.round((s.currentBid / s.baseVal) * 100);
  auctionLeaderEl.textContent =
    s.status === 'unsold'
      ? '状态：已流拍'
      : `领拍：${s.leadingBidder}（估值的 ${pct}%）`;

  auctionBiddersEl.innerHTML = s.bidders
    .map(
      (b) => `
      <div class="bidder-card${b.active ? '' : ' out'}">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <strong>${b.avatar} ${b.name}</strong>
          <span>${b.active ? `耐心 ${b.patience}%` : '已离席'}</span>
        </div>
        <div style="font-size:10.5px;color:#94a3b8">${b.style}${b.loves ? ' · ❤️ 极感兴趣' : ''}</div>
        <div class="bidder-bar-track"><div class="bidder-bar-fill" style="width:${b.active ? b.patience : 0}%"></div></div>
      </div>`
    )
    .join('');

  auctionLogsEl.innerHTML = s.logs.map((line) => `<div>${line}</div>`).join('');

  const bidding = s.status === 'bidding';
  btnAucShowcase.disabled = !bidding;
  btnAucHype.disabled = !bidding;
  btnAucGavel.disabled = !bidding;
}

function handleAuctionStep(action) {
  if (!auctionSession || auctionSession.status !== 'bidding') return;
  stepAuctionAction(auctionSession, action);
  renderAuctionModal();

  if (auctionSession.status === 'sold') {
    const payout = auctionSession.currentBid;
    const uid = auctionSession.card.uid;
    state.inventory = state.inventory.filter((c) => c.uid !== uid);
    state.money += payout;
    state.totalEarned += payout;
    state.auctionsWon = (state.auctionsWon || 0) + 1;
    sound.playReveal(4);
    fx.burst(window.innerWidth / 2, window.innerHeight / 2, 95, ['#fbbf24', '#34d399', '#ffffff']);
    toast(`🔨 拍卖落槌！最终成交价 ¥${payout}（估值 ¥${auctionSession.baseVal}）！`);
    persistAndRefresh();
    if (currentView === 'binder') renderBinderView();
  } else if (auctionSession.status === 'unsold') {
    const fee = Math.min(state.money, AUCTION_LISTING_FEE);
    state.money -= fee;
    sound.playFlip();
    toast(`💨 拍卖流拍！扣除 ¥${fee} 挂拍费，卡牌已安全退回卡册`);
    persistAndRefresh();
  } else {
    sound.playFlip();
  }
}

function closeAuctionModal() {
  auctionModal.classList.remove('open');
  if (auctionCtrl) {
    auctionCtrl.destroy();
    auctionCtrl = null;
  }
  auctionCardWrap.innerHTML = '';
  auctionSession = null;
}

btnAucShowcase.addEventListener('click', () => handleAuctionStep('showcase'));
btnAucHype.addEventListener('click', () => handleAuctionStep('hype'));
btnAucGavel.addEventListener('click', () => handleAuctionStep('gavel'));
document.getElementById('btn-close-auction').addEventListener('click', closeAuctionModal);
auctionModal.addEventListener('click', (e) => {
  if (e.target === auctionModal) closeAuctionModal();
});

// ============================================================================
// 13. View 4: Forge (5-to-1 Craft Upgrade & Foil Reforge)
// ============================================================================

let forgeTab = 'craft'; // 'craft' | 'reforge'
let craftRarity = 'R';
let craftSelectedUids = [];
let reforgeTargetUid = null;
let reforgeSacUid = null;
let forgeControllers = [];

const btnForgeTabCraft = document.getElementById('btn-forge-tab-craft');
const btnForgeTabReforge = document.getElementById('btn-forge-tab-reforge');
const forgeCraftPanel = document.getElementById('forge-craft-panel');
const forgeReforgePanel = document.getElementById('forge-reforge-panel');
const craftRaritySelect = document.getElementById('craft-rarity-select');
const btnCraftAuto = document.getElementById('btn-craft-auto');
const btnCraftExec = document.getElementById('btn-craft-exec');
const btnReforgeExec = document.getElementById('btn-reforge-exec');

btnForgeTabCraft.addEventListener('click', () => {
  forgeTab = 'craft';
  btnForgeTabCraft.classList.add('btn--primary');
  btnForgeTabReforge.classList.remove('btn--primary');
  forgeCraftPanel.style.display = 'block';
  forgeReforgePanel.style.display = 'none';
  renderForgeView();
});

btnForgeTabReforge.addEventListener('click', () => {
  forgeTab = 'reforge';
  btnForgeTabReforge.classList.add('btn--primary');
  btnForgeTabCraft.classList.remove('btn--primary');
  forgeCraftPanel.style.display = 'none';
  forgeReforgePanel.style.display = 'block';
  renderForgeView();
});

craftRaritySelect.addEventListener('change', () => {
  craftRarity = craftRaritySelect.value;
  craftSelectedUids = [];
  renderForgeView();
});

btnCraftAuto.addEventListener('click', () => {
  const eligible = state.inventory
    .filter((c) => !state.showcaseIds.includes(c.uid) && getCardTemplate(c.cardId).rarity === craftRarity)
    .sort((a, b) => computeCardValue(a, state).value - computeCardValue(b, state).value);
  if (eligible.length < 5) {
    toast(`当前未锁的 ${craftRarity} 卡不足 5 张（仅有 ${eligible.length} 张）`);
    return;
  }
  craftSelectedUids = eligible.slice(0, 5).map((c) => c.uid);
  renderForgeView();
});

btnCraftExec.addEventListener('click', () => {
  const newCard = craftUpgradeCards(craftSelectedUids, state);
  if (!newCard) {
    toast('请选满 5 张同稀有度的未锁卡牌');
    return;
  }
  craftSelectedUids = [];
  const tpl = getCardTemplate(newCard.cardId);
  const foil = getFoilInfo(newCard.foil);
  sound.playReveal(RARITY_CONFIG[tpl.rarity].tier);
  fx.burst(window.innerWidth / 2, window.innerHeight / 2, 100, ['#fbbf24', '#f472b6', '#38bdf8', '#ffffff']);
  triggerFlash('rgba(251,191,36,0.48)');
  triggerShake();
  persistAndRefresh();
  renderForgeView();
  openInspectModal(
    newCard,
    `<strong style="color:#fde68a">🔥 5合1 熔炼升阶成功！获得「${tpl.rarity} · ${tpl.name} (${foil.name})」</strong>`
  );
});

btnReforgeExec.addEventListener('click', () => {
  if (state.money < REFORGE_COST) {
    toast(`💰 金币不足（洗练工艺需要 ¥${REFORGE_COST}）`);
    return;
  }
  const res = reforgeCardFoil(reforgeTargetUid, reforgeSacUid, state);
  if (!res) {
    toast('请选择 1 张目标卡和 1 张不同的祭品卡');
    return;
  }
  reforgeSacUid = null;
  const oldInfo = getFoilInfo(res.oldFoil);
  const newInfo = getFoilInfo(res.newFoil);
  const isHigh = res.newFoil === 'gold-secret' || res.newFoil === 'rainbow-secret';
  sound.playReveal(isHigh ? 5 : 3);
  fx.burst(window.innerWidth / 2, window.innerHeight / 2, isHigh ? 110 : 60, [newInfo.color, '#fbbf24', '#ffffff']);
  if (isHigh) {
    triggerFlash('rgba(244,114,182,0.5)');
    triggerShake();
  }
  persistAndRefresh();
  renderForgeView();
  openInspectModal(
    res.card,
    `<strong style="color:${newInfo.color}">✨ 全息工艺洗练完成！${oldInfo.name} → ${newInfo.name}</strong>`
  );
});

function renderForgeView() {
  forgeControllers.forEach((c) => c.destroy());
  forgeControllers = [];

  // Clean up stale selections
  const ownedSet = new Set(state.inventory.filter((c) => !state.showcaseIds.includes(c.uid)).map((c) => c.uid));
  craftSelectedUids = craftSelectedUids.filter((id) => ownedSet.has(id));
  if (!ownedSet.has(reforgeTargetUid)) reforgeTargetUid = null;
  if (!ownedSet.has(reforgeSacUid) || reforgeSacUid === reforgeTargetUid) reforgeSacUid = null;

  if (forgeTab === 'craft') {
    const slotsEl = document.getElementById('craft-slots');
    slotsEl.innerHTML = '';
    for (let i = 0; i < 5; i++) {
      const uid = craftSelectedUids[i];
      const pill = document.createElement('div');
      if (uid) {
        const card = state.inventory.find((c) => c.uid === uid);
        const tpl = getCardTemplate(card.cardId);
        const foil = getFoilInfo(card.foil);
        pill.className = 'craft-slot-pill filled';
        pill.innerHTML = `<strong>${tpl.name}</strong><span style="color:${foil.color};font-size:10px">${foil.name} · 点击移除</span>`;
        pill.addEventListener('click', () => {
          craftSelectedUids = craftSelectedUids.filter((x) => x !== uid);
          renderForgeView();
        });
      } else {
        pill.className = 'craft-slot-pill';
        pill.textContent = `素材槽 #${i + 1}`;
      }
      slotsEl.appendChild(pill);
    }

    const targetRar = NEXT_RARITY[craftRarity];
    btnCraftExec.disabled = craftSelectedUids.length !== 5;
    btnCraftExec.textContent = `🔥 熔炼出 ${targetRar} (${craftSelectedUids.length}/5)`;

    const candEl = document.getElementById('craft-candidates');
    candEl.innerHTML = '';
    const eligible = state.inventory
      .filter((c) => !state.showcaseIds.includes(c.uid) && getCardTemplate(c.cardId).rarity === craftRarity)
      .sort((a, b) => computeCardValue(a, state).value - computeCardValue(b, state).value);

    if (eligible.length === 0) {
      candEl.innerHTML = `<div style="color:#94a3b8;font-size:13px;grid-column:1/-1">没有可用的未锁 ${craftRarity} 卡，去拆几包或切换稀有度吧！</div>`;
      return;
    }

    const frag = document.createDocumentFragment();
    eligible.slice(0, 24).forEach((c) => {
      const tpl = getCardTemplate(c.cardId);
      const foil = getFoilInfo(c.foil);
      const { value } = computeCardValue(c, state);
      const isPicked = craftSelectedUids.includes(c.uid);

      const box = document.createElement('div');
      box.className = `owned-card-item${isPicked ? ' selected-card' : ''}`;
      const { root, holo } = createCardElement(c, { flipped: false, withSlab: true, compact: true, includeBack: false });
      forgeControllers.push(new HoloCardController(holo));
      box.appendChild(root);

      const info = document.createElement('div');
      info.className = 'owned-card__info';
      info.innerHTML = `
        <div class="owned-card__row">
          <strong style="color:${foil.color}">${foil.name}</strong>
          <span class="price-tag">¥${value}</span>
        </div>
        <div class="owned-card__row" style="color:#94a3b8;font-size:11px">
          <span>${tpl.name}</span>
          <span>${c.grade ? `PSA ${c.grade}` : '裸卡'}</span>
        </div>`;
      box.appendChild(info);

      const pickBtn = document.createElement('button');
      pickBtn.className = `btn btn--sm ${isPicked ? 'btn--gold' : ''}`;
      pickBtn.textContent = isPicked ? '✓ 已放入熔炉' : '放入熔炉';
      pickBtn.addEventListener('click', () => {
        if (isPicked) {
          craftSelectedUids = craftSelectedUids.filter((id) => id !== c.uid);
        } else if (craftSelectedUids.length < 5) {
          craftSelectedUids.push(c.uid);
        } else {
          toast('已选满 5 张素材，直接点击「立即熔炼」即可！');
        }
        renderForgeView();
      });
      box.appendChild(pickBtn);
      frag.appendChild(box);
    });
    candEl.appendChild(frag);
  } else {
    // Foil Reforge sub-panel
    const tPrev = document.getElementById('reforge-target-preview');
    const sPrev = document.getElementById('reforge-sac-preview');
    const tInfo = document.getElementById('reforge-target-info');
    const sInfo = document.getElementById('reforge-sac-info');

    tPrev.innerHTML = '';
    sPrev.innerHTML = '';

    const targetCard = state.inventory.find((c) => c.uid === reforgeTargetUid);
    const sacCard = state.inventory.find((c) => c.uid === reforgeSacUid);

    if (targetCard) {
      const { root, holo } = createCardElement(targetCard, { flipped: false, withSlab: true, includeBack: false });
      tPrev.appendChild(root);
      forgeControllers.push(new HoloCardController(holo));
      const foil = getFoilInfo(targetCard.foil);
      tInfo.innerHTML = `当前工艺：<strong style="color:${foil.color}">${foil.name}</strong>`;
    } else {
      tPrev.innerHTML = `<div class="reforge-empty">选择 1 张<br/>想换工艺的卡</div>`;
      tInfo.textContent = '从下方列表点击「设为目标卡」';
    }

    if (sacCard) {
      const { root, holo } = createCardElement(sacCard, { flipped: false, withSlab: true, compact: true, includeBack: false });
      sPrev.appendChild(root);
      forgeControllers.push(new HoloCardController(holo));
      sInfo.textContent = `将被消耗：${getCardTemplate(sacCard.cardId).name}`;
    } else {
      sPrev.innerHTML = `<div class="reforge-empty">选择 1 张<br/>闲置祭品卡</div>`;
      sInfo.textContent = '从下方列表点击「设为祭品」';
    }

    btnReforgeExec.disabled = !(targetCard && sacCard && state.money >= REFORGE_COST);
    btnReforgeExec.textContent =
      state.money >= REFORGE_COST ? `✨ 开始洗练工艺 (¥${REFORGE_COST})` : `金币不足 (需 ¥${REFORGE_COST})`;

    const candEl = document.getElementById('reforge-candidates');
    candEl.innerHTML = '';
    const list = state.inventory
      .filter((c) => !state.showcaseIds.includes(c.uid))
      .sort((a, b) => computeCardValue(b, state).value - computeCardValue(a, state).value);

    if (list.length < 2) {
      candEl.innerHTML = `<div style="color:#94a3b8;font-size:13px;grid-column:1/-1">至少需要 2 张未锁卡牌才能进行工艺洗练！</div>`;
      return;
    }

    const frag = document.createDocumentFragment();
    list.slice(0, 24).forEach((c) => {
      const tpl = getCardTemplate(c.cardId);
      const foil = getFoilInfo(c.foil);
      const { value } = computeCardValue(c, state);
      const isTarget = c.uid === reforgeTargetUid;
      const isSac = c.uid === reforgeSacUid;

      const box = document.createElement('div');
      box.className = `owned-card-item${isTarget || isSac ? ' selected-card' : ''}`;
      const { root, holo } = createCardElement(c, { flipped: false, withSlab: true, compact: true, includeBack: false });
      forgeControllers.push(new HoloCardController(holo));
      box.appendChild(root);

      const info = document.createElement('div');
      info.className = 'owned-card__info';
      info.innerHTML = `
        <div class="owned-card__row">
          <strong style="color:${foil.color}">${foil.name}</strong>
          <span class="price-tag">¥${value}</span>
        </div>
        <div class="owned-card__row" style="color:#94a3b8;font-size:11px">
          <span>${tpl.name}</span>
          <span>${c.serial ? `#${String(c.serial).padStart(3, '0')}` : ''}</span>
        </div>`;
      box.appendChild(info);

      const act = document.createElement('div');
      act.className = 'owned-card__actions';
      const b1 = document.createElement('button');
      b1.className = `btn btn--sm ${isTarget ? 'btn--gold' : 'btn--primary'}`;
      b1.textContent = isTarget ? '✓ 目标卡' : '设为目标';
      b1.addEventListener('click', () => {
        reforgeTargetUid = isTarget ? null : c.uid;
        if (reforgeSacUid === reforgeTargetUid) reforgeSacUid = null;
        renderForgeView();
      });

      const b2 = document.createElement('button');
      b2.className = `btn btn--sm ${isSac ? 'btn--danger' : ''}`;
      b2.textContent = isSac ? '✓ 祭品卡' : '设为祭品';
      b2.addEventListener('click', () => {
        reforgeSacUid = isSac ? null : c.uid;
        if (reforgeTargetUid === reforgeSacUid) reforgeTargetUid = null;
        renderForgeView();
      });

      act.appendChild(b1);
      act.appendChild(b2);
      box.appendChild(act);
      frag.appendChild(box);
    });
    candEl.appendChild(frag);
  }
}

// ============================================================================
// 14. View 5: 3v3 Holo Arena (店内闪卡擂台赛)
// ============================================================================

let selectedArenaUids = [];
let currentOpponent = null;
let arenaControllers = [];
let battleRunning = false;
let battleSkipRequested = false;

const btnArenaAuto = document.getElementById('btn-arena-auto');
const btnArenaFight = document.getElementById('btn-arena-fight');
const battleStageEl = document.getElementById('battle-stage');
const btnBattleSkip = document.getElementById('btn-battle-skip');

function getOrCreateOpponent() {
  if (!currentOpponent) {
    currentOpponent = generateArenaOpponent(state.arenaWins || 0);
  }
  return currentOpponent;
}

btnArenaAuto.addEventListener('click', () => {
  if (battleRunning) return;
  const sorted = [...state.inventory].sort((a, b) => computeBattleStats(b).power - computeBattleStats(a).power);
  if (sorted.length < 3) {
    toast(`卡册至少需要 3 张卡才能组成 3v3 阵容（当前 ${sorted.length} 张）`);
    return;
  }
  selectedArenaUids = sorted.slice(0, 3).map((c) => c.uid);
  renderArenaView();
});

btnBattleSkip.addEventListener('click', () => {
  battleSkipRequested = true;
});

function renderArenaMiniTeam(container, cards) {
  container.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const c = cards[i];
    const slot = document.createElement('div');
    if (c) {
      const st = computeBattleStats(c);
      slot.className = 'arena-mini-slot';
      slot.innerHTML = `
        <img class="arena-mini-img" src="${st.tpl.image}" alt="${st.tpl.name}" loading="lazy" decoding="async" />
        <strong style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${st.tpl.name}</strong>
        <span style="color:${st.foil.color};font-size:10px">${st.foil.name}${c.grade ? ` · PSA ${c.grade}` : ''}</span>
        <span style="color:#7dd3fc;font-weight:800">⚡ ${st.power}</span>
      `;
    } else {
      slot.className = 'arena-mini-slot empty';
      slot.textContent = `空位 #${i + 1}`;
    }
    container.appendChild(slot);
  }
}

function renderArenaView() {
  arenaControllers.forEach((c) => c.destroy());
  arenaControllers = [];

  const invMap = new Map(state.inventory.map((c) => [c.uid, c]));
  selectedArenaUids = selectedArenaUids.filter((id) => invMap.has(id));

  // Auto-fill strongest 3 if empty and player has >=3 cards
  if (selectedArenaUids.length === 0 && state.inventory.length >= 3) {
    selectedArenaUids = [...state.inventory]
      .sort((a, b) => computeBattleStats(b).power - computeBattleStats(a).power)
      .slice(0, 3)
      .map((c) => c.uid);
  }

  const opp = getOrCreateOpponent();
  const myTeam = selectedArenaUids.map((id) => invMap.get(id)).filter(Boolean);
  const myPower = myTeam.reduce((s, c) => s + computeBattleStats(c).power, 0);

  document.getElementById('arena-wins').textContent = state.arenaWins || 0;
  document.getElementById('arena-streak').textContent = state.arenaStreak || 0;
  document.getElementById('arena-my-power').textContent = myPower;
  document.getElementById('arena-rival-title').textContent = `${opp.avatar} ${opp.title}（战力 ${opp.totalPower}）`;
  document.getElementById('arena-reward').textContent = opp.reward;

  renderArenaMiniTeam(document.getElementById('arena-my-team'), myTeam);
  renderArenaMiniTeam(document.getElementById('arena-rival-team'), opp.team);

  btnArenaFight.disabled = battleRunning || myTeam.length !== 3;
  btnArenaFight.textContent =
    myTeam.length === 3 ? `⚔️ 开战！赢取 ¥${opp.reward}` : `请先选满 3 张出战 (${myTeam.length}/3)`;

  const rosterEl = document.getElementById('arena-roster');
  rosterEl.innerHTML = '';
  const sorted = [...state.inventory].sort((a, b) => computeBattleStats(b).power - computeBattleStats(a).power);
  if (sorted.length === 0) {
    rosterEl.innerHTML = `<div style="color:#94a3b8;font-size:13px;grid-column:1/-1">卡册里还没有卡牌，快去拆几包再来挑战擂台吧！</div>`;
    return;
  }

  const frag = document.createDocumentFragment();
  sorted.slice(0, 24).forEach((c) => {
    const st = computeBattleStats(c);
    const isPicked = selectedArenaUids.includes(c.uid);

    const box = document.createElement('div');
    box.className = `owned-card-item${isPicked ? ' selected-card' : ''}`;
    const { root, holo } = createCardElement(c, { flipped: false, withSlab: true, compact: true, includeBack: false });
    arenaControllers.push(new HoloCardController(holo));
    box.appendChild(root);

    const info = document.createElement('div');
    info.className = 'owned-card__info';
    info.innerHTML = `
      <div class="owned-card__row">
        <strong style="color:${st.foil.color}">${st.perk}</strong>
        <span style="color:#7dd3fc;font-weight:800">战力 ${st.power}</span>
      </div>
      <div class="owned-card__row" style="color:#94a3b8;font-size:11px">
        <span>HP ${st.maxHp} · ATK ${st.atk}</span>
        <span>暴击 ${Math.round(st.crit * 100)}%</span>
      </div>`;
    box.appendChild(info);

    const btn = document.createElement('button');
    btn.className = `btn btn--sm ${isPicked ? 'btn--gold' : 'btn--primary'}`;
    btn.textContent = isPicked ? '✓ 已上阵（点击下阵）' : '加入出战阵容';
    btn.disabled = battleRunning;
    btn.addEventListener('click', () => {
      if (isPicked) {
        selectedArenaUids = selectedArenaUids.filter((id) => id !== c.uid);
      } else if (selectedArenaUids.length < 3) {
        selectedArenaUids.push(c.uid);
      } else {
        selectedArenaUids.shift();
        selectedArenaUids.push(c.uid);
      }
      renderArenaView();
    });
    box.appendChild(btn);
    frag.appendChild(box);
  });
  rosterEl.appendChild(frag);
}

function renderBattleFighter(container, unit, isEnemy) {
  container.innerHTML = '';
  const cardBox = document.createElement('div');
  cardBox.className = 'fighter-card-box';
  const { root } = createCardElement(unit.card, { flipped: false, withSlab: true, includeBack: false });
  cardBox.appendChild(root);

  const hpPct = Math.max(0, Math.round((unit.hp / unit.stats.maxHp) * 100));
  const hpWrap = document.createElement('div');
  hpWrap.className = 'hp-bar-wrap';
  hpWrap.innerHTML = `
    <div style="display:flex;justify-content:space-between">
      <strong>${unit.stats.tpl.name}</strong>
      <span>${Math.max(0, unit.hp)} / ${unit.stats.maxHp}</span>
    </div>
    <div class="hp-bar-track"><div class="hp-bar-fill${isEnemy ? ' enemy' : ''}" style="width:${hpPct}%"></div></div>
    <div style="font-size:10.5px;color:#94a3b8">ATK ${unit.stats.atk} · ${unit.stats.perk}</div>
  `;

  container.appendChild(cardBox);
  container.appendChild(hpWrap);
  return cardBox;
}

btnArenaFight.addEventListener('click', async () => {
  if (battleRunning || selectedArenaUids.length !== 3) return;
  const invMap = new Map(state.inventory.map((c) => [c.uid, c]));
  const myCards = selectedArenaUids.map((id) => invMap.get(id)).filter(Boolean);
  if (myCards.length !== 3) return;

  battleRunning = true;
  battleSkipRequested = false;
  btnArenaFight.disabled = true;
  battleStageEl.style.display = 'block';

  const opp = getOrCreateOpponent();
  const myUnits = myCards.map((card) => {
    const stats = computeBattleStats(card);
    return { card, stats, hp: stats.maxHp };
  });
  const oppUnits = opp.team.map((card) => {
    const stats = computeBattleStats(card);
    return { card, stats, hp: stats.maxHp };
  });

  const leftEl = document.getElementById('fighter-left');
  const rightEl = document.getElementById('fighter-right');
  const roundEl = document.getElementById('battle-round');
  const calloutEl = document.getElementById('battle-callout');
  const logEl = document.getElementById('battle-log');
  logEl.innerHTML = '';

  const sleep = (ms) => new Promise((r) => setTimeout(r, battleSkipRequested ? 10 : ms));
  const pushLog = (txt) => {
    const d = document.createElement('div');
    d.textContent = txt;
    logEl.prepend(d);
  };

  let mi = 0;
  let oi = 0;
  let round = 1;
  let myTurn = true;

  let leftBox = renderBattleFighter(leftEl, myUnits[mi], false);
  let rightBox = renderBattleFighter(rightEl, oppUnits[oi], true);
  pushLog(`⚔️ 擂台战开始！我方派上「${myUnits[mi].stats.tpl.name}」迎战「${oppUnits[oi].stats.tpl.name}」！`);

  while (mi < myUnits.length && oi < oppUnits.length && round <= 40) {
    const atkUnit = myTurn ? myUnits[mi] : oppUnits[oi];
    const defUnit = myTurn ? oppUnits[oi] : myUnits[mi];
    roundEl.textContent = `ROUND ${round} · 我方 ${3 - mi}/3 vs 敌方 ${3 - oi}/3`;

    const isCrit = Math.random() < atkUnit.stats.crit;
    const dmg = Math.round(atkUnit.stats.atk * (0.88 + Math.random() * 0.24) * (isCrit ? 1.55 : 1));
    defUnit.hp = Math.max(0, defUnit.hp - dmg);

    const msg = `${myTurn ? '🔵' : '🔴'} ${atkUnit.stats.tpl.name} 发动【${atkUnit.stats.tpl.skill}】${isCrit ? ' 💥暴击' : ''} 造成 ${dmg} 伤害！`;
    calloutEl.textContent = msg;
    pushLog(msg);

    if (!battleSkipRequested) {
      (myTurn ? leftBox : rightBox).classList.add('atk-lunge');
      (myTurn ? rightBox : leftBox).classList.add('hit-flash');
      if (isCrit) {
        sound.playReveal(3);
        const r = (myTurn ? rightEl : leftEl).getBoundingClientRect();
        fx.burst(r.left + r.width / 2, r.top + r.height / 2, 28, ['#fbbf24', '#f43f5e', '#ffffff']);
      } else {
        sound.playFlip();
      }
      await sleep(340);
    }

    leftBox = renderBattleFighter(leftEl, myUnits[mi], false);
    rightBox = renderBattleFighter(rightEl, oppUnits[oi], true);

    if (defUnit.hp <= 0) {
      pushLog(`💥 ${defUnit.stats.tpl.name} 退场！`);
      if (myTurn) {
        oi += 1;
        if (oi < oppUnits.length) {
          rightBox = renderBattleFighter(rightEl, oppUnits[oi], true);
          pushLog(`🔴 对手换上「${oppUnits[oi].stats.tpl.name}」！`);
        }
      } else {
        mi += 1;
        if (mi < myUnits.length) {
          leftBox = renderBattleFighter(leftEl, myUnits[mi], false);
          pushLog(`🔵 我方换上「${myUnits[mi].stats.tpl.name}」！`);
        }
      }
      await sleep(280);
    }

    myTurn = !myTurn;
    round += 1;
    await sleep(160);
  }

  const won = oi >= oppUnits.length;
  if (won) {
    state.arenaWins = (state.arenaWins || 0) + 1;
    state.arenaStreak = (state.arenaStreak || 0) + 1;
    state.money += opp.reward;
    state.totalEarned += opp.reward;

    let bonusMsg = '';
    if (state.arenaStreak % 2 === 0) {
      state.freePacks = (state.freePacks || 0) + 1;
      bonusMsg = ' + 🎁 2连胜加赠 1 包免费鎏金包！';
    }
    calloutEl.textContent = `🏆 擂台大胜！赢得赏金 ¥${opp.reward}${bonusMsg}`;
    pushLog(`🏆 获胜！获得 ¥${opp.reward}${bonusMsg}`);
    sound.playReveal(5);
    fx.burst(window.innerWidth / 2, window.innerHeight / 2, 110, ['#fbbf24', '#34d399', '#38bdf8', '#ffffff']);
    triggerFlash('rgba(52,211,153,0.42)');
    toast(`🏆 击败 ${opp.title}！到账 ¥${opp.reward}${bonusMsg}`);
    currentOpponent = generateArenaOpponent(state.arenaWins);
  } else {
    state.arenaStreak = 0;
    state.money += 25;
    state.totalEarned += 25;
    calloutEl.textContent = '💧 惜败！获得 ¥25 参赛补贴，去送检 PSA 或洗练工艺提升战力吧！';
    pushLog('💧 本场落败，连胜归零，获得 ¥25 补贴。');
    sound.playReveal(1);
    toast('💧 惜败给对手，获得 ¥25 参赛补贴！');
  }

  battleRunning = false;
  persistAndRefresh();
  renderArenaView();
});

// Boot!
persistAndRefresh();
