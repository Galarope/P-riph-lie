/* Éditeur de systèmes + partage par lien */
const Editor = (() => {
  const P = Physics;
  const $ = (id) => document.getElementById(id);
  const KEY = 'perihelie.editor';
  let level = null, world = null, tool = 'planet';
  let drag = null, wallStart = null, hover = null, mouse = { x: 0, y: 0 }, msgTimer = 0;

  const blank = () => ({
    name: 'Mon système', hue: 250, preview: 1.2, chapter: 0,
    start: { x: 200, y: 450 }, goal: { x: 1400, y: 450, r: 30 },
    bodies: [{ kind: 'planet', x: 800, y: 450, r: 90, hue: 200 }], walls: [], shards: [],
  });

  function rebuild() {
    world = P.makeWorld(level);
    try { localStorage.setItem(KEY, JSON.stringify(level)); } catch (e) {}
  }

  function msg(t) {
    const el = $('ed-msg');
    el.textContent = t;
    el.classList.add('show');
    clearTimeout(msgTimer);
    msgTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  function open(L) {
    let stored = null;
    try { stored = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    level = JSON.parse(JSON.stringify(L || stored || blank()));
    level.walls = level.walls || [];
    level.shards = level.shards || [];
    level.bodies = level.bodies || [];
    delete level.solution;
    delete level.hint;
    rebuild();
    $('win').classList.remove('show');
    Game.setMode('editor');
    setTool(tool);
  }

  function setTool(t) {
    tool = t;
    document.querySelectorAll('#editor-bar [data-tool]').forEach((b) => b.classList.toggle('active', b.dataset.tool === t));
  }

  function hit(w) {
    for (let i = 0; i < world.shards.length; i++) if (Math.hypot(world.shards[i].x - w.x, world.shards[i].y - w.y) < 22) return { type: 'shard', i };
    if (Math.hypot(world.start.x - w.x, world.start.y - w.y) < 28) return { type: 'start' };
    if (Math.hypot(world.goal.x - w.x, world.goal.y - w.y) < world.goal.r + 10) return { type: 'goal' };
    for (let i = world.bodies.length - 1; i >= 0; i--) {
      const b = world.bodies[i];
      if (Math.hypot(b.x - w.x, b.y - w.y) < Math.max(b.r + 8, 26)) return { type: 'body', i };
    }
    for (let i = 0; i < world.walls.length; i++) {
      const wl = world.walls[i];
      if (P.segDist2(wl.x1, wl.y1, wl.x2, wl.y2, w.x, w.y) < 144) return { type: 'wall', i };
    }
    return null;
  }

  function erase(h) {
    if (!h) return;
    if (h.type === 'shard') level.shards.splice(h.i, 1);
    else if (h.type === 'body') level.bodies.splice(h.i, 1);
    else if (h.type === 'wall') level.walls.splice(h.i, 1);
    else return;
    Audio.crash();
    rebuild();
  }

  function pointer(type, e) {
    const w = Render.toWorld(e.clientX, e.clientY);
    mouse = w;
    if (type === 'down') {
      if (e.button === 2) { erase(hit(w)); return; }
      const h = hit(w);
      if (tool === 'erase') { erase(h); return; }
      if (h && tool !== 'wall') {
        let ref;
        if (h.type === 'shard') ref = { x: level.shards[h.i][0], y: level.shards[h.i][1] };
        else if (h.type === 'body') { const b = level.bodies[h.i]; ref = b.orbit ? { x: b.orbit.cx, y: b.orbit.cy } : { x: b.x, y: b.y }; }
        else if (h.type === 'wall') { const wl = level.walls[h.i]; ref = { x: wl[0], y: wl[1] }; }
        else ref = { x: level[h.type].x, y: level[h.type].y };
        drag = { h, dx: w.x - ref.x, dy: w.y - ref.y, ref };
        return;
      }
      const x = Math.round(w.x), y = Math.round(w.y);
      if (tool === 'planet') level.bodies.push({ kind: 'planet', x, y, r: 60, hue: Math.floor(Math.random() * 360), ring: Math.random() < 0.25 });
      else if (tool === 'blackhole') level.bodies.push({ kind: 'blackhole', x, y, r: 20 });
      else if (tool === 'repulsor') level.bodies.push({ kind: 'repulsor', x, y, r: 42 });
      else if (tool === 'shard') { if (level.shards.length >= 3) { msg('3 éclats maximum'); return; } level.shards.push([x, y]); }
      else if (tool === 'start') level.start = { x, y };
      else if (tool === 'goal') level.goal = { x, y, r: 30 };
      else if (tool === 'wall') { wallStart = { x, y }; return; }
      Audio.click();
      Render.ripple(x, y, 12);
      rebuild();
    } else if (type === 'move') {
      hover = hit(w);
      if (drag) {
        const nx = Math.round(w.x - drag.dx), ny = Math.round(w.y - drag.dy);
        const h = drag.h;
        if (h.type === 'shard') level.shards[h.i] = [nx, ny];
        else if (h.type === 'body') { const b = level.bodies[h.i]; if (b.orbit) { b.orbit.cx = nx; b.orbit.cy = ny; } else { b.x = nx; b.y = ny; } }
        else if (h.type === 'wall') { const wl = level.walls[h.i]; const ddx = nx - wl[0], ddy = ny - wl[1]; level.walls[h.i] = [wl[0] + ddx, wl[1] + ddy, wl[2] + ddx, wl[3] + ddy]; }
        else { level[h.type].x = nx; level[h.type].y = ny; }
        rebuild();
      }
    } else if (type === 'up') {
      if (wallStart) {
        if (Math.hypot(w.x - wallStart.x, w.y - wallStart.y) > 30) {
          level.walls.push([wallStart.x, wallStart.y, Math.round(w.x), Math.round(w.y)]);
          Audio.click();
          rebuild();
        }
        wallStart = null;
      }
      drag = null;
    }
  }

  function wheel(e) {
    const h = hit(mouse);
    if (!h || h.type !== 'body') return;
    const b = level.bodies[h.i];
    const lim = { planet: [16, 160], blackhole: [12, 36], repulsor: [18, 80] }[b.kind];
    const d = e.deltaY < 0 ? 1 : -1;
    if (e.shiftKey && b.kind === 'planet') {
      // Maj + molette : transforme la planète en lune (orbite) ou change le rayon d'orbite
      if (!b.orbit) b.orbit = { cx: b.x, cy: b.y - 0, R: 0, w: 0.8, ph: 0 };
      b.orbit.R = Math.max(0, b.orbit.R + d * 15);
      if (b.orbit.R === 0) { b.x = b.orbit.cx; b.y = b.orbit.cy; delete b.orbit; }
    } else {
      b.r = Math.max(lim[0], Math.min(lim[1], b.r + d * (b.kind === 'blackhole' ? 1 : 4)));
    }
    rebuild();
  }

  function key(e) {
    const k = e.key.toLowerCase();
    const tools = ['planet', 'blackhole', 'repulsor', 'shard', 'wall', 'start', 'goal', 'erase'];
    if (k >= '1' && k <= '8') setTool(tools[Number(k) - 1]);
    else if (k === 'delete' || k === 'backspace') erase(hover);
    else if (k === 'escape') Game.goTitle();
    else if (k === 't') test();
    else if (k === 'm') $('btn-mute').classList.toggle('off', Audio.toggleMute());
  }

  function test() {
    if (Math.hypot(level.start.x - level.goal.x, level.start.y - level.goal.y) < 60) { msg('Le départ et le portail sont trop proches'); return; }
    Game.playCustom(JSON.parse(JSON.stringify(level)));
  }

  function auto() {
    msg('Calcul de trajectoires…');
    setTimeout(() => {
      const r = Procgen.autoShards(level);
      if (!r) { msg('Aucune trajectoire trouvée vers le portail : système impossible ?'); return; }
      level.shards = r.shards;
      rebuild();
      Audio.shard(2);
      msg(`Éclats placés sur une trajectoire réussie · ${(r.ratio * 100).toFixed(2)} % des tirs atteignent le portail`);
    }, 30);
  }

  function share() {
    const data = btoa(unescape(encodeURIComponent(JSON.stringify(level))));
    const url = location.href.split('#')[0] + '#l=' + data;
    history.replaceState(null, '', '#l=' + data);
    const done = () => msg('Lien copié dans le presse-papiers ✦');
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, () => msg('Lien dans la barre d’adresse'));
    else msg('Lien dans la barre d’adresse');
  }

  function drawOverlay(cx, time) {
    const S = Render.scale;
    cx.save();
    if (hover && !drag) {
      let x, y, r;
      if (hover.type === 'body') { const b = world.bodies[hover.i]; x = b.x; y = b.y; r = b.r + 12; }
      else if (hover.type === 'shard') { x = world.shards[hover.i].x; y = world.shards[hover.i].y; r = 24; }
      else if (hover.type === 'start') { x = world.start.x; y = world.start.y; r = 30; }
      else if (hover.type === 'goal') { x = world.goal.x; y = world.goal.y; r = world.goal.r + 14; }
      else { const wl = world.walls[hover.i]; x = (wl.x1 + wl.x2) / 2; y = (wl.y1 + wl.y2) / 2; r = 20; }
      const s = Render.toScreen(x, y);
      cx.strokeStyle = tool === 'erase' ? 'rgba(255,90,120,0.9)' : 'rgba(255,255,255,0.6)';
      cx.setLineDash([5, 5]);
      cx.lineDashOffset = -time * 30;
      cx.lineWidth = 1.5;
      cx.beginPath();
      cx.arc(s.x, s.y, r * S, 0, Math.PI * 2);
      cx.stroke();
    }
    if (wallStart) {
      const a = Render.toScreen(wallStart.x, wallStart.y), b = Render.toScreen(mouse.x, mouse.y);
      cx.setLineDash([6, 6]);
      cx.strokeStyle = 'rgba(255,90,180,0.8)';
      cx.lineWidth = 2;
      cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke();
    }
    cx.restore();
  }

  // barre d'outils
  document.querySelectorAll('#editor-bar [data-tool]').forEach((b) => b.addEventListener('click', () => { Audio.click(); setTool(b.dataset.tool); b.blur(); }));
  const on = (id, fn) => $(id).addEventListener('click', (e) => { Audio.init(); Audio.click(); fn(); e.currentTarget.blur(); });
  on('ed-test', test);
  on('ed-auto', auto);
  on('ed-share', share);
  on('ed-clear', () => { level = blank(); level.bodies = []; rebuild(); msg('Système vidé'); });
  on('ed-quit', () => Game.goTitle());

  return {
    open, pointer, wheel, key, drawOverlay,
    get level() { return level; }, get world() { return world; },
  };
})();
