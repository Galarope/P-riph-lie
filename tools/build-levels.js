/* Construit js/levels.js : vérifie chaque niveau au solveur et place les éclats 'auto'
   sur une trajectoire réussie ET robuste (les tirs voisins réussissent aussi). */
const fs = require('fs');
const path = require('path');
const P = require('../js/physics.js');
const SRC = require('./levels.src.js');

const NA = 1440, NP = 44, PMIN = 0.14;
const only = process.argv[2] ? Number(process.argv[2]) : null;

function sweep(world) {
  const grid = new Int8Array(NA * NP); // 1 = portail atteint
  let goals = 0;
  for (let i = 0; i < NA; i++) {
    const a = (i / NA) * Math.PI * 2;
    for (let j = 0; j < NP; j++) {
      const p = PMIN + (1 - PMIN) * (j / (NP - 1));
      const r = P.simulate(world, a, p, 0);
      if (r.done === 'goal') { grid[i * NP + j] = 1; goals++; }
    }
  }
  return { grid, goals };
}

function pathLen(pth) {
  let L = 0;
  for (let k = 3; k < pth.length; k += 3) L += Math.hypot(pth[k] - pth[k - 3], pth[k + 1] - pth[k - 2]);
  return L;
}

function placeShards(lvl, world, grid) {
  const robust = [];
  for (let i = 0; i < NA; i++) {
    for (let j = 1; j < NP - 1; j++) {
      const ok = (ii, jj) => grid[((ii + NA) % NA) * NP + jj];
      if (ok(i, j) && ok(i - 1, j) && ok(i + 1, j) && ok(i, j - 1) && ok(i, j + 1)) robust.push([i, j]);
    }
  }
  if (!robust.length) {
    for (let i = 0; i < NA; i++) for (let j = 0; j < NP; j++) {
      const ok = (ii, jj) => grid[((ii + NA) % NA) * NP + jj];
      if (ok(i, j) && ok(i - 1, j) && ok(i + 1, j)) robust.push([i, j]);
    }
    if (robust.length) console.log('   (repli : robustesse angulaire seule)');
  }
  if (!robust.length) return null;
  const cands = robust.map(([i, j]) => {
    const a = (i / NA) * Math.PI * 2, p = PMIN + (1 - PMIN) * (j / (NP - 1));
    const r = P.simulate(world, a, p, 1);
    return { a, p, path: r.path, len: pathLen(r.path), t: r.t };
  }).sort((x, y) => x.len - y.len);
  const c = cands[Math.min(cands.length - 1, Math.floor(cands.length * (lvl.pick ?? 0.6)))];
  const pts = [];
  const n = c.path.length / 3;
  const fr = [0.3, 0.55, 0.78];
  for (const f of fr) {
    let k = Math.floor(n * f);
    // s'éloigner du départ / portail / autres éclats si trop proche
    for (let tries = 0; tries < n; tries++) {
      const x = c.path[k * 3], y = c.path[k * 3 + 1];
      const far = (px, py, d) => Math.hypot(x - px, y - py) > d;
      const inside = x > 40 && x < P.W - 40 && y > 40 && y < P.H - 40;
      if (inside && far(lvl.start.x, lvl.start.y, 130) && far(lvl.goal.x, lvl.goal.y, 110) &&
          pts.every((q) => far(q[0], q[1], 110))) {
        pts.push([Math.round(x), Math.round(y)]);
        break;
      }
      k = (k + 1) % n;
    }
  }
  return { pts, shot: c };
}

function robustness3(world, shot) {
  let ok = 0, tot = 0;
  for (const da of [-0.002, 0, 0.002]) {
    for (const dp of [-0.004, 0, 0.004]) {
      const r = P.simulate(world, shot.a + da, shot.p + dp, 0);
      tot++;
      if (r.done === 'goal' && P.popcount(r.got) === world.shards.length) ok++;
    }
  }
  return ok + '/' + tot;
}

const out = [];
SRC.forEach((lvl, idx) => {
  if (only !== null && idx + 1 !== only) { out.push(null); return; }
  const L = JSON.parse(JSON.stringify(lvl));
  L.walls = L.walls || [];
  const world0 = P.makeWorld({ ...L, shards: [] });
  const t0 = Date.now();
  const { grid, goals } = sweep(world0);
  let info = '';
  if (L.shards === 'auto') {
    const res = placeShards(L, world0, grid);
    if (!res) { L.shards = []; info = '!! AUCUN TIR ROBUSTE'; }
    else {
      L.shards = res.pts;
      const w = P.makeWorld(L);
      info = `éclats=${res.pts.length} robust3=${robustness3(w, res.shot)} vol=${res.shot.t.toFixed(1)}s`;
      L.solution = { a: +res.shot.a.toFixed(5), p: +res.shot.p.toFixed(5) };
    }
  }
  delete L.pick;
  out.push(L);
  console.log(`${String(idx + 1).padStart(2)} ${L.name.padEnd(14)} portail=${(100 * goals / (NA * NP)).toFixed(2)}%  ${info}  (${Date.now() - t0}ms)`);
});

if (only === null) {
  const js = '/* Généré par tools/build-levels.js — ne pas éditer à la main */\nwindow.LEVELS = ' +
    JSON.stringify(out, null, 1) + ';\n';
  fs.writeFileSync(path.join(__dirname, '..', 'js', 'levels.js'), js);
  console.log('→ js/levels.js écrit');
}
