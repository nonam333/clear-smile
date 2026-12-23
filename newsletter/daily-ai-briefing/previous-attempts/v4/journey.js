/* Daybreak: one continuous 3D world. Scrolling flies the camera from one idea to the next. */
(() => {
  const T = window.THREE;
  const panels = [...document.querySelectorAll('section[data-scene]')];
  const gl = document.getElementById('gl'), labs = document.getElementById('labs');
  const fail = msg => { document.body.classList.add('nogl'); const n = document.getElementById('glmsg'); if (n) n.textContent = msg; };
  if (!T) { fail('The 3D library did not load. Check your connection and reload.'); return; }
  let R;
  try { R = new T.WebGLRenderer({ canvas: gl, antialias: true, alpha: false, powerPreference: 'high-performance' }); }
  catch (e) { fail('This browser cannot show the 3D world.'); return; }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DPR = Math.min(window.devicePixelRatio || 1, 1.6);
  R.setPixelRatio(DPR); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.08;
  const C = { bg: 0xf7f7f5, ink: 0x16181d, acc: 0xff4f2b, cob: 0x2f5bff, n1: 0xe4e6ea, n2: 0xc3c8d0, n3: 0x868c96, white: 0xffffff };
  R.setClearColor(C.bg, 1);
  const world = new T.Scene(); world.fog = new T.Fog(C.bg, 18, 46);
  world.add(new T.HemisphereLight(0xfff3e8, 0xd5deec, 1.05));
  const key = new T.DirectionalLight(0xffffff, 1.3); key.position.set(5, 9, 6); world.add(key);
  const rim = new T.DirectionalLight(0xdce6ff, .45); rim.position.set(-7, 4, -5); world.add(rim);
  const cam = new T.PerspectiveCamera(32, 1, .1, 120);
  const mat = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .55, metalness: .04 }, o || {}));
  const M = {
    ink: mat(C.ink, { roughness: .42 }), acc: mat(C.acc, { roughness: .36, emissive: 0x401000, emissiveIntensity: .35 }),
    cob: mat(C.cob, { roughness: .4 }), n1: mat(C.n1), n2: mat(C.n2), n3: mat(C.n3), white: mat(C.white, { roughness: .75 })
  };
  const sh = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(22,24,29,.34)'); r.addColorStop(.6, 'rgba(22,24,29,.12)'); r.addColorStop(1, 'rgba(22,24,29,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
  const shadow = (p, w, d, x = 0, z = 0) => { const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: sh, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, .003, z); p.add(m); return m; };
  const box = (w, h, d, m, p, x = 0, y = 0, z = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; };
  const ease = k => 1 - (1 - k) ** 3, easeIO = k => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
  const tween = (ms, fn, done, e = ease) => {
    if (reduce || !ms) { fn(1); if (done) done(); return; }
    const t0 = performance.now(); const st = t => { const k = Math.min(1, (t - t0) / ms); fn(e(k)); if (k < 1) requestAnimationFrame(st); else if (done) done(); }; requestAnimationFrame(st);
  };
  // Scenes describe where the camera should sit; the journey flies between those poses.
  const aim = (v, tx, ty, tz, dist, az, el) => { v.pose = [tx, ty, tz, dist, az, el]; };
  const label = (v, text, pos, cls) => { const el = document.createElement('span'); el.className = 'lab' + (cls ? ' ' + cls : ''); el.textContent = text; labs.appendChild(el); const L = { el, pos, show: true }; v.labels.push(L); return L; };
  const btn = (v, text, cb, primary) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'b' + (primary ? ' p' : ''); b.textContent = text; b.onclick = cb; v.ctl.appendChild(b); return b; };
  const seg = (v, names, cb) => { const g = document.createElement('div'); g.className = 'seg'; g.setAttribute('role', 'group'); names.forEach((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.setAttribute('aria-pressed', String(!i)); b.onclick = () => { [...g.children].forEach((x, j) => x.setAttribute('aria-pressed', String(i === j))); cb(i); }; g.appendChild(b); }); v.ctl.appendChild(g); return g; };
  const say = (v, s) => { v.out.textContent = s; };
  const S = {};
  /* 1. Kestrel-9B: size against score */
  S.kestrel = v => {
    const g = new T.BoxGeometry(.28, .28, .28), sp = .34;
    const big = new T.InstancedMesh(g, M.n2, 729), small = new T.InstancedMesh(g, M.acc, 8);
    const bigG = new T.Group(), smallG = new T.Group(); v.root.add(bigG, smallG);
    bigG.position.set(-2.1, 0, 0); smallG.position.set(2.5, 0, 0); bigG.add(big); smallG.add(small);
    const home = (n, w) => { const a = []; for (let i = 0; i < n; i++) { const x = i % w, z = Math.floor(i / w) % w, y = Math.floor(i / (w * w)); a.push([(x - (w - 1) / 2) * sp, y * sp + .17, (z - (w - 1) / 2) * sp]); } return a; };
    const HB = home(729, 9), HS = home(8, 2), m4 = new T.Matrix4();
    shadow(v.root, 5.2, 5.2, -2.1, 0); shadow(v.root, 1.8, 1.8, 2.5, 0);
    box(9, .04, 4.6, M.white, v.root, .2, -.02, 0);
    const pil = [[-2.1, 74, M.n2, 'Closed model'], [.3, 66, M.n1, 'Open 70B'], [2.5, 71, M.acc, 'Kestrel-9B']].map(([x, s, m]) => { const p = box(1.1, 1, 1.1, m, v.root, x, 0, 0); p.scale.y = .001; p.userData.h = s / 74 * 3.4; return p; });
    let mode = 0, k = 0;
    const Lb = label(v, '1T parameters', new T.Vector3(-2.1, 3.5, 0)), Ls = label(v, 'Kestrel-9B, 9B', new T.Vector3(2.5, 1.2, 0), 'hot');
    const Lp = [label(v, '74', new T.Vector3(-2.1, 3.7, 0), 'big'), label(v, '66', new T.Vector3(.3, 3.4, 0), 'big'), label(v, '71', new T.Vector3(2.5, 3.6, 0), 'big hot')];
    seg(v, ['Size', 'Score'], i => { mode = i; const a = k; tween(1100, e => { k = a + (i - a) * e; }, null, easeIO); say(v, i ? 'On the same 500 coding tasks they land within 3 points. The size gap barely shows in the score.' : 'Each block is about 1.4B parameters. The closed model needs 729 of them. Kestrel-9B needs 8.'); });
    say(v, 'Each block is about 1.4B parameters. The closed model needs 729 of them. Kestrel-9B needs 8.');
    v.frame = t => {
      aim(v, .2, 1.4, 0, 12.5, .55 + v.yaw * .0, .32);
      const sc = 1 - k;
      [[big, HB, 9], [small, HS, 2]].forEach(([im, H]) => {
        for (let i = 0; i < H.length; i++) { const [x, y, z] = H[i]; const w = Math.sin(t * 1.6 + x * 2 + z * 2) * .025 * sc; const f = Math.max(0, 1 - k * 1.6 + (y / 3) * .4); m4.makeScale(f, f, f).setPosition(x, y * sc + w, z); im.setMatrixAt(i, m4); }
        im.instanceMatrix.needsUpdate = true;
      });
      pil.forEach((p, i) => { const h = Math.max(.001, p.userData.h * Math.min(1, Math.max(0, k * 1.4 - i * .15))); p.scale.y = h; p.position.y = h / 2; Lp[i].pos.y = h + .35; });
      Lb.show = Ls.show = k < .5; Lp.forEach(l => l.show = k > .5);
    };
  };

  /* 2. Shared agent memory */
  S.memory = v => {
    const orbit = new T.Group(); v.root.add(orbit);
    const core = new T.Mesh(new T.IcosahedronGeometry(.62, 0), mat(C.acc, { flatShading: true, roughness: .3, emissive: 0x401000, emissiveIntensity: .4 }));
    core.position.y = 1.3; v.root.add(core);
    shadow(v.root, 2.2, 2.2);
    const ring = new T.Mesh(new T.TorusGeometry(2.7, .012, 6, 120), M.n2); ring.rotation.x = Math.PI / 2; ring.position.y = 1.3; v.root.add(ring);
    box(7.2, .04, 7.2, M.white, v.root, 0, -.02, 0);
    const names = ['Planner', 'Coder', 'Reviewer', 'Tester'], A = [], own = [], lines = [];
    names.forEach((n, i) => {
      const a = i / 4 * Math.PI * 2 + .4, p = new T.Vector3(Math.cos(a) * 2.7, 1.3, Math.sin(a) * 2.7);
      const s = new T.Mesh(new T.SphereGeometry(.34, 32, 16), mat(C.ink, { roughness: .35 })); s.position.copy(p); orbit.add(s); A.push(s);
      const b = box(.36, .36, .36, M.n2, orbit, p.x * 1.32, 1.3, p.z * 1.32); b.visible = false; own.push(b);
      const lg = new T.BufferGeometry().setFromPoints([p, new T.Vector3(0, 1.3, 0)]); const l = new T.Line(lg, new T.LineBasicMaterial({ color: C.n3, transparent: true, opacity: .55 })); orbit.add(l); lines.push(l);
      shadow(orbit, .9, .9, p.x, p.z);
      const L = label(v, n, s.position, 'sm'); L.obj = s; L.world = true;
    });
    const Lc = label(v, 'Shared memory', new T.Vector3(0, 2.35, 0), 'hot');
    let shared = true, n = 0, busy = false; const facts = ['deploy runs on port 8080', 'tests live in /spec', 'never push to main', 'use pnpm, not npm'];
    const pk = () => { const m = new T.Mesh(new T.SphereGeometry(.11, 16, 8), M.acc); orbit.add(m); return m; };
    const flash = s => { s.material.color.setHex(C.acc); setTimeout(() => s.material.color.setHex(C.ink), 900); };
    seg(v, ['With the standard', 'Before'], i => { shared = !i; own.forEach(b => b.visible = !shared); lines.forEach(l => l.visible = shared); core.visible = ring.visible = Lc.show = shared; say(v, shared ? 'One store in the middle. Every agent writes to it and reads from it.' : 'Each agent keeps its own notes. Nothing it learns reaches the others.'); });
    btn(v, 'Save a fact', () => {
      if (busy) return; busy = true; const i = n % 4, a = A[i], f = facts[n % 4]; n++;
      const p = pk(), from = a.position.clone(), to = shared ? new T.Vector3(0, 1.3, 0) : own[i].position.clone();
      flash(a);
      tween(700, e => p.position.lerpVectors(from, to, e), () => {
        orbit.remove(p);
        if (!shared) { busy = false; say(v, `${names[i]} saved "${f}". Only ${names[i]} can read it, so the other three will ask again.`); return; }
        core.scale.setScalar(1.25); tween(500, e => core.scale.setScalar(1.25 - .25 * e));
        const ps = A.filter((_, j) => j !== i).map(b => [pk(), b]);
        tween(700, e => ps.forEach(([q, b]) => q.position.lerpVectors(to, b.position, e)), () => { ps.forEach(([q, b]) => { orbit.remove(q); flash(b); }); busy = false; say(v, `${names[i]} saved "${f}". All four agents can read it now.`); });
      });
    }, true);
    say(v, 'One store in the middle. Every agent writes to it and reads from it.');
    v.frame = (t, dt) => { orbit.rotation.y += busy ? 0 : dt * .12; core.rotation.y += dt * .5; core.position.y = 1.3 + Math.sin(t * 1.4) * .05; aim(v, 0, 1.1, 0, 12, .3, .42); };
    // labels follow the agents as they orbit
    v.labels.forEach(L => { if (L.obj) { const w = new T.Vector3(); Object.defineProperty(L, 'pos', { get: () => L.obj.getWorldPosition(w).add(new T.Vector3(0, .62, 0)) }); } });
  };

  /* 3. On-device model against a cloud call */
  S.ondevice = v => {
    box(10, .04, 6, M.white, v.root, .6, -.02, -.6);
    const phone = new T.Group(); v.root.add(phone); phone.position.set(-2.6, 0, .8); phone.rotation.y = .35;
    box(1.15, 2.3, .14, M.ink, phone, 0, 1.15, 0);
    const scr = new T.Mesh(new T.PlaneGeometry(1, 2.05), new T.MeshBasicMaterial({ color: 0xf2f4f7 })); scr.position.set(0, 1.17, .072); phone.add(scr);
    const chip = box(.34, .34, .05, M.acc, phone, 0, 1.15, .09);
    shadow(v.root, 2.2, 1.4, -2.6, .8);
    const tower = new T.Group(); v.root.add(tower); tower.position.set(.8, 0, -1.2);
    const mast = new T.Mesh(new T.CylinderGeometry(.04, .09, 3.2, 8), M.n3); mast.position.y = 1.6; tower.add(mast);
    [0.6, 1.4, 2.2].forEach(y => { const r = new T.Mesh(new T.TorusGeometry(.18, .02, 6, 24), M.n3); r.position.y = y + .6; r.rotation.x = Math.PI / 2; tower.add(r); });
    shadow(v.root, 1, 1, .8, -1.2);
    const cloud = new T.Group(); v.root.add(cloud); cloud.position.set(3.6, 3.4, -3);
    [[0, 0, 0, .8], [.8, -.1, .1, .6], [-.8, -.15, 0, .55], [.3, .4, -.1, .6], [-.3, .35, .2, .5]].forEach(([x, y, z, r]) => { const s = new T.Mesh(new T.SphereGeometry(r, 24, 12), M.white); s.position.set(x, y, z); cloud.add(s); });
    const srv = box(.9, .5, .5, M.cob, cloud, 0, -.6, .4);
    const P = [new T.Vector3(-2.45, 1.4, 1), new T.Vector3(.8, 3.25, -1.2), new T.Vector3(3.4, 2.9, -2.6), new T.Vector3(.8, 3.25, -1.2), new T.Vector3(-2.45, 1.4, 1)];
    const curve = new T.CatmullRomCurve3(P, false, 'catmullrom', .2);
    const lg = new T.BufferGeometry().setFromPoints(curve.getPoints(120)); const ln = new T.Line(lg, new T.LineDashedMaterial({ color: C.cob, dashSize: .12, gapSize: .1, transparent: true, opacity: .7 })); ln.computeLineDistances(); v.root.add(ln);
    const pc = new T.Mesh(new T.SphereGeometry(.13, 16, 8), M.cob), pl = new T.Mesh(new T.SphereGeometry(.09, 16, 8), M.acc); pc.visible = pl.visible = false; v.root.add(pc); phone.add(pl);
    const Lp = label(v, 'On the phone: 0 ms', new T.Vector3(-2.6, 2.75, .8), 'hot'), Lc = label(v, 'Cloud API: 0 ms', new T.Vector3(3.6, 4.55, -3), 'cob');
    let run = false;
    btn(v, 'Send a request', () => {
      if (run) return; run = true; pc.visible = pl.visible = true; say(v, 'Played three times slower than real so you can follow it.');
      tween(820 * 3, e => { pc.position.copy(curve.getPointAt(e)); Lc.el.textContent = 'Cloud API: ' + Math.round(e * 820) + ' ms'; const l = Math.min(1, e * 820 / 140); Lp.el.textContent = 'On the phone: ' + Math.round(l * 140) + ' ms'; const a = l * Math.PI * 4; pl.position.set(Math.cos(a) * .3, 1.15 + Math.sin(a) * .3, .13); if (l >= 1) pl.visible = false; },
        () => { run = false; pc.visible = false; say(v, 'The phone answers in 140 ms, about 6 times sooner, and the question never leaves it.'); }, k => k);
    }, true);
    say(v, 'Tap to send the same question both ways.');
    v.frame = t => { chip.material.emissiveIntensity = .35 + Math.sin(t * 3) * .15; cloud.position.y = 3.4 + Math.sin(t * .8) * .06; aim(v, .4, 1.8, -.6, 14, .25, .3); };
  };

  /* 4. loom: parallel agents in their own worktrees */
  S.loom = v => {
    const MAX = 20, LEN = 6.4;
    box(9, .04, 8, M.white, v.root, .4, -.02, 0);
    const lanes = new T.InstancedMesh(new T.BoxGeometry(LEN, .04, .16), M.n1, MAX);
    const tasks = new T.InstancedMesh(new T.BoxGeometry(.26, .2, .2), M.ink, MAX * 3);
    v.root.add(lanes, tasks);
    const main = box(.22, .3, 1, M.acc, v.root, LEN / 2 + .5, .15, 0);
    const Lm = label(v, 'main branch', new T.Vector3(LEN / 2 + .5, .9, 0), 'hot');
    const shd = shadow(v.root, LEN + 2, 2, .3, 0);
    let n = 8, z = [];
    const m4 = new T.Matrix4();
    const lay = () => {
      const gap = .34; z = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * gap);
      for (let i = 0; i < MAX; i++) { m4.makeTranslation(0, .02, z[i] || 0); if (i >= n) m4.makeScale(0, 0, 0); lanes.setMatrixAt(i, m4); }
      lanes.instanceMatrix.needsUpdate = true; lanes.count = n; tasks.count = n * 3;
      main.scale.z = Math.max(.6, n * gap + .2); shd.scale.y = Math.max(1, n * gap / 1.6);
      const per = Math.ceil(40 / n), mins = per * 6, h = Math.floor(mins / 60), m = mins % 60;
      say(v, n === 1 ? 'One agent works through all 40 tasks alone: 4 hours.' : `${n} agents, each in its own worktree, finish 40 tasks in ${h ? h + ' h ' : ''}${m ? m + ' min' : ''}. You review ${n} branches.`);
    };
    const row = document.createElement('label'); row.className = 'rng'; row.innerHTML = `<span>Agents <b>8</b></span><input type="range" min="1" max="20" value="8" id="${v.panel.id}-n">`; v.ctl.appendChild(row);
    const inp = row.querySelector('input'), bb = row.querySelector('b');
    inp.addEventListener('input', () => { n = +inp.value; bb.textContent = n; lay(); });
    lay();
    v.frame = t => {
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
        const ph = (t * .32 + j / 3 + i * .137) % 1, x = -LEN / 2 + ph * LEN, s = ph > .93 ? (1 - ph) / .07 : Math.min(1, ph / .05);
        m4.makeScale(s, s, s).setPosition(x, .16, z[i]); tasks.setMatrixAt(i * 3 + j, m4);
      }
      tasks.instanceMatrix.needsUpdate = true;
      aim(v, .3, 0, 0, 13 + n * .12, .5, .62);
    };
  };

  /* 5. hollow: one recorded run becomes a typed API */
  S.hollow = v => {
    box(10, .04, 6, M.white, v.root, 0, -.02, 0);
    const form = new T.Group(); v.root.add(form); form.position.set(-1.8, 2.1, 0); form.rotation.y = .28;
    box(2.8, 3.6, .08, M.white, form, 0, 0, 0);
    const bar = box(2.8, .32, .09, M.n2, form, 0, 1.64, .01);
    const names = ['Full name', 'Mobile', 'District', 'Pincode', 'Photo'], F = [];
    names.forEach((nm, i) => { const f = box(2.3, .4, .07, mat(C.n1), form, 0, 1.05 - i * .6, .07); f.userData = { home: f.position.clone(), rot: 0 }; F.push(f); f.userData.L = label(v, nm, new T.Vector3(), 'sm'); f.userData.L.world = true; });
    shadow(v.root, 3.4, 1.6, -1.8, 0);
    const api = new T.Group(); v.root.add(api); api.position.set(2.4, 0, .2);
    const base = box(1.9, .1, 1.3, M.ink, api, 0, .05, 0);
    shadow(v.root, 2.6, 2, 2.4, .2);
    const La = label(v, 'POST /apply', new T.Vector3(2.4, 2.2, .2), 'hot');
    const scan = new T.Mesh(new T.PlaneGeometry(3.1, .06), new T.MeshBasicMaterial({ color: C.acc, transparent: true, opacity: .9 })); scan.visible = false; form.add(scan);
    let rec = 0, busy = false, done = 0;
    const json = document.createElement('pre'); json.className = 'json'; v.panel.appendChild(json);
    const draw = () => { json.textContent = `POST /apply\n{\n${names.slice(0, done).map((n, i) => `  "${n.toLowerCase().replace(' ', '_')}": "${['string', '10 digits', 'one of 75', 'number', 'image'][i]}"`).join(',\n')}\n}`; };
    draw();
    btn(v, 'Record once', () => {
      if (busy || done) return; busy = true; scan.visible = true; say(v, 'Hollow watches one normal run and notes every field you touch.');
      tween(2600, e => {
        scan.position.set(0, 1.5 - e * 3.1, .12);
        F.forEach((f, i) => { const at = (1.05 - i * .6), hit = scan.position.y < at; if (hit && !f.userData.go) { f.userData.go = 1; fly(f, i); } });
      }, () => { scan.visible = false; busy = false; }, k => k);
    }, true);
    btn(v, 'Reset', () => { if (busy) return; done = 0; F.forEach(f => { form.attach(f); f.position.copy(f.userData.home); f.rotation.set(0, 0, 0); f.scale.set(1, 1, 1); f.material.color.setHex(C.n1); f.userData.go = 0; }); draw(); say(v, 'Tap Record once to watch the form turn into an API.'); });
    function fly(f, i) {
      v.root.attach(f); const p0 = f.position.clone(), q0 = f.quaternion.clone(), p1 = new T.Vector3(2.4, .2 + i * .24 + .08, .2), q1 = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0));
      f.material.color.setHex(C.acc);
      tween(900, e => { f.position.lerpVectors(p0, p1, e); f.position.y += Math.sin(e * Math.PI) * 1.1; f.quaternion.copy(q0).slerp(q1, e); const s = 1 - .25 * e; f.scale.set(s * .82, 1, s * 3); }, () => { done++; draw(); if (done === 5) say(v, 'Five fields became one typed endpoint. Your code calls it, and Hollow fills the real form at the site\u2019s pace.'); });
    }
    say(v, 'Tap Record once to watch the form turn into an API.');
    v.frame = t => {
      F.forEach(f => { const L = f.userData.L; L.show = !f.userData.go; if (L.show) { L.pos = f.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, .02, .1)); } });
      aim(v, .3, 1.6, 0, 13, .18, .26);
    };
  };

  /* 6. pocket-voice: speech as a moving spectrogram */
  S.voice = v => {
    const X = 30, Z = 10, N = X * Z;
    box(9, .04, 4.4, M.white, v.root, 0, -.02, 0);
    const bars = new T.InstancedMesh(new T.BoxGeometry(.18, 1, .26), mat(0xffffff, { roughness: .5 }), N); v.root.add(bars);
    shadow(v.root, 7, 3.6);
    const chip = box(.8, .14, .8, M.acc, v.root, 3.4, .07, 1.7); const Lc = label(v, '80 MB model', new T.Vector3(3.4, .6, 1.7), 'hot');
    const cA = new T.Color(C.n1), cB = new T.Color(C.cob), cH = new T.Color(C.acc), col = new T.Color(), m4 = new T.Matrix4();
    let lang = 0, amp = .15, speak = 0;
    const F = [[1.1, 2.6, 4.4], [.8, 1.9, 3.2]];
    seg(v, ['English', 'Hindi'], i => { lang = i; say(v, i ? 'Hindi needs different sound shapes. The same small model handles both.' : 'Each row is a moment of speech, each bar a pitch band.'); });
    btn(v, 'Speak a line', () => { if (speak > 0) return; speak = 3.2; }, true);
    say(v, 'Each row is a moment of speech, each bar a pitch band.');
    v.frame = (t, dt) => {
      if (speak > 0) { speak -= dt; amp += (1 - amp) * .08; } else amp += (.15 - amp) * .05;
      const f = F[lang];
      for (let z = 0; z < Z; z++) for (let x = 0; x < X; x++) {
        const i = z * X + x, tt = t * 2.2 - z * .35, u = x / X;
        let h = 0; f.forEach((q, k) => { h += Math.exp(-((u * 6 - q - Math.sin(tt * (.7 + k * .3)) * .4) ** 2) * 3) * (1 - k * .22); });
        h = (.06 + h * amp * 1.6 * (.6 + .4 * Math.sin(tt * 3 + x * .3) ** 2));
        m4.makeScale(1, h, 1).setPosition((x - X / 2) * .24, h / 2, (z - Z / 2) * .34);
        bars.setMatrixAt(i, m4);
        const c = Math.min(1, h / 1.4); col.copy(cA).lerp(z === 0 ? cH : cB, c); bars.setColorAt(i, col);
      }
      bars.instanceMatrix.needsUpdate = true; if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
      aim(v, 0, .5, 0, 11, .62, .5);
    };
  };

  /* The journey */
  const GAP = 30, views = [];
  // ground that runs the whole way, with a faint path line
  const ground = new T.Mesh(new T.PlaneGeometry(400, 80), new T.MeshBasicMaterial({ color: 0xefefec })); ground.rotation.x = -Math.PI / 2; ground.position.set(120, -.05, 0); world.add(ground);
  const path = new T.Mesh(new T.PlaneGeometry(400, .06), new T.MeshBasicMaterial({ color: C.n2 })); path.rotation.x = -Math.PI / 2; path.position.set(120, -.04, 4); world.add(path);
  panels.forEach((panel, i) => {
    const root = new T.Group(); root.position.set((i + 1) * GAP, 0, 0); world.add(root);
    const v = { panel: panel.querySelector('.pan') || panel, ctl: panel.querySelector('.ctl'), out: panel.querySelector('.out'), root, labels: [], t: 0, base: root.position.clone() };
    try { S[panel.dataset.scene](v); } catch (e) { console.error(e); }
    v.frame0 = v.frame; v.frame = null; if (v.frame0) { v.frame0(0, 0); }
    views.push(v);
  });
  // finale: today's papers as sheets floating in an arc
  const papers = new T.Group(); papers.position.set((panels.length + 1) * GAP, 0, 0); world.add(papers);
  const sheets = [];
  const drawSheet = (t, src) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 660; const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 660); g.fillStyle = '#c4321a'; g.font = '700 26px "Libre Franklin", sans-serif'; g.fillText(src, 40, 70);
    g.fillStyle = '#16181d'; g.font = '600 44px Newsreader, Georgia, serif';
    let y = 140, line = ''; t.split(' ').forEach(w => { const tt = line ? line + ' ' + w : w; if (g.measureText(tt).width > 430) { g.fillText(line, 40, y); y += 54; line = w; } else line = tt; }); g.fillText(line, 40, y);
    g.fillStyle = '#e4e6ea'; for (let k = 0; k < 9; k++) g.fillRect(40, y + 60 + k * 30, 432 - (k % 3) * 60, 10);
    const tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; return tx;
  };
  const makeSheets = () => (window.ED.papers || []).forEach((p, i, a) => {
    const m = new T.Mesh(new T.PlaneGeometry(2.1, 2.7), new T.MeshStandardMaterial({ map: drawSheet(p.t, p.src), roughness: .8, side: T.DoubleSide }));
    const ang = (i - (a.length - 1) / 2) * .42; m.position.set(Math.sin(ang) * 5, 1.9, -Math.cos(ang) * 5 + 4.4); m.rotation.y = -ang; papers.add(m); sheets.push(m);
    shadow(papers, 2.2, 1, m.position.x, m.position.z + .3);
  });
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(makeSheets);
  const intro = { pose: [GAP * 2.2, 1, 0, 34, -.95, .3], base: new T.Vector3() };
  const outro = { pose: [0, 1.6, 2.2, 11, 0, .12], base: papers.position.clone() };
  const stops = [intro, ...views, outro];

  const poseOf = (s, aspect) => {
    const [tx, ty, tz, dist, az, el] = s.pose || [0, 1, 0, 12, .4, .3];
    const d = dist * (aspect < 1 ? 1 + (1 - aspect) * 1.05 : 1);
    const tg = new T.Vector3(tx, ty, tz).add(s.base);
    const ps = tg.clone().add(new T.Vector3(d * Math.cos(el) * Math.sin(az), d * Math.sin(el), d * Math.cos(el) * Math.cos(az)));
    // on phones the panel covers the lower half, so lift the subject into the top half
    if (aspect < 1) { tg.y -= dist * .16; }
    return [ps, tg];
  };
  const secs = [...document.querySelectorAll('.ch')];
  const rail = [...document.querySelectorAll('.rail a')];
  let mx = 0, my = 0;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } }, { passive: true });
  const resize = () => { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();
  const P = new T.Vector3(), Q = new T.Vector3(), tmp = new T.Vector3();
  let prog = 0, last = performance.now(), cur = -1;
  function progress() {
    // which stop we are at: the section whose middle is nearest the middle of the screen, blended smoothly
    const mid = innerHeight / 2; let best = 0;
    for (let i = 0; i < secs.length; i++) {
      const r = secs[i].getBoundingClientRect(), c = r.top + r.height / 2, n = secs[i + 1];
      if (!n) { if (c <= mid) best = i; continue; }
      const r2 = n.getBoundingClientRect(), c2 = r2.top + r2.height / 2;
      if (c <= mid && c2 > mid) { best = i + (mid - c) / (c2 - c); break; }
      if (c > mid) { best = i; break; }
      best = i + 1;
    }
    return Math.max(0, Math.min(stops.length - 1, best));
  }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const target = progress(); prog += (target - prog) * (reduce ? 1 : .085);
    const i = Math.floor(prog), f = prog - i, a = stops[i], b = stops[Math.min(stops.length - 1, i + 1)];
    const k = f * f * (3 - 2 * f);
    const [p1, t1] = poseOf(a, cam.aspect), [p2, t2] = poseOf(b, cam.aspect);
    P.lerpVectors(p1, p2, k); Q.lerpVectors(t1, t2, k);
    P.y += Math.sin(k * Math.PI) * 4.5; P.z += Math.sin(k * Math.PI) * 3;
    P.x += mx * .8; P.y -= my * .5;
    cam.position.copy(P); cam.lookAt(Q);
    const near = Math.round(prog);
    if (near !== cur) { cur = near; rail.forEach((r, j) => r.setAttribute('aria-current', j === cur ? 'true' : 'false')); }
    views.forEach((v, j) => {
      const d = Math.abs(prog - (j + 1));
      if (d < 1.2 && v.frame0) { if (!reduce) v.t += dt; v.root.rotation.y = reduce ? 0 : Math.sin(v.t * .22) * .08; v.frame0(v.t, reduce ? 0 : dt); }
      const vis = d < .35;
      v.labels.forEach(L => {
        if (!vis || !L.show) { L.el.style.opacity = 0; return; }
        tmp.copy(L.pos); if (!L.world) tmp.applyMatrix4(v.root.matrixWorld); tmp.project(cam);
        L.el.style.opacity = tmp.z < 1 ? 1 - d * 2.2 : 0;
        L.el.style.transform = `translate(${((tmp.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - tmp.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`;
      });
    });
    sheets.forEach((s, j) => { s.position.y = 1.9 + (reduce ? 0 : Math.sin(now / 900 + j) * .08); });
    R.render(world, cam);
    world.updateMatrixWorld();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  document.body.classList.add('ready');
})();
