// The night sky: twinkling stars, a few of the logo's four-point sparkles, and now and then a
// shooting star heading the same way as the one in the logo. It only draws while on screen.

// A small seeded random, so the sky is the same on every visit.
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sparkle(ctx, x, y, r) {
  const k = r * 0.16;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + k, y - k, x + r * 0.78, y);
  ctx.quadraticCurveTo(x + k, y + k, x, y + r);
  ctx.quadraticCurveTo(x - k, y + k, x - r * 0.78, y);
  ctx.quadraticCurveTo(x - k, y - k, x, y - r);
  ctx.fill();
}

export function nightSky(canvas, { reduced = false, seed = 7 } = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const density = Number(canvas.dataset.density) || 2;
  let stars = [];
  let width = 0;
  let height = 0;
  let visible = false;
  let frame = 0;
  let last = 0;
  let meteor = null;
  let nextMeteor = performance.now() + 2600;

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return false;
    if (w === width && h === height) return true;
    width = w;
    height = h;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const random = seeded(seed);
    const count = Math.min(320, Math.round((w * h * density) / 10000));
    stars = Array.from({ length: count }, (_, i) => ({
      x: random() * w,
      y: Math.pow(random(), 1.25) * h,
      r: i % 23 === 0 ? 3 + random() * 2.4 : 0.45 + Math.pow(random(), 3) * 1.15,
      big: i % 23 === 0,
      light: 0.22 + random() * 0.62,
      speed: 0.5 + random() * 1.7,
      shift: random() * Math.PI * 2,
      teal: random() < 0.22,
    }));
    return true;
  }

  function draw(now) {
    ctx.clearRect(0, 0, width, height);
    const t = now / 1000;
    for (const star of stars) {
      const twinkle = reduced ? 1 : 0.72 + 0.28 * Math.sin(t * star.speed + star.shift);
      ctx.globalAlpha = star.light * twinkle;
      ctx.fillStyle = star.teal ? '#7ee6d2' : '#dbeef2';
      if (star.big) sparkle(ctx, star.x, star.y, star.r * (0.85 + 0.15 * twinkle));
      else {
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    if (reduced) return;

    if (!meteor && now > nextMeteor) {
      meteor = {
        born: now,
        life: 900 + Math.random() * 500,
        x: width * (0.45 + Math.random() * 0.5),
        y: height * (0.04 + Math.random() * 0.28),
        // down and to the left, the way the logo's star travels
        angle: Math.PI * (0.84 + Math.random() * 0.08),
        reach: Math.min(520, width * 0.42),
      };
    }
    if (meteor) {
      const p = (now - meteor.born) / meteor.life;
      if (p >= 1) {
        meteor = null;
        nextMeteor = now + 4200 + Math.random() * 6500;
        return;
      }
      const along = 1 - Math.pow(1 - p, 2.2);
      const dx = Math.cos(meteor.angle);
      const dy = Math.sin(meteor.angle);
      const hx = meteor.x + dx * meteor.reach * along;
      const hy = meteor.y + dy * meteor.reach * along;
      const tail = 130 * Math.sin(Math.PI * Math.min(1, p * 1.1));
      const fade = Math.sin(Math.PI * p);
      const streak = ctx.createLinearGradient(hx, hy, hx - dx * tail, hy - dy * tail);
      streak.addColorStop(0, `rgba(214, 255, 244, ${0.95 * fade})`);
      streak.addColorStop(1, 'rgba(82, 213, 191, 0)');
      ctx.strokeStyle = streak;
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(hx - dx * tail, hy - dy * tail);
      ctx.stroke();
      ctx.globalAlpha = fade;
      ctx.fillStyle = '#e9fffa';
      sparkle(ctx, hx, hy, 4.5);
      ctx.globalAlpha = 1;
    }
  }

  function loop(now) {
    frame = 0;
    if (!visible || !resize()) return;
    // A quiet sky only needs 30 frames a second.
    if (now - last > 30) {
      last = now;
      draw(now);
    }
    if (!reduced) frame = requestAnimationFrame(loop);
  }

  const wake = () => {
    last = 0;
    if (!frame) frame = requestAnimationFrame(loop);
  };

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
  }).observe(canvas);
  new ResizeObserver(() => {
    if (resize()) wake();
  }).observe(canvas);
  // The hidden sky has no size until the dark theme shows it.
  addEventListener('arc:theme', () => {
    visible = canvas.getBoundingClientRect().bottom > 0 && canvas.getBoundingClientRect().top < innerHeight;
    wake();
  });
}
