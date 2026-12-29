// Stone physics: friction, rotation-driven curl, sweeping that cuts
// friction by 42% and curl by 50%, elastic stone-on-stone collisions.
'use strict';
BS.HOUSE = { x: 742, y: 356, rings: [118, 80, 44, 15] };
BS.HACK = { x: 118, y: 356 };
BS.SHEET = { x0: 44, x1: 916, y0: 92, y1: 620, hogX: 300, backX: 878 };
BS.STONE_R = 15;

BS.makeStone = function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, angle: Math.random() * 6.28,
    moving: false, out: false, trail: [], id: Math.random().toString(36).slice(2, 7) };
};

BS.stoneSpeed = s => Math.hypot(s.vx, s.vy);

// One physics step. sweep = 0..1 brush intensity in front of the stone.
BS.stepStonePhysics = function stepStonePhysics(stones, dt, arena, sweep, mods) {
  const events = [];
  for (const s of stones) {
    if (s.out || !s.moving) continue;
    const sp = BS.stoneSpeed(s);
    if (sp < 2.2) { s.vx = s.vy = 0; s.moving = false; continue; }
    const ux = s.vx / sp, uy = s.vy / sp;
    // Sweeping polishes the lane: less friction, straighter line.
    const sweepCut = sweep * BS.SWEEP_FRICTION_CUT * (mods.sweep || 1);
    let mu = 112 * arena.friction * (mods.friction || 1) * (1 - sweepCut);
    if (sp < 60) mu *= 1.35;                    // stones die quickly at the end
    const dec = Math.min(sp, mu * dt);
    s.vx -= ux * dec; s.vy -= uy * dec;
    // Curl: lateral acceleration from rotation, grows as the stone slows.
    const curlCut = 1 - sweep * BS.SWEEP_CURL_CUT;
    const curlAcc = s.spin * 105 * arena.curl * (mods.curl || 1) * curlCut *
      (140 / (60 + sp));
    s.vx += -uy * curlAcc * dt;
    s.vy += ux * curlAcc * dt;
    s.spin *= Math.pow(0.55, dt);               // rotation bleeds off
    s.x += s.vx * dt; s.y += s.vy * dt;
    s.angle += s.spin * dt * 2.4;
    if (s.trail.length === 0 || Math.hypot(s.x - s.trail[s.trail.length - 1][0],
        s.y - s.trail[s.trail.length - 1][1]) > 7)
      s.trail.push([s.x, s.y]);
    if (s.trail.length > 220) s.trail.shift();
    // Out of play: past the back line, over a sideline, or short of hog
    // line once it stops (hog check happens when the stone rests).
    if (s.x > BS.SHEET.backX + 26 || s.y < BS.SHEET.y0 + 4 ||
        s.y > BS.SHEET.y1 - 4 || s.x < BS.SHEET.x0 - 10) {
      s.out = true; s.moving = false; events.push({ type: 'out', stone: s });
    }
  }
  // Stone-on-stone: equal masses, near-elastic, spin transfers a little.
  for (let i = 0; i < stones.length; i++) for (let j = i + 1; j < stones.length; j++) {
    const a = stones[i], b = stones[j];
    if (a.out || b.out) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    const min = BS.STONE_R * 2;
    if (d === 0 || d >= min) continue;
    const nx = dx / d, ny = dy / d, overlap = (min - d) / 2;
    a.x -= nx * overlap; a.y -= ny * overlap;
    b.x += nx * overlap; b.y += ny * overlap;
    const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
    const along = rvx * nx + rvy * ny;
    if (along < 0) {
      const rest = 0.92 * (mods.takeout || 1);
      const imp = -(1 + rest) * along / 2;
      a.vx -= imp * nx; a.vy -= imp * ny;
      b.vx += imp * nx; b.vy += imp * ny;
      const spinKick = (a.spin - b.spin) * 0.18;
      b.spin += spinKick; a.spin -= spinKick;
      a.moving = BS.stoneSpeed(a) > 2.2;
      b.moving = BS.stoneSpeed(b) > 2.2;
      events.push({ type: 'hit', a, b, power: Math.abs(along) });
    }
  }
  return events;
};

BS.allStonesRest = stones => stones.every(s => s.out || !s.moving);

// Real curling scoring: only the team with the closest stone scores,
// one point per stone closer than the opponent's best, inside the house.
BS.scoreEnd = function scoreEnd(stones) {
  const inHouse = stones.filter(s => !s.out &&
    Math.hypot(s.x - BS.HOUSE.x, s.y - BS.HOUSE.y) <= BS.HOUSE.rings[0] + BS.STONE_R);
  if (!inHouse.length) return { team: null, points: 0, counting: [] };
  const sorted = inHouse.map(s => ({ s,
    d: Math.hypot(s.x - BS.HOUSE.x, s.y - BS.HOUSE.y) })).sort((p, q) => p.d - q.d);
  const winner = sorted[0].s.team;
  const counting = [];
  for (const e of sorted) {
    if (e.s.team !== winner) break;
    counting.push(e.s);
  }
  return { team: winner, points: counting.length, counting };
};

BS.shotStone = function shotStone(stones) {
  let best = null, bd = 1e9;
  for (const s of stones) {
    if (s.out) continue;
    const d = Math.hypot(s.x - BS.HOUSE.x, s.y - BS.HOUSE.y);
    if (d < bd) { bd = d; best = s; }
  }
  return best;
};

// Simulate a delivery without touching the real stones (aim guide + AI).
BS.simulateShot = function simulateShot(stones, angle, power, spin, arena, mods) {
  const ghost = stones.filter(s => !s.out).map(s =>
    ({ ...s, vx: 0, vy: 0, moving: false, trail: [] }));
  const shot = BS.makeStone('ghost', BS.HACK.x, BS.HACK.y);
  shot.vx = Math.cos(angle) * power; shot.vy = Math.sin(angle) * power;
  shot.spin = spin; shot.moving = true;
  ghost.push(shot);
  const path = [];
  for (let t = 0; t < 60 * 14 && !BS.allStonesRest(ghost); t++) {
    BS.stepStonePhysics(ghost, 1 / 60, arena, 0, mods || {});
    if (t % 4 === 0) path.push([shot.x, shot.y]);
  }
  return { path, rest: shot, stones: ghost };
};
