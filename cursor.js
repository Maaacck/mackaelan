// Cloud theme: a layer of wispy halftone clouds that loop across the sky behind the page, and
// page transitions made of long horizontal clouds. Arriving pages start covered by the clouds,
// which slide off to the right; leaving for another page of the site slides them back in from the left.
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const layer = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.setAttribute('aria-hidden', 'true'); d.innerHTML = html; document.body.appendChild(d); return d; };

  layer('sky-clouds',
    '<i class="c" style="width:360px;height:34px;top:14%;--dur:150s;--del:-22.5s;--bob:9s;--o:0.85"></i>' +
    '<i class="c soft" style="width:260px;height:26px;top:36%;--dur:175s;--del:-108.5s;--bob:11s"></i>' +
    '<i class="c" style="width:300px;height:30px;top:58%;--dur:160s;--del:-64s;--bob:10s;--o:0.8"></i>' +
    '<i class="c" style="width:220px;height:22px;top:78%;--dur:140s;--del:-123.2s;--bob:8s;--o:0.75"></i>');

  if (reduce) return;
  const delays = [.12, 0, .2, .06, .24, .1];
  const wipe = layer('cloud-wipe arrive', delays.map((d, i) => '<i class="band" style="top:' + (i * 18 - 6) + '%;--d:' + d + 's"></i>').join(''));
  root.classList.add('clouds-ready');

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target && a.target !== '_self') return;
    if (a.hasAttribute('download') || a.hasAttribute('data-open-resume') || a.hasAttribute('data-open-poster') || a.hasAttribute('data-open-doc') || a.hasAttribute('data-lightbox')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname)) return;
    if (url.pathname === location.pathname) return;
    e.preventDefault();
    wipe.classList.remove('arrive');
    root.classList.add('wipe-out');
    setTimeout(() => { location.href = url.href; }, 760);
  });
  addEventListener('pageshow', e => { if (e.persisted) root.classList.remove('wipe-out'); });
})();

// Cloud cursor: a tiny white cloud, a halftone-dot ring that trails behind and puffs up
// over anything clickable, and a trail of small puffs that float upward and fade.
(() => {
  if (!matchMedia('(pointer: fine)').matches) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  root.classList.add('custom-cursor');

  const make = cls => { const d = document.createElement('div'); d.className = cls; d.setAttribute('aria-hidden', 'true'); document.body.appendChild(d); return d; };
  const dot = make('cursor-dot');
  const ring = make('cursor-ring');

  // Pop-ups (<dialog>) open in the browser's top layer, above everything else on the page. To keep the
  // cursor visible over them, the dot and ring are popovers too, and get re-raised above each pop-up as it opens.
  const raiseCursor = () => {
    if (!dot.showPopover) return;
    for (const el of [ring, dot]) { try { if (el.matches(':popover-open')) el.hidePopover(); el.showPopover(); } catch (err) {} }
  };
  if (dot.showPopover) { dot.popover = 'manual'; ring.popover = 'manual'; raiseCursor(); }
  new MutationObserver(ms => { if (ms.some(m => m.target.open)) raiseCursor(); })
    .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
  // Embedded frames (like the resume PDF) draw their own cursor, so hide this one while over them.
  addEventListener('pointerover', e => { if (e.target.tagName === 'IFRAME') root.classList.remove('cursor-on'); }, { passive: true });
  addEventListener('pointermove', e => { if (seen && (!e.pointerType || e.pointerType === 'mouse')) root.classList.add('cursor-on'); }, { passive: true });

  let x = -100, y = -100, rx = -100, ry = -100, lastX = 0, lastY = 0, seen = false;
  const COLORS = ['#f6f4ff', '#d5dcf9', '#a09ff3', '#8874f4'];
  let pixels = 0;

  const spawn = (px, py) => {
    if (reduce || pixels > 36) return;
    const p = document.createElement('div');
    p.className = 'cursor-pixel';
    p.style.left = px + 'px';
    p.style.top = py + 'px';
    p.style.background = COLORS[(Math.random() * COLORS.length) | 0];
    p.style.setProperty('--dx', ((Math.random() - .5) * 26).toFixed(1) + 'px');
    p.style.setProperty('--dy', (-8 - Math.random() * 16).toFixed(1) + 'px');
    const sz = (3 + Math.random() * 5).toFixed(1) + 'px'; p.style.width = sz; p.style.height = sz;
    pixels++;
    p.addEventListener('animationend', () => { p.remove(); pixels--; });
    document.body.appendChild(p);
  };

  addEventListener('pointermove', e => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    x = e.clientX; y = e.clientY;
    if (!seen) { rx = x; ry = y; seen = true; root.classList.add('cursor-on'); }
    dot.style.transform = `translate(${x}px, ${y}px)`;
    if (Math.hypot(x - lastX, y - lastY) > 14) { spawn(x, y); lastX = x; lastY = y; }
  }, { passive: true });

  const CLICKABLE = 'a, button, summary, [role="button"], .ig-post, label, input, select, textarea, .haruka img';
  addEventListener('pointerover', e => { ring.classList.toggle('hover', !!(e.target.closest && e.target.closest(CLICKABLE))); }, { passive: true });
  addEventListener('pointerdown', () => ring.classList.add('down'), { passive: true });
  addEventListener('pointerup', () => ring.classList.remove('down'), { passive: true });
  document.addEventListener('mouseleave', () => root.classList.remove('cursor-on'));
  document.addEventListener('mouseenter', () => { if (seen) root.classList.add('cursor-on'); });

  // The ring eases toward the pointer, and the loop sleeps once it has caught up.
  let ticking = false;
  const tick = () => {
    rx += (x - rx) * (reduce ? 1 : 0.2);
    ry += (y - ry) * (reduce ? 1 : 0.2);
    ring.style.transform = `translate(${rx}px, ${ry}px)`;
    if (Math.abs(x - rx) + Math.abs(y - ry) > 0.1) requestAnimationFrame(tick); else ticking = false;
  };
  addEventListener('pointermove', () => { if (!ticking) { ticking = true; requestAnimationFrame(tick); } }, { passive: true });
})();

// Box select: dragging on the page draws a rectangle and highlights only the words inside it
// (instead of the browser's usual line-by-line selection). Cmd/Ctrl+C copies the highlighted words.
(() => {
  if (!window.CSS || !CSS.highlights || !window.Highlight) return;
  const SKIP = 'a, button, input, textarea, select, summary, label, dialog, video, iframe, .ig-track, [contenteditable]';
  const root = document.documentElement;
  const hl = new Highlight(); CSS.highlights.set('box-select', hl);
  let words = [], picked = [], start = null, box = null, raf = 0, last = null;

  const collect = () => {
    words = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: n => {
        const p = n.parentElement;
        if (!p || !n.data.trim() || p.closest('script, style, noscript, dialog, .cursor-dot, .cursor-ring')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    for (let n; (n = walk.nextNode());) {
      for (const m of n.data.matchAll(/\S+/g)) {
        const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
        const b = r.getBoundingClientRect();
        if (!b.width || !b.height) continue;
        words.push({ r, x1: b.left + scrollX, y1: b.top + scrollY, x2: b.right + scrollX, y2: b.bottom + scrollY });
      }
    }
  };

  const clear = () => { hl.clear(); picked = []; };

  const update = () => {
    raf = 0; if (!start || !last) return;
    const x = last.clientX + scrollX, y = last.clientY + scrollY;
    const L = Math.min(start.x, x), T = Math.min(start.y, y), R = Math.max(start.x, x), B = Math.max(start.y, y);
    Object.assign(box.style, { left: L + 'px', top: T + 'px', width: R - L + 'px', height: B - T + 'px' });
    hl.clear(); picked = [];
    for (const w of words) if (w.x2 > L && w.x1 < R && w.y2 > T && w.y1 < B) { hl.add(w.r); picked.push(w); }
  };

  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || e.detail > 1) return;
    if (e.target.closest && e.target.closest(SKIP)) { if (!e.target.closest('dialog')) clear(); return; }
    e.preventDefault();
    getSelection().removeAllRanges(); clear();
    start = { x: e.clientX + scrollX, y: e.clientY + scrollY, cx: e.clientX, cy: e.clientY, live: false };
  });

  addEventListener('pointermove', e => {
    if (!start) return;
    if (!start.live) {
      if (Math.hypot(e.clientX - start.cx, e.clientY - start.cy) < 4) return;
      start.live = true; collect(); root.classList.add('box-selecting');
      box = document.createElement('div'); box.className = 'select-box'; box.setAttribute('aria-hidden', 'true'); document.body.appendChild(box);
    }
    last = e; if (!raf) raf = requestAnimationFrame(update);
  });

  addEventListener('scroll', () => { if (start && start.live && last && !raf) raf = requestAnimationFrame(update); }, { passive: true });

  const end = () => {
    if (!start) return;
    start = null; last = null; root.classList.remove('box-selecting');
    if (box) { box.remove(); box = null; }
  };
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);
  addEventListener('keydown', e => { if (e.key === 'Escape') clear(); });

  document.addEventListener('copy', e => {
    if (!picked.length || (getSelection().toString())) return;
    let out = '', prev = null;
    for (const w of picked) {
      if (prev) out += (w.y1 >= prev.y2 - 2 || w.x1 < prev.x1) ? '\n' : ' ';
      out += w.r.toString(); prev = w;
    }
    e.clipboardData.setData('text/plain', out); e.preventDefault();
  });
})();


// Haruka: a small figure that slowly falls down the window on every page, starting each fall from a
// random spot along the top edge and leaving a trail of puffs and sparkles that float up and fade.
// Click her to make her bounce.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const d = document.createElement('div');
  d.className = 'haruka'; d.setAttribute('aria-hidden', 'true');
  d.innerHTML = '<div class="hk-hop"><div class="hk-sway"><img src="haruka.webp" alt="" width="150" height="190" draggable="false"></div></div>';
  const hop = d.querySelector('.hk-hop'), pic = d.querySelector('img');
  document.body.appendChild(d);
  // Her fall is driven here, frame by frame, so a bounce changes where she is and she simply keeps
  // drifting down from wherever she lands; a new fall starts only once she has left the bottom edge.
  let x = 0, y = 0, speed = 30, last = 0, tween = null, angle = 0;
  const start = first => {
    x = innerWidth * (.08 + Math.random() * .84);
    y = first ? -80 - .6 * 30 : -80;
    speed = (innerHeight + 100) / (22 + Math.random() * 8);
  };
  const draw = (ox = 0, oy = 0) => { d.style.transform = `translate(${(x + ox).toFixed(1)}px, ${(y + oy).toFixed(1)}px)`; };
  if (reduce) { x = innerWidth / 2; y = 12; draw(); return; }
  start(true);
  const ease = t => 1 - Math.pow(1 - t, 3);
  const frame = now => {
    const dt = last ? Math.min(now - last, 100) / 1000 : 0; last = now;
    y += speed * dt;
    let ox = 0, oy = 0, sx = 1, sy = 1;
    if (tween) {
      const t = Math.min(1, (now - tween.t0) / tween.dur), k = ease(t), q = Math.max(0, 1 - t / .14);
      ox = tween.dx * k; oy = tween.dy * k;
      angle = tween.a0 + (tween.a1 - tween.a0) * k; sx = 1 + .15 * q; sy = 1 - .2 * q;
      if (t >= 1) { x += tween.dx; y += tween.dy; ox = oy = 0; angle = 0; tween = null; }
    }
    if (y > innerHeight + 20) { start(false); tween = null; ox = oy = 0; angle = 0; }
    draw(ox, oy);
    hop.style.transform = angle || sx !== 1 ? `rotate(${angle.toFixed(1)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})` : '';
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  addEventListener('resize', () => { x = Math.min(Math.max(x, 22), innerWidth - 22); });

  // Click her and she bounces like something you flicked: a click on her left side sends her right
  // (and the other way round), a click low on her sends her higher, a click near her head only gives
  // a small hop, and the spin follows the push. Then she keeps drifting down from where she lands.
  pic.addEventListener('click', e => {
    e.preventDefault(); e.stopPropagation();
    const r = pic.getBoundingClientRect(), now = performance.now();
    if (tween) { const k = ease(Math.min(1, (now - tween.t0) / tween.dur)); x += tween.dx * k; y += tween.dy * k; tween = null; }
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const nx = clamp((r.left + r.width / 2 - e.clientX) / (r.width / 2), -1, 1);
    const ny = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1);
    const dx = clamp(nx * 130, 30 - x, innerWidth - 30 - x);
    const up = clamp(110 + ny * 70, 0, Math.max(0, r.top - 8));
    tween = { t0: now, dur: 1100, dx, dy: -up };
    // Spin with the push (a full turn for a side click, two for a hard one, none for a straight-up
    // flick), always finishing upright, and carrying on from mid-spin if she is clicked again.
    const turns = Math.round(Math.abs(nx) * 1.6), a0 = angle, aim = a0 + Math.sign(nx) * turns * 360;
    const a1 = turns === 0 ? Math.round(a0 / 360) * 360 : (nx > 0 ? Math.ceil(aim / 360) : Math.floor(aim / 360)) * 360;
    tween.a0 = a0; tween.a1 = a1;
    for (let i = 0; i < 10; i++) {
      const p = document.createElement('i'), a = Math.random() * Math.PI * 2, s = 6 + Math.random() * 7;
      p.className = 'hk-fx' + (i % 2 ? ' star' : '');
      p.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;--s:${s.toFixed(1)}px;` +
        `--c:${COLORS[i % COLORS.length]};--dx:${(Math.cos(a) * 40).toFixed(1)}px;--t:${(.8 + Math.random() * .5).toFixed(2)}s;--rot:${i % 2 ? 90 : -90}deg`;
      p.addEventListener('animationend', () => p.remove());
      document.body.appendChild(p);
    }
  });

  const COLORS = ['#f6f4ff', '#d5dcf9', '#a09ff3', '#8874f4'];
  const KINDS = ['', 'dot', 'star', 'dot', '', 'star'];
  let live = 0;
  setInterval(() => {
    if (document.hidden || live > 24) return;
    const r = d.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    for (let i = 0; i < 2; i++) {
      const p = document.createElement('i');
      const kind = KINDS[Math.floor(Math.random() * KINDS.length)];
      p.className = 'hk-fx' + (kind ? ' ' + kind : '');
      const s = kind === 'dot' ? 9 + Math.random() * 7 : kind === 'star' ? 7 + Math.random() * 6 : 3 + Math.random() * 4;
      p.style.cssText = `left:${r.left + r.width / 2 + (Math.random() - .5) * 30}px;top:${r.top + 6 + Math.random() * 14}px;` +
        `--s:${s.toFixed(1)}px;--c:${COLORS[Math.floor(Math.random() * COLORS.length)]};--dx:${((Math.random() - .5) * 28).toFixed(1)}px;` +
        `--t:${(1.2 + Math.random() * .9).toFixed(2)}s;--rot:${Math.random() < .5 ? -90 : 90}deg`;
      live++;
      p.addEventListener('animationend', () => { p.remove(); live--; });
      document.body.appendChild(p);
    }
  }, 260);
})();
