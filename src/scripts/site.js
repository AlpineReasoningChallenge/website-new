// Site behaviour: smooth scrolling, scroll-linked motion and the 3D surfaces.
// Anything this file hides, this file also shows again, and it only hides things that are
// still below the screen when it runs. If it fails, nothing stays hidden.
import Lenis from 'lenis';
import { nightSky } from './sky.js';

const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);

// The pinned story catches at each gap between its progress bars: as a new step arrives, the page
// moves much less for the same turn of the wheel, then frees up again. It only drags on the
// wheel and the trackpad and never stops them, so nobody can get stuck. Touch, the keyboard, the
// scrollbar and reduced motion are left alone.
const CATCH_LENGTH = 150; // how far past each gap the drag lasts, in pixels of page
const CATCH_GRIP = 0.15; // how much of the wheel gets through right at the gap: lower is stickier

/** How far the page should really move when the wheel asks to move it by delta from a position. */
function catchAtGaps(from, delta) {
  const reach = [from, from + delta].sort((a, b) => a - b);
  const near = stories.flatMap((story) => story.gaps).filter((gap) => reach[1] > gap && reach[0] < gap + CATCH_LENGTH);
  if (!near.length) return delta;
  const way = Math.sign(delta);
  let at = from;
  // Walk there a few pixels of wheel at a time, so even one big swipe feels the drag.
  for (let left = Math.abs(delta); left > 0; left -= 4) {
    const past = near.map((gap) => at - gap).find((u) => u >= 0 && u < CATCH_LENGTH);
    const share = past === undefined ? 1 : CATCH_GRIP + (1 - CATCH_GRIP) * (past / CATCH_LENGTH) ** 2;
    at += way * Math.min(4, left) * share;
  }
  // Never exactly nothing: the smooth scrolling would hand the event back to the browser, which
  // would then jump the whole way.
  return way * Math.max(0.01, Math.abs(at - from));
}

// Smooth wheel scrolling. Touch scrolling stays native. In-page links glide to their target.
function smoothScroll() {
  if (reduce) return;
  const lenis = new Lenis({
    lerp: 0.12,
    smoothWheel: true,
    virtualScroll: (data) => {
      const { event } = data;
      // Wheel and trackpad only, and not while zooming or swiping sideways.
      if (event.type === 'wheel' && !event.ctrlKey && Math.abs(data.deltaY) > Math.abs(data.deltaX)) {
        data.deltaY = catchAtGaps(lenis.targetScroll, data.deltaY);
      }
      return true;
    },
  });
  const raf = (time) => {
    lenis.raf(time);
    requestAnimationFrame(raf);
  };
  requestAnimationFrame(raf);
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || link.classList.contains('skip-link') || link.hash.length < 2) return;
    if ('toTop' in link.dataset) {
      event.preventDefault();
      // Keyboard users start again from the top too, not from the footer.
      document.body.tabIndex = -1;
      document.body.focus({ preventScroll: true });
      document.body.addEventListener('blur', () => document.body.removeAttribute('tabindex'), { once: true });
      lenis.scrollTo(0, { duration: 1.4 });
      return;
    }
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    const header = document.querySelector('.site-header');
    lenis.scrollTo(target, { offset: -(header ? header.offsetHeight : 0), duration: 1.1 });
    history.pushState(null, '', link.hash);
  });
}

// "57 days to go". Left hidden once the day has passed.
function countdown() {
  for (const el of document.querySelectorAll('[data-countdown]')) {
    const [y, m, d] = el.dataset.countdown.split('-').map(Number);
    const now = new Date();
    const days = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
    if (days < 0) continue;
    el.textContent = days > 1 ? `${days} days to go` : days === 1 ? 'Tomorrow' : 'Today';
    el.hidden = false;
  }
}

// Items marked data-reveal arrive as they reach the screen, one after another within a group.
function reveals() {
  if (reduce || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(
    (entries) => {
      let order = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        io.unobserve(el);
        const delay = Math.min(order++, 5) * 90;
        el.style.setProperty('--reveal-delay', `${delay}ms`);
        el.classList.add('reveal-go');
        el.classList.remove('reveal-wait');
        setTimeout(() => {
          el.classList.remove('reveal-go');
          el.style.removeProperty('--reveal-delay');
        }, delay + 1600);
      }
    },
    { rootMargin: '0px 0px -7% 0px' },
  );
  for (const el of document.querySelectorAll('[data-reveal]')) {
    if (el.getBoundingClientRect().top < innerHeight * 0.92) continue;
    el.classList.add('reveal-wait');
    io.observe(el);
  }
}

// The logo's arc: its star flies in from the far end and draws the line behind it.
function draws() {
  if (reduce || !('IntersectionObserver' in window)) return;
  const prepare = (svg) => {
    const line = svg.querySelector('.arc-line');
    const star = svg.querySelector('.arc-star');
    if (!line || !star) return null;
    const length = line.getTotalLength();
    const rest = line.getPointAtLength(0);
    // How far the star ends up beyond the line's last point, straight on from it.
    const box = star.getBBox();
    const beyond = { x: box.x + box.width / 2 - rest.x, y: box.y + box.height / 2 - rest.y };
    return (progress) => {
      const at = line.getPointAtLength((1 - progress) * length);
      line.style.strokeDasharray = '1';
      line.style.strokeDashoffset = String(-(1 - progress));
      line.style.opacity = progress > 0.001 ? '1' : '0';
      // While the line is drawing, the star leads from its very tip. Only at the end does it move
      // on ahead; held at that distance all the way, it would hang off to one side of the curve.
      const ahead = smooth(clamp((progress - 0.82) / 0.18)) - 1;
      star.style.translate = `${at.x - rest.x + beyond.x * ahead}px ${at.y - rest.y + beyond.y * ahead}px`;
      star.style.rotate = `${(1 - progress) * 420}deg`;
      star.style.opacity = String(clamp(progress * 7));
    };
  };
  const waiting = new Map();
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        io.unobserve(entry.target);
        const paint = waiting.get(entry.target);
        let start = 0;
        const step = (now) => {
          start ||= now + 250;
          const t = clamp((now - start) / 1300);
          paint(t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
          if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }
    },
    { threshold: 0.6 },
  );
  for (const el of document.querySelectorAll('[data-draw]')) {
    if (el.getBoundingClientRect().top < innerHeight * 0.9) continue;
    const paint = prepare(el);
    if (!paint) continue;
    paint(0);
    waiting.set(el, paint);
    io.observe(el);
  }
}

// The 3D surfaces. The library loads only when a surface is about to be seen.
const surfaces = new WeakMap();
const mounted = new Set();

// Light and dark. The head script has already chosen; this runs the header button.
const isNight = () => root.dataset.theme === 'dark';

function applyTheme(theme) {
  root.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = theme === 'dark' ? '#0b0f10' : '#ffffff';
  for (const button of document.querySelectorAll('[data-theme-toggle]')) {
    const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    button.setAttribute('aria-label', label);
    button.title = label;
  }
  for (const instance of mounted) instance.setNight(theme === 'dark');
  dispatchEvent(new CustomEvent('arc:theme', { detail: theme }));
}

const savedTheme = () => {
  try {
    return localStorage.getItem('arc-theme');
  } catch {
    return null;
  }
};

function themeSwitch() {
  applyTheme(root.dataset.theme === 'dark' ? 'dark' : 'light');
  for (const button of document.querySelectorAll('[data-theme-toggle]')) {
    button.addEventListener('click', () => {
      const next = isNight() ? 'light' : 'dark';
      try {
        localStorage.setItem('arc-theme', next);
      } catch {}
      if (reduce || !document.startViewTransition) {
        applyTheme(next);
        return;
      }
      // The new look spreads out in a circle from the button.
      const box = button.getBoundingClientRect();
      const x = box.left + box.width / 2;
      const y = box.top + box.height / 2;
      root.style.setProperty('--tx', `${x}px`);
      root.style.setProperty('--ty', `${y}px`);
      root.style.setProperty('--tr', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
      root.classList.add('theme-switching');
      document.startViewTransition(() => applyTheme(next)).finished.finally(() => root.classList.remove('theme-switching'));
    });
  }
  // Keep other tabs, and pages restored by the back button, on the same choice.
  const sync = () => {
    const saved = savedTheme();
    if (saved && saved !== root.dataset.theme) applyTheme(saved);
  };
  addEventListener('storage', sync);
  addEventListener('pageshow', (event) => event.persisted && sync());
  if (root.dataset.defaultTheme === 'system') {
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (event) => {
      if (!savedTheme()) applyTheme(event.matches ? 'dark' : 'light');
    });
  }
}

function mountSurfaces() {
  const hosts = [...document.querySelectorAll('[data-surface]')];
  if (!hosts.length || !root.classList.contains('webgl')) return;
  let library;
  const load = () => (library ??= import('../scene/surface.js'));
  const mount = (host) => {
    load()
      .then(({ createSurface }) => {
        const instance = createSurface(host.querySelector('canvas'), {
          sequence: host.dataset.surface.split(' '),
          night: isNight(),
          intro: 'intro' in host.dataset && scrollY < 80,
          reduced: reduce,
          feast: 'feast' in host.dataset,
          onReady: () => {
            host.classList.remove('is-failed');
            host.classList.add('is-live');
          },
          onFail: () => {
            host.classList.remove('is-live');
            host.classList.add('is-failed');
          },
        });
        surfaces.set(host, instance);
        mounted.add(instance);
        if (host.dataset.phase) instance.morphTo(Number(host.dataset.phase));
        update();
      })
      .catch(() => host.classList.add('is-failed'));
  };
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        io.unobserve(entry.target);
        mount(entry.target);
      }
    },
    { rootMargin: '700px 0px' },
  );
  for (const host of hosts) {
    if ('eager' in host.dataset) mount(host);
    else io.observe(host);
  }
}

// Tabs that also turn a surface into the chosen tab's shape. Without JavaScript every panel shows.
function surfaceTabs() {
  for (const group of document.querySelectorAll('[data-tabs]')) {
    const tabs = [...group.querySelectorAll('[role="tab"]')];
    const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
    const host = group.querySelector('[data-surface]');
    const captions = [...group.querySelectorAll('[data-caption]')];
    const select = (index, focus) => {
      tabs.forEach((tab, i) => {
        tab.setAttribute('aria-selected', String(i === index));
        tab.tabIndex = i === index ? 0 : -1;
        panels[i].hidden = i !== index;
      });
      captions.forEach((caption, i) => caption.toggleAttribute('data-active', i === index));
      if (host) {
        host.dataset.phase = String(index);
        surfaces.get(host)?.morphTo(index);
      }
      if (focus) tabs[index].focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(i));
      tab.addEventListener('keydown', (event) => {
        const move = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[event.key];
        if (move === undefined) return;
        event.preventDefault();
        select((move + tabs.length) % tabs.length, true);
      });
    });
    select(0);
  }
}

function skies() {
  document.querySelectorAll('[data-sky]').forEach((canvas, i) => nightSky(canvas, { reduced: reduce, seed: 11 + i * 37 }));
}

// Everything tied to the scroll position is worked out in one pass per frame.
let header;
let parallax = [];
let timelines = [];
let stories = [];
let lifts = [];
let queued = false;

function update() {
  queued = false;
  const vh = innerHeight;
  header?.toggleAttribute('data-scrolled', scrollY > 4);

  for (const host of lifts) {
    surfaces.get(host)?.setLift(clamp(scrollY / (host.offsetHeight * 0.95)));
  }

  if (!reduce) {
    for (const el of parallax) {
      const box = el.parentElement.getBoundingClientRect();
      if (box.bottom < 0 || box.top > vh) continue;
      const offset = (box.top + box.height / 2 - vh / 2) / (vh / 2 + box.height / 2);
      el.style.translate = `0 ${(offset * -Number(el.dataset.parallax)).toFixed(2)}%`;
    }
  }

  for (const list of timelines) {
    const box = list.getBoundingClientRect();
    if (box.bottom < -vh || box.top > vh * 2) continue;
    const progress = reduce ? 1 : clamp((vh * 0.76 - box.top) / box.height);
    list.style.setProperty('--progress', progress.toFixed(4));
    const reach = box.top + box.height * progress;
    for (const item of list.children) {
      const rect = item.getBoundingClientRect();
      item.classList.toggle('is-ahead', progress < 1 && rect.top + rect.height / 2 > reach + 2);
    }
  }

  for (const story of stories) updateStory(story, vh);
}

// A story of steps beside a surface. The phase is 0 at the first shape, 1 at the second, and so on.
function updateStory(story, vh) {
  const box = story.el.getBoundingClientRect();
  if (box.bottom < -vh || box.top > vh * 2) return;
  const pinned = story.el.classList.contains('story-pinned');
  let phase = 0;
  if (pinned) {
    // Where each step sticks and lets go, measured from its list item: the stuck text itself
    // doesn't move, so its own position can't be used.
    const holds = story.steps.map((li) => {
      const rect = li.getBoundingClientRect();
      const inner = li.firstElementChild;
      const stick = parseFloat(getComputedStyle(inner).top) || 0;
      const from = scrollY + rect.top - stick;
      return { from, to: Math.max(from, scrollY + rect.bottom - stick - inner.offsetHeight) };
    });
    // The shape holds while its text is stuck, and morphs while one step hands over to the next.
    for (let i = 0; i < holds.length - 1; i++) {
      if (scrollY <= holds[i].to) break;
      const travel = holds[i + 1].from - holds[i].to;
      const between = clamp((scrollY - holds[i].to) / Math.max(1, travel));
      phase = i + smooth(clamp((between - 0.05) / 0.9));
    }
    // The gaps between the progress bars: where each later step arrives.
    story.gaps = holds.slice(1).map((hold) => hold.from);
    story.progress.forEach((bar, i) => {
      const end = i < holds.length - 1 ? holds[i + 1].from : holds[i].to;
      bar.style.setProperty('--fill', clamp((scrollY - holds[i].from) / Math.max(1, end - holds[i].from)).toFixed(3));
    });
    // Text fades as it leaves the place where it sticks, so one step reads at a time. On narrow
    // screens it leaves by sliding under the picture, so it has to be gone sooner.
    const narrow = matchMedia('(max-width: 56rem)').matches;
    for (const li of story.steps) {
      const inner = li.firstElementChild;
      const style = getComputedStyle(inner);
      const home = (parseFloat(style.top) || 0) + (style.translate === 'none' ? inner.offsetHeight / 2 : 0);
      const rect = inner.getBoundingClientRect();
      const offset = rect.top + rect.height / 2 - home;
      const span = narrow && offset < 0 ? 0.15 : 0.36;
      inner.style.opacity = clamp(1 - (Math.abs(offset) - vh * (narrow ? 0.02 : 0.05)) / (vh * span)).toFixed(3);
    }
  } else {
    story.gaps = [];
    // The line the text is read at: mid-screen beside the picture, lower when the picture sits above.
    const line = vh * (matchMedia('(max-width: 56rem)').matches ? 0.74 : 0.52);
    const centres = story.steps.map((li) => {
      const rect = li.firstElementChild.getBoundingClientRect();
      return rect.top + rect.height / 2;
    });
    if (line >= centres[centres.length - 1]) phase = centres.length - 1;
    else if (line > centres[0]) {
      let i = 0;
      while (line > centres[i + 1]) i++;
      const between = (line - centres[i]) / (centres[i + 1] - centres[i]);
      phase = i + smooth(clamp((between - 0.24) / 0.52));
    }
  }
  const active = Math.round(phase);
  surfaces.get(story.surface)?.setPhase(reduce ? active : phase);
  if (active !== story.active) {
    story.active = active;
    story.steps.forEach((step, i) => step.toggleAttribute('data-active', i === active));
    story.captions.forEach((caption, i) => caption.toggleAttribute('data-active', i === active));
  }
}

// Steps are pinned only where every one of them fits in the space it would stick in. On a short
// window, a small phone or with enlarged text, the story scrolls normally instead.
function fitStories() {
  if (!stories.length || !root.classList.contains('webgl')) return;
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
  document.body.append(probe);
  const screen = probe.offsetHeight || innerHeight;
  probe.remove();
  const narrow = matchMedia('(max-width: 56rem)').matches;
  for (const story of stories) {
    story.el.classList.add('story-pinned');
    const headerH = header ? header.offsetHeight : 0;
    const stage = story.surface.closest('.story-stage');
    const room = screen - headerH - (narrow && stage ? stage.offsetHeight + 24 : 24);
    const fits = story.steps.every((li) => li.firstElementChild.offsetHeight <= room);
    story.el.classList.toggle('story-pinned', fits);
    if (!fits) for (const li of story.steps) li.firstElementChild.style.opacity = '';
  }
}

function requestUpdate() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(update);
}

function scrollLinked() {
  header = document.querySelector('.site-header');
  parallax = [...document.querySelectorAll('[data-parallax]')];
  timelines = [...document.querySelectorAll('[data-timeline]')];
  lifts = [...document.querySelectorAll('[data-lift]')];
  stories = [...document.querySelectorAll('[data-story]')].map((el) => ({
    el,
    surface: el.querySelector('[data-surface]'),
    steps: [...el.querySelectorAll('[data-step]')],
    captions: [...el.querySelectorAll('[data-caption]')],
    progress: [...el.querySelectorAll('[data-progress]')],
    gaps: [],
    active: -1,
  }));
  if (stories.length) root.classList.add('story-on');
  const refit = () => {
    fitStories();
    requestUpdate();
  };
  addEventListener('scroll', requestUpdate, { passive: true });
  addEventListener('resize', refit, { passive: true });
  // Fonts and enlarged text change how tall the steps are.
  document.fonts?.ready.then(refit);
  if (stories.length && 'ResizeObserver' in window) {
    const watcher = new ResizeObserver(refit);
    for (const story of stories) for (const li of story.steps) for (const child of li.firstElementChild.children) watcher.observe(child);
  }
  fitStories();
  update();
}

for (const run of [themeSwitch, skies, smoothScroll, countdown, reveals, draws, surfaceTabs, scrollLinked, mountSurfaces]) {
  try {
    run();
  } catch (error) {
    // One feature failing must not stop the others.
    console.error(error);
  }
}
