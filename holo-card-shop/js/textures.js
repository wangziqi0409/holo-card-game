/**
 * Procedural Optical Textures for Holo Foil Shaders
 * Generates compact seamless textures on offscreen canvases and injects
 * short Blob URLs as CSS custom properties (avoiding huge base64 strings in :root).
 */

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function setCanvasCssVar(propName, canvas) {
  const root = document.documentElement.style;
  if (typeof canvas.toBlob === 'function') {
    canvas.toBlob((blob) => {
      if (blob) {
        const url = URL.createObjectURL(blob);
        root.setProperty(propName, `url("${url}")`);
      } else {
        root.setProperty(propName, `url("${canvas.toDataURL('image/png')}")`);
      }
    }, 'image/png');
  } else {
    root.setProperty(propName, `url("${canvas.toDataURL('image/png')}")`);
  }
}

function createGlitterCanvas() {
  const size = 192;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = seededRandom(4219);

  ctx.fillStyle = '#080808';
  ctx.fillRect(0, 0, size, size);

  // Fine metallic micro-sparkles
  for (let i = 0; i < 850; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = rand() * 1.25 + 0.3;
    const lum = Math.floor(125 + rand() * 130);
    ctx.fillStyle = `rgba(${lum}, ${lum}, ${lum}, ${0.35 + rand() * 0.65})`;
    ctx.fillRect(x, y, r * 1.6, r * 1.6);
  }

  // Bright diamond star glints
  for (let i = 0; i < 32; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 2.5 + rand() * 4;
    const alpha = 0.65 + rand() * 0.35;
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(x - len, y);
    ctx.lineTo(x + len, y);
    ctx.moveTo(x, y - len);
    ctx.lineTo(x, y + len);
    ctx.stroke();

    const grad = ctx.createRadialGradient(x, y, 0, x, y, len * 0.8);
    grad.addColorStop(0, `rgba(255,255,255,${alpha})`);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, len * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  return canvas;
}

function createCosmosCanvas() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = seededRandom(8871);

  ctx.fillStyle = '#05050a';
  ctx.fillRect(0, 0, size, size);

  // Soft nebula swirls
  for (let i = 0; i < 16; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 24 + rand() * 52;
    const grad = ctx.createRadialGradient(x, y, 1, x, y, r);
    const v = Math.floor(75 + rand() * 110);
    grad.addColorStop(0, `rgba(${v}, ${v}, ${v + 25}, 0.4)`);
    grad.addColorStop(0.5, `rgba(${v}, ${v}, ${v}, 0.12)`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Classic Cosmos Holo circular orbs & bokeh
  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2.5 + rand() * 8;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.88)');
    grad.addColorStop(0.45, 'rgba(210, 230, 255, 0.34)');
    grad.addColorStop(0.8, 'rgba(180, 200, 255, 0.08)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4-point cosmos sparkles
  for (let i = 0; i < 24; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 3 + rand() * 6;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.fill();
  }

  return canvas;
}

function createEtchedFoilCanvas() {
  const size = 160;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#555';
  ctx.fillRect(0, 0, size, size);

  // Concentric fingerprint / guilloche etched ridges
  ctx.lineWidth = 1.1;
  const cx = size / 2;
  const cy = size / 2;
  for (let r = 6; r < size * 1.05; r += 4) {
    ctx.strokeStyle = r % 8 === 0 ? 'rgba(255,255,255,0.42)' : 'rgba(20,20,20,0.45)';
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.15) {
      const wave = Math.sin(a * 6 + r * 0.12) * 3;
      const px = cx + Math.cos(a) * (r + wave);
      const py = cy + Math.sin(a) * (r + wave);
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  return canvas;
}

function createHexPrismCanvas() {
  const size = 120;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#181818';
  ctx.fillRect(0, 0, size, size);

  const step = 20;
  ctx.lineWidth = 1;
  for (let y = -step; y < size + step; y += step) {
    for (let x = -step; x < size + step; x += step) {
      const shade = ((x + y) / step) % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(180,220,255,0.12)';
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + step, y);
      ctx.lineTo(x + step / 2, y + step);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.stroke();
    }
  }

  return canvas;
}

export function initHoloTextures() {
  setCanvasCssVar('--glitter', createGlitterCanvas());
  setCanvasCssVar('--cosmos', createCosmosCanvas());
  setCanvasCssVar('--foil-etch', createEtchedFoilCanvas());
  setCanvasCssVar('--foil-hex', createHexPrismCanvas());
}
