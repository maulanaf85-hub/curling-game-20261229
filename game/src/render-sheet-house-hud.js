// Rendering: top-down sheet, house rings, granite stones, brush trail,
// sweepers, ice particles, scoreboard HUD, house-cam inset, overlays.
'use strict';
const TEAM_COLORS = { you: '#d7263d', rival: '#1d5fd6' };
BS.teamColor = t => TEAM_COLORS[t] || '#888';

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r); c.closePath();
}
function text(c, s, x, y, size, color, align, weight) {
  c.fillStyle = color; c.textAlign = align || 'left'; c.textBaseline = 'middle';
  c.font = (weight || 700) + ' ' + size + 'px system-ui, sans-serif';
  c.fillText(s, x, y);
}

BS.drawGame = function drawGame(c, G) {
  const arena = BS.ARENAS[G.arena];
  const grad = c.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, '#0a1c38'); grad.addColorStop(1, '#123a6e');
  c.fillStyle = grad; c.fillRect(0, 0, 1280, 720);
  drawTopBar(c, G, arena);
  drawSheet(c, G, arena);
  drawBrushTrail(c, G);
  drawAimGuide(c, G);
  for (const s of G.stones) if (!s.out) drawStone(c, s, G);
  drawSweepers(c, G);
  drawParticles(c, G);
  drawSidePanel(c, G, arena);
  drawBottomBar(c, G);
  if (G.banner) drawBanner(c, G.banner);
  if (G.overlay) BS.drawOverlay(c, G);
};

function drawTopBar(c, G, arena) {
  text(c, 'BUTTON STORM', 28, 34, 30, '#ffd166', 'left', 900);
  text(c, 'sweep −42% friction · −50% curl', 30, 62, 14, '#bcd7f5', 'left', 600);
  const mid = 'END ' + G.end + ' / ' + G.endsTotal;
  rr(c, 452, 12, 376, 58, 12); c.fillStyle = '#0e2c56'; c.fill();
  c.strokeStyle = '#ffd166'; c.lineWidth = 2; c.stroke();
  text(c, mid, 640, 30, 17, '#9fc3ee', 'center', 800);
  text(c, 'YOU  ' + G.score.you + '  —  ' + G.score.rival + '  ' +
    G.rival.name.split(' ')[0].toUpperCase(), 640, 55, 21, '#ffffff', 'center', 900);
  // Hammer badge: last-stone advantage, always on screen.
  const hx = G.hammer === 'you' ? 862 : 862;
  rr(c, hx, 12, 178, 58, 12);
  c.fillStyle = G.hammer === 'you' ? '#d7263d' : '#1d5fd6'; c.fill();
  drawHammerIcon(c, hx + 26, 41);
  text(c, 'HAMMER', hx + 52, 30, 15, '#ffffff', 'left', 900);
  text(c, G.hammer === 'you' ? 'YOU throw last' : G.rival.name.split(' ')[0] + ' throws last',
    hx + 52, 53, 14, '#eaf2ff', 'left', 700);
  text(c, arena.name, 1252, 30, 17, '#ffd166', 'right', 800);
  text(c, G.modeName, 1252, 54, 14, '#bcd7f5', 'right', 600);
}

function drawHammerIcon(c, x, y) {
  c.save(); c.translate(x, y); c.rotate(-0.6);
  c.fillStyle = '#ffd166'; c.fillRect(-14, -16, 28, 11);
  c.fillStyle = '#8a5a2b'; c.fillRect(-3, -6, 7, 24);
  c.restore();
}

function drawSheet(c, G, arena) {
  const S = BS.SHEET, H = BS.HOUSE;
  rr(c, S.x0 - 14, S.y0 - 14, S.x1 - S.x0 + 28, S.y1 - S.y0 + 28, 18);
  c.fillStyle = arena.accent; c.fill();
  const ice = c.createLinearGradient(S.x0, S.y0, S.x1, S.y1);
  ice.addColorStop(0, '#ffffff'); ice.addColorStop(0.55, arena.ice);
  ice.addColorStop(1, '#cfe8f7');
  rr(c, S.x0, S.y0, S.x1 - S.x0, S.y1 - S.y0, 12);
  c.fillStyle = ice; c.fill();
  // Pebbled ice speckle (deterministic so screenshots are stable).
  c.fillStyle = 'rgba(90,140,190,0.16)';
  let seed = 42;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 700; i++)
    c.fillRect(S.x0 + rnd() * (S.x1 - S.x0), S.y0 + rnd() * (S.y1 - S.y0), 2, 2);
  // Lines: centre, hog, tee, back.
  c.strokeStyle = 'rgba(40,90,160,0.55)'; c.lineWidth = 2;
  line(c, S.x0, H.y, S.x1, H.y);
  c.strokeStyle = '#d7263d'; c.lineWidth = 5;
  line(c, S.hogX, S.y0 + 6, S.hogX, S.y1 - 6);
  text(c, 'HOG LINE', S.hogX, S.y0 + 22, 13, '#d7263d', 'center', 800);
  c.strokeStyle = 'rgba(40,90,160,0.7)'; c.lineWidth = 3;
  line(c, H.x, S.y0 + 6, H.x, S.y1 - 6);
  line(c, S.backX, S.y0 + 6, S.backX, S.y1 - 6);
  text(c, 'BACK LINE', S.backX - 4, S.y1 - 20, 12, '#2c5f9e', 'right', 800);
  // Free-guard-zone shading.
  c.fillStyle = 'rgba(255,209,102,0.13)';
  c.fillRect(S.hogX, H.y - 118, H.x - 118 - S.hogX, 236);
  text(c, 'FREE GUARD ZONE', (S.hogX + H.x - 118) / 2, H.y + 132, 12,
    '#9a7414', 'center', 800);
  // The house: 12ft, 8ft, 4ft rings and the button.
  const ringCols = ['#1d5fd6', '#ffffff', '#d7263d', '#ffffff'];
  H.rings.forEach((r, i) => {
    c.beginPath(); c.arc(H.x, H.y, r, 0, 6.29);
    c.fillStyle = ringCols[i]; c.fill();
    c.strokeStyle = 'rgba(20,50,100,0.35)'; c.lineWidth = 2; c.stroke();
  });
  c.beginPath(); c.arc(H.x, H.y, 5, 0, 6.29); c.fillStyle = '#0a1c38'; c.fill();
  text(c, 'BUTTON', H.x, H.y - H.rings[0] - 18, 13, '#0a1c38', 'center', 900);
  // Hack.
  c.fillStyle = '#33475f';
  c.fillRect(BS.HACK.x - 8, BS.HACK.y - 34, 10, 26);
  c.fillRect(BS.HACK.x - 8, BS.HACK.y + 8, 10, 26);
  text(c, 'HACK', BS.HACK.x, BS.HACK.y + 58, 12, '#2c5f9e', 'center', 800);
  // Counting stones glow.
  const sc = BS.scoreEnd(G.stones);
  for (const s of sc.counting) {
    c.beginPath(); c.arc(s.x, s.y, BS.STONE_R + 7 + Math.sin(G.time * 5) * 2, 0, 6.29);
    c.strokeStyle = '#ffb703'; c.lineWidth = 4; c.stroke();
  }
  if (sc.points) text(c, 'SHOT: ' + (sc.team === 'you' ? 'YOU +' : 'RIVAL +') + sc.points,
    H.x, S.y1 - 22, 16, '#0a1c38', 'center', 900);
}
function line(c, x0, y0, x1, y1) {
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
}

function drawBrushTrail(c, G) {
  // Polished lane left by sweeping: a bright ribbon behind the stone.
  for (const s of G.stones) {
    if (s.out || s.trail.length < 2) continue;
    c.beginPath();
    s.trail.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
    c.strokeStyle = s.moving ? 'rgba(255,183,3,0.85)' : 'rgba(120,170,220,0.35)';
    c.lineWidth = s.moving ? 13 : 7; c.lineCap = 'round'; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 3; c.stroke();
  }
}

function drawStone(c, s, G) {
  const r = BS.STONE_R;
  c.beginPath(); c.ellipse(s.x + 3, s.y + 5, r, r * 0.92, 0, 0, 6.29);
  c.fillStyle = 'rgba(20,50,90,0.28)'; c.fill();
  const g = c.createRadialGradient(s.x - 5, s.y - 6, 3, s.x, s.y, r);
  g.addColorStop(0, '#fdfdfd'); g.addColorStop(0.7, '#c9d4de'); g.addColorStop(1, '#8fa3b5');
  c.beginPath(); c.arc(s.x, s.y, r, 0, 6.29); c.fillStyle = g; c.fill();
  c.strokeStyle = '#5d7185'; c.lineWidth = 2; c.stroke();
  // Coloured handle, rotated by the stone's spin angle.
  c.save(); c.translate(s.x, s.y); c.rotate(s.angle);
  c.fillStyle = BS.teamColor(s.team);
  rr(c, -11, -4.5, 22, 9, 4); c.fill();
  c.beginPath(); c.arc(0, 0, 4.2, 0, 6.29); c.fillStyle = '#fff'; c.fill();
  c.restore();
  if (G.activeStone === s) {
    c.beginPath(); c.arc(s.x, s.y, r + 9, 0, 6.29);
    c.strokeStyle = '#ffb703'; c.lineWidth = 3;
    c.setLineDash([6, 5]); c.stroke(); c.setLineDash([]);
  }
}

function drawSweepers(c, G) {
  const s = G.activeStone;
  if (!s || !s.moving || G.sweep <= 0.02) return;
  const sp = Math.max(1, BS.stoneSpeed(s));
  const ux = s.vx / sp, uy = s.vy / sp, px = -uy, py = ux;
  for (const side of [-1, 1]) {
    const bx = s.x + ux * 34 + px * side * 20;
    const by = s.y + uy * 34 + py * side * 20;
    const scrub = Math.sin(G.time * 26 + side) * 9 * G.sweep;
    // Brush head scrubbing the ice ahead of the stone.
    c.save(); c.translate(bx + px * scrub, by + py * scrub);
    c.rotate(Math.atan2(uy, ux));
    c.fillStyle = '#ffb703'; rr(c, -5, -17, 10, 34, 3); c.fill();
    c.fillStyle = '#0a1c38'; c.fillRect(-2, -17, 4, 34);
    c.restore();
    // Sweeper figure.
    const fx = bx + px * side * 26, fy = by + py * side * 26;
    c.beginPath(); c.arc(fx, fy, 11, 0, 6.29);
    c.fillStyle = BS.teamColor(s.team); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke();
    c.beginPath(); c.arc(fx, fy - 2, 5.5, 0, 6.29);
    c.fillStyle = '#f2c9a0'; c.fill();
    c.strokeStyle = '#5d7185'; c.lineWidth = 3;
    line(c, fx, fy, bx + px * scrub, by + py * scrub);
  }
  text(c, 'SWEEPING! friction −' + Math.round(G.sweep * 42) + '% · curl −' +
    Math.round(G.sweep * 50) + '%', s.x, s.y - 52, 17, '#0a1c38', 'center', 900);
}

function drawAimGuide(c, G) {
  if (G.phase !== 'aim' || !G.aimPath || G.aimPath.length < 2) return;
  c.fillStyle = '#ffb703';
  G.aimPath.forEach((p, i) => {
    if (i % 2) return;
    c.beginPath(); c.arc(p[0], p[1], 4.5, 0, 6.29); c.fill();
  });
  const last = G.aimPath[G.aimPath.length - 1];
  c.beginPath(); c.arc(last[0], last[1], BS.STONE_R, 0, 6.29);
  c.strokeStyle = '#ffb703'; c.lineWidth = 3; c.setLineDash([7, 5]);
  c.stroke(); c.setLineDash([]);
  text(c, 'predicted rest', last[0], last[1] - 30, 13, '#0a1c38', 'center', 800);
}

function drawParticles(c, G) {
  for (const p of G.particles) {
    c.globalAlpha = Math.max(0, p.life);
    c.fillStyle = p.color;
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.29); c.fill();
  }
  c.globalAlpha = 1;
}

function drawSidePanel(c, G, arena) {
  const x = 946, w = 306;
  rr(c, x, 92, w, 528, 16); c.fillStyle = 'rgba(10,28,56,0.92)'; c.fill();
  c.strokeStyle = arena.accent; c.lineWidth = 2; c.stroke();
  // Rival card.
  text(c, 'RIVAL SKIP #' + (G.rival.id + 1) + ' / 32', x + 18, 116, 13, '#9fc3ee');
  text(c, G.rival.name, x + 18, 142, 23, '#fff', 'left', 900);
  text(c, G.rival.title + ' · ' + G.rival.style, x + 18, 166, 14, '#bcd7f5', 'left', 600);
  meter(c, x + 18, 186, w - 36, G.rival.skill, '#1d5fd6', 'skill ' +
    Math.round(G.rival.skill * 100) + '%');
  // Stones remaining pips.
  text(c, 'STONES LEFT', x + 18, 224, 13, '#9fc3ee');
  for (let i = 0; i < 8; i++) {
    pip(c, x + 24 + i * 29, 248, i < G.left.you, TEAM_COLORS.you);
    pip(c, x + 24 + i * 29, 278, i < G.left.rival, TEAM_COLORS.rival);
  }
  text(c, 'YOU', x + w - 18, 248, 13, '#fff', 'right', 800);
  text(c, 'RIV', x + w - 18, 278, 13, '#fff', 'right', 800);
  // Delivery meters.
  text(c, 'DELIVERY', x + 18, 312, 13, '#9fc3ee');
  meter(c, x + 18, 332, w - 36, G.aim.power01, '#ffb703',
    'weight ' + G.aim.weightName);
  meter(c, x + 18, 362, w - 36, (G.aim.spin + 1) / 2, '#7fd4e8',
    'turn ' + (G.aim.spin < -0.15 ? '◀ in-turn' : G.aim.spin > 0.15 ? 'out-turn ▶' : 'straight'));
  meter(c, x + 18, 392, w - 36, G.sweep, '#2ee6a8',
    'sweep ' + Math.round(G.sweep * 100) + '%');
  // Active card + feats.
  rr(c, x + 18, 414, w - 36, 62, 10); c.fillStyle = '#14335f'; c.fill();
  text(c, 'STRATEGY CARD', x + 30, 432, 12, '#ffd166');
  text(c, G.card ? G.card.name : '— pick one between ends —', x + 30, 456, 16, '#fff', 'left', 800);
  text(c, 'Feats ' + G.featsDone + ' / 60 · Upgrades ' + G.upgradesOwned + ' / 24',
    x + 18, 496, 14, '#bcd7f5', 'left', 700);
  drawHouseCam(c, G, x + w / 2, 566);
}
function pip(c, x, y, on, color) {
  c.beginPath(); c.arc(x, y, 11, 0, 6.29);
  c.fillStyle = on ? color : 'rgba(255,255,255,0.14)'; c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke();
}
function meter(c, x, y, w, v, color, label) {
  rr(c, x, y - 8, w, 16, 8); c.fillStyle = 'rgba(255,255,255,0.14)'; c.fill();
  rr(c, x, y - 8, Math.max(10, w * Math.min(1, Math.max(0, v))), 16, 8);
  c.fillStyle = color; c.fill();
  c.font = '900 12.5px system-ui, sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 3;
  c.strokeText(label, x + w / 2, y);
  text(c, label, x + w / 2, y, 12.5, '#0a1c38', 'center', 900);
}
function drawHouseCam(c, G, cx, cy) {
  text(c, 'HOUSE CAM', cx, cy - 46, 12, '#9fc3ee', 'center', 800);
  const scale = 40 / BS.HOUSE.rings[0];
  const cols = ['#1d5fd6', '#ffffff', '#d7263d', '#ffffff'];
  BS.HOUSE.rings.forEach((r, i) => {
    c.beginPath(); c.arc(cx, cy, r * scale, 0, 6.29);
    c.fillStyle = cols[i]; c.fill();
  });
  for (const s of G.stones) {
    if (s.out) continue;
    const dx = (s.x - BS.HOUSE.x) * scale, dy = (s.y - BS.HOUSE.y) * scale;
    if (Math.hypot(dx, dy) > 46) continue;
    c.beginPath(); c.arc(cx + dx, cy + dy, 5.5, 0, 6.29);
    c.fillStyle = BS.teamColor(s.team); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.stroke();
  }
}

function drawBottomBar(c, G) {
  rr(c, 28, 640, 1224, 58, 14); c.fillStyle = 'rgba(10,28,56,0.92)'; c.fill();
  text(c, G.message, 48, 660, 18, '#ffffff', 'left', 800);
  text(c, 'Mouse aim · drag / SPACE throw · Q/E turn · hold S or scrub mouse = SWEEP · ' +
    'C house-cam · R replay · H help · M mute · 1-5 modes',
    48, 686, 13.5, '#9fc3ee', 'left', 600);
}
function drawBanner(c, b) {
  rr(c, 340, 108, 600, 54, 14); c.fillStyle = 'rgba(255,183,3,0.95)'; c.fill();
  text(c, b, 640, 136, 24, '#0a1c38', 'center', 900);
}

BS.drawOverlay = function drawOverlay(c, G) {
  c.fillStyle = 'rgba(6,18,38,0.78)'; c.fillRect(0, 0, 1280, 720);
  const o = G.overlay;
  if (o.kind === 'menu') {
    text(c, 'BUTTON STORM', 640, 96, 54, '#ffd166', 'center', 900);
    text(c, '32 rival skips · 16 arenas · 48 strategy cards · 24 upgrades · 60 feats · 5 modes · 10 ends',
      640, 140, 19, '#eaf2ff', 'center', 700);
    BS.MODES.forEach((m, i) => {
      const y = 196 + i * 82;
      rr(c, 290, y, 700, 68, 14);
      c.fillStyle = i === G.menuSel ? '#ffd166' : '#14335f'; c.fill();
      text(c, (i + 1) + '. ' + m.name, 322, y + 24, 24,
        i === G.menuSel ? '#0a1c38' : '#fff', 'left', 900);
      text(c, m.text, 322, y + 50, 15,
        i === G.menuSel ? '#33475f' : '#bcd7f5', 'left', 600);
    });
    text(c, '↑↓ + ENTER, or click a mode', 640, 632, 16, '#9fc3ee', 'center', 700);
  } else if (o.kind === 'cards') {
    text(c, 'END ' + o.end + ' DONE — PICK A STRATEGY CARD', 640, 150, 34, '#ffd166', 'center', 900);
    text(c, o.line, 640, 196, 20, '#eaf2ff', 'center', 700);
    o.choices.forEach((card, i) => {
      const x = 190 + i * 310;
      rr(c, x, 250, 280, 300, 18);
      c.fillStyle = i === G.menuSel ? '#ffd166' : '#14335f'; c.fill();
      text(c, 'CARD ' + (card.id + 1) + ' / 48', x + 140, 292, 14,
        i === G.menuSel ? '#33475f' : '#9fc3ee', 'center', 800);
      wrapText(c, card.name, x + 140, 350, 230, 30,
        i === G.menuSel ? '#0a1c38' : '#fff');
      wrapText(c, card.text, x + 140, 440, 228, 19,
        i === G.menuSel ? '#33475f' : '#bcd7f5');
      text(c, 'press ' + (i + 1), x + 140, 516, 15,
        i === G.menuSel ? '#33475f' : '#9fc3ee', 'center', 800);
    });
  } else if (o.kind === 'bracket') {
    text(c, 'TOURNAMENT — 8 ROUNDS · 32 RIVAL SKIPS', 640, 92, 34, '#ffd166', 'center', 900);
    for (let r = 0; r < 8; r++) {
      const rival = BS.RIVALS[Math.min(31, r * 4 + (r % 3))];
      const y = 150 + r * 58;
      rr(c, 330, y, 620, 46, 10);
      c.fillStyle = r === G.tourneyRound ? '#ffd166' : '#14335f'; c.fill();
      text(c, 'Round ' + (r + 1) + '  vs  ' + rival.name + '  ·  ' + rival.title +
        '  ·  ' + BS.ARENAS[r * 2].name, 640, y + 23, 18,
        r === G.tourneyRound ? '#0a1c38' : '#eaf2ff', 'center', 800);
    }
    text(c, 'ENTER to play this round', 640, 640, 17, '#9fc3ee', 'center', 700);
  } else if (o.kind === 'help') {
    text(c, 'HOW TO PLAY — REAL CURLING, REAL PHYSICS', 640, 96, 32, '#ffd166', 'center', 900);
    const rows = [
      'AIM   Mouse sets the line. The dotted path shows the curl.',
      'WEIGHT  Drag back or W/S: guard · draw · raise · take-out · peel.',
      'TURN  Q/E adds rotation — the stone curls toward its turn.',
      'SWEEP  Hold S or scrub the mouse: friction −42%, curl −50%.',
      'SCORE  Closest stone scores; count every stone inside the rival best.',
      'HAMMER  Loser of an end throws last next end. Blank = keep hammer.',
      'RULES  Hog line, back line, sidelines and the 5-rock free-guard rule apply.',
      'CARDS  Pick 1 of 48 strategy cards between ends. Chase 60 feats.',
    ];
    rows.forEach((r, i) => text(c, r, 250, 168 + i * 52, 20, '#eaf2ff', 'left', 700));
    text(c, 'H or ENTER to close', 640, 620, 16, '#9fc3ee', 'center', 700);
  } else if (o.kind === 'over') {
    text(c, o.title, 640, 240, 52, '#ffd166', 'center', 900);
    wrapText(c, o.line, 640, 330, 760, 24, '#eaf2ff');
    text(c, 'Final: YOU ' + G.score.you + ' — ' + G.score.rival + ' ' + G.rival.name,
      640, 430, 26, '#fff', 'center', 900);
    text(c, 'ENTER for the mode menu', 640, 500, 17, '#9fc3ee', 'center', 700);
  }
};
function wrapText(c, s, x, y, maxW, size, color) {
  const words = s.split(' '); let lineS = '', yy = y;
  c.font = '800 ' + size + 'px system-ui, sans-serif';
  for (const w of words) {
    if (c.measureText(lineS + ' ' + w).width > maxW && lineS) {
      text(c, lineS, x, yy, size, color, 'center', 800); yy += size + 8; lineS = w;
    } else lineS = lineS ? lineS + ' ' + w : w;
  }
  if (lineS) text(c, lineS, x, yy, size, color, 'center', 800);
}
