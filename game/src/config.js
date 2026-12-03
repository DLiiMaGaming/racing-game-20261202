// Banyu Sprint — Lagoon Loop GP: all tunable numbers in one place.
// Canvas is the whole world: the full circuit fits on one 1280x720 screen,
// so a single screenshot always shows the track, the cars and the HUD.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const TOTAL_LAPS = 5;
export const RIVAL_COUNT = 5;
export const TRACK_HALF_WIDTH = 48;
export const OFFTRACK_HALF_WIDTH = 78;

// Lagoon Loop: a closed loop with a long start straight, a tight hairpin
// ("Jepit Bend"), S-curves ("Ular S") and a sweeping carousel. The shape is
// a water-drop loop around a lagoon — memorable from one screenshot.
export const TRACK_POINTS = [
  [300, 618], [640, 622], [950, 618], [1085, 565], [1125, 430],
  [1075, 275], [915, 175], [700, 150], [520, 175], [405, 265],
  [330, 380], [215, 445], [150, 520], [175, 600], [235, 622],
];

// Corner names shown on the track so the circuit reads at a glance.
export const CORNER_LABELS = [
  { at: 0.06, text: 'TIKUNGAN 1', lane: 1.3 },
  { at: 0.30, text: 'CAROUSEL', lane: -0.95 },
  { at: 0.52, text: 'ULAR S', lane: -0.95 },
  { at: 0.78, text: 'JEPIT BEND', lane: -0.95 },
];

// Player car choices: same race, three different ways to drive it.
export const PLAYER_CARS = [
  {
    id: 'kancil', name: 'KANCIL', tag: 'Lincah di tikungan',
    color: '#19c2b8', dark: '#0d7d76', accel: 370, topSpeed: 260,
    grip: 3.6, body: 'wedge',
  },
  {
    id: 'komodo', name: 'KOMODO', tag: 'Seimbang di semua trek',
    color: '#ff7a1a', dark: '#b34d00', accel: 315, topSpeed: 285,
    grip: 3.1, body: 'coupe',
  },
  {
    id: 'garuda', name: 'GARUDA', tag: 'Roket di trek lurus',
    color: '#8b5cf6', dark: '#5b34b8', accel: 260, topSpeed: 315,
    grip: 2.6, body: 'longtail',
  },
];

// The five rivals: fixed names, colours and silhouettes, each with its own
// pace and favourite line through the corners.
export const RIVALS = [
  { name: 'RANI', color: '#e5484d', dark: '#9c1f24', pace: 0.985, lane: -0.42, body: 'wedge' },
  { name: 'BIMO', color: '#f5c518', dark: '#a88400', pace: 0.965, lane: 0.38, body: 'coupe' },
  { name: 'LARAS', color: '#3ddc84', dark: '#1d8a4c', pace: 0.945, lane: -0.15, body: 'longtail' },
  { name: 'DEWI', color: '#4d9fff', dark: '#1d5fb8', pace: 0.925, lane: 0.5, body: 'wedge' },
  { name: 'JAKA', color: '#ff5fa2', dark: '#b82a68', pace: 0.905, lane: 0.1, body: 'coupe' },
];

// Boost pads sit on the two straights: risk the wide line to grab one.
export const BOOST_PADS = [
  { at: 0.12, lane: 0.55, boost: 150 },
  { at: 0.47, lane: -0.55, boost: 150 },
];

export const COUNTDOWN_MS = 3000;
export const FINISH_LINE_WIDTH = 14;
