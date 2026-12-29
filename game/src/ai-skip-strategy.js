// Rival skip AI: reads the house, picks draw / guard / take-out / freeze /
// raise / peel by end situation, then searches deliveries by simulation.
'use strict';

BS.aiReadHouse = function aiReadHouse(stones, team) {
  const score = BS.scoreEnd(stones);
  const mine = stones.filter(s => !s.out && s.team === team);
  const theirs = stones.filter(s => !s.out && s.team !== team);
  const guards = stones.filter(s => !s.out && s.x < BS.HOUSE.x - BS.HOUSE.rings[0] &&
    s.x > BS.SHEET.hogX && Math.abs(s.y - BS.HOUSE.y) < 90);
  return { score, mine, theirs, guards,
    shot: BS.shotStone(stones),
    iAmShot: score.team === team };
};

BS.aiChooseIntent = function aiChooseIntent(read, ctx) {
  // ctx: stonesLeft, end, endsTotal, scoreDiff, hasHammer, aggression
  const lastStone = ctx.stonesLeft === 1;
  if (!read.shot) return ctx.hasHammer ? 'guard' : 'draw';
  if (read.iAmShot) {
    if (lastStone) return 'draw';                       // add a counter
    return read.guards.some(g => g.team !== ctx.team) ? 'peel' : 'guard';
  }
  const oppCounting = read.score.points;
  if (oppCounting >= 2) return 'take-out';
  if (lastStone && ctx.hasHammer) return 'draw';
  if (ctx.aggression > 0.62 && read.shot) return 'take-out';
  if (read.guards.some(g => g.team === ctx.team)) return 'freeze';
  return ctx.scoreDiff < 0 ? 'take-out' : 'draw';
};

// Search angle/power/spin by simulating each candidate on ghost stones.
BS.aiPlanShot = function aiPlanShot(stones, team, rival, arena, ctx, rng) {
  const read = BS.aiReadHouse(stones, team);
  const intent = BS.aiChooseIntent(read, { ...ctx, team,
    aggression: rival.aggression });
  const target = intentTarget(intent, read, team);
  let best = null;
  for (let ai = -14; ai <= 14; ai++) for (let pi = 0; pi < 9; pi++)
    for (const spin of [-1, 0.55, -0.55, 1]) {
      const angle = Math.atan2(target.y - BS.HACK.y, target.x - BS.HACK.x) + ai * 0.006;
      const power = target.power * (0.86 + pi * 0.035);
      const sim = BS.simulateShot(stones, angle, power, spin, arena, {});
      const value = evaluateResult(sim, intent, team, target);
      if (!best || value > best.value) best = { angle, power, spin, value, intent };
    }
  // Rival skill turns into release error: legends barely miss.
  const err = (1 - rival.skill) * 0.028;
  best.angle += (rng() - 0.5) * 2 * err;
  best.power *= 1 + (rng() - 0.5) * 2 * err * 1.6;
  best.spin += (rng() - 0.5) * err * 4;
  best.call = callText(intent, rival);
  return best;
};

function intentTarget(intent, read, team) {
  const H = BS.HOUSE;
  switch (intent) {
    case 'guard': return { x: H.x - 190, y: H.y + (read.shot && read.shot.y < H.y ? 26 : -26), power: 300 };
    case 'take-out': case 'peel': case 'raise':
      return read.shot ? { x: read.shot.x, y: read.shot.y, power: 520 }
                       : { x: H.x, y: H.y, power: 520 };
    case 'freeze':
      return read.shot ? { x: read.shot.x - 34, y: read.shot.y, power: 360 }
                       : { x: H.x, y: H.y, power: 360 };
    default: return { x: H.x, y: H.y, power: 372 };   // draw to the button
  }
}

function evaluateResult(sim, intent, team, target) {
  const after = BS.scoreEnd(sim.stones.map(s =>
    s.team === 'ghost' ? { ...s, team } : s));
  let v = 0;
  if (after.team === team) v += 100 + after.points * 46;
  else if (after.team) v -= after.points * 52;
  const d = Math.hypot(sim.rest.x - target.x, sim.rest.y - target.y);
  v -= d * (intent === 'draw' || intent === 'freeze' ? 0.55 : 0.12);
  if (sim.rest.out) v -= 130;
  if (intent === 'guard' && !sim.rest.out &&
      sim.rest.x > BS.SHEET.hogX && sim.rest.x < BS.HOUSE.x - 110) v += 42;
  return v;
}

function callText(intent, rival) {
  const calls = {
    'draw': 'Draw to the button!', 'take-out': 'Take it out — hard!',
    'guard': 'Guard the house.', 'freeze': 'Freeze right on it.',
    'raise': 'Raise it in!', 'peel': 'Peel the guard away.',
  };
  return rival.name.split(' ')[0] + ' calls: “' + (calls[intent] || 'Play the shot.') + '”';
}
