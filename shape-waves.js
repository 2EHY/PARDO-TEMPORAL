(() => {
  const canvas = document.querySelector('.shape-waves-canvas');
  const hero = canvas?.closest('.hero-visual');
  const ctx = canvas?.getContext('2d', { alpha: true });
  if (!canvas || !hero || !ctx) return;

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const smallScreen = matchMedia('(max-width: 600px)');
  const spacing = () => smallScreen.matches ? 15 : 10;
  const ripples = [];
  let width = 0;
  let height = 0;
  let dpr = 1;
  let cols = 0;
  let rows = 0;
  let points = [];
  let titleMask = null;
  let titleMaskPixels = null;
  let pointer = { x: -1000, y: -1000, lastX: -1000, lastY: -1000, lastTime: 0 };
  let frameId = 0;
  let visible = true;
  let lastFrame = 0;

  const hash = (x, y) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };

  function resize() {
    const rect = hero.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    titleMask = document.createElement('canvas');
    titleMask.width = canvas.width;
    titleMask.height = canvas.height;
    const maskCtx = titleMask.getContext('2d', { willReadFrequently: true });
    maskCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const titleImage = hero.querySelector('img');
    if (titleImage?.complete && titleImage.naturalWidth) {
      const imageRect = titleImage.getBoundingClientRect();
      const heroRect = hero.getBoundingClientRect();
      const fit = getComputedStyle(titleImage).objectFit;
      const scale = fit === 'contain'
        ? Math.min(imageRect.width / titleImage.naturalWidth, imageRect.height / titleImage.naturalHeight)
        : Math.max(imageRect.width / titleImage.naturalWidth, imageRect.height / titleImage.naturalHeight);
      const imageWidth = titleImage.naturalWidth * scale;
      const imageHeight = titleImage.naturalHeight * scale;
      const offsetX = imageRect.left - heroRect.left + (imageRect.width - imageWidth) / 2;
      const offsetY = imageRect.top - heroRect.top + (imageRect.height - imageHeight) / 2;
      maskCtx.drawImage(titleImage, offsetX, offsetY, imageWidth, imageHeight);
    }
    titleMaskPixels = maskCtx.getImageData(0, 0, titleMask.width, titleMask.height).data;
    const cell = spacing();
    cols = Math.ceil(width / cell);
    rows = Math.ceil(height / cell);
    points = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const seed = hash(x, y);
        points.push({
          x: (x + .5) * cell,
          y: (y + .5) * cell,
          shape: Math.floor(seed * 3),
          size: .85 + hash(y + 37, x + 11) * .35,
          phase: hash(x + 91, y + 63) * Math.PI * 2
        });
      }
    }
    wake();
  }

  function drawShape(x, y, size, shape) {
    if (shape === 0) {
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    } else if (shape === 1) {
      ctx.beginPath();
      ctx.arc(x, y, size / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(x, y - size * .58);
      ctx.lineTo(x + size * .58, y + size * .48);
      ctx.lineTo(x - size * .58, y + size * .48);
      ctx.closePath();
      ctx.fill();
    }
  }

  function insideTitleClearance(x, y) {
    if (!titleMaskPixels) return false;
    const px = Math.max(0, Math.min(titleMask.width - 1, Math.round(x * dpr)));
    const py = Math.max(0, Math.min(titleMask.height - 1, Math.round(y * dpr)));
    const index = (py * titleMask.width + px) * 4;
    const red = titleMaskPixels[index];
    const green = titleMaskPixels[index + 1];
    const blue = titleMaskPixels[index + 2];
    const alpha = titleMaskPixels[index + 3];
    const isRedLetter = red > green * 1.32 && red > blue * 1.2;
    const nx = x / width;
    const ny = y / height;
    const isWhiteCredit = nx > .34 && nx < .66 && ny > .28 && ny < .39 &&
      red > 205 && green > 195 && blue > 190 && Math.max(red, green, blue) - Math.min(red, green, blue) < 45;
    return alpha > 0 && (isRedLetter || isWhiteCredit);
  }

  function render(now) {
    frameId = 0;
    if (!visible || document.hidden || reduceMotion.matches) return;
    lastFrame = now;
    const cell = spacing();
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';

    for (const p of points) {
      // Mantén despejados los rótulos integrados en la fotografía.
      if (insideTitleClearance(p.x, p.y)) continue;
      let displacement = 0;
      let intensity = 0;
      let waveX = 0;
      let waveY = 0;
      for (const wave of ripples) {
        const dx = p.x - wave.x;
        const dy = p.y - wave.y;
        const distance = Math.hypot(dx, dy);
        const radius = (now - wave.started) * wave.speed;
        const behind = distance - radius;
        const band = Math.exp(-Math.pow(behind / wave.width, 2));
        const fade = Math.max(0, 1 - radius / wave.maxRadius);
        const strength = band * fade * wave.strength;
        if (strength > intensity) {
          intensity = strength;
          waveX = dx / (distance || 1);
          waveY = dy / (distance || 1);
        }
        displacement += Math.sin(behind / 30) * strength * 2.2;
      }
      const ambient = .16 + (Math.sin(now * .0007 + p.phase) + 1) * .055;
      const dx = p.x - pointer.x;
      const dy = p.y - pointer.y;
      const distance = Math.hypot(dx, dy) || 1;
      const hover = Math.exp(-Math.pow(distance / 92, 2));
      const alpha = Math.min(1, ambient + intensity * .72 + hover * .68);
      if (alpha < .045) continue;
      const push = displacement + hover * 4;
      const px = p.x + waveX * push + (dx / distance) * hover * 2.5;
      const py = p.y + waveY * push + (dy / distance) * hover * 2.5;
      // Formas un poco mayores para que se distingan como cuadrados, círculos y triángulos.
      const size = cell * (.28 + p.size * .24 + intensity * .3 + hover * .42);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = intensity > .22 || hover > .18 ? '#ffffff' : '#a8f5f5';
      ctx.shadowColor = intensity > .25 || hover > .12 ? '#76efff' : 'transparent';
      ctx.shadowBlur = Math.max(intensity, hover) * 15;
      drawShape(px, py, size, p.shape);
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.globalCompositeOperation = 'source-over';
    ripples.splice(0, ripples.length, ...ripples.filter(w => now - w.started < w.maxRadius / w.speed * 1000));

    if (ripples.length) {
      frameId = requestAnimationFrame(render);
    } else {
      lastFrame = 0;
    }
  }

  function wake() {
    if (!frameId && visible && !document.hidden && !reduceMotion.matches) {
      frameId = requestAnimationFrame(render);
    }
  }

  function onPointerMove(event) {
    const rect = hero.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) return;
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const moved = Math.hypot(x - pointer.lastX, y - pointer.lastY);
    const now = performance.now();
    if (moved > 1 && now - pointer.lastTime > 32) {
      ripples.push({ x, y, started: now, speed: 315, width: 52, strength: 1, maxRadius: Math.hypot(width, height) * 1.15 });
      if (ripples.length > 10) ripples.shift();
      pointer.lastTime = now;
    }
    pointer.x = x;
    pointer.y = y;
    pointer.lastX = x;
    pointer.lastY = y;
    wake();
  }

  const observer = new IntersectionObserver(entries => {
    visible = entries.some(entry => entry.isIntersecting);
    if (visible) wake();
  });
  observer.observe(hero);
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(hero);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('visibilitychange', wake);
  reduceMotion.addEventListener('change', () => { if (reduceMotion.matches && frameId) cancelAnimationFrame(frameId); else wake(); });
  const heroImage = hero.querySelector('img');
  if (heroImage && !heroImage.complete) heroImage.addEventListener('load', resize, { once: true });
  resize();
})();






