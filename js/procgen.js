/* Mode Dérive : génération procédurale de niveaux solvables PAR CONSTRUCTION.
   On place des corps au hasard, on tire au hasard, et on pose le portail et les
   éclats directement sur une trajectoire qui fonctionne. */
const Procgen = (() => {
  const P = Physics;

  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const NAMES_A = ['Nébuleuse', 'Amas', 'Champ', 'Bras', 'Voile', 'Puits', 'Archipel', 'Courant', 'Abîme', 'Halo'];
  const NAMES_B = ['d’Orion', 'de Véga', 'd’Andromède', 'de Lyra', 'de Deneb', 'du Cygne', 'Pâle', 'd’Altaïr', 'Sans Nom', 'de Kepler', 'Écarlate', 'du Silence'];

  function overlaps(bodies, x, y, r, pad) {
    for (const b of bodies) {
      const bx = b.orbit ? b.orbit.cx : b.x, by = b.orbit ? b.orbit.cy : b.y;
      const br = b.orbit ? b.orbit.R + b.r : b.r;
      if (Math.hypot(bx - x, by - y) < br + r + pad) return true;
    }
    return false;
  }

  function segHitsBody(world, x1, y1, x2, y2, pad) {
    for (const b of world.bodies) {
      if (P.segDist2(x1, y1, x2, y2, b.x, b.y) < (b.r + pad) * (b.r + pad)) return true;
    }
    return false;
  }

  /* Place des éclats le long d'une trajectoire enregistrée (path = [x,y,t,...]) */
  function shardsOnPath(path, start, goal, upto) {
    const pts = [];
    const n = Math.floor(upto / 3);
    for (const f of [0.3, 0.55, 0.78]) {
      let k = Math.floor(n * f);
      for (let tries = 0; tries < n; tries++) {
        const x = path[k * 3], y = path[k * 3 + 1];
        const far = (px, py, d) => Math.hypot(x - px, y - py) > d;
        if (x > 40 && x < P.W - 40 && y > 40 && y < P.H - 40 && far(start.x, start.y, 120) &&
            far(goal.x, goal.y, 100) && pts.every((q) => far(q[0], q[1], 100))) {
          pts.push([Math.round(x), Math.round(y)]);
          break;
        }
        k = (k + 1) % n;
      }
    }
    return pts;
  }

  function generate(seed, depth) {
    const R = rng(seed);
    depth = depth || 0;
    for (let attempt = 0; attempt < 60; attempt++) {
      const lvl = {
        name: NAMES_A[Math.floor(R() * NAMES_A.length)] + ' ' + NAMES_B[Math.floor(R() * NAMES_B.length)],
        chapter: 0, preview: Math.max(0.6, 1.2 - depth * 0.05), hue: Math.floor(R() * 360),
        start: { x: 140 + R() * 200, y: 140 + R() * 620 }, goal: { x: 0, y: 0 },
        bodies: [], walls: [], shards: [],
      };
      if (R() < 0.5) lvl.start.x = P.W - lvl.start.x; // départ à gauche ou à droite
      const nb = 2 + Math.floor(R() * Math.min(4, 2 + depth / 3));
      for (let i = 0; i < nb; i++) {
        for (let tries = 0; tries < 40; tries++) {
          const roll = R();
          const kind = roll < 0.6 ? 'planet' : roll < 0.8 ? 'blackhole' : 'repulsor';
          const r = kind === 'planet' ? 35 + R() * 75 : kind === 'blackhole' ? 16 + R() * 8 : 32 + R() * 22;
          const x = 380 + R() * (P.W - 760), y = 120 + R() * (P.H - 240);
          if (Math.hypot(x - lvl.start.x, y - lvl.start.y) < 260 + r) continue;
          let orbit = null;
          if (kind === 'planet' && r > 60 && R() < 0.35 + depth * 0.03) {
            orbit = { cx: x, cy: y, R: r + 90 + R() * 80, w: (R() < 0.5 ? -1 : 1) * (0.5 + R() * 0.8), ph: R() * 6.28 };
            if (overlaps(lvl.bodies, x, y, orbit.R + 20, 40) || Math.hypot(x - lvl.start.x, y - lvl.start.y) < orbit.R + 80) orbit = null;
          }
          if (overlaps(lvl.bodies, x, y, r, 90)) continue;
          lvl.bodies.push({ kind, x, y, r: Math.round(r), hue: Math.floor(R() * 360), ring: kind === 'planet' && R() < 0.25 });
          if (orbit) lvl.bodies.push({ kind: 'planet', r: 16 + Math.round(R() * 12), hue: Math.floor(R() * 360), orbit });
          break;
        }
      }
      if (depth > 3 && R() < 0.4) {
        const x = 500 + R() * 600, y = 100 + R() * 700, a = R() * Math.PI, L = 160 + R() * 200;
        const w = [x - Math.cos(a) * L / 2, y - Math.sin(a) * L / 2, x + Math.cos(a) * L / 2, y + Math.sin(a) * L / 2].map(Math.round);
        if (P.segDist2(w[0], w[1], w[2], w[3], lvl.start.x, lvl.start.y) > 200 * 200) lvl.walls.push(w);
      }
      const world = P.makeWorld({ ...lvl, goal: { x: -9999, y: -9999 } });
      // cherche un tir intéressant
      let found = null;
      for (let s = 0; s < 400 && !found; s++) {
        const ang = R() * Math.PI * 2, pw = 0.3 + R() * 0.65;
        const res = P.simulate(world, ang, pw, 1);
        const path = res.path;
        const n = path.length / 3;
        // cherche un point d'arrivée entre 1.4s et 6s, loin du départ, hors des corps
        for (let k = Math.floor(n * 0.95); k > 0; k -= 6) {
          const t = path[k * 3 + 2];
          if (t > 6 || t < 1.4) continue;
          const x = path[k * 3], y = path[k * 3 + 1];
          if (x < 90 || x > P.W - 90 || y < 90 || y > P.H - 90) continue;
          if (Math.hypot(x - lvl.start.x, y - lvl.start.y) < 650) continue;
          P.setTime(world, t);
          let clear = true;
          for (const b of world.bodies) if (Math.hypot(b.x - x, b.y - y) < b.r + 70) clear = false;
          P.setTime(world, 0);
          if (!clear) continue;
          // évite les niveaux triviaux : la ligne droite doit être bloquée
          if (!segHitsBody(world, lvl.start.x, lvl.start.y, x, y, 30) && R() < 0.75) continue;
          found = { ang, pw, path, k, x, y };
          break;
        }
      }
      if (!found) continue;
      lvl.goal = { x: Math.round(found.x), y: Math.round(found.y), r: 30 };
      lvl.shards = shardsOnPath(found.path, lvl.start, lvl.goal, found.k * 3);
      // vérification finale + robustesse
      const w2 = P.makeWorld(lvl);
      let ok = 0;
      for (const da of [-0.003, 0, 0.003]) {
        const r = P.simulate(w2, found.ang + da, found.pw, 0);
        if (r.done === 'goal' && P.popcount(r.got) === lvl.shards.length) ok++;
      }
      if (ok < 2 || lvl.shards.length < 3) continue;
      lvl.solution = { a: found.ang, p: found.pw };
      return lvl;
    }
    // repli : niveau simple
    return {
      name: 'Vide Interstellaire', chapter: 0, preview: 1.2, hue: 220,
      start: { x: 200, y: 450 }, goal: { x: 1400, y: 450, r: 30 },
      bodies: [{ kind: 'planet', x: 800, y: 450, r: 90, hue: 200 }], walls: [], shards: [],
    };
  }

  /* Pour l'éditeur : trouve un tir et place les éclats dessus */
  function autoShards(lvl) {
    const world = P.makeWorld({ ...lvl, shards: [] });
    const goals = [];
    for (let i = 0; i < 360; i++) {
      for (let j = 0; j < 20; j++) {
        const a = (i / 360) * Math.PI * 2, p = 0.15 + 0.85 * (j / 19);
        const r = P.simulate(world, a, p, 0);
        if (r.done === 'goal') goals.push([a, p]);
      }
    }
    if (!goals.length) return null;
    const pick = goals[Math.floor(goals.length * 0.6)];
    const res = P.simulate(world, pick[0], pick[1], 1);
    return { shards: shardsOnPath(res.path, lvl.start, lvl.goal, res.path.length), ratio: goals.length / 7200 };
  }

  return { generate, autoShards, rng };
})();
