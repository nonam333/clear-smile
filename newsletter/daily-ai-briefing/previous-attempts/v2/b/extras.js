/* Front-page illustration, key-figure strips and the repo star race. Styled by CSS variables. */
window.Extra = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const s = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const tx = (p, x, y, str, cls, an) => { const e = s('text', { x, y, class: cls, 'text-anchor': an || 'start' }, p); e.textContent = str; return e; };

  /* Lead art: a data centre beside one graphics card */
  function leadArt(svg) {
    svg.setAttribute('viewBox', '0 0 800 450');
    const d = s('defs', {}, svg), g = s('linearGradient', { id: 'skyg', x1: 0, y1: 0, x2: 0, y2: 1 }, d);
    s('stop', { offset: 0, class: 'il-s1' }, g); s('stop', { offset: 1, class: 'il-s2' }, g);
    s('rect', { x: 0, y: 0, width: 800, height: 450, fill: 'url(#skyg)' }, svg);
    s('rect', { x: 0, y: 372, width: 800, height: 78, class: 'il-floor' }, svg);
    // far racks, paler
    for (let i = 0; i < 7; i++) s('rect', { x: 18 + i * 54, y: 120, width: 46, height: 252, class: 'il-far' }, svg);
    // near racks
    for (let i = 0; i < 4; i++) {
      const x = 34 + i * 92, y = 66, w = 80, h = 306;
      s('polygon', { points: `${x},${y + h} ${x + w},${y + h} ${x + w + 46},${y + h + 26} ${x + 46},${y + h + 26}`, class: 'il-shadow' }, svg);
      s('rect', { x, y, width: w, height: h, class: 'il-rack' }, svg);
      s('rect', { x: x + w - 10, y, width: 10, height: h, class: 'il-side' }, svg);
      s('line', { x1: x + 1, y1: y, x2: x + 1, y2: y + h, class: 'il-edge' }, svg);
      for (let j = 0; j < 13; j++) {
        const sy = y + 14 + j * 22;
        s('rect', { x: x + 8, y: sy, width: w - 26, height: 15, rx: 1.5, class: 'il-slot' }, svg);
        s('circle', { cx: x + w - 24, cy: sy + 7.5, r: 2.4, class: (i * 13 + j) % 5 ? 'il-led' : 'il-led on', style: `animation-delay:${((i * 13 + j) * .37 % 3).toFixed(2)}s` }, svg);
      }
    }
    tx(svg, 200, 26, '1T parameters', 'il-lab', 'middle'); tx(svg, 200, 56, 'scores 74', 'il-sub', 'middle');
    // the card
    const cx = 560, cy = 300;
    s('polygon', { points: `${cx},${cy + 64} ${cx + 200},${cy + 64} ${cx + 226},${cy + 80} ${cx + 26},${cy + 80}`, class: 'il-shadow' }, svg);
    s('rect', { x: cx + 18, y: cy + 58, width: 70, height: 10, class: 'il-gold' }, svg);
    s('rect', { x: cx, y: cy, width: 200, height: 62, rx: 6, class: 'il-card' }, svg);
    s('rect', { x: cx, y: cy, width: 200, height: 10, rx: 4, class: 'il-cardtop' }, svg);
    [cx + 52, cx + 148].forEach((fx, n) => {
      s('circle', { cx: fx, cy: cy + 33, r: 24, class: 'il-fanring' }, svg);
      const fan = s('g', { class: 'il-fan', style: `transform-origin:${fx}px ${cy + 33}px;animation-duration:${n ? 1.7 : 2.1}s` }, svg);
      for (let b = 0; b < 7; b++) s('path', { d: `M${fx} ${cy + 33} q 9 -6 4 -20 q -9 2 -4 20`, transform: `rotate(${b * 51.4} ${fx} ${cy + 33})`, class: 'il-blade' }, fan);
      s('circle', { cx: fx, cy: cy + 33, r: 5, class: 'il-hub' }, svg);
    });
    tx(svg, cx + 100, cy - 52, '9B parameters', 'il-lab', 'middle'); tx(svg, cx + 100, cy - 22, 'scores 71', 'il-sub', 'middle');
    // scale bracket
    s('path', { d: `M 432 176 H 760 V 210`, class: 'il-arrow', 'marker-end': 'url(#ah)' }, svg);
    const m = s('marker', { id: 'ah', viewBox: '0 0 10 10', refX: 5, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, d);
    s('path', { d: 'M0 0 L10 5 L0 10 z', class: 'il-ahead' }, m);
    tx(svg, 596, 158, 'About 110 times smaller', 'il-note', 'middle');
  }

  /* Key figures under a headline */
  function stats(el, list) {
    const max = Math.max(...list.filter(x => x.n).map(x => x.n), 1);
    el.innerHTML = list.map((x, i) => `<div class="kf${x.hi ? ' hi' : ''}"><b>${x.v}</b><span>${x.l}</span>${x.n ? `<i style="--w:${(x.n / max * 100).toFixed(1)}%;--i:${i}"></i>` : ''}</div>`).join('');
  }

  /* Repo star race */
  function race(el, repos) {
    el.innerHTML = '<div class="gx-head"><p class="gx-t">The star race</p><p class="vz-h">Total stars over 14 days, in thousands. Drag across to compare.</p></div><svg class="vz-svg" role="img" aria-label="Star totals of three repos over two weeks"></svg><p class="vz-r" aria-live="polite"></p><p class="gx-s">Source: GitHub stargazers. Sample figures.</p>';
    el.classList.add('gfx');
    const svg = el.querySelector('svg'), out = el.querySelector('.vz-r'), N = repos[0].spark.length;
    let at = N - 1, geo;
    const cls = ['rc0', 'rc1', 'rc2'];
    function draw() {
      const w = Math.max(300, svg.clientWidth || 340), H = 270, L = 30, R = w < 520 ? 92 : 130, T = 14, B = 26;
      svg.setAttribute('viewBox', `0 0 ${w} ${H}`); svg.textContent = '';
      const X = i => L + i / (N - 1) * (w - L - R), Y = v => T + (1 - v / 35) * (H - T - B);
      geo = { X, L, R, w };
      [0, 10, 20, 30].forEach(t => { s('line', { x1: L, x2: w - R, y1: Y(t), y2: Y(t), class: 'vz-grid' }, svg); tx(svg, L - 6, Y(t) + 4, String(t), 'vz-t', 'end'); });
      tx(svg, L, H - 6, '11 Dec', 'vz-t'); tx(svg, w - R, H - 6, '24 Dec', 'vz-t', 'end');
      s('line', { x1: X(at), x2: X(at), y1: T, y2: H - B, class: 'vz-cur' }, svg);
      const ends = [];
      repos.forEach((r, k) => {
        s('polyline', { points: r.spark.map((v, i) => `${X(i)},${Y(v)}`).join(' '), class: 'rl ' + cls[k] + ' ld', pathLength: 1 }, svg);
        s('circle', { cx: X(at), cy: Y(r.spark[at]), r: 4.5, class: 'rd ' + cls[k] }, svg);
        ends.push({ y: Y(r.spark[N - 1]), n: r.name.split('/')[1], k });
      });
      ends.sort((a, b) => a.y - b.y).forEach((e, i, a) => { if (i && e.y - a[i - 1].y < 16) e.y = a[i - 1].y + 16; tx(svg, w - R + 8, e.y + 4, e.n, 'vz-lab rt ' + cls[e.k]); });
      out.textContent = `${11 + at} Dec: ` + repos.map(r => `${r.name.split('/')[1]} ${r.spark[at]}k`).join(', ') + '.';
    }
    const pick = e => { const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * geo.w; at = Math.max(0, Math.min(N - 1, Math.round((x - geo.L) / (geo.w - geo.L - geo.R) * (N - 1)))); draw(); };
    svg.addEventListener('pointerdown', e => { svg.setPointerCapture(e.pointerId); pick(e); });
    svg.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'mouse') pick(e); });
    svg.style.touchAction = 'pan-y';
    const ro = new ResizeObserver(draw); ro.observe(svg); draw();
    if ('IntersectionObserver' in window) { const o = new IntersectionObserver(es => { if (es[0].isIntersecting) { el.classList.add('in'); o.disconnect(); } }, { threshold: .3 }); o.observe(el); } else el.classList.add('in');
  }
  return { leadArt, stats, race };
})();
