/* A2O project page scripts. No build step, no dependencies. */

document.documentElement.classList.add('js');   // lets the stylesheet hold numbers back until their block is seen

/* Fill these in when the links exist. An empty string keeps the button in its "soon" state. */
const LINKS = {
  paper: '',  // e.g. 'https://arxiv.org/abs/XXXX.XXXXX'
  code: '',   // e.g. 'https://github.com/daehunkim1029/A2O'
};

/* ------------------------------------------------------------------ */
/* Voxel wordmark: the letters start as the partial surface a camera   */
/* would see, then fill in to complete shapes.                         */
/* ------------------------------------------------------------------ */

const GLYPHS = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  2: ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
};

function buildVoxels(text, depth) {
  const voxels = [];
  let col = 0;
  for (const ch of text) {
    const g = GLYPHS[ch];
    for (let row = 0; row < 7; row++) {
      for (let c = 0; c < 5; c++) {
        if (g[row][c] !== '#') continue;
        for (let d = 0; d < depth; d++) voxels.push({ c: col + c, r: 6 - row, d });
      }
    }
    col += 6;
  }
  return { voxels, cols: col - 1 };
}

function drawWordmark(canvas, opts = {}) {
  const depth = 3;
  const { voxels, cols } = buildVoxels('A2O', depth);
  const has = new Set(voxels.map(v => `${v.c},${v.r},${v.d}`));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ctx = canvas.getContext('2d');

  const padCols = 2.2;                 // ground margin left and right, in voxels
  const unitsW = cols + padCols * 2 + depth * 0.46 + 1.6;
  const unitsH = 7 + depth * 0.34 + 2.6;
  let s, W, H, ox, oy, dx, dy;

  function layout() {
    const cssW = canvas.parentElement.clientWidth;
    s = Math.max(10, Math.min(opts.maxUnit || 30, cssW / unitsW));
    W = Math.round(unitsW * s);
    H = Math.round(unitsH * s);
    const dpr = Math.min(window.devicePixelRatio || 1, 3) * (opts.scale || 1);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.aspectRatio = `${W} / ${H}`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dx = 0.46 * s; dy = -0.34 * s;
    ox = (padCols + 0.3) * s;
    oy = H - 1.5 * s;
  }

  const P = (c, r, d) => [ox + c * s + d * dx, oy - r * s + d * dy];
  function quad(a, b, c, d, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]);
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }

  function ground() {
    const g0 = -padCols, g1 = cols + padCols, back = depth + 2.2, front = -1.4, th = 0.3;
    // top: driveable surface, with a sidewalk strip along the back edge
    quad(P(g0, 0, front), P(g1, 0, front), P(g1, 0, back), P(g0, 0, back), '#e69b1f');
    quad(P(g0, 0, back - 1), P(g1, 0, back - 1), P(g1, 0, back), P(g0, 0, back), '#e0399e');
    // voxel grid on the ground
    ctx.strokeStyle = 'rgba(11,14,19,0.28)'; ctx.lineWidth = 1;
    for (let c = Math.ceil(g0); c <= g1; c++) {
      const a = P(c, 0, front), b = P(c, 0, back);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    for (let d = Math.ceil(front); d <= back; d++) {
      const a = P(g0, 0, d), b = P(g1, 0, d);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    // thin slab: front and right edges
    quad(P(g0, 0, front), P(g1, 0, front), P(g1, -th, front), P(g0, -th, front), '#a86d0e');
    quad(P(g1, 0, front), P(g1, 0, back - 1), P(g1, -th, back - 1), P(g1, -th, front), '#8a590b');
    quad(P(g1, 0, back - 1), P(g1, 0, back), P(g1, -th, back), P(g1, -th, back - 1), '#93205f');
  }

  const edge = 'rgba(11,14,19,0.55)';
  function cube(v, alpha) {
    const { c, r, d } = v;
    ctx.globalAlpha = alpha;
    if (!has.has(`${c},${r + 1},${d}`)) quad(P(c, r + 1, d), P(c + 1, r + 1, d), P(c + 1, r + 1, d + 1), P(c, r + 1, d + 1), '#8494ff', edge);
    if (!has.has(`${c + 1},${r},${d}`)) quad(P(c + 1, r + 1, d), P(c + 1, r + 1, d + 1), P(c + 1, r, d + 1), P(c + 1, r, d), '#2334ad', edge);
    if (!has.has(`${c},${r},${d - 1}`)) quad(P(c, r + 1, d), P(c + 1, r + 1, d), P(c + 1, r, d), P(c, r, d), '#3f5bff', edge);
    ctx.globalAlpha = 1;
  }

  // deterministic "observed" subset of the camera-facing surface
  const seen = v => v.d === 0 && ((v.c * 7 + v.r * 13 + ((v.c * v.r) % 5)) % 10) < 6;
  const order = voxels.slice().sort((a, b) => (b.d - a.d) || (a.r - b.r) || (a.c - b.c));

  function frame(t) {                  // t in ms since start; Infinity = final state
    ctx.clearRect(0, 0, W, H);
    ground();
    const fill = d => Math.max(0, Math.min(1, (t - 900 - d * 260) / 320));
    for (const v of order) {
      const a = fill(v.d);
      if (a > 0) cube(v, a);
    }
    // partial observation: cyan points on the visible surface, fading once the shape completes
    const dots = Math.max(0, Math.min(1, t / 400)) * (1 - Math.max(0, Math.min(1, (t - 1500) / 500)));
    if (dots > 0) {
      ctx.fillStyle = '#19e9f3';
      for (const v of voxels) {
        if (!seen(v)) continue;
        const p = P(v.c + 0.5, v.r + 0.5, 0);
        ctx.globalAlpha = dots;
        ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(1.6, s * 0.13), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  let started = null;
  function tick(now) {
    if (started === null) started = now;
    const t = now - started;
    frame(t);
    if (t < 2200) requestAnimationFrame(tick); else frame(Infinity);
  }

  layout();
  if (reduce || opts.still) frame(Infinity); else requestAnimationFrame(tick);

  let rw;
  window.addEventListener('resize', () => {
    clearTimeout(rw);
    rw = setTimeout(() => { layout(); frame(Infinity); }, 120);
  });
}

/* ------------------------------------------------------------------ */
/* Charts                                                              */
/* ------------------------------------------------------------------ */

const CHARTS = {
  labelQuality: {
    unit: 'mIoU', max: 30, ticks: [0, 10, 20, 30],
    bars: [['Gaussian\nOcc', 12.59], ['PG-Occ', 15.15], ['Gaussian\nFlowOcc', 17.08], ['AutoOcc-V', 20.92], ['A2O', 26.56, true]],
  },
  downstream: {
    unit: 'mIoU', max: 30, ticks: [0, 10, 20, 30],
    bars: [['Gaussian\nOcc', 11.26], ['EasyOcc', 15.96], ['Gaussian\nFlowOcc', 17.08], ['ShelfOcc\n+STCOcc', 22.87], ['A2O\n+STCOcc', 26.61, true]],
  },
  vehicles: {
    unit: 'IoU', max: 40, ticks: [0, 10, 20, 30, 40], series: ['AutoOcc-V', 'A2O'],
    groups: [['bus', 7.81, 30.71], ['car', 20.42, 33.64], ['truck', 12.88, 19.13], ['trailer', 4.23, 6.47]],
  },
  ground: {
    unit: 'IoU', max: 80, ticks: [0, 20, 40, 60, 80], series: ['AutoOcc-V', 'A2O'],
    groups: [['driveable\nsurface', 55.54, 76.32], ['sidewalk', 24.23, 40.66], ['terrain', 27.14, 50.18]],
  },
};

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

function renderChart(host, spec) {
  const plot = el('div', 'chart-plot');
  const grid = el('div', 'chart-grid');
  for (const t of spec.ticks) {
    const line = el('span', t === 0 ? 'zero' : '');
    line.style.bottom = `${(t / spec.max) * 100}%`;
    line.appendChild(el('em', '', String(t)));
    grid.appendChild(line);
  }
  const bars = el('div', 'chart-bars');
  const xs = el('div', 'chart-x');
  xs.setAttribute('aria-hidden', 'true');

  let n = 0;
  const addBar = (col, name, v, ours) => {
    const b = el('div', ours ? 'bar bar--ours' : 'bar');
    b.style.setProperty('--i', n++);
    b.style.setProperty('--h', `${(v / spec.max) * 100}%`);
    b.dataset.v = v.toFixed(2);
    b.dataset.tip = `${name.replace(/\n/g, ' ')}|${v.toFixed(2)} ${spec.unit}`;
    b.tabIndex = 0;
    b.setAttribute('role', 'img');
    b.setAttribute('aria-label', `${name.replace(/\n/g, ' ')}: ${v.toFixed(2)} ${spec.unit}`);
    col.appendChild(b);
  };

  if (spec.bars) {
    for (const [name, v, ours] of spec.bars) {
      const col = el('div', 'chart-col');
      addBar(col, name, v, ours);
      bars.appendChild(col);
      const x = el('span', ours ? 'ours' : '');
      x.innerHTML = name.replace(/\n/g, '<br>');
      xs.appendChild(x);
    }
  } else {
    for (const [name, a, b] of spec.groups) {
      const col = el('div', 'chart-col');
      addBar(col, `${name} (${spec.series[0]})`, a, false);
      addBar(col, `${name} (${spec.series[1]})`, b, true);
      bars.appendChild(col);
      const x = el('span');
      x.innerHTML = `${name.replace(/\n/g, ' ')}<b>+${(b - a).toFixed(2)}</b>`;
      xs.appendChild(x);
    }
  }
  plot.append(grid, bars);
  host.append(plot, xs);
}

function initCharts() {
  document.querySelectorAll('[data-chart]').forEach(h => renderChart(h, CHARTS[h.dataset.chart]));

  const tip = el('div', 'tip');
  tip.setAttribute('role', 'status');
  document.body.appendChild(tip);
  const show = (target, x, y) => {
    const [name, val] = target.dataset.tip.split('|');
    tip.innerHTML = '';
    tip.append(document.createTextNode(`${name}  `), el('b', '', val));
    tip.classList.add('on');
    const r = tip.getBoundingClientRect();
    tip.style.left = `${Math.max(8, Math.min(window.innerWidth - r.width - 8, x - r.width / 2))}px`;
    tip.style.top = `${Math.max(8, y - r.height - 12)}px`;
  };
  const hide = () => tip.classList.remove('on');
  document.addEventListener('pointermove', e => {
    const t = e.target.closest ? e.target.closest('[data-tip]') : null;
    if (t) show(t, e.clientX, e.clientY); else hide();
  });
  document.addEventListener('focusin', e => {
    if (e.target.dataset && e.target.dataset.tip) {
      const r = e.target.getBoundingClientRect();
      show(e.target, r.left + r.width / 2, r.top);
    }
  });
  document.addEventListener('focusout', hide);
  window.addEventListener('scroll', hide, { passive: true });
}

/* ------------------------------------------------------------------ */
/* Compare slider: a reference on the left, A2O on the right. The      */
/* range input covers the picture, so mouse, touch and arrow keys work. */
/* ------------------------------------------------------------------ */

const BEFORE = {
  lifting: { tag: 'Depth lifting', verdict: 'Incomplete objects, noisy ground', cls: 'verdict--bad', alt: 'Depth-lifting auto-label of the same intersection: vehicles are thin partial shells.' },
  rendering: { tag: 'Rendering-based', verdict: 'Blurry objects, noisy ground', cls: 'verdict--bad', alt: 'Rendering-based self-supervised result of the same intersection: vehicles are smeared blobs.' },
  gt: { tag: 'Ground truth', verdict: 'Reference: LiDAR measurement, manual annotation', cls: 'verdict--ref', alt: 'Ground-truth occupancy of the same intersection.' },
};

function initCompare() {
  const root = document.getElementById('compare');
  if (!root) return;
  const range = root.querySelector('input[type="range"]');
  const img = document.getElementById('cmp-before');
  const set = v => root.style.setProperty('--pos', `${v}%`);
  let touched = false;
  range.addEventListener('input', () => { touched = true; set(range.value); });
  ['pointerdown', 'keydown'].forEach(ev => range.addEventListener(ev, () => { touched = true; }));

  const buttons = [...document.querySelectorAll('[data-before]')];
  buttons.forEach(btn => {
    new Image().src = `static/images/cmp_${btn.dataset.before}.webp`;
    btn.addEventListener('click', () => {
      const b = BEFORE[btn.dataset.before];
      buttons.forEach(x => x.setAttribute('aria-pressed', x === btn ? 'true' : 'false'));
      img.src = `static/images/cmp_${btn.dataset.before}.webp`;
      img.alt = b.alt;
      document.getElementById('cmp-tag').textContent = b.tag;
      document.getElementById('cmp-verdict').textContent = b.verdict;
      document.getElementById('cmp-left').className = `verdict ${b.cls}`;
    });
  });

  // one sweep the first time it is seen, to show that the handle moves; any touch cancels it
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const from = 88, to = 50, ms = 1500;
  set(from); range.value = from;
  const io = new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting) return;
    io.disconnect();
    const t0 = performance.now() + 350;
    const step = now => {
      if (touched) return;
      const p = Math.max(0, Math.min(1, (now - t0) / ms));
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const v = from + (to - from) * e;
      set(v); range.value = v;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, { threshold: 0.45 });
  io.observe(root);
}

/* ------------------------------------------------------------------ */
/* Scene viewer: flip one picture between ground truth, A2O and model  */
/* ------------------------------------------------------------------ */

const VIEW_CAPTION = {
  gt: 'Occ3D ground truth, from LiDAR measurement and manual annotation.',
  a2o: 'A2O label, generated from the six camera images alone.',
  model: 'Prediction of STCOcc trained only on A2O labels.',
};

function initViewers() {
  const viewers = [...document.querySelectorAll('.viewer')];
  const show = k => viewers.forEach(v => {
    v.querySelectorAll('.stack img').forEach(i => i.classList.toggle('on', i.dataset.k === k));
    v.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k ? 'true' : 'false'));
    const cap = v.querySelector('.cap');
    cap.textContent = '';
    cap.append(el('b', '', 'Output'), document.createTextNode(VIEW_CAPTION[k]));
  });
  viewers.forEach(v => v.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => show(b.dataset.k))));
  if (viewers.length) show('a2o');
}

/* ------------------------------------------------------------------ */
/* Reveal: charts and number tables animate once, when first seen      */
/* ------------------------------------------------------------------ */

function countUp(node, ms) {
  const to = parseFloat(node.dataset.count);
  const from = parseFloat(node.dataset.from || '0');
  const prefix = node.dataset.prefix || '';
  const t0 = performance.now();
  const step = now => {
    const p = Math.max(0, Math.min(1, (now - t0) / ms));
    const e = 1 - Math.pow(1 - p, 3);
    node.textContent = prefix + (from + (to - from) * e).toFixed(2);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function initReveal() {
  const blocks = [...document.querySelectorAll('[data-reveal]')];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    blocks.forEach(b => b.classList.add('in'));
    return;
  }
  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      e.target.classList.add('in');
      e.target.querySelectorAll('[data-count]').forEach(n => countUp(n, 1300));
    }
  }, { threshold: 0.3 });
  blocks.forEach(b => io.observe(b));
}

function initTables() {
  // row order for the staggered entrance, and a column highlight that follows the pointer
  document.querySelectorAll('.tbl--dense').forEach(table => {
    [...table.tBodies[0].rows].forEach((r, i) => r.style.setProperty('--r', i));
    const mark = idx => {
      table.querySelectorAll('.hl-col').forEach(c => c.classList.remove('hl-col'));
      if (idx > 0) [...table.rows].forEach(r => { if (r.cells[idx]) r.cells[idx].classList.add('hl-col'); });
    };
    table.addEventListener('pointerover', e => {
      const cell = e.target.closest('td, th');
      if (cell) mark(cell.cellIndex);
    });
    table.addEventListener('pointerleave', () => mark(-1));
  });
}

/* ------------------------------------------------------------------ */
/* Pipeline: a tour that spotlights one stage of the figure at a time  */
/* ------------------------------------------------------------------ */

function initPipeline() {
  const root = document.getElementById('pipe');
  if (!root) return;
  const zones = [...root.querySelectorAll('.pipe-zone')];
  const stages = [...root.querySelectorAll('.stage')];
  const scroller = root.querySelector('.pipe-scroll');
  const toggle = document.getElementById('pipe-toggle');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STAGE_MS = 4200, ALL_MS = 2600;
  let active = -1, touring = false, visible = false, started = false, timer = null;

  function show(i) {                     // 0..3 focuses a stage, -1 shows the whole figure
    active = i;
    if (i < 0) root.removeAttribute('data-active'); else root.dataset.active = String(i);
    zones.forEach((z, k) => z.classList.toggle('on', k === i));
    stages.forEach((s, k) => s.setAttribute('aria-pressed', k === i ? 'true' : 'false'));
    if (i >= 0 && scroller.scrollWidth > scroller.clientWidth + 4) {
      scroller.scrollTo({ left: Math.max(0, zones[i].offsetLeft - 12), behavior: reduce ? 'auto' : 'smooth' });
    }
  }
  function schedule() {
    clearTimeout(timer);
    if (!touring || !visible) return;
    const ms = active < 0 ? ALL_MS : STAGE_MS;
    root.style.setProperty('--dur', `${ms}ms`);
    timer = setTimeout(() => { show(active >= 3 ? -1 : active + 1); schedule(); }, ms);
  }
  function setTouring(on) {
    touring = on;
    root.classList.toggle('touring', on);
    toggle.textContent = on ? 'Pause tour' : 'Play tour';
    if (on) { if (active < 0) show(0); schedule(); } else clearTimeout(timer);
  }
  function pick(i) {                     // a click takes over from the tour
    setTouring(false);
    show(active === i ? -1 : i);
  }

  stages.forEach((s, i) => s.addEventListener('click', () => pick(i)));
  zones.forEach((z, i) => z.addEventListener('click', () => pick(i)));
  toggle.hidden = false;
  toggle.textContent = 'Play tour';
  toggle.addEventListener('click', () => setTouring(!touring));

  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (visible && !started && !reduce) { started = true; setTouring(true); }
    else if (visible) schedule(); else clearTimeout(timer);
  }, { threshold: 0.35 }).observe(root);
}

/* ------------------------------------------------------------------ */
/* Videos: chapters, and play looping clips only while they are visible */
/* ------------------------------------------------------------------ */

function fmt(t) { return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; }

function initChapters() {
  document.querySelectorAll('[data-chapters-for]').forEach(list => {
    const video = document.getElementById(list.dataset.chaptersFor);
    const buttons = [...list.querySelectorAll('button')];
    const starts = buttons.map(b => parseFloat(b.dataset.t));
    buttons.forEach((b, i) => {
      b.appendChild(el('span', 't', fmt(starts[i])));
      b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
      b.addEventListener('click', () => {
        video.currentTime = starts[i] + 0.05;
        video.play().catch(() => {});
      });
    });
    video.addEventListener('timeupdate', () => {
      let k = 0;
      starts.forEach((s, i) => { if (video.currentTime >= s) k = i; });
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === k ? 'true' : 'false'));
    });
  });
}

function initAutoVideos() {
  // Muted clips start when they scroll into view and stop when they leave it.
  // A clip the viewer paused by hand stays paused until they press play again.
  const vids = [...document.querySelectorAll('video[data-auto]')];
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    vids.forEach(v => { v.controls = true; });
    return;
  }
  const state = new WeakMap();
  vids.forEach(v => {
    state.set(v, { visible: false, byScript: false, userPaused: false });
    v.addEventListener('pause', () => {
      const st = state.get(v);
      if (st.byScript) st.byScript = false; else if (st.visible && !v.ended) st.userPaused = true;
    });
    v.addEventListener('play', () => { state.get(v).userPaused = false; });
  });
  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      const v = e.target, st = state.get(v);
      st.visible = e.isIntersecting;
      if (st.visible) {
        if (!st.userPaused) v.play().catch(() => {});
      } else if (!v.paused) {
        st.byScript = true;
        v.pause();
      }
    }
  }, { threshold: 0.3 });
  vids.forEach(v => io.observe(v));
}

/* ------------------------------------------------------------------ */
/* Tabs, copy, links, nav                                              */
/* ------------------------------------------------------------------ */

function initTabs() {
  document.querySelectorAll('[role="tablist"]').forEach(list => {
    const tabs = [...list.querySelectorAll('[role="tab"]')];
    const select = i => {
      tabs.forEach((t, k) => {
        t.setAttribute('aria-selected', k === i ? 'true' : 'false');
        t.tabIndex = k === i ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = k !== i;
      });
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(i));
      t.addEventListener('keydown', e => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const n = (i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
        select(n); tabs[n].focus();
      });
    });
    select(0);
  });
}

function initCopy() {
  const btn = document.getElementById('copy-bib');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    const text = document.getElementById('bibtex').textContent;
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = 'Copied';
    } catch (err) {
      const r = document.createRange();
      r.selectNodeContents(document.getElementById('bibtex'));
      const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
      btn.textContent = 'Selected, press Ctrl+C';
    }
    setTimeout(() => { btn.textContent = 'Copy BibTeX'; }, 2000);
  });
}

function initLinks() {
  document.querySelectorAll('[data-link]').forEach(a => {
    const url = LINKS[a.dataset.link];
    if (url) {
      a.href = url; a.target = '_blank'; a.rel = 'noopener';
      a.removeAttribute('aria-disabled');
      const soon = a.querySelector('.soon'); if (soon) soon.remove();
    } else {
      a.addEventListener('click', e => e.preventDefault());
    }
  });
}

function initNav() {
  const links = [...document.querySelectorAll('.nav-links a')];
  const map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      links.forEach(a => a.removeAttribute('aria-current'));
      const a = map.get(e.target.id);
      if (a) a.setAttribute('aria-current', 'true');
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  // Watch every section, so the highlight clears in sections that have no nav link.
  document.querySelectorAll('main > section[id]').forEach(s => io.observe(s));
}

document.addEventListener('DOMContentLoaded', () => {
  const mark = document.getElementById('wordmark');
  if (mark) drawWordmark(mark, { maxUnit: 30, still: mark.dataset.still === 'true', scale: parseFloat(mark.dataset.scale || '1') });
  initCompare();
  initViewers();
  initCharts();
  initReveal();
  initTables();
  initPipeline();
  initChapters();
  initAutoVideos();
  initTabs();
  initCopy();
  initLinks();
  initNav();
});
