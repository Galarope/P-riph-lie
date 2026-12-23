/* PÉRIHÉLIE — moteur physique déterministe (partagé navigateur + node) */
(function (root) {
  const P = {};
  P.W = 1600;
  P.H = 900;
  P.DT = 1 / 120;
  P.MAX_T = 14;
  P.MARGIN = 260;
  P.MAX_SPEED = 820;
  P.COMET_R = 5;
  P.SHARD_R = 18;
  P.SOFT2 = 120;

  const DENSITY = { planet: 5200, repulsor: -4200 };
  const BH_MU = 2.4e7;

  P.muOf = function (b) {
    if (typeof b.mu === 'number') return b.mu;
    if (b.kind === 'blackhole') return BH_MU * (b.r / 20) * (b.r / 20) * 0.5 + BH_MU * 0.5;
    return (DENSITY[b.kind] || DENSITY.planet) * b.r * b.r;
  };

  /* Construit un monde simulable à partir d'une définition de niveau */
  P.makeWorld = function (level) {
    const bodies = (level.bodies || []).map((b) => ({
      kind: b.kind || 'planet',
      x0: b.x,
      y0: b.y,
      x: b.x,
      y: b.y,
      r: b.r,
      mu: P.muOf(b),
      orbit: b.orbit || null,
      hue: b.hue,
      ring: !!b.ring,
    }));
    const world = {
      bodies,
      walls: (level.walls || []).map((w) => ({ x1: w[0], y1: w[1], x2: w[2], y2: w[3] })),
      goal: { x: level.goal.x, y: level.goal.y, r: level.goal.r || 30 },
      shards: (level.shards || []).map((s) => ({ x: s[0], y: s[1] })),
      start: { x: level.start.x, y: level.start.y },
    };
    P.setTime(world, 0);
    return world;
  };

  /* Position des corps au temps t (le temps est figé pendant la visée) */
  P.setTime = function (world, t) {
    for (const b of world.bodies) {
      if (b.orbit) {
        const o = b.orbit;
        const a = o.ph + o.w * t;
        b.x = o.cx + Math.cos(a) * o.R;
        b.y = o.cy + Math.sin(a) * o.R;
      } else {
        b.x = b.x0;
        b.y = b.y0;
      }
    }
  };

  P.accel = function (world, x, y, out) {
    let ax = 0, ay = 0;
    for (const b of world.bodies) {
      const dx = b.x - x, dy = b.y - y;
      const d2 = dx * dx + dy * dy + P.SOFT2;
      const inv = b.mu / (d2 * Math.sqrt(d2));
      ax += dx * inv;
      ay += dy * inv;
    }
    out.ax = ax;
    out.ay = ay;
    return out;
  };

  // distance² minimale entre le segment AB et le point C
  function segDist2(ax, ay, bx, by, cx, cy) {
    const abx = bx - ax, aby = by - ay;
    const l2 = abx * abx + aby * aby;
    let t = l2 > 0 ? ((cx - ax) * abx + (cy - ay) * aby) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = ax + abx * t - cx, py = ay + aby * t - cy;
    return px * px + py * py;
  }
  function segInter(ax, ay, bx, by, cx, cy, dx, dy) {
    const r1 = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    const r2 = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
    const r3 = (dx - cx) * (ay - cy) - (dy - cy) * (ax - cx);
    const r4 = (dx - cx) * (by - cy) - (dy - cy) * (bx - cx);
    return r1 * r2 <= 0 && r3 * r4 <= 0;
  }
  P.segDist2 = segDist2;

  P.launchVelocity = function (angle, power) {
    const s = P.MAX_SPEED * power;
    return { vx: Math.cos(angle) * s, vy: Math.sin(angle) * s };
  };

  P.newState = function (world, vx, vy) {
    P.setTime(world, 0);
    return { x: world.start.x, y: world.start.y, vx, vy, t: 0, got: 0, done: null, hit: -1 };
  };

  const _a = { ax: 0, ay: 0 };
  /* Un pas d'intégration (Euler semi-implicite, symplectique). Renvoie l'état. */
  P.step = function (world, s, onShard) {
    if (s.done) return s;
    P.accel(world, s.x, s.y, _a);
    s.vx += _a.ax * P.DT;
    s.vy += _a.ay * P.DT;
    const ox = s.x, oy = s.y;
    s.x += s.vx * P.DT;
    s.y += s.vy * P.DT;
    s.t += P.DT;
    P.setTime(world, s.t);

    // éclats
    for (let i = 0; i < world.shards.length; i++) {
      if (s.got & (1 << i)) continue;
      const sh = world.shards[i];
      if (segDist2(ox, oy, s.x, s.y, sh.x, sh.y) < P.SHARD_R * P.SHARD_R) {
        s.got |= 1 << i;
        if (onShard) onShard(i);
      }
    }
    // portail
    const g = world.goal;
    if (segDist2(ox, oy, s.x, s.y, g.x, g.y) < g.r * g.r) {
      s.done = 'goal';
      return s;
    }
    // corps
    for (let i = 0; i < world.bodies.length; i++) {
      const b = world.bodies[i];
      const rr = b.r + P.COMET_R;
      if (segDist2(ox, oy, s.x, s.y, b.x, b.y) < rr * rr) {
        s.done = b.kind === 'blackhole' ? 'horizon' : 'crash';
        s.hit = i;
        return s;
      }
    }
    // murs
    for (let i = 0; i < world.walls.length; i++) {
      const w = world.walls[i];
      if (segInter(ox, oy, s.x, s.y, w.x1, w.y1, w.x2, w.y2) ||
          segDist2(w.x1, w.y1, w.x2, w.y2, s.x, s.y) < 16) {
        s.done = 'wall';
        s.hit = i;
        return s;
      }
    }
    if (s.x < -P.MARGIN || s.y < -P.MARGIN || s.x > P.W + P.MARGIN || s.y > P.H + P.MARGIN) {
      s.done = 'out';
      return s;
    }
    if (s.t >= P.MAX_T) s.done = 'timeout';
    return s;
  };

  /* Simulation complète d'un tir; options.record pour garder la trajectoire */
  P.simulate = function (world, angle, power, record) {
    const v = P.launchVelocity(angle, power);
    const s = P.newState(world, v.vx, v.vy);
    const path = record ? [] : null;
    let n = 0;
    while (!s.done) {
      P.step(world, s);
      if (record && (n++ % record === 0)) path.push(s.x, s.y, s.t);
    }
    if (record) path.push(s.x, s.y, s.t);
    P.setTime(world, 0);
    return { done: s.done, got: s.got, t: s.t, path };
  };

  P.popcount = function (n) {
    let c = 0;
    while (n) { c += n & 1; n >>= 1; }
    return c;
  };

  /* Solveur par force brute : balaye angles × puissances */
  P.solve = function (world, opts) {
    opts = opts || {};
    const na = opts.angles || 720, np = opts.powers || 36;
    const pmin = opts.pmin || 0.12;
    let goal = 0, full = 0, best = -1, bestShot = null, total = 0;
    const need = world.shards.length;
    for (let i = 0; i < na; i++) {
      const ang = (i / na) * Math.PI * 2;
      for (let j = 0; j < np; j++) {
        const pw = pmin + (1 - pmin) * (j / (np - 1));
        const r = P.simulate(world, ang, pw, 0);
        total++;
        if (r.done === 'goal') {
          goal++;
          const c = P.popcount(r.got);
          if (c === need) full++;
          if (c > best) { best = c; bestShot = { angle: ang, power: pw }; }
        }
      }
    }
    return { total, goal, full, best, bestShot, ratio: goal / total, fullRatio: full / total };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.Physics = P;
})(typeof window !== 'undefined' ? window : globalThis);
