// BUTTON STORM data: 16 arenas, 32 rival skips, 48 strategy cards,
// 24 upgrades, 60 feats, 24 last-stone puzzles, 5 modes, 10-end matches.
'use strict';
const BS = window.BS = window.BS || {};

BS.SWEEP_FRICTION_CUT = 0.42;   // sweeping cuts ice friction by 42%
BS.SWEEP_CURL_CUT = 0.50;       // sweeping cuts curl by 50%
BS.STONES_PER_TEAM = 8;         // 16 stones in play every end
BS.MAX_ENDS = 10;

BS.ARENAS = [
  ['Aurora Dome',      '#dff3fb', '#7fd4e8', 1.00, 1.00, 'Pebble-perfect championship ice'],
  ['Midnight Fjord',   '#d7e9f7', '#4a7fb5', 0.94, 1.12, 'Slick black-ice feel, big curl'],
  ['Harbour Rink',     '#e6f2ee', '#3f9d8a', 1.06, 0.92, 'Sea air, grippy and honest'],
  ['Volcano Glass',    '#f3e9dc', '#c96f3b', 0.90, 1.18, 'Fast glass, stones run forever'],
  ['Pinewood Lodge',   '#eef3e2', '#7a9a4d', 1.10, 0.88, 'Slow club ice, draw weight rules'],
  ['Neon Bonspiel',    '#e3e6fb', '#7b6fe0', 0.97, 1.05, 'Arena lights, lively pebble'],
  ['Glacier Vault',    '#e8f7ff', '#5bb8d6', 0.92, 1.15, 'Ancient blue ice, late curl'],
  ['Desert Mirage',    '#f7ecd4', '#d9a441', 1.04, 0.95, 'Warm sheet, watch the hog line'],
  ['Sakura Sheet',     '#fbe9f0', '#e08bb0', 1.02, 0.98, 'Soft spring ice in Kyoto style'],
  ['Ironworks Hall',   '#e2e6ea', '#5d6b78', 1.08, 0.90, 'Industrial hall, true lines'],
  ['Tundra Open Air',  '#eaf6f2', '#4db6a0', 1.12, 0.85, 'Wind-polished, heavy going'],
  ['Crystal Cavern',   '#e6f0fb', '#6f9fd8', 0.95, 1.08, 'Cave-cold, stones sing'],
  ['Ember Arena',      '#f6e7dd', '#b5502f', 0.93, 1.10, 'Hot crowd, fast sheet'],
  ['Moonbase Sheet',   '#e8eaf2', '#8b93b8', 0.88, 1.22, 'Low-gravity pebble, huge curl'],
  ['Bamboo Garden',    '#edf5e6', '#5f9e57', 1.03, 0.97, 'Quiet garden rink'],
  ['Storm Button',    '#dfeaf6', '#2f6fb2', 0.96, 1.14, 'The final: championship storm ice'],
].map((a, i) => ({ id: i, name: a[0], ice: a[1], accent: a[2],
  friction: a[3], curl: a[4], note: a[5] }));

const RIVAL_FIRST = ['Marta','Jonas','Ingrid','Felix','Aiko','Bruno','Sana','Otto',
  'Lena','Ravi','Nora','Elif','Hugo','Mira','Tomas','Yuki','Petra','Amos','Ines',
  'Kalle','Ruth','Dario','Freya','Ilya','Grete','Noel','Sari','Viktor','Alma',
  'Renzo','Tilda','Oskar'];
const RIVAL_LAST = ['Vane','Korr','Halden','Moss','Tanaka','Rhee','Ivers','Brandt',
  'Okafor','Lind','Marsh','Yilmaz','Ferro','Kade','Novak','Sora','Beck','Lund',
  'Aris','Voss','Hale','Renn','Frost','Orlov','Wick','Sable','Aalto','Grimm',
  'Noll','Perrin','Stahl','Berg'];
const RIVAL_STYLE = ['draw artist','take-out hunter','guard builder','freeze specialist',
  'aggressive hammer','patient tactician','sweep caller','angle master'];
BS.RIVALS = RIVAL_FIRST.map((f, i) => ({
  id: i, name: f + ' ' + RIVAL_LAST[i],
  skill: 0.42 + (i / 31) * 0.52,                 // 0.42 .. 0.94 accuracy
  aggression: ((i * 37) % 10) / 10,
  style: RIVAL_STYLE[i % RIVAL_STYLE.length],
  title: ['Club Regular','League Skip','Regional Champion','National Finalist',
          'World Tour Pro','Grand Slam Winner','Ice Legend','Storm Champion'][Math.min(7, i >> 2)],
}));

const CARD_DEFS = [
  ['Polished Lane','Sweeping is 15% stronger this end','sweep',0.15],
  ['Heavy Pebble','Ice friction +8%: draws stop shorter','friction',0.08],
  ['Glass Sheet','Ice friction -8%: everything runs','friction',-0.08],
  ['Curl Surge','Curl +20% this end','curl',0.20],
  ['Straight Talk','Curl -20% this end','curl',-0.20],
  ['Laser Guide','Aim guide shows the full curl line','guide',1],
  ['Steady Hand','Your release error is halved','steady',0.5],
  ['Power Reserve','+10% max delivery weight','power',0.10],
  ['Feather Touch','Fine power control doubled','fine',1],
  ['Guard Wall','Your guards are harder to move','guard',1],
  ['Hammer Sense','Last stone: +12% accuracy','hammer',0.12],
  ['Crowd Roar','Score 2+ and gain a bonus card','crowd',1],
  ['Ice Reader','See the rival intended shot','reader',1],
  ['Second Wind','Sweep stamina never drains','stamina',1],
  ['Button Magnet','Stones near the button settle in','magnet',1],
  ['Take-Out Boots','Take-outs transfer +15% energy','takeout',0.15],
];
BS.CARDS = [];
for (let tier = 0; tier < 3; tier++)
  for (const c of CARD_DEFS)
    BS.CARDS.push({ id: BS.CARDS.length, name: c[0] + (tier ? ' +' + tier : ''),
      text: c[1], kind: c[2], value: c[3] * (1 + tier * 0.6), tier });

BS.UPGRADES = [
  'Carbon broom','Competition sliders','Grip tape','Stone polish kit','Ice thermometer',
  'Laser broom head','Heated gloves','Pro delivery shoes','Balance trainer','Video analysis',
  'Curl chart binder','Sweep metronome','Stone handle tune','Pebble reader','Weight scale',
  'Focus headband','Team radio','Spare stones set','Arena pass','Coach notebook',
  'Recovery boots','Precision stopwatch','Wind gauge','Championship jacket',
].map((name, i) => ({ id: i, name, cost: 2 + (i % 6), boost: 0.01 + (i % 5) * 0.01 }));

const FEAT_VERBS = ['Draw to the button','Score 3 in an end','Blank an end with hammer',
  'Take out two stones','Freeze on shot stone','Guard the four-foot','Steal an end',
  'Score with last stone','Sweep a stone 20 metres','Curl around a guard'];
const FEAT_TAILS = ['in a championship match','against a top-8 rival','in the tournament',
  'without a take-out','on Storm Button ice','in the final end'];
BS.FEATS = [];
for (const v of FEAT_VERBS) for (const t of FEAT_TAILS)
  BS.FEATS.push({ id: BS.FEATS.length, name: v + ' ' + t });

BS.PUZZLES = [];
for (let i = 0; i < 24; i++)
  BS.PUZZLES.push({ id: i, name: 'Last-Stone Puzzle ' + (i + 1),
    need: 1 + (i % 3), seed: 1000 + i * 137,
    text: 'One stone left. Score ' + (1 + (i % 3)) + ' to solve it.' });

BS.MODES = [
  { id: 'championship', name: 'Championship', ends: 8,
    text: '8 ends vs a rival skip. Hammer to the loser of each end.' },
  { id: 'tournament', name: 'Tournament', ends: 6,
    text: '8 rounds, 32 rival skips, one Storm Button trophy.' },
  { id: 'marathon', name: 'Marathon', ends: 10,
    text: 'The full 10-end game, extra end if tied.' },
  { id: 'puzzle', name: 'Last-Stone Puzzles', ends: 1,
    text: '24 preset houses. One stone, one right answer.' },
  { id: 'practice', name: 'Practice & Tutorial', ends: 4,
    text: 'Draw, take-out and guard drills with a coach overlay.' },
];

BS.SHOT_TYPES = ['draw','take-out','guard','freeze','raise','peel','tap-back','come-around'];
