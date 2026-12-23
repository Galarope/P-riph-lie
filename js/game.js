/* PÉRIHÉLIE — boucle de jeu, états, entrées, interface */
(() => {
  const P = Physics;
  const $ = (id) => document.getElementById(id);
  const LV = window.LEVELS;
  const CHAPTERS = ['', 'Premiers pas', 'Horizons', 'Mécanique céleste'];
  const ROMAN = ['', 'I', 'II', 'III'];
  const SAVE_KEY = 'perihelie.v1';

  let save = { best: {}, drift: 0 };
  try { save = Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY)) || {}); } catch (e) {}
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };

  let mode = 'title';
  let level = null, world = null, levelIndex = -1;
  let drift = false, driftDepth = 0, driftSeed = 0, fromEditor = false;
  let phase = 'aim', phaseT = 0, state = null, trail = [], fullPath = [], ghosts = [], attempts = 0;
  let aim = null, preview = [], rewindFrom = 0, fast = false, hintPath = null;
  let time = 0, last = performance.now(), acc = 0;

  /* ───────── scène de démonstration (écran titre) ───────── */
  const demoLevel = {
    hue: 225, start: { x: 0, y: 0 }, goal: { x: -999, y: -999 },
    bodies: [
      { kind: 'planet', x: 1270, y: 600, r: 80, hue: 205, ring: true },
      { kind: 'planet', r: 20, hue: 30, orbit: { cx: 1270, cy: 600, R: 250, w: 0.35, ph: 3.6 } },
    ],
  };
  const demoWorld = P.makeWorld(demoLevel);
  let demo = null, demoTrail = [];
  function resetDemo() {
    const mu = demoWorld.bodies[0].mu;
    const r = 150;
    demo = { x: 1270, y: 600 - r, vx: Math.sqrt(mu / r) * 1.12, vy: 0, t: 0 };
    demoTrail = [];
  }
  resetDemo();
  function updateDemo(dt) {
    const a = { ax: 0, ay: 0 };
    let n = Math.round(dt / P.DT);
    while (n-- > 0) {
      P.setTime(demoWorld, demo.t);
      P.accel(demoWorld, demo.x, demo.y, a);
      demo.vx += a.ax * P.DT; demo.vy += a.ay * P.DT;
      demo.x += demo.vx * P.DT; demo.y += demo.vy * P.DT;
      demo.t += P.DT;
      for (const b of demoWorld.bodies) if (Math.hypot(b.x - demo.x, b.y - demo.y) < b.r + 4) { Render.burst(demo.x, demo.y, 40, { hue: 200 }); resetDemo(); return; }
    }
    demoTrail.push(demo.x, demo.y);
    if (demoTrail.length > 240) demoTrail.splice(0, 2);
    if (Math.random() < 0.5) Render.spark(demo.x, demo.y, -demo.vx * 0.1 + (Math.random() - 0.5) * 40, -demo.vy * 0.1 + (Math.random() - 0.5) * 40, 200);
    if (demo.x < -300 || demo.x > 1900 || demo.y < -300 || demo.y > 1200) resetDemo();
  }

  /* ───────── écrans ───────── */
  function show(id) {
    for (const s of ['title', 'select', 'hud', 'win', 'editor-bar']) $(s).classList.toggle('show', s === id || (Array.isArray(id) && id.includes(s)));
  }

  function goTitle() {
    mode = 'title';
    show('title');
    $('drift-best').textContent = save.drift ? `Record : ${save.drift} systèmes` : '';
  }

  function totalStars() {
    return Object.values(save.best).reduce((s, v) => s + v, 0);
  }
  function isUnlocked(i) { return i === 0 || save.best[i - 1] !== undefined || save.best[i] !== undefined; }

  function goSelect() {
    mode = 'select';
    show('select');
    const grid = $('chapters');
    grid.innerHTML = '';
    for (let c = 1; c <= 3; c++) {
      const sec = document.createElement('section');
      sec.className = 'chapter';
      sec.innerHTML = `<h3><span>${ROMAN[c]}</span>${CHAPTERS[c]}</h3><div class="cards"></div>`;
      const cards = sec.querySelector('.cards');
      LV.forEach((L, i) => {
        if (L.chapter !== c) return;
        const b = document.createElement('button');
        const unlocked = isUnlocked(i);
        const best = save.best[i];
        b.className = 'card' + (unlocked ? '' : ' locked') + (best === 3 ? ' perfect' : '');
        b.style.setProperty('--h', L.hue);
        b.innerHTML = `<span class="num">${String(i + 1).padStart(2, '0')}</span><span class="nm">${unlocked ? L.name : '· · ·'}</span>` +
          `<span class="st">${[0, 1, 2].map((k) => `<i class="${best !== undefined && k < best ? 'on' : ''}"></i>`).join('')}</span>`;
        if (unlocked) b.onclick = () => { Audio.click(); startLevel(i); };
        b.onmouseenter = () => unlocked && Audio.hover();
        cards.appendChild(b);
      });
      grid.appendChild(sec);
    }
    $('star-total').textContent = `${totalStars()} / ${LV.length * 3}`;
  }

  /* ───────── niveaux ───────── */
  function loadLevel(L) {
    level = L;
    world = P.makeWorld(L);
    ghosts = [];
    attempts = 0;
    hintPath = null;
    Render.clearFx();
    resetShot();
    mode = 'play';
    show(fromEditor ? ['hud'] : 'hud');
    $('lvl-chapter').textContent = drift ? `DÉRIVE · ${driftDepth + 1}` : fromEditor ? 'ÉDITEUR' : `${ROMAN[L.chapter]} · ${String(levelIndex + 1).padStart(2, '0')}`;
    $('lvl-name').textContent = L.name || 'Sans titre';
    $('btn-skip').style.display = drift ? '' : 'none';
    $('btn-hint').style.display = 'none';
    const hint = $('hint');
    hint.textContent = L.hint || '';
    hint.classList.toggle('show', !!L.hint);
    updateHud();
  }

  function startLevel(i) {
    drift = false; fromEditor = false; levelIndex = i;
    loadLevel(LV[i]);
  }

  function startDrift(reset) {
    drift = true; fromEditor = false;
    if (reset) { driftDepth = 0; driftSeed = (Math.random() * 1e9) | 0; }
    loadLevel(Procgen.generate(driftSeed + driftDepth * 7919, driftDepth));
  }

  function resetShot() {
    phase = 'aim'; phaseT = 0;
    state = null; trail = []; fullPath = [];
    aim = null; preview = [];
    P.setTime(world, 0);
    updateHud();
  }

  function updateHud() {
    const got = state ? state.got : 0;
    const n = world ? world.shards.length : 0;
    $('shards').innerHTML = Array.from({ length: n }, (_, i) => `<i class="${got & (1 << i) ? 'on' : ''}"></i>`).join('');
    $('attempts').textContent = attempts;
  }

  /* ───────── tir ───────── */
  function computePreview() {
    preview = [];
    if (!aim) return;
    const v = P.launchVelocity(aim.angle, aim.power);
    const s = P.newState(world, v.vx, v.vy);
    const steps = Math.round(level.preview / P.DT);
    for (let i = 0; i < steps && !s.done; i++) {
      P.step(world, s);
      if (i % 4 === 0) preview.push(s.x, s.y);
    }
    P.setTime(world, 0);
  }

  function launch() {
    if (!aim || aim.power < 0.04) { aim = null; preview = []; return; }
    const v = P.launchVelocity(aim.angle, aim.power);
    state = P.newState(world, v.vx, v.vy);
    attempts++;
    phase = 'fly'; phaseT = 0;
    trail = [state.x, state.y]; fullPath = [state.x, state.y];
    Audio.launch(aim.power);
    Render.burst(state.x, state.y, 26, { hue: 195, speed: 180, vx: v.vx * 0.25, vy: v.vy * 0.25, life: 0.6 });
    Render.ripple(state.x, state.y, 10);
    aim = null; preview = [];
    $('hint').classList.remove('show');
    updateHud();
  }

  function onShard(i) {
    const sh = world.shards[i];
    const c = P.popcount(state.got);
    Audio.shard(c - 1);
    Render.burst(sh.x, sh.y, 40, { hue: 190, hueVar: 90, speed: 260, life: 0.8 });
    Render.ripple(sh.x, sh.y, 14);
    Render.addFlash(0.12, '140,220,255');
    updateHud();
  }

  function endFlight() {
    const s = state;
    phase = s.done === 'goal' ? 'won' : 'dead';
    phaseT = 0;
    if (s.done === 'goal') {
      const g = world.goal;
      const stars = P.popcount(s.got);
      Audio.win(stars);
      Render.burst(g.x, g.y, 120, { hue: 40, hueVar: 30, speed: 420, life: 1.4 });
      Render.ripple(g.x, g.y, 30);
      Render.addFlash(0.6, '255,230,180');
      Render.addShake(6);
      if (!drift && !fromEditor) {
        const prev = save.best[levelIndex];
        if (prev === undefined || stars > prev) save.best[levelIndex] = stars;
        persist();
      }
      if (drift) { save.drift = Math.max(save.drift, driftDepth + 1); persist(); }
      setTimeout(() => showWin(stars), 1100);
      return;
    }
    ghosts.push(fullPath.slice());
    if (ghosts.length > 3) ghosts.shift();
    if (s.done === 'crash' || s.done === 'wall') {
      const b = s.done === 'crash' ? world.bodies[s.hit] : null;
      Audio.crash();
      Render.burst(s.x, s.y, 90, { hue: b ? (b.kind === 'repulsor' ? 195 : b.hue ?? 30) : 320, hueVar: 50, speed: 380, life: 1.1 });
      Render.ripple(s.x, s.y, 22);
      Render.addShake(14);
      Render.addFlash(0.25, '255,160,120');
    } else if (s.done === 'horizon') {
      const b = world.bodies[s.hit];
      Audio.horizon();
      Render.burst(s.x, s.y, 70, { hue: 30, speed: 150, life: 1.6, drag: 0.5, sink: b });
      Render.ripple(b.x, b.y, -26);
      Render.addShake(5);
    } else {
      Audio.fizzle();
      Render.burst(s.x, s.y, 20, { hue: 220, speed: 80, life: 1 });
    }
    if (attempts >= 6 && level.solution && !hintPath) $('btn-hint').style.display = '';
  }

  function showHint() {
    if (!level.solution) return;
    const r = P.simulate(world, level.solution.a, level.solution.p, 2);
    const pts = [];
    const lim = Math.floor((r.path.length / 3) * 0.45);
    for (let k = 0; k < lim; k++) pts.push(r.path[k * 3], r.path[k * 3 + 1]);
    hintPath = pts;
    $('btn-hint').style.display = 'none';
    Audio.click();
  }

  function showWin(stars) {
    if (mode !== 'play' || phase !== 'won') return;
    const titles = ['Trajectoire accomplie', 'Belle trajectoire', 'Presque parfait', 'Orbite parfaite'];
    const n = world.shards.length;
    $('win-title').textContent = n ? titles[Math.min(3, stars)] : 'Trajectoire accomplie';
    $('win-stars').innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < stars ? 'on' : ''}" style="animation-delay:${0.15 + i * 0.18}s"></i>`).join('');
    $('win-info').textContent = `${attempts} tir${attempts > 1 ? 's' : ''} · ${state.t.toFixed(2)} s de vol` + (drift ? ` · système ${driftDepth + 1}` : '');
    const hasNext = drift || !fromEditor;
    $('btn-next').style.display = hasNext ? '' : 'none';
    $('btn-next').textContent = drift ? 'Système suivant' : levelIndex === LV.length - 1 ? 'Partir en Dérive' : 'Suivant';
    $('win-end').style.display = !drift && !fromEditor && levelIndex === LV.length - 1 ? '' : 'none';
    $('win').classList.add('show');
  }

  function next() {
    $('win').classList.remove('show');
    if (drift) { driftDepth++; startDrift(false); return; }
    if (fromEditor) { resetShot(); return; }
    if (levelIndex < LV.length - 1) startLevel(levelIndex + 1); else startDrift(true);
  }

  function retry() {
    $('win').classList.remove('show');
    resetShot();
  }

  function backToMenu() {
    $('win').classList.remove('show');
    if (fromEditor) { Editor.open(level); return; }
    if (drift) goTitle(); else goSelect();
  }

  /* ───────── entrées ───────── */
  const cv = $('cv');
  let down = null;
  cv.addEventListener('pointerdown', (e) => {
    Audio.init();
    if (mode === 'editor') return Editor.pointer('down', e);
    if (mode !== 'play' || phase !== 'aim' || e.button === 2) return;
    down = { x: e.clientX, y: e.clientY, last: 0 };
    cv.setPointerCapture(e.pointerId);
  });
  cv.addEventListener('pointermove', (e) => {
    if (mode === 'editor') return Editor.pointer('move', e);
    if (!down || phase !== 'aim') return;
    const dx = down.x - e.clientX, dy = down.y - e.clientY;
    const len = Math.hypot(dx, dy);
    if (len < 8) { aim = null; preview = []; return; }
    const maxLen = Math.min(260, Math.min(window.innerWidth, window.innerHeight) * 0.32);
    const power = Math.min(1, len / maxLen);
    aim = { angle: Math.atan2(dy, dx), power };
    const tick = Math.floor(power * 12);
    if (tick !== down.last) { down.last = tick; Audio.tension(power); }
    computePreview();
  });
  const release = (e) => {
    if (mode === 'editor') return Editor.pointer('up', e);
    if (!down) return;
    down = null;
    if (phase === 'aim') launch();
  };
  cv.addEventListener('pointerup', release);
  cv.addEventListener('pointercancel', () => { down = null; aim = null; preview = []; });
  cv.addEventListener('contextmenu', (e) => { e.preventDefault(); down = null; aim = null; preview = []; });
  cv.addEventListener('wheel', (e) => { if (mode === 'editor') Editor.wheel(e); }, { passive: true });

  window.addEventListener('keydown', (e) => {
    Audio.init();
    if (mode === 'editor') { Editor.key(e); return; }
    const k = e.key.toLowerCase();
    if (k === 'm') { $('btn-mute').classList.toggle('off', Audio.toggleMute()); }
    if (mode !== 'play') {
      if (mode === 'select' && k === 'escape') goTitle();
      return;
    }
    if (k === 'r') { $('win').classList.remove('show'); resetShot(); }
    else if (k === 'escape') {
      if (aim) { down = null; aim = null; preview = []; } else backToMenu();
    } else if (k === ' ' || k === 'f') { fast = true; e.preventDefault(); }
    else if ((k === 'enter' || k === 'n') && $('win').classList.contains('show')) next();
  });
  window.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key.toLowerCase() === 'f') fast = false; });

  // boutons
  const on = (id, fn) => $(id).addEventListener('click', (e) => { Audio.init(); Audio.click(); fn(e); e.currentTarget.blur(); });
  on('btn-play', goSelect);
  on('btn-drift', () => startDrift(true));
  on('btn-editor', () => Editor.open(null));
  on('btn-back', goTitle);
  on('btn-restart', () => { $('win').classList.remove('show'); resetShot(); });
  on('btn-menu', backToMenu);
  on('btn-mute', () => $('btn-mute').classList.toggle('off', Audio.toggleMute()));
  on('btn-skip', () => { driftDepth++; startDrift(false); });
  on('btn-hint', showHint);
  on('btn-next', next);
  on('btn-retry', retry);
  on('btn-levels', backToMenu);
  $('btn-fast').addEventListener('pointerdown', () => { fast = true; });
  $('btn-fast').addEventListener('pointerup', () => { fast = false; });
  $('btn-fast').addEventListener('pointerleave', () => { fast = false; });
  document.querySelectorAll('button').forEach((b) => b.addEventListener('mouseenter', () => Audio.hover()));

  /* ───────── boucle ───────── */
  function update(dt) {
    time += dt;
    phaseT += dt;
    Render.updateFx(dt);
    if (mode === 'title' || mode === 'select') { updateDemo(dt); return; }
    if (mode !== 'play') return;
    if (phase === 'fly') {
      acc += dt * (fast ? 3 : 1);
      let n = 0;
      while (acc >= P.DT && !state.done && n < 2000) {
        P.step(world, state, onShard);
        acc -= P.DT;
        n++;
        if (n % 2 === 0) {
          trail.push(state.x, state.y);
          if (trail.length > 220) trail.splice(0, 2);
        }
        if (n % 3 === 0) fullPath.push(state.x, state.y);
      }
      if (state.done) { acc = 0; fullPath.push(state.x, state.y); endFlight(); }
      else {
        const sp = Math.hypot(state.vx, state.vy) + 1;
        for (let i = 0; i < 2; i++) Render.spark(state.x, state.y, -state.vx * 0.15 + (Math.random() - 0.5) * 60, -state.vy * 0.15 + (Math.random() - 0.5) * 60, 190 + Math.random() * 40);
        if (sp > 900 && Math.random() < 0.5) Render.spark(state.x, state.y, (Math.random() - 0.5) * 100, (Math.random() - 0.5) * 100, 40);
      }
    } else if (phase === 'dead') {
      // la traînée s'efface
      if (trail.length > 2) trail.splice(0, 4);
      if (phaseT > 0.85) { phase = 'rewind'; phaseT = 0; rewindFrom = state.t; }
    } else if (phase === 'rewind') {
      const k = Math.min(1, phaseT / 0.55);
      const e = 1 - Math.pow(1 - k, 3);
      P.setTime(world, rewindFrom * (1 - e));
      trail = [];
      if (k >= 1) resetShot();
    } else if (phase === 'won') {
      if (trail.length > 2) trail.splice(0, 2);
    }
  }

  function draw() {
    Render.begin();
    if (mode === 'title' || mode === 'select') {
      Render.drawBackground(demoLevel.hue, time);
      Render.drawGrid(demoWorld, demo, demoLevel.hue, time);
      Render.drawOrbits(demoWorld);
      Render.drawTrail(demoTrail, 195);
      Render.drawBodies(demoWorld, time);
      Render.drawComet(demo.x, demo.y, time, 0.8);
      Render.drawParticles();
    } else if (mode === 'play' || mode === 'editor') {
      const L = mode === 'editor' ? Editor.level : level;
      const W = mode === 'editor' ? Editor.world : world;
      Render.drawBackground(L.hue, time);
      const comet = mode === 'play' && phase === 'fly' ? state : null;
      Render.drawGrid(W, comet, L.hue, time);
      Render.drawWorldFrame();
      Render.drawOrbits(W);
      for (const w of W.walls) Render.drawWall(w, time);
      Render.drawGoal(W.goal, time, phase === 'won');
      W.shards.forEach((sh, i) => Render.drawShard(sh, i, time, mode === 'play' && state && (state.got & (1 << i))));
      Render.drawBodies(W, time);
      if (mode === 'play') {
        ghosts.forEach((g, i) => Render.drawGhost(g, 0.12 + 0.12 * (i / Math.max(1, ghosts.length - 1))));
        if (hintPath) Render.drawGhost(hintPath, 0.9);
        Render.drawStart(W.start, time, phase === 'aim');
        if (aim && phase === 'aim') Render.drawAim(W.start, aim.angle, aim.power, preview, time);
        Render.drawTrail(trail, 190);
        if (phase === 'fly') Render.drawComet(state.x, state.y, time, 1);
        else if (phase === 'aim') Render.drawComet(W.start.x, W.start.y, time, 0.75 + Math.sin(time * 4) * 0.08);
      } else {
        Render.drawStart(W.start, time, true);
        Render.drawComet(W.start.x, W.start.y, time, 0.75);
        Editor.drawOverlay(Render.ctx, time);
      }
      Render.drawParticles();
    }
    Render.end();
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  Render.init(cv);
  window.Game = {
    playCustom(L) { drift = false; fromEditor = true; levelIndex = -1; loadLevel(L); },
    setMode(m) { mode = m; if (m === 'editor') show('editor-bar'); },
    goTitle,
    get mode() { return mode; },
  };

  // niveau partagé par lien
  const m = location.hash.match(/^#l=(.+)$/);
  if (m) {
    try {
      const L = JSON.parse(decodeURIComponent(escape(atob(m[1]))));
      window.Game.playCustom(L);
    } catch (e) { goTitle(); }
  } else goTitle();
  window.addEventListener('hashchange', () => {
    const h = location.hash.match(/^#l=(.+)$/);
    if (h) { try { window.Game.playCustom(JSON.parse(decodeURIComponent(escape(atob(h[1]))))); } catch (e) {} }
  });
  requestAnimationFrame(frame);
})();
