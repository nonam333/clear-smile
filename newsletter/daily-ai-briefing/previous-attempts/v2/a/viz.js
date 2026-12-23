/* Interactive visuals shared by both designs. Styled by CSS variables:
   --ink --mut --acc --acc2 --line --panel */
window.Viz = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const s = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const txt = (p, x, y, str, cls, anchor) => { const e = s('text', { x, y, class: cls || 'vz-t', 'text-anchor': anchor || 'start' }, p); e.textContent = str; return e; };
  const ease = k => 1 - (1 - k) ** 3;
  const tween = (ms, fn, done) => {
    if (reduce || !ms) { fn(1); if (done) done(); return; }
    const t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / ms); fn(ease(k)); if (k < 1) requestAnimationFrame(step); else if (done) done(); };
    requestAnimationFrame(step);
  };
  const io = 'IntersectionObserver' in window && !reduce ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .3 }) : null;
  function frame(el, cap) {
    const g = el._g || {};
    el.classList.add('gfx');
    el.innerHTML = '<div class="gx-head"><p class="gx-t"></p><p class="vz-h"></p></div><div class="vz-b"></div><div class="vz-c"></div><p class="vz-r" aria-live="polite"></p><p class="gx-s"></p>';
    const f = { h: el.querySelector('.vz-h'), b: el.querySelector('.vz-b'), c: el.querySelector('.vz-c'), r: el.querySelector('.vz-r') };
    el.querySelector('.gx-t').textContent = g.t || '';
    f.h.textContent = g.dek || cap;
    el.querySelector('.gx-s').textContent = 'Source: ' + (g.src || 'sample') + '. Sample figures.';
    if (io) io.observe(el); else el.classList.add('in');
    return f;
  }
  function toggle(c, labels, on, cb) {
    const wrap = document.createElement('div'); wrap.className = 'vz-seg'; wrap.setAttribute('role', 'group');
    labels.forEach((l, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'vz-btn'; b.textContent = l;
      b.setAttribute('aria-pressed', String(i === on));
      b.onclick = () => { [...wrap.children].forEach((x, j) => x.setAttribute('aria-pressed', String(j === i))); cb(i); };
      wrap.appendChild(b);
    });
    c.appendChild(wrap); return wrap;
  }
  function button(c, label, cb) { const b = document.createElement('button'); b.type = 'button'; b.className = 'vz-btn vz-go'; b.textContent = label; b.onclick = cb; c.appendChild(b); return b; }

  /* 1. Model size against score or cost */
  function scatter(el) {
    const f = frame(el, 'Coding score by model size. Tap a dot.');
    const M = [
      { n: 'Kestrel-9B', p: 9, s: 71, c: 0.4, me: 1 }, { n: 'Closed A', p: 1000, s: 74, c: 6.2 },
      { n: 'Closed B', p: 600, s: 72, c: 4.8 }, { n: 'Open 405B', p: 405, s: 69, c: 3.9 },
      { n: 'Open 70B', p: 70, s: 66, c: 1.6 }, { n: 'Open 32B', p: 32, s: 61, c: 0.9 }, { n: 'Open 8B', p: 8, s: 48, c: 0.3 }
    ];
    let mode = 0, sel = 0;
    const range = m => m ? [0, 7] : [40, 80];
    const norm = (m, i) => { const [a, b] = range(m); const v = m ? M[i].c : M[i].s; return (v - a) / (b - a); };
    let cur = M.map((_, i) => norm(0, i));
    const svg = s('svg', { class: 'vz-svg', role: 'img', 'aria-label': 'Models plotted by size against coding score or cost' }, f.b);
    const say = () => { const m = M[sel]; f.r.textContent = `${m.n}: ${m.s} points, $${m.c.toFixed(1)} per 100 tasks, ${m.p >= 1000 ? '1T' : m.p + 'B'} parameters.`; };
    function draw() {
      const w = Math.max(280, svg.clientWidth || 320), H = 240, L = 40, R = 16, T = 18, B = 30;
      svg.setAttribute('viewBox', `0 0 ${w} ${H}`); svg.textContent = '';
      const lo = Math.log10(5), hi = Math.log10(1500);
      const X = p => L + (Math.log10(p) - lo) / (hi - lo) * (w - L - R);
      const Y = k => T + (1 - k) * (H - T - B);
      const [a, b] = range(mode), ticks = mode ? [0, 2, 4, 6] : [40, 50, 60, 70, 80];
      ticks.forEach(t => { const k = (t - a) / (b - a); s('line', { x1: L, x2: w - R, y1: Y(k), y2: Y(k), class: 'vz-grid' }, svg); txt(svg, L - 8, Y(k) + 4, mode ? '$' + t : String(t), 'vz-t', 'end'); });
      [10, 100, 1000].forEach(p => txt(svg, X(p), H - 8, p >= 1000 ? '1T' : p + 'B', 'vz-t', 'middle'));
      M.forEach((m, i) => {
        const g = s('g', { class: 'vz-pt', tabindex: 0, role: 'button', 'aria-label': m.n }, svg);
        const x = X(m.p), y = Y(cur[i]);
        if (i === sel) s('circle', { cx: x, cy: y, r: 15, class: 'vz-halo' }, g);
        s('circle', { cx: x, cy: y, r: m.me ? 8 : 6, class: (m.me ? 'vz-me' : 'vz-dot') + ' a', style: `--i:${i}` }, g);
        s('circle', { cx: x, cy: y, r: 20, fill: 'transparent' }, g);
        if (m.me) { const ly = Math.max(T + 4, y - 46); s('line', { x1: x, y1: y - 10, x2: x, y2: ly + 6, class: 'vz-ann a', style: '--i:8' }, g); const t1 = txt(g, x - 4, ly - 12, m.n, 'vz-lab a'); t1.style.setProperty('--i', 9); const t2 = txt(g, x - 4, ly + 3, mode ? '$' + m.c.toFixed(1) + ' per 100 tasks' : m.s + ' points at 9B', 'vz-t a'); t2.style.setProperty('--i', 9); }
        else if (i === sel) txt(g, x + (x > w - 110 ? -14 : 14), y + 4, m.n, 'vz-lab', x > w - 110 ? 'end' : 'start');
        const pick = () => { sel = i; say(); draw(); };
        g.addEventListener('click', pick); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      });
    }
    toggle(f.c, ['Score', 'Cost per 100 tasks'], 0, i => {
      mode = i; f.h.textContent = i ? 'Cost per 100 tasks by model size. Lower is better.' : 'Coding score by model size. Tap a dot.';
      const st = cur.slice(), tg = M.map((_, j) => norm(i, j));
      tween(500, k => { cur = st.map((v, j) => v + (tg[j] - v) * k); draw(); });
    });
    const ro = new ResizeObserver(draw); ro.observe(svg); say(); draw();
  }

  /* 2. Shared memory between agents */
  function memory(el) {
    const f = frame(el, 'Tap an agent to save a fact.');
    let shared = 1, count = 0, busy = false;
    const A = [{ n: 'Planner', x: 58, y: 44 }, { n: 'Coder', x: 58, y: 166 }, { n: 'Reviewer', x: 262, y: 44 }, { n: 'Tester', x: 262, y: 166 }];
    const C = { x: 160, y: 105 };
    const facts = ['deploy runs on port 8080', 'tests live in /spec', 'never touch main', 'use pnpm, not npm'];
    const svg = s('svg', { class: 'vz-svg vz-fix', viewBox: '0 0 320 210', role: 'img', 'aria-label': 'Four agents and a memory store' }, f.b);
    const own = (a) => ({ x: a.x + (a.x < 160 ? 52 : -52), y: a.y + (a.y < 105 ? 34 : -34) });
    function draw(lit) {
      svg.textContent = '';
      if (shared) {
        A.forEach(a => s('line', { x1: a.x, y1: a.y, x2: C.x, y2: C.y, class: 'vz-link' }, svg));
        s('rect', { x: C.x - 42, y: C.y - 22, width: 84, height: 44, rx: 6, class: 'vz-store' }, svg);
        txt(svg, C.x, C.y - 2, 'Shared', 'vz-lab', 'middle'); txt(svg, C.x, C.y + 14, count + ' facts', 'vz-t', 'middle');
      } else {
        A.forEach(a => { const o = own(a); s('rect', { x: o.x - 20, y: o.y - 12, width: 40, height: 24, rx: 4, class: 'vz-store' }, svg); });
      }
      A.forEach((a, i) => {
        const g = s('g', { class: 'vz-pt', tabindex: 0, role: 'button', 'aria-label': a.n }, svg);
        s('circle', { cx: a.x, cy: a.y, r: 24, class: (lit && lit.includes(i) ? 'vz-me' : 'vz-node') + ' a', style: `--i:${i}` }, g);
        txt(g, a.x, a.y + 5, a.n.slice(0, 1), 'vz-lab vz-in', 'middle');
        txt(g, a.x, a.y + (a.y < 105 ? -32 : 44), a.n, 'vz-t', 'middle');
        const go = () => send(i);
        g.addEventListener('click', go); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      });
    }
    function send(i) {
      if (busy) return; busy = true;
      const a = A[i], fact = facts[count % facts.length], to = shared ? C : own(a);
      draw([i]);
      const dot = s('circle', { r: 6, class: 'vz-pkt', cx: a.x, cy: a.y }, svg);
      tween(600, k => { dot.setAttribute('cx', a.x + (to.x - a.x) * k); dot.setAttribute('cy', a.y + (to.y - a.y) * k); }, () => {
        if (!shared) { busy = false; draw([i]); f.r.textContent = `${a.n} saved "${fact}". Only ${a.n} can read it, so the other three will ask again.`; return; }
        count++; draw([i]);
        const others = A.map((_, j) => j).filter(j => j !== i);
        const dots = others.map(() => s('circle', { r: 5, class: 'vz-pkt', cx: C.x, cy: C.y }, svg));
        tween(600, k => dots.forEach((d, n) => { const b = A[others[n]]; d.setAttribute('cx', C.x + (b.x - C.x) * k); d.setAttribute('cy', C.y + (b.y - C.y) * k); }), () => {
          busy = false; draw([0, 1, 2, 3]);
          f.r.textContent = `${a.n} saved "${fact}". All four agents can read it now.`;
        });
      });
    }
    toggle(f.c, ['After the standard', 'Before'], 0, i => { shared = i ? 0 : 1; count = 0; f.r.textContent = shared ? 'One store that every agent reads and writes.' : 'Each agent keeps its own notes.'; draw(); });
    f.r.textContent = 'One store that every agent reads and writes.'; draw();
  }

  /* 3. Cloud call against on-device call */
  function race(el) {
    const f = frame(el, 'One request, shown 3 times slower than real.');
    const rows = [
      { n: 'Cloud API', segs: [['Connect', 120], ['Upload', 90], ['Queue', 300], ['Model', 260], ['Download', 50]] },
      { n: 'On device', segs: [['Load', 40], ['Model', 100]] }
    ];
    const max = 820;
    f.b.innerHTML = rows.map((r, i) => {
      const tot = r.segs.reduce((a, b) => a + b[1], 0);
      return `<div class="vz-row"><div class="vz-rl"><span>${r.n}</span><b class="vz-ms" id="${el.id}-ms${i}">0 ms</b></div>
      <div class="vz-track" style="width:${tot / max * 100}%">${r.segs.map((g, j) => `<span class="vz-seg-${i ? 'b' : 'a'}${j % 2}" style="flex:${g[1]}" title="${g[0]} ${g[1]} ms">${g[1] >= 90 ? g[0] : ''}</span>`).join('')}<i class="vz-cover" id="${el.id}-cv${i}"></i></div></div>`;
    }).join('');
    const ms = rows.map((_, i) => document.getElementById(`${el.id}-ms${i}`)), cv = rows.map((_, i) => document.getElementById(`${el.id}-cv${i}`));
    const tots = rows.map(r => r.segs.reduce((a, b) => a + b[1], 0));
    const set = t => rows.forEach((_, i) => { const d = Math.min(t, tots[i]); ms[i].textContent = Math.round(d) + ' ms'; cv[i].style.width = (100 - d / tots[i] * 100) + '%'; });
    set(0);
    let run = false;
    button(f.c, 'Send a request', () => {
      if (run) return; run = true; f.r.textContent = '';
      tween(max * 3, k => set(k * max), () => { run = false; f.r.textContent = 'The local model answers in 140 ms, about 6 times sooner, and nothing leaves the phone.'; });
    });
    f.r.textContent = 'Tap to send the same question both ways.';
  }

  /* 4. Parallel agents in worktrees */
  function lanes(el) {
    const f = frame(el, 'Drag to add agents. 40 tasks of 6 minutes each.');
    const TASKS = 40, MIN = 6;
    f.c.innerHTML = `<label class="vz-range" for="${el.id}-n"><span>Agents</span><b id="${el.id}-v">8</b></label><input type="range" id="${el.id}-n" min="1" max="20" value="8">`;
    const inp = f.c.querySelector('input'), out = f.c.querySelector('b');
    const svg = s('svg', { class: 'vz-svg', role: 'img', 'aria-label': 'Tasks spread across agent lanes' }, f.b);
    let fill = 1;
    function draw() {
      const n = +inp.value, per = Math.ceil(TASKS / n);
      const w = Math.max(280, svg.clientWidth || 320), H = 200, gap = 3;
      svg.setAttribute('viewBox', `0 0 ${w} ${H}`); svg.textContent = '';
      const lw = (w - gap * (n - 1)) / n, bh = Math.min(22, (H - 26) / 40 * 5.5), cell = Math.min(bh, (H - 26 - gap * per) / per);
      let k = 0;
      for (let i = 0; i < n; i++) {
        const x = i * (lw + gap);
        s('rect', { x, y: 0, width: lw, height: H - 22, rx: 3, class: 'vz-lane' }, svg);
        for (let j = 0; j < per && k < TASKS; j++, k++) {
          const shown = k / TASKS < fill;
          s('rect', { x: x + 2, y: H - 24 - (j + 1) * (cell + gap) + gap, width: Math.max(1, lw - 4), height: cell, rx: 2, class: shown ? (j % 2 ? 'vz-cell2' : 'vz-cell') : 'vz-cell0' }, svg);
        }
      }
      txt(svg, 0, H - 4, n + (n > 1 ? ' worktrees' : ' worktree'), 'vz-t');
      const t = per * MIN, h = Math.floor(t / 60), m = t % 60;
      txt(svg, w, H - 4, (h ? h + ' h ' : '') + (m ? m + ' min' : ''), 'vz-lab', 'end');
      out.textContent = n;
      f.r.textContent = n === 1 ? 'One agent alone takes 4 hours.' : `${n} agents finish in ${h ? h + ' h ' : ''}${m ? m + ' min' : ''}. You then review ${n} branches, not 40 commits.`;
    }
    inp.addEventListener('input', () => { fill = 1; draw(); });
    button(f.c, 'Run', () => { fill = 0; tween(1400, k => { fill = k; draw(); }); });
    const ro = new ResizeObserver(draw); ro.observe(svg); draw();
  }

  /* 5. Recording a form into an API */
  function schema(el) {
    const f = frame(el, 'Tap the fields as if you were filling the form.');
    const F = [['Full name', 'full_name', 'string'], ['Mobile', 'mobile', 'string, 10 digits'], ['District', 'district', 'one of 75'], ['Pincode', 'pincode', 'number'], ['Photo', 'photo', 'file, under 200 KB']];
    const on = new Set();
    f.b.innerHTML = `<div class="vz-split"><div class="vz-form">${F.map((x, i) => `<button type="button" class="vz-field" data-i="${i}"><span>${x[0]}</span><i></i></button>`).join('')}</div><pre class="vz-code"><code id="${el.id}-code"></code></pre></div>`;
    const code = document.getElementById(`${el.id}-code`);
    function draw() {
      const lines = F.filter((_, i) => on.has(i)).map(x => `    "${x[1]}": "${x[2]}"`);
      code.textContent = `POST /apply\n{\n  "fields": {\n${lines.join(',\n') || '    '}\n  }\n}`;
      f.r.textContent = on.size === F.length ? 'All 5 fields recorded. Hollow now calls this form for you, with types checked.' : `${on.size} of ${F.length} fields recorded.`;
    }
    f.b.querySelectorAll('.vz-field').forEach(b => b.onclick = () => { const i = +b.dataset.i; on.has(i) ? on.delete(i) : on.add(i); b.setAttribute('aria-pressed', String(on.has(i))); draw(); });
    f.b.querySelectorAll('.vz-field').forEach(b => b.setAttribute('aria-pressed', 'false'));
    button(f.c, 'Start over', () => { on.clear(); f.b.querySelectorAll('.vz-field').forEach(b => b.setAttribute('aria-pressed', 'false')); draw(); });
    draw();
  }

  /* 6. Star history scrubber */
  function scrub(el) {
    const f = frame(el, 'Stars over two weeks. Drag along the line.');
    const D = [120, 180, 240, 410, 980, 1500, 2100, 2600, 3050, 3400, 3900, 4300, 4810, 5200];
    let at = D.length - 1;
    const svg = s('svg', { class: 'vz-svg', tabindex: 0, role: 'slider', 'aria-label': 'Star history', 'aria-valuemin': 0, 'aria-valuemax': D.length - 1 }, f.b);
    const day = i => `${11 + i} Dec`;
    let geo = null;
    function draw() {
      const w = Math.max(280, svg.clientWidth || 320), H = 200, L = 8, R = 8, T = 30, B = 26;
      svg.setAttribute('viewBox', `0 0 ${w} ${H}`); svg.textContent = '';
      const X = i => L + i / (D.length - 1) * (w - L - R), Y = v => T + (1 - v / 5600) * (H - T - B);
      geo = { X, L, R, w };
      const pts = D.map((v, i) => `${X(i)},${Y(v)}`).join(' ');
      s('polygon', { points: `${X(0)},${H - B} ${pts} ${X(D.length - 1)},${H - B}`, class: 'vz-area a' }, svg);
      s('polyline', { points: pts, class: 'vz-line ld', pathLength: 1 }, svg);
      s('line', { x1: X(at), x2: X(at), y1: T - 10, y2: H - B, class: 'vz-cur' }, svg);
      s('circle', { cx: X(at), cy: Y(D[at]), r: 7, class: 'vz-me' }, svg);
      const lab = `${D[at].toLocaleString('en-IN')} stars`;
      txt(svg, Math.min(Math.max(X(at), 60), w - 60), 16, lab, 'vz-lab', 'middle');
      txt(svg, L, H - 6, day(0), 'vz-t'); txt(svg, w - R, H - 6, day(D.length - 1), 'vz-t', 'end');
      svg.setAttribute('aria-valuenow', at); svg.setAttribute('aria-valuetext', `${day(at)}, ${lab}`);
      const d = at ? D[at] - D[at - 1] : D[0];
      f.r.textContent = `${day(at)}: ${D[at].toLocaleString('en-IN')} stars, +${d.toLocaleString('en-IN')} that day.${at === 4 ? ' This is the day it hit the front page.' : ''}`;
    }
    const pick = e => { const r = svg.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * geo.w; at = Math.max(0, Math.min(D.length - 1, Math.round((x - geo.L) / (geo.w - geo.L - geo.R) * (D.length - 1)))); draw(); };
    svg.addEventListener('pointerdown', e => { svg.setPointerCapture(e.pointerId); pick(e); });
    svg.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'mouse') pick(e); });
    svg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') at = Math.max(0, at - 1); else if (e.key === 'ArrowRight') at = Math.min(D.length - 1, at + 1); else return; e.preventDefault(); draw(); });
    svg.style.touchAction = 'pan-y';
    const ro = new ResizeObserver(draw); ro.observe(svg); draw();
  }

  const K = { scatter, memory, race, lanes, schema, scrub };
  return { mountAll(root, meta) { setTimeout(() => root.querySelectorAll('.gfx').forEach(e => e.classList.add('in')), 4000); root.querySelectorAll('[data-viz]').forEach(el => { try { el._g = (meta || {})[el.id] || {}; K[el.dataset.viz](el); } catch (e) { el.textContent = 'This visual could not load.'; } }); } };
})();
