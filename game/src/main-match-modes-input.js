// BUTTON STORM match engine: 5 modes, hammer rotation, real end scoring,
// strategy cards between ends, tournament ladder, puzzles, input, replay.
'use strict';
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let rngState = 20261229;
function rng() { rngState = (rngState * 1103515245 + 12345) & 0x7fffffff; return rngState / 0x7fffffff; }

const G = {
  time: 0, phase: 'menu', overlay: { kind: 'menu' }, menuSel: 0,
  mode: BS.MODES[0], modeName: 'Championship', arena: 0,
  rival: BS.RIVALS[7], stones: [], activeStone: null,
  end: 1, endsTotal: 8, hammer: 'you', turn: 'you',
  score: { you: 0, rival: 0 }, left: { you: 8, rival: 8 },
  thrownThisEnd: 0, aim: { angle: 0, power: 372, spin: 0.6, power01: 0.42, weightName: 'draw' },
  aimPath: [], aimKey: '', sweep: 0, sweepKey: false, scrub: 0,
  particles: [], banner: '', bannerUntil: 0, message: 'Pick a mode to start.',
  card: null, mods: {}, featsDone: 0, upgradesOwned: 0,
  tourneyRound: 0, puzzle: 0, aiTimer: 0, lastTrail: [], hitThisShot: false,
  guardSnapshot: null, coachStep: 0, dragging: null, mouse: { x: 742, y: 356 },
};
try {
  const saved = JSON.parse(localStorage.getItem('button-storm') || '{}');
  G.featsDone = saved.feats || 0; G.upgradesOwned = saved.upgrades || 0;
} catch (e) { /* private mode: play without saving */ }

function saveProgress() {
  try { localStorage.setItem('button-storm', JSON.stringify(
    { feats: G.featsDone, upgrades: G.upgradesOwned })); } catch (e) {}
}
function banner(s, secs) { G.banner = s; G.bannerUntil = G.time + (secs || 2.4); }
function weightName(p) {
  return p < 285 ? 'guard' : p < 415 ? 'draw' : p < 480 ? 'raise' :
    p < 560 ? 'take-out' : 'peel / hack';
}
function syncAim() {
  G.aim.power01 = (G.aim.power - 180) / 460;
  G.aim.weightName = weightName(G.aim.power);
}

function startMatch(mode, rival, arena, ends) {
  G.mode = mode; G.modeName = mode.name; G.rival = rival; G.arena = arena;
  G.endsTotal = ends; G.end = 1; G.score = { you: 0, rival: 0 };
  G.hammer = rng() < 0.5 ? 'you' : 'rival';
  G.card = null; G.mods = {}; G.overlay = null;
  startEnd();
  banner(mode.name.toUpperCase() + ' — END 1', 2.2);
}
function startEnd() {
  G.stones = []; G.activeStone = null; G.thrownThisEnd = 0;
  G.left = { you: BS.STONES_PER_TEAM, rival: BS.STONES_PER_TEAM };
  G.turn = G.hammer === 'you' ? 'rival' : 'you';   // non-hammer throws first
  resetAim();
  nextTurn();
}
function resetAim() {
  G.aim = { angle: Math.atan2(BS.HOUSE.y - BS.HACK.y, BS.HOUSE.x - BS.HACK.x),
    power: 372, spin: 0.6, power01: 0.42, weightName: 'draw' };
  G.aimKey = '';
}
function nextTurn() {
  if (G.left.you + G.left.rival === 0) return finishEnd();
  G.phase = G.turn === 'you' ? 'aim' : 'ai';
  G.aiTimer = 0.85;
  const who = G.turn === 'you' ? 'Your stone' : G.rival.name + ' to throw';
  const last = G.left[G.turn] === 1 && G.left[G.turn === 'you' ? 'rival' : 'you'] === 0;
  G.message = who + (last ? ' — LAST STONE, hammer decides the end!' :
    '. ' + (G.phase === 'aim' ? 'Aim, set weight and turn, then throw.' : 'Watch the call…'));
  if (G.mode.id === 'practice' && G.phase === 'aim') coach();
}
function coach() {
  const tips = ['Coach: draw weight stops in the house. Sweep to carry it further.',
    'Coach: Q/E turn curls the stone around guards.',
    'Coach: take-out weight removes a counting stone — hit it square.',
    'Coach: a centre guard protects your shot stone. Hammer throws last.'];
  G.message = tips[G.coachStep++ % tips.length];
}

function throwStone(team, angle, power, spin) {
  const s = BS.makeStone(team, BS.HACK.x, BS.HACK.y);
  const steady = team === 'you' && G.mods.steady ? 0.5 : 1;
  s.vx = Math.cos(angle + (rng() - 0.5) * 0.004 * steady) * power;
  s.vy = Math.sin(angle + (rng() - 0.5) * 0.004 * steady) * power;
  s.spin = spin; s.moving = true;
  G.stones.push(s); G.activeStone = s;
  G.left[team]--; G.thrownThisEnd++;
  G.hitThisShot = false;
  G.guardSnapshot = G.stones.filter(o => o !== s && !o.out &&
    o.x > BS.SHEET.hogX && o.x < BS.HOUSE.x - BS.HOUSE.rings[0] &&
    Math.abs(o.y - BS.HOUSE.y) < 118)
    .map(o => ({ stone: o, x: o.x, y: o.y }));
  G.phase = 'sliding'; G.sweep = 0;
  BS.Audio.init(); BS.Audio.release();
  G.message = team === 'you' ? 'Stone away! Hold S / scrub mouse to SWEEP.' :
    G.rival.name + ' delivers…';
}

function onStonesRest() {
  const s = G.activeStone;
  if (s) {
    G.lastTrail = s.trail.slice();
    // Hog-line rule: must fully cross unless it struck a stone in play.
    if (!s.out && !G.hitThisShot && s.x - BS.STONE_R < BS.SHEET.hogX) {
      s.out = true; banner('HOG LINE VIOLATION — stone removed', 2.4);
    }
    // Five-rock free-guard rule.
    if (G.thrownThisEnd <= 5 && G.guardSnapshot) {
      for (const g of G.guardSnapshot) {
        const removed = g.stone.out || g.stone.x > BS.HOUSE.x - BS.HOUSE.rings[0] ||
          Math.abs(g.stone.y - BS.HOUSE.y) > 130;
        if (removed && g.stone.team !== s.team) {
          g.stone.x = g.x; g.stone.y = g.y; g.stone.out = false;
          g.stone.vx = g.stone.vy = 0; s.out = true;
          banner('FREE-GUARD RULE — guard restored, shooter removed', 2.8);
        }
      }
    }
  }
  G.activeStone = null; G.sweep = 0;
  BS.Audio.setSlide(0, false);
  if (G.mode.id === 'puzzle') return finishPuzzle();
  G.turn = G.turn === 'you' ? 'rival' : 'you';
  nextTurn();
}

function finishEnd() {
  const sc = BS.scoreEnd(G.stones);
  if (sc.team) {
    G.score[sc.team] += sc.points;
    BS.Audio.scoreChime(sc.points);
    if (sc.team === 'you' && sc.points >= 2) unlockFeat('Score ' + sc.points);
    banner((sc.team === 'you' ? 'YOU SCORE ' : G.rival.name.toUpperCase() + ' SCORES ') +
      sc.points, 3);
    G.hammer = sc.team === 'you' ? 'rival' : 'you';  // loser gets hammer
  } else {
    banner('BLANK END — hammer stays', 3);            // blank: hammer retained
  }
  G.phase = 'endDone';
  setTimeout(() => {
    if (G.end >= G.endsTotal) {
      if (G.score.you === G.score.rival && G.mode.id !== 'practice') {
        G.endsTotal++; G.end++; banner('TIED — EXTRA END!', 3); startEnd(); return;
      }
      return finishMatch();
    }
    G.end++;
    offerCards(sc);
  }, 1600);
}
function offerCards(sc) {
  const choices = [];
  while (choices.length < 3) {
    const card = BS.CARDS[Math.floor(rng() * BS.CARDS.length)];
    if (!choices.includes(card)) choices.push(card);
  }
  G.overlay = { kind: 'cards', end: G.end - 1, choices,
    line: 'Score YOU ' + G.score.you + ' — ' + G.score.rival + ' ' + G.rival.name +
      ' · hammer: ' + (G.hammer === 'you' ? 'YOU' : G.rival.name) +
      (sc.team ? '' : ' · blank end') };
  G.menuSel = 0; G.phase = 'cards';
}
function pickCard(card) {
  G.card = card; G.mods = {};
  if (card.kind === 'sweep') G.mods.sweep = 1 + card.value;
  if (card.kind === 'friction') G.mods.friction = 1 + card.value;
  if (card.kind === 'curl') G.mods.curl = 1 + card.value;
  if (card.kind === 'steady') G.mods.steady = 1;
  if (card.kind === 'takeout') G.mods.takeout = 1 + card.value;
  if (card.kind === 'power') G.aim.power = Math.min(640, G.aim.power * 1.1);
  G.overlay = null;
  banner(card.name.toUpperCase() + ' ACTIVE', 2.2);
  startEnd();
}
function unlockFeat(why) {
  if (G.featsDone < 60) { G.featsDone++; saveProgress(); }
  G.message = 'Feat unlocked (' + G.featsDone + '/60): ' + why;
}
function finishMatch() {
  const won = G.score.you > G.score.rival;
  if (G.mode.id === 'tournament' && won && G.tourneyRound < 7) {
    G.tourneyRound++; G.upgradesOwned = Math.min(24, G.upgradesOwned + 1);
    saveProgress(); unlockFeat('Tournament round won');
    G.overlay = { kind: 'bracket' }; G.phase = 'bracket';
    G.message = 'Round won! Upgrade earned: ' +
      BS.UPGRADES[G.upgradesOwned - 1].name;
    return;
  }
  G.overlay = { kind: 'over',
    title: won ? '🏆 YOU WIN THE ' + G.modeName.toUpperCase() : G.rival.name.toUpperCase() + ' WINS',
    line: won ? 'Button Storm champion. The hammer, the sweep and the plan all held.'
              : 'Out-curled this time. Pick a different card, protect the four-foot, come back.' };
  G.phase = 'over';
  if (won) unlockFeat('Match won');
}
function finishPuzzle() {
  const p = BS.PUZZLES[G.puzzle];
  const sc = BS.scoreEnd(G.stones);
  const solved = sc.team === 'you' && sc.points >= p.need;
  if (solved) {
    unlockFeat('Puzzle ' + (G.puzzle + 1) + ' solved');
    banner('PUZZLE SOLVED — +' + sc.points + '!', 3);
    G.puzzle = (G.puzzle + 1) % 24;
    setTimeout(() => startPuzzle(G.puzzle), 1800);
  } else {
    banner('NOT ENOUGH — need ' + p.need + '. Try again (R resets)', 3);
    G.phase = 'puzzleRetry';
  }
}
function startPuzzle(i) {
  G.mode = BS.MODES[3]; G.modeName = 'Puzzle ' + (i + 1) + ' / 24';
  G.rival = BS.RIVALS[16 + (i % 16)]; G.arena = i % 16;
  G.end = 1; G.endsTotal = 1; G.hammer = 'you'; G.turn = 'you';
  G.score = { you: 0, rival: 0 }; G.left = { you: 1, rival: 0 };
  G.overlay = null; G.thrownThisEnd = 15;
  rngState = BS.PUZZLES[i].seed;
  G.stones = [];
  const H = BS.HOUSE;
  const preset = [['rival', H.x - 8, H.y + 10], ['rival', H.x + 52, H.y - 34],
    ['you', H.x + 30, H.y + 58], ['rival', H.x - 168, H.y - 20],
    ['you', H.x - 210, H.y + 44], ['rival', H.x + 84, H.y + 30]];
  for (const [team, x, y] of preset)
    G.stones.push(BS.makeStone(team, x + (rng() - 0.5) * 30, y + (rng() - 0.5) * 30));
  resetAim(); G.phase = 'aim';
  G.message = BS.PUZZLES[i].text + ' Hammer is yours.';
}

function startMode(i) {
  const mode = BS.MODES[i];
  BS.Audio.init();
  if (mode.id === 'puzzle') return startPuzzle(G.puzzle);
  if (mode.id === 'tournament') {
    G.tourneyRound = 0;
    G.overlay = { kind: 'bracket' }; G.phase = 'bracket';
    G.mode = mode; G.modeName = mode.name;
    G.rival = BS.RIVALS[3]; G.arena = 0;
    return;
  }
  const rivalIdx = mode.id === 'practice' ? 2 : 7 + Math.floor(rng() * 18);
  startMatch(mode, BS.RIVALS[rivalIdx], Math.floor(rng() * 16), mode.ends);
}
function startTournamentRound() {
  const r = G.tourneyRound;
  startMatch(BS.MODES[1], BS.RIVALS[Math.min(31, r * 4 + (r % 3))], r * 2, 6);
}

// ---- simulation loop -------------------------------------------------
let lastT = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - lastT) / 1000); lastT = now;
  G.time += dt;
  if (G.banner && G.time > G.bannerUntil) G.banner = '';
  if (G.phase === 'ai') {
    G.aiTimer -= dt;
    if (G.aiTimer <= 0) {
      const plan = BS.aiPlanShot(G.stones, 'rival', G.rival, BS.ARENAS[G.arena], {
        stonesLeft: G.left.rival, end: G.end, endsTotal: G.endsTotal,
        scoreDiff: G.score.rival - G.score.you, hasHammer: G.hammer === 'rival',
      }, rng);
      G.message = plan.call;
      throwStone('rival', plan.angle, plan.power, plan.spin);
    }
  }
  if (G.phase === 'sliding') {
    const s = G.activeStone;
    const wantSweep = s && s.team === 'you'
      ? (G.sweepKey || G.scrub > 0.25 || G.demoSweep)
      : s && (G.demoSweep ||
        s.x + Math.pow(BS.stoneSpeed(s), 2) / 224 < BS.HOUSE.x - 24);
      // AI sweeps only when the stone is predicted to fall short
    G.sweep += ((wantSweep ? 1 : 0) - G.sweep) * Math.min(1, dt * 7);
    G.scrub = Math.max(0, G.scrub - dt * 2.2);
    const steps = 3;
    for (let i = 0; i < steps; i++) {
      const events = BS.stepStonePhysics(G.stones, dt / steps,
        BS.ARENAS[G.arena], G.sweep, G.mods);
      for (const e of events) {
        if (e.type === 'hit') {
          G.hitThisShot = true; BS.Audio.clack(e.power);
          spawnParticles(e.b.x, e.b.y, 10, '#ffffff');
          if (e.power > 300) banner('TAKE-OUT!', 1.4);
        }
      }
    }
    if (s && s.moving) {
      BS.Audio.setSlide(BS.stoneSpeed(s), G.sweep > 0.3);
      if (G.sweep > 0.3) spawnParticles(s.x + 30, s.y, 2, '#dff3fb');
    }
    if (BS.allStonesRest(G.stones)) onStonesRest();
  }
  if (G.phase === 'aim') updateAimGuide();
  updateParticles(dt);
  BS.drawGame(ctx, G);
  requestAnimationFrame(frame);
}
function updateAimGuide() {
  syncAim();
  const key = [G.aim.angle.toFixed(3), Math.round(G.aim.power),
    G.aim.spin.toFixed(2), G.stones.length].join('|');
  if (key === G.aimKey) return;
  G.aimKey = key;
  const sim = BS.simulateShot(G.stones, G.aim.angle, G.aim.power,
    G.aim.spin, BS.ARENAS[G.arena], G.mods);
  G.aimPath = G.mods.guide || G.mode.id === 'practice' ? sim.path
    : sim.path.slice(0, Math.floor(sim.path.length * 0.72));
}
function spawnParticles(x, y, n, color) {
  for (let i = 0; i < n; i++)
    G.particles.push({ x, y, vx: (rng() - 0.5) * 130, vy: (rng() - 0.5) * 130,
      r: 1.5 + rng() * 3, life: 0.6 + rng() * 0.5, color });
  if (G.particles.length > 420) G.particles.splice(0, G.particles.length - 420);
}
function updateParticles(dt) {
  for (const p of G.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.4;
  }
  G.particles = G.particles.filter(p => p.life > 0);
}
function replayLastShot() {
  if (!G.lastTrail.length) return;
  G.lastTrail.forEach((p, i) => setTimeout(() =>
    spawnParticles(p[0], p[1], 3, '#ffb703'), i * 28));
  banner('REPLAY — last delivery line', 1.8);
}

// ---- input -----------------------------------------------------------
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * 1280 / r.width,
           y: (e.clientY - r.top) * 720 / r.height };
}
canvas.addEventListener('mousemove', e => {
  const p = canvasPos(e);
  const dx = p.x - G.mouse.x, dy = p.y - G.mouse.y;
  G.mouse = p;
  if (G.phase === 'sliding') G.scrub = Math.min(1, G.scrub + Math.hypot(dx, dy) / 90);
  if (G.phase === 'aim' && !G.dragging) {
    G.aim.angle = Math.atan2(p.y - BS.HACK.y, Math.max(60, p.x - BS.HACK.x));
  }
  if (G.dragging) {
    const pull = Math.hypot(p.x - G.dragging.x, p.y - G.dragging.y);
    G.aim.power = Math.min(640, Math.max(180, 180 + pull * 1.9));
  }
});
canvas.addEventListener('mousedown', e => {
  BS.Audio.init();
  const p = canvasPos(e);
  if (G.overlay && G.overlay.kind === 'menu') {
    const i = Math.floor((p.y - 196) / 82);
    if (i >= 0 && i < 5 && p.x > 290 && p.x < 990) return startMode(i);
  }
  if (G.overlay && G.overlay.kind === 'cards') {
    const i = Math.floor((p.x - 190) / 310);
    if (i >= 0 && i < 3 && p.y > 250 && p.y < 550)
      return pickCard(G.overlay.choices[i]);
  }
  if (G.phase === 'aim') G.dragging = p;
});
canvas.addEventListener('mouseup', () => {
  if (G.dragging && G.phase === 'aim') {
    G.dragging = null;
    throwStone('you', G.aim.angle, G.aim.power, G.aim.spin);
  }
  G.dragging = null;
});
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  BS.Audio.init();
  if (k === 'm') { BS.Audio.muted = !BS.Audio.muted; banner(BS.Audio.muted ? 'MUTED' : 'SOUND ON', 1.2); }
  if (k === 'h') {
    G.overlay = G.overlay && G.overlay.kind === 'help' ? null : { kind: 'help' };
    return;
  }
  if (G.overlay && G.overlay.kind === 'menu') {
    if (k === 'arrowdown') G.menuSel = (G.menuSel + 1) % 5;
    if (k === 'arrowup') G.menuSel = (G.menuSel + 4) % 5;
    if (k === 'enter') startMode(G.menuSel);
    if (k >= '1' && k <= '5') startMode(Number(k) - 1);
    return;
  }
  if (G.overlay && G.overlay.kind === 'cards') {
    if (k >= '1' && k <= '3') pickCard(G.overlay.choices[Number(k) - 1]);
    return;
  }
  if (G.overlay && G.overlay.kind === 'bracket' && k === 'enter')
    return startTournamentRound();
  if (G.overlay && G.overlay.kind === 'over' && k === 'enter') {
    G.overlay = { kind: 'menu' }; G.phase = 'menu'; return;
  }
  if (k === 's') G.sweepKey = true;
  if (G.phase === 'aim') {
    if (k === 'q') G.aim.spin = Math.max(-1.4, G.aim.spin - 0.15);
    if (k === 'e') G.aim.spin = Math.min(1.4, G.aim.spin + 0.15);
    if (k === 'w') G.aim.power = Math.min(640, G.aim.power + 14);
    if (k === 'a') G.aim.angle -= 0.004;
    if (k === 'd') G.aim.angle += 0.004;
    if (k === 'arrowleft') G.aim.angle -= 0.004;
    if (k === 'arrowright') G.aim.angle += 0.004;
    if (k === 'arrowup') G.aim.power = Math.min(640, G.aim.power + 14);
    if (k === 'arrowdown') G.aim.power = Math.max(180, G.aim.power - 14);
    if (k === ' ') { e.preventDefault();
      throwStone('you', G.aim.angle, G.aim.power, G.aim.spin); }
  }
  if (k === 'r') {
    if (G.phase === 'puzzleRetry') startPuzzle(G.puzzle);
    else replayLastShot();
  }
  if (k === 'c') banner('HOUSE CAM — live in the side panel', 1.6);
  if (k >= '1' && k <= '5' && G.phase !== 'sliding') startMode(Number(k) - 1);
});
window.addEventListener('keyup', e => {
  if (e.key.toLowerCase() === 's') G.sweepKey = false;
});

// ---- screenshot scenes: real game states, staged for the cover -------
function placeStone(team, x, y, angle) {
  const s = BS.makeStone(team, x, y);
  s.angle = angle || 0.6; G.stones.push(s); return s;
}
function shotScene(n) {
  G.overlay = null; G.arena = 15; G.rival = BS.RIVALS[29];
  G.mode = BS.MODES[0]; G.modeName = 'Championship';
  G.end = 7; G.endsTotal = 8; G.hammer = 'you';
  G.score = { you: 6, rival: 5 }; G.left = { you: 2, rival: 1 };
  G.card = BS.CARDS[0]; G.featsDone = 23; G.upgradesOwned = 9;
  const H = BS.HOUSE;
  G.stones = [];
  placeStone('rival', H.x - 6, H.y + 8, 0.4);
  placeStone('you', H.x + 34, H.y - 30, 1.2);
  placeStone('rival', H.x + 58, H.y + 42, 2.1);
  placeStone('you', H.x - 52, H.y - 58, 0.9);
  placeStone('you', H.x + 88, H.y - 12, 2.8);
  placeStone('rival', H.x - 92, H.y + 30, 1.7);
  placeStone('you', H.x - 168, H.y - 18, 0.2);   // centre guard
  placeStone('rival', H.x - 226, H.y + 52, 1.1); // corner guard
  placeStone('you', H.x + 12, H.y + 96, 2.4);
  placeStone('rival', H.x - 40, H.y + 104, 0.7);
  placeStone('you', H.x + 104, H.y + 66, 1.9);
  if (n === 1) {           // cover: densest action, sweeping into the house
    const s = placeStone('you', 468, 404, 0.8);
    s.vx = 235; s.vy = -38; s.spin = 0.9; s.moving = true;
    for (let i = 0; i < 26; i++)
      s.trail.push([168 + i * 12, 430 - i * 1.05 + Math.sin(i / 4) * 5]);
    G.activeStone = s; G.phase = 'sliding'; G.sweep = 0.92; G.demoSweep = true;
    G.banner = 'END 7 · HAMMER STONE — SWEEP IT HOME!';
    G.bannerUntil = 1e9;
    G.message = 'Your hammer stone is curling around the guard — SWEEP!';
    for (let i = 0; i < 70; i++)
      spawnParticles(440 + rng() * 90, 372 + rng() * 70, 1, '#ffffff');
  } else if (n === 2) {    // aiming: curl guide, weight and turn meters
    G.phase = 'aim'; G.turn = 'you';
    G.aim = { angle: 0.012, power: 438, spin: 1.2, power01: 0.56, weightName: 'raise' };
    G.aimKey = ''; updateAimGuide();
    G.banner = 'COME AROUND THE GUARD — TURN +1.20';
    G.bannerUntil = 1e9;
    G.message = 'Aim with the mouse, Q/E for turn, drag or SPACE to throw.';
  } else if (n === 3) {    // tournament take-out at full weight
    G.mode = BS.MODES[1]; G.modeName = 'Tournament R7';
    G.arena = 12; G.end = 6; G.endsTotal = 6;
    G.score = { you: 4, rival: 4 }; G.hammer = 'rival';
    const s = placeStone('rival', 560, 322, 2.2);
    s.vx = 430; s.vy = 26; s.spin = -0.7; s.moving = true;
    for (let i = 0; i < 30; i++) s.trail.push([150 + i * 14, 300 + i * 0.75]);
    G.activeStone = s; G.phase = 'sliding'; G.sweep = 0.55; G.demoSweep = true;
    G.banner = 'TOURNAMENT R7 · TAKE-OUT WEIGHT!';
    G.bannerUntil = 1e9;
    G.message = G.rival.name + ' calls the take-out. Protect the button!';
  } else {                 // strategy-card draft between ends
    G.phase = 'cards';
    G.overlay = { kind: 'cards', end: 7,
      choices: [BS.CARDS[0], BS.CARDS[5], BS.CARDS[10]],
      line: 'Score YOU 6 — 5 ' + G.rival.name + ' · hammer: YOU · final end next' };
    G.message = 'Pick 1 of 48 strategy cards for the final end.';
  }
}
const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam) {
  document.getElementById('stage').style.padding = '0';
  document.getElementById('fallback').style.display = 'none';
  canvas.style.width = '1280px'; canvas.style.borderRadius = '0';
  shotScene(Math.min(4, Math.max(1, Number(shotParam) || 1)));
}
requestAnimationFrame(frame);
