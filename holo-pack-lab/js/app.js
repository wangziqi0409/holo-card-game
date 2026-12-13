import { initHoloTextures } from './textures.js';
import {
  FOIL_TYPES,
  RARITY_CONFIG,
  CARD_POOL,
  renderCardFrontSVG,
  renderCardBackSVG,
  rollPack,
} from './cards.js';
import { sound } from './audio.js';

// ============================================================================
// 1. Particle System (On-Demand Canvas 2D — 0% CPU/GPU when idle)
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
      const speed = 2.2 + Math.random() * 8.5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.8,
        size: 2 + Math.random() * 4.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1,
        decay: 0.016 + Math.random() * 0.022,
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
        const s = p.size * 1.45;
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
        ctx.arc(p.x, p.y, p.size * 2.1, 0, Math.PI * 2);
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

const settings = {
  maxTilt: 22,
  autoOrbit: true,
};

const runningControllers = new Set();
let springRafId = null;
let lastTime = 0;

function ensureSpringLoop() {
  if (springRafId === null && runningControllers.size > 0 && !document.hidden) {
    lastTime = performance.now();
    springRafId = requestAnimationFrame(animateSprings);
  }
}

function animateSprings(now) {
  if (document.hidden || runningControllers.size === 0) {
    springRafId = null;
    return;
  }
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;
  for (const ctrl of runningControllers) {
    ctrl.tick(dt);
  }
  if (runningControllers.size > 0) {
    springRafId = requestAnimationFrame(animateSprings);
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
    this.paused = false;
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

    if (this.orbit && settings.autoOrbit) {
      this.resume();
    }
  }

  setInteracting(active) {
    if (this.isInteracting !== active) {
      this.isInteracting = active;
      this.el.classList.toggle('is-interacting', active);
    }
  }

  pause() {
    this.paused = true;
    runningControllers.delete(this);
  }

  resume() {
    this.paused = false;
    if (this.orbit && settings.autoOrbit) {
      this.setInteracting(true);
      runningControllers.add(this);
      ensureSpringLoop();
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
    const cx = px - 50;
    const cy = py - 50;

    const tiltScale = settings.maxTilt / 50;
    this.tgt.rx = -(cx * tiltScale);
    this.tgt.ry = cy * tiltScale;
    this.tgt.px = px;
    this.tgt.py = py;
    this.tgt.bgx = 37 + (px / 100) * 26;
    this.tgt.bgy = 33 + (py / 100) * 34;

    if (!runningControllers.has(this)) {
      runningControllers.add(this);
      ensureSpringLoop();
    }
  }

  onLeave() {
    this.hovering = false;
    this.rect = null;
    if (!(this.orbit && settings.autoOrbit && !this.paused)) {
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
    const fromCenter = Math.min(
      1,
      Math.hypot((this.cur.px - 50) / 50, (this.cur.py - 50) / 50)
    );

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
    if (this.paused || this.el.classList.contains('is-flipping')) {
      return;
    }

    const shouldOrbit = this.orbit && settings.autoOrbit && !this.hovering;
    if (shouldOrbit) {
      this.orbitAccum += dt;
      if (this.orbitAccum < 0.032) return;
      const stepDt = this.orbitAccum;
      this.orbitAccum = 0;

      this.t += stepDt * 1.15;
      const nx = Math.sin(this.t) * 0.72;
      const ny = Math.sin(this.t * 1.65) * 0.55;
      const px = 50 + nx * 42;
      const py = 50 + ny * 42;
      this.tgt.rx = -nx * (settings.maxTilt * 0.78);
      this.tgt.ry = ny * (settings.maxTilt * 0.78);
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

    if (
      Math.abs(drx) < 0.04 &&
      Math.abs(dry) < 0.04 &&
      Math.abs(dpx) < 0.08 &&
      Math.abs(dpy) < 0.08
    ) {
      if (!this.hovering && !shouldOrbit) {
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

    const lerp = shouldOrbit ? 0.22 : 0.16;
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
// 3. Card DOM Factory
// ============================================================================

function createHoloCardElement(card, { flipped = false, foilOverride = null, ambient = true } = {}) {
  const el = document.createElement('div');
  el.className = `holo-card${ambient ? ' ambient-holo' : ''}${flipped ? ' is-flipped' : ''}`;
  el.dataset.foil = foilOverride || card.foil;

  el.innerHTML = `
    <div class="holo-card__translater">
      <div class="holo-card__rotator">
        <div class="holo-card__flipper">
          <div class="holo-card__front">
            <div class="holo-card__art">${renderCardFrontSVG(card)}</div>
            <div class="holo-card__shine"></div>
            <div class="holo-card__glare"></div>
          </div>
          <div class="holo-card__back">
            ${renderCardBackSVG()}
          </div>
        </div>
      </div>
    </div>
  `;
  return el;
}

// ============================================================================
// 4. App Initialization & Wiring
// ============================================================================

initHoloTextures();

const fx = new ParticleFX(document.getElementById('fx-canvas'));
const screenFlash = document.getElementById('screen-flash');

function triggerFlash(color) {
  screenFlash.style.background = `radial-gradient(circle at 50% 50%, rgba(255,255,255,0.92) 0%, ${color} 42%, transparent 74%)`;
  screenFlash.classList.add('active');
  setTimeout(() => screenFlash.classList.remove('active'), 110);
}

const mainStageEl = document.querySelector('.main');
let shakeTimer = null;

function triggerShake() {
  mainStageEl.classList.remove('screen-shake');
  clearTimeout(shakeTimer);
  requestAnimationFrame(() => {
    mainStageEl.classList.add('screen-shake');
    shakeTimer = setTimeout(() => mainStageEl.classList.remove('screen-shake'), 440);
  });
}

// --- Topbar Tabs & Sound ---
let activeLabView = 'rip';
document.querySelectorAll('.mode-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    activeLabView = tab.dataset.view;
    document.querySelectorAll('.mode-tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`view-${activeLabView}`).classList.add('active');

    if (labController) {
      if (activeLabView === 'lab') labController.resume();
      else labController.pause();
    }
  });
});

const btnSound = document.getElementById('btn-sound');
btnSound.addEventListener('click', () => {
  sound.enabled = !sound.enabled;
  btnSound.textContent = sound.enabled ? '🔊 音效：开' : '🔇 音效：关';
});

// ============================================================================
// 5. Pack Rip Studio Logic
// ============================================================================

let currentPackMode = 'standard';
let currentPackCards = [];
let studioControllers = [];

const packWrapper = document.getElementById('pack-wrapper');
const boosterPack = document.getElementById('booster-pack');
const packSeal = document.getElementById('pack-seal');
const tearProgress = document.getElementById('tear-progress');
const packModeBadge = document.getElementById('pack-mode-badge');
const cardsStage = document.getElementById('cards-stage');
const cardsGrid = document.getElementById('cards-grid');

const modeLabels = {
  standard: 'STANDARD BOOSTER',
  'rainbow-test': 'ALL-TIER TEST PACK',
  godpack: 'GOD PACK · 全高罕',
};

document.querySelectorAll('#pack-mode-group .pill-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#pack-mode-group .pill-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    currentPackMode = btn.dataset.mode;
    packModeBadge.textContent = modeLabels[currentPackMode];
    resetPack();
  });
});

// 3D Hover tilt on booster pack
boosterPack.addEventListener('pointermove', (e) => {
  if (boosterPack.classList.contains('ripping')) return;
  const rect = boosterPack.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width;
  const y = (e.clientY - rect.top) / rect.height;
  boosterPack.style.setProperty('--px', `${(x * 100).toFixed(1)}%`);
  boosterPack.style.setProperty('--py', `${(y * 100).toFixed(1)}%`);
  boosterPack.style.setProperty('--rx', `${((x - 0.5) * -22).toFixed(1)}deg`);
  boosterPack.style.setProperty('--ry', `${((y - 0.5) * 18).toFixed(1)}deg`);
});

boosterPack.addEventListener('pointerleave', () => {
  boosterPack.style.setProperty('--rx', '0deg');
  boosterPack.style.setProperty('--ry', '0deg');
});

// Swipe-to-rip or Click-to-rip
let draggingTear = false;
let tearStartX = 0;

packSeal.addEventListener('pointerdown', (e) => {
  if (boosterPack.classList.contains('ripping')) return;
  draggingTear = true;
  tearStartX = e.clientX;
  packSeal.setPointerCapture(e.pointerId);
});

packSeal.addEventListener('pointermove', (e) => {
  if (!draggingTear) return;
  const dx = Math.max(0, e.clientX - tearStartX);
  const pct = Math.min(100, (dx / 150) * 100);
  tearProgress.style.width = `${pct}%`;

  if (pct > 15 && Math.random() < 0.4) {
    fx.burst(e.clientX, e.clientY, 4, ['#fef08a', '#38bdf8', '#f472b6']);
  }

  if (pct >= 88) {
    draggingTear = false;
    openBoosterPack();
  }
});

packSeal.addEventListener('pointerup', () => {
  if (!draggingTear) return;
  draggingTear = false;
  tearProgress.style.width = '0%';
});

boosterPack.addEventListener('click', (e) => {
  if (boosterPack.classList.contains('ripping')) return;
  // Allow simple click anywhere on pack to rip cleanly
  openBoosterPack();
});

function openBoosterPack() {
  if (boosterPack.classList.contains('ripping')) return;
  boosterPack.classList.add('ripping', 'ripped');
  tearProgress.style.width = '100%';
  sound.playRip();

  currentPackCards = rollPack(currentPackMode);
  const maxTier = Math.max(...currentPackCards.map((c) => RARITY_CONFIG[c.rarity].tier));
  const rect = boosterPack.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + 60;

  const burstColors =
    maxTier >= 5
      ? ['#f472b6', '#38bdf8', '#fbbf24', '#34d399', '#ffffff']
      : maxTier >= 4
      ? ['#fbbf24', '#fef08a', '#f59e0b', '#ffffff']
      : ['#38bdf8', '#c084fc', '#ffffff'];

  fx.burst(cx, cy, maxTier >= 4 ? 95 : 48, burstColors);
  if (maxTier >= 4) {
    triggerFlash(maxTier === 5 ? 'rgba(244,114,182,0.55)' : 'rgba(251,191,36,0.55)');
    triggerShake();
  }

  setTimeout(() => {
    packWrapper.style.display = 'none';
    renderPulledCards(currentPackCards);
  }, 460);
}

function renderPulledCards(cards) {
  studioControllers.forEach((c) => c.destroy());
  studioControllers = [];
  cardsGrid.innerHTML = '';
  cardsStage.classList.add('active');

  cards.forEach((card, index) => {
    const rarityCfg = RARITY_CONFIG[card.rarity];
    const slot = document.createElement('div');
    slot.className = 'card-slot unflipped';
    slot.dataset.tier = String(rarityCfg.tier);
    slot.style.animationDelay = `${index * 95}ms`;

    const cardEl = createHoloCardElement(card, { flipped: true, ambient: true });
    const ctrl = new HoloCardController(cardEl, { orbit: false });
    studioControllers.push(ctrl);

    const meta = document.createElement('div');
    meta.className = 'card-meta';
    meta.innerHTML = `<span>点击翻开 · #${index + 1}</span>`;

    const revealCard = () => {
      if (!slot.classList.contains('unflipped')) {
        openInspectModal(card);
        return;
      }

      slot.classList.remove('unflipped');
      cardEl.classList.remove('is-flipped');

      // Apply rarity-tiered cinematic 3D flip animation
      const animClass =
        rarityCfg.tier >= 4
          ? 'flip-anim-epic'
          : rarityCfg.tier === 3
          ? 'flip-anim-ssr'
          : 'flip-anim-normal';
      const impactDelay =
        rarityCfg.tier >= 4 ? 560 : rarityCfg.tier === 3 ? 380 : 210;
      const animDuration =
        rarityCfg.tier >= 4 ? 1150 : rarityCfg.tier === 3 ? 850 : 600;

      cardEl.classList.add('is-flipping', animClass);
      sound.playFlip();

      setTimeout(() => {
        cardEl.classList.remove('is-flipping');
      }, Math.max(impactDelay + 120, animDuration - 120));

      setTimeout(() => {
        sound.playReveal(rarityCfg.tier);

        // Expanding shockwave ring at the moment card face appears
        const ring = document.createElement('div');
        ring.className = 'reveal-ring';
        ring.style.setProperty('--ring-color', rarityCfg.color);
        slot.appendChild(ring);
        setTimeout(() => ring.remove(), 760);

        const rect = cardEl.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;

        const palette =
          rarityCfg.tier >= 5
            ? ['#f472b6', '#38bdf8', '#fbbf24', '#a855f7', '#34d399', '#ffffff']
            : rarityCfg.tier >= 4
            ? ['#fbbf24', '#fef08a', '#f59e0b', '#ffffff']
            : [rarityCfg.color, '#ffffff', '#e0f2fe'];

        fx.burst(cx, cy, rarityCfg.particleCount, palette);
        if (rarityCfg.shake) {
          triggerShake();
          triggerFlash(rarityCfg.glow);
        }

        const foilInfo = FOIL_TYPES.find((f) => f.id === card.foil);
        meta.innerHTML = `
          <span class="rarity-tag" style="background:${rarityCfg.color}28;color:${rarityCfg.color};border:1px solid ${rarityCfg.color}88">${card.rarity}</span>
          <span>${foilInfo ? foilInfo.name : card.foil}</span>
        `;
      }, impactDelay);
    };

    cardEl.addEventListener('click', revealCard);
    slot.dataset.revealHook = 'true';
    slot._reveal = revealCard;

    slot.appendChild(cardEl);
    slot.appendChild(meta);
    cardsGrid.appendChild(slot);
  });
}

document.getElementById('btn-flip-all').addEventListener('click', () => {
  const unflipped = Array.from(cardsGrid.querySelectorAll('.card-slot.unflipped'));
  unflipped.forEach((slot, idx) => {
    setTimeout(() => {
      if (slot._reveal) slot._reveal();
    }, idx * 240);
  });
});

function resetPack() {
  studioControllers.forEach((c) => c.destroy());
  studioControllers = [];
  cardsStage.classList.remove('active');
  cardsGrid.innerHTML = '';
  packWrapper.style.display = 'flex';
  boosterPack.classList.remove('ripping', 'ripped');
  tearProgress.style.width = '0%';
}

document.getElementById('btn-reset-pack').addEventListener('click', resetPack);
document.getElementById('btn-another-pack').addEventListener('click', resetPack);

// ============================================================================
// 6. Foil Shader Lab Logic
// ============================================================================

let labCard = CARD_POOL[0];
let labFoil = 'rainbow-secret';
let labController = null;

const labHeroSlot = document.getElementById('lab-hero-slot');
const labFoilTitle = document.getElementById('lab-foil-title');
const labFoilDesc = document.getElementById('lab-foil-desc');
const foilGrid = document.getElementById('foil-grid');
const cardPicker = document.getElementById('card-picker');

function renderLabHero() {
  if (labController) labController.destroy();
  labHeroSlot.innerHTML = '';
  const el = createHoloCardElement(labCard, { flipped: false, foilOverride: labFoil, ambient: true });
  labHeroSlot.appendChild(el);
  labController = new HoloCardController(el, { orbit: true });

  const info = FOIL_TYPES.find((f) => f.id === labFoil);
  if (info) {
    labFoilTitle.textContent = `${info.name} · ${info.en}`;
    labFoilDesc.textContent = info.desc;
  }
}

FOIL_TYPES.forEach((foil) => {
  const btn = document.createElement('button');
  btn.className = `foil-btn${foil.id === labFoil ? ' active' : ''}`;
  btn.innerHTML = `<span class="foil-btn__name">${foil.name}</span><span class="foil-btn__en">${foil.en}</span>`;
  btn.addEventListener('click', () => {
    foilGrid.querySelectorAll('.foil-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    labFoil = foil.id;
    renderLabHero();
  });
  foilGrid.appendChild(btn);
});

CARD_POOL.forEach((card) => {
  const cfg = RARITY_CONFIG[card.rarity];
  const btn = document.createElement('button');
  btn.className = `card-pick-btn${card.id === labCard.id ? ' active' : ''}`;
  btn.innerHTML = `
    <span>${card.name.split(' · ')[0]}</span>
    <span class="rarity-tag" style="background:${cfg.color}28;color:${cfg.color}">${card.rarity}</span>
  `;
  btn.addEventListener('click', () => {
    cardPicker.querySelectorAll('.card-pick-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    labCard = card;
    renderLabHero();
  });
  cardPicker.appendChild(btn);
});

// Sliders & Orbit Toggle
const sliderTilt = document.getElementById('slider-tilt');
const sliderShine = document.getElementById('slider-shine');
const sliderGlare = document.getElementById('slider-glare');
const toggleOrbit = document.getElementById('toggle-orbit');

sliderTilt.addEventListener('input', () => {
  settings.maxTilt = Number(sliderTilt.value);
  document.getElementById('val-tilt').textContent = `${settings.maxTilt}°`;
});

sliderShine.addEventListener('input', () => {
  const v = Number(sliderShine.value);
  document.documentElement.style.setProperty('--shine-boost', (v / 100).toFixed(2));
  document.getElementById('val-shine').textContent = `${v}%`;
});

sliderGlare.addEventListener('input', () => {
  const v = Number(sliderGlare.value);
  document.documentElement.style.setProperty('--glare-boost', (v / 100).toFixed(2));
  document.getElementById('val-glare').textContent = `${v}%`;
});

toggleOrbit.addEventListener('change', () => {
  settings.autoOrbit = toggleOrbit.checked;
  if (labController && activeLabView === 'lab') {
    if (settings.autoOrbit) labController.resume();
    else labController.onLeave();
  }
});

renderLabHero();
if (labController && activeLabView !== 'lab') labController.pause();

// Custom local image upload for live foil testing
const inputCustomArt = document.getElementById('input-custom-art');
if (inputCustomArt) {
  inputCustomArt.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    labCard = {
      ...labCard,
      id: 'custom-' + Date.now(),
      name: file.name.replace(/\.[^.]+$/, '').slice(0, 14) || '自定义卡图',
      enName: 'CUSTOM UPLOAD ARTWORK',
      artist: 'Local Image',
      image: url,
    };
    renderLabHero();
  });
}

// ============================================================================
// 7. Inspect Modal (Click any revealed card to view full-size 3D + swap foil)
// ============================================================================

const inspectModal = document.getElementById('inspect-modal');
const inspectWrap = document.getElementById('inspect-card-wrap');
const inspectFoilBar = document.getElementById('inspect-foil-bar');
let inspectController = null;

function openInspectModal(card) {
  if (inspectController) inspectController.destroy();
  inspectWrap.innerHTML = '';
  const el = createHoloCardElement(card, { flipped: false, ambient: true });
  inspectWrap.appendChild(el);
  inspectController = new HoloCardController(el, { orbit: true });

  inspectFoilBar.innerHTML = '';
  FOIL_TYPES.forEach((f) => {
    const b = document.createElement('button');
    b.className = `pill-btn${f.id === card.foil ? ' active' : ''}`;
    b.textContent = f.name;
    b.addEventListener('click', () => {
      inspectFoilBar.querySelectorAll('.pill-btn').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      el.dataset.foil = f.id;
    });
    inspectFoilBar.appendChild(b);
  });

  inspectModal.classList.add('open');
}

function closeInspectModal() {
  inspectModal.classList.remove('open');
  if (inspectController) {
    inspectController.destroy();
    inspectController = null;
  }
  inspectWrap.innerHTML = '';
}

document.getElementById('btn-close-inspect').addEventListener('click', closeInspectModal);
inspectModal.addEventListener('click', (e) => {
  if (e.target === inspectModal) closeInspectModal();
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeInspectModal();
});
