// Rule-based composer: form, harmony, melody, accompaniment.
// Pure ES module with no dependencies; runs in node and in the browser.
// Every random decision comes from one seeded RNG, so a seed fully determines a piece.

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const ROOTS = NOTE_NAMES;

const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10],
  // Each mode is a major or a minor scale with one note moved, and that one note is the whole
  // colour: the major sixth in dorian, the flat seventh in mixolydian, the sharp fourth
  // in lydian, the flat second in phrygian.
  dorian: [0, 2, 3, 5, 7, 9, 10], mixolydian: [0, 2, 4, 5, 7, 9, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11], phrygian: [0, 1, 3, 5, 7, 8, 10],
};
export const MODES = Object.keys(SCALES);
// Modal pieces have no leading note, so they have no dominant to cadence on; the parent is only
// used where a mode has to be forced into a major or minor mould (the blues).
const MODE_PARENT = { major: 'major', minor: 'minor', dorian: 'minor', phrygian: 'minor', mixolydian: 'major', lydian: 'major' };
const TONIC_OF = { major: 'I', minor: 'i', dorian: 'i', phrygian: 'i', mixolydian: 'I', lydian: 'I' };
const QUALITY = { maj: [0, 4, 7], min: [0, 3, 7], dim: [0, 3, 6], dom7: [0, 4, 7, 10], min7: [0, 3, 7, 10] };

// Blues: every chord is a seventh, the melody draws on the blues scale.
const BLUES_CHORDS = {
  major: { I7: [0, 'dom7'], IV7: [5, 'dom7'], V7: [7, 'dom7'] },
  minor: { i7: [0, 'min7'], iv7: [5, 'min7'], V7: [7, 'dom7'] },
};
const BLUES_SCALE = { major: [0, 2, 3, 4, 7, 9, 10], minor: [0, 3, 5, 6, 7, 10] };
// Twelve-bar choruses (bars 1-12); the last bar is a turnaround except in the final chorus.
const BLUES_FORMS = {
  major: [['I7', 'I7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'IV7', 'I7', 'V7'], ['I7', 'IV7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'IV7', 'I7', 'V7'], ['I7', 'I7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'V7', 'I7', 'V7']],
  minor: [['i7', 'i7', 'i7', 'i7', 'iv7', 'iv7', 'i7', 'i7', 'V7', 'iv7', 'i7', 'V7'], ['i7', 'iv7', 'i7', 'i7', 'iv7', 'iv7', 'i7', 'i7', 'V7', 'iv7', 'i7', 'V7']],
};

// Chords: semitone offset from the tonic + quality. Secondary dominants included.
const CHORDS = {
  major: {
    I: [0, 'maj'], ii: [2, 'min'], iii: [4, 'min'], IV: [5, 'maj'], V: [7, 'maj'], V7: [7, 'dom7'], vi: [9, 'min'],
    iv: [5, 'min'], // borrowed from the minor: the flat sixth leaning into the cadence
    viio: [11, 'dim'], // the other chord that pulls to the tonic, used in first inversion
    'V/V': [2, 'dom7'], 'V/vi': [4, 'dom7'], 'V/IV': [0, 'dom7'], 'V/ii': [9, 'dom7'],
  },
  minor: {
    i: [0, 'min'], iio: [2, 'dim'], III: [3, 'maj'], iv: [5, 'min'], V: [7, 'maj'], V7: [7, 'dom7'], VI: [8, 'maj'], VII: [10, 'maj'],
    I: [0, 'maj'], // Picardy third: the last chord of a minor piece turns major
    viio: [11, 'dim'],
    'V/iv': [0, 'dom7'], 'V/VI': [3, 'dom7'], 'V/III': [10, 'dom7'],
  },
};

// The modal chord sets. No secondary dominants and no raised leading note: those are what would
// drag the piece back into major or minor.
Object.assign(CHORDS, {
  dorian: { i: [0, 'min'], ii: [2, 'min'], III: [3, 'maj'], IV: [5, 'maj'], v: [7, 'min'], VII: [10, 'maj'] },
  mixolydian: { I: [0, 'maj'], ii: [2, 'min'], IV: [5, 'maj'], v: [7, 'min'], vi: [9, 'min'], VII: [10, 'maj'] },
  lydian: { I: [0, 'maj'], II: [2, 'maj'], iii: [4, 'min'], V: [7, 'maj'], vi: [9, 'min'], vii: [11, 'min'] },
  phrygian: { i: [0, 'min'], II: [1, 'maj'], III: [3, 'maj'], iv: [5, 'min'], VI: [8, 'maj'], vii: [10, 'min'] },
});

// Four-bar phrase templates. A space inside a bar means two chords in that bar.
const PROGRESSIONS = {
  major: {
    antecedent: [
      ['I', 'vi', 'IV', 'V'], ['I', 'IV', 'I6', 'V'], ['I', 'V', 'vi', 'V'], ['I', 'iii', 'IV', 'V'], ['I', 'V/V', 'V', 'V'],
      ['I', 'V/vi', 'vi', 'V'], ['I', 'V/IV', 'IV', 'V'], ['I', 'vi', 'ii6', 'V'], ['I', 'IV', 'ii6 V', 'V'], ['I V', 'I', 'IV', 'V'], ['I', 'I', 'IV', 'V'],
      ['I', 'V43 I6', 'IV', 'V'], ['I I6', 'IV', 'ii6', 'V'], ['I', 'vi', 'IV', 'I64 V'], ['I', 'IV', 'V65 I', 'V'],
      ['I', 'viio6', 'I6', 'V'], ['I', 'IV', 'viio6 I6', 'V'], ['I', 'vi', 'viio6 I6', 'V'],
    ],
    consequent: [
      ['I', 'IV', 'V7', 'I'], ['vi', 'IV', 'V7', 'I'], ['I', 'ii6', 'V7', 'I'], ['IV', 'I6', 'V7', 'I'], ['I', 'V/ii', 'ii V7', 'I'],
      ['I', 'V/IV', 'IV V7', 'I'], ['vi', 'ii6', 'V7', 'I'], ['I', 'IV', 'ii6 V7', 'I'], ['I vi', 'IV', 'V7', 'I'],
      ['I', 'IV', 'I64 V7', 'I'], ['vi', 'ii6', 'I64 V7', 'I'], ['I6', 'IV', 'I64 V7', 'I'], ['I', 'V43 I6', 'ii6 V7', 'I'],
      ['I', 'IV iv', 'V7', 'I'], ['I', 'iv', 'I64 V7', 'I'], ['vi', 'IV iv', 'I64 V7', 'I'], ['I', 'viio6 I6', 'ii6 V7', 'I'],
    ],
    bAntecedent: [['vi', 'IV', 'I6', 'V'], ['IV', 'V', 'vi', 'iii'], ['ii6', 'V', 'I', 'vi'], ['IV', 'V/V', 'V', 'V'], ['vi', 'V/vi', 'vi', 'V'], ['IV', 'I6', 'ii6', 'V']],
    bConsequent: [['IV', 'ii6', 'V', 'V7'], ['IV', 'I6', 'V', 'V7'], ['vi', 'ii6', 'V', 'V7'], ['ii', 'V/V', 'V', 'V7'], ['vi', 'IV', 'ii6', 'V7']],
    // After a section in the relative key the return needs its own pivot, or it lands on ii.
    bConsequentPivot: [['vi', 'ii6', 'V', 'V7'], ['vi', 'IV', 'ii6', 'V7'], ['IV', 'ii6', 'I64', 'V7'], ['vi', 'V/V', 'V', 'V7']],
    // A closing consequent for a piece that ends in its contrast section.
    bClosing: [['IV', 'ii6', 'I64 V7', 'I'], ['vi', 'IV', 'V7', 'I'], ['IV', 'I6', 'ii6 V7', 'I'], ['IV', 'iv', 'I64 V7', 'I']],
    intro: [['I'], ['I'], ['I', 'V7'], ['I', 'I']], // short: the melody should enter quickly
    coda2: [['I', 'I']],
    coda4: [['IV', 'I V7', 'I', 'I'], ['IV', 'V7', 'I', 'I']],
  },
  minor: {
    antecedent: [
      ['i', 'VI', 'iv', 'V'], ['i', 'iv', 'i6', 'V'], ['i', 'VII', 'VI', 'V'], ['i', 'III', 'iv', 'V'], ['i', 'V/iv', 'iv', 'V'],
      ['i', 'V/VI', 'VI', 'V'], ['i', 'iv', 'iio6', 'V'], ['i V', 'i', 'iv', 'V'], ['i', 'VI', 'iio6 V', 'V'],
      ['i', 'V43 i6', 'iv', 'V'], ['i i6', 'iv', 'iio6', 'V'], ['i', 'VI', 'iv', 'i64 V'],
      ['i', 'viio6', 'i6', 'V'], ['i', 'iv', 'viio6 i6', 'V'],
    ],
    consequent: [
      ['i', 'iv', 'V7', 'i'], ['VI', 'iv', 'V7', 'i'], ['i', 'iio6', 'V7', 'i'], ['iv', 'i6', 'V7', 'i'], ['i', 'V/iv', 'iv V7', 'i'],
      ['VI', 'iio6', 'V7', 'i'], ['i', 'VII', 'VI V7', 'i'], ['i VI', 'iv', 'V7', 'i'],
      ['i', 'iv', 'i64 V7', 'i'], ['VI', 'iio6', 'i64 V7', 'i'], ['i6', 'iv', 'i64 V7', 'i'], ['i', 'viio6 i6', 'iio6 V7', 'i'],
    ],
    bAntecedent: [['III', 'VII', 'VI', 'V'], ['iv', 'i6', 'iio6', 'V'], ['VI', 'III', 'iv', 'V'], ['III', 'V/III', 'III', 'V'], ['VI', 'V/VI', 'VI', 'V']],
    bConsequent: [['iv', 'iio6', 'V', 'V7'], ['VI', 'iv', 'V', 'V7'], ['iv', 'i6', 'V', 'V7'], ['VI', 'iio6', 'V', 'V7']],
    bConsequentPivot: [['VI', 'iio6', 'V', 'V7'], ['VI', 'iv', 'i64', 'V7'], ['iv', 'iio6', 'V', 'V7']],
    bClosing: [['iv', 'iio6', 'i64 V7', 'i'], ['VI', 'iv', 'V7', 'i'], ['iv', 'i6', 'iio6 V7', 'i']],
    intro: [['i'], ['i'], ['i', 'V7'], ['i', 'i']],
    coda2: [['i', 'i']],
    coda4: [['iv', 'i V7', 'i', 'i'], ['iv', 'V7', 'i', 'i']],
  },
};

// Modal templates. A modal phrase leans on the chord that carries the mode's own note (IV in
// dorian, the flat VII in mixolydian, II in lydian and phrygian) and closes plagally, because a
// dominant cadence would announce major or minor instead.
Object.assign(PROGRESSIONS, {
  dorian: {
    antecedent: [['i', 'IV', 'i', 'v'], ['i', 'VII', 'i', 'IV'], ['i', 'ii', 'IV', 'v'], ['i', 'III', 'IV', 'v'], ['i', 'IV', 'VII', 'v'], ['i', 'i6', 'ii', 'v']],
    consequent: [['i', 'IV', 'v', 'i'], ['VII', 'IV', 'v', 'i'], ['i', 'ii', 'IV', 'i'], ['III', 'VII', 'IV', 'i'], ['i', 'VII', 'IV', 'i'], ['ii', 'IV', 'VII', 'i']],
    bAntecedent: [['III', 'VII', 'i', 'v'], ['IV', 'i', 'ii', 'v'], ['VII', 'III', 'IV', 'v']],
    bConsequent: [['VII', 'IV', 'i', 'v'], ['ii', 'IV', 'v', 'v'], ['III', 'VII', 'IV', 'v']],
    bConsequentPivot: [['VII', 'IV', 'i', 'v'], ['ii', 'IV', 'v', 'v']],
    bClosing: [['IV', 'VII', 'v', 'i'], ['ii', 'IV', 'v', 'i'], ['VII', 'IV', 'ii', 'i']],
    intro: [['i'], ['i'], ['i', 'VII'], ['i', 'i']],
    coda2: [['i', 'i']],
    coda4: [['IV', 'i', 'i', 'i'], ['VII', 'IV', 'i', 'i']],
  },
  mixolydian: {
    antecedent: [['I', 'VII', 'IV', 'v'], ['I', 'IV', 'I', 'v'], ['I', 'vi', 'IV', 'v'], ['I', 'ii', 'IV', 'v'], ['I', 'VII', 'I', 'IV'], ['I', 'I6', 'VII', 'v']],
    consequent: [['I', 'VII', 'IV', 'I'], ['IV', 'VII', 'I', 'I'], ['vi', 'IV', 'VII', 'I'], ['I', 'v', 'IV', 'I'], ['ii', 'VII', 'IV', 'I'], ['VII', 'IV', 'v', 'I']],
    bAntecedent: [['vi', 'IV', 'I', 'v'], ['IV', 'I', 'VII', 'v'], ['ii', 'VII', 'IV', 'v']],
    bConsequent: [['VII', 'IV', 'I', 'v'], ['ii', 'IV', 'v', 'v'], ['vi', 'VII', 'IV', 'v']],
    bConsequentPivot: [['VII', 'IV', 'I', 'v'], ['vi', 'IV', 'VII', 'v']],
    bClosing: [['IV', 'VII', 'IV', 'I'], ['vi', 'VII', 'IV', 'I'], ['ii', 'IV', 'VII', 'I']],
    intro: [['I'], ['I'], ['I', 'VII'], ['I', 'I']],
    coda2: [['I', 'I']],
    coda4: [['IV', 'I', 'I', 'I'], ['VII', 'IV', 'I', 'I']],
  },
  lydian: {
    antecedent: [['I', 'II', 'I', 'V'], ['I', 'V', 'II', 'V'], ['I', 'iii', 'II', 'V'], ['I', 'vi', 'II', 'V'], ['I', 'II', 'vi', 'V'], ['I', 'I6', 'II', 'V']],
    consequent: [['I', 'II', 'V', 'I'], ['vi', 'II', 'V', 'I'], ['I', 'V', 'II', 'I'], ['iii', 'vi', 'II', 'I'], ['II', 'I', 'V', 'I'], ['vi', 'V', 'II', 'I']],
    bAntecedent: [['vi', 'II', 'I', 'V'], ['iii', 'vi', 'II', 'V'], ['II', 'V', 'vi', 'V']],
    bConsequent: [['II', 'I', 'V', 'V'], ['vi', 'II', 'V', 'V'], ['iii', 'II', 'I', 'V']],
    bConsequentPivot: [['II', 'I', 'V', 'V'], ['vi', 'II', 'V', 'V']],
    bClosing: [['II', 'vi', 'V', 'I'], ['I', 'II', 'V', 'I'], ['vi', 'iii', 'II', 'I']],
    intro: [['I'], ['I'], ['I', 'II'], ['I', 'I']],
    coda2: [['I', 'I']],
    coda4: [['II', 'I', 'I', 'I'], ['II', 'V', 'I', 'I']],
  },
  phrygian: {
    antecedent: [['i', 'VI', 'III', 'II'], ['i', 'iv', 'III', 'II'], ['i', 'II', 'i', 'II'], ['i', 'III', 'iv', 'II'], ['i', 'i6', 'VI', 'II'], ['i', 'VI', 'iv', 'II']],
    consequent: [['i', 'VI', 'II', 'i'], ['iv', 'III', 'II', 'i'], ['i', 'iv', 'II', 'i'], ['VI', 'III', 'II', 'i'], ['III', 'iv', 'II', 'i'], ['i', 'III', 'II', 'i']],
    bAntecedent: [['III', 'VI', 'iv', 'II'], ['VI', 'III', 'iv', 'II'], ['iv', 'VI', 'III', 'II']],
    bConsequent: [['iv', 'III', 'II', 'II'], ['VI', 'iv', 'II', 'II'], ['III', 'VI', 'iv', 'II']],
    bConsequentPivot: [['iv', 'III', 'II', 'II'], ['VI', 'iv', 'II', 'II']],
    bClosing: [['iv', 'III', 'II', 'i'], ['VI', 'iv', 'II', 'i'], ['III', 'iv', 'II', 'i']],
    intro: [['i'], ['i'], ['i', 'II'], ['i', 'i']],
    coda2: [['i', 'i']],
    coda4: [['II', 'i', 'i', 'i'], ['iv', 'II', 'i', 'i']],
  },
});

const FORMS = [
  { name: 'AABA', parts: ['A', "A'", 'B', 'A'] },
  { name: 'ABAB', parts: ['A', 'B', "A'", "B'"] },
  { name: 'ABA', parts: ['A', 'B', 'A'] },
  { name: 'AABA', parts: ['A', "A'", 'B', "A'"] },
  { name: 'ABACA', parts: ['A', 'B', 'A', 'C', 'A'] },
];

// Styles set meter, tempo, accompaniment preferences and a bias on the melodic character.
// `beats` is the number of pulses per bar; in compound meter (6/8) a pulse is a dotted quarter.
// `beatUnit` is the pulse length in quarter notes (used for MIDI timing).
export const STYLES = {
  nocturne: { label: 'Nocturne', beats: 4, tempo: 72, rubato: 1.0, pickup: 0.3, dynamic: [0.55, 0.22], kinds: { broken: 4, block: 0.8, bassChord: 1, octaves: 0.2, rhythmic: 0.2, pedalPoint: 1 }, shapes: { alberti: 0.4, updown: 2, rising: 1.5, walk: 1, pedal: 1, sweep: 2 }, character: { density: [0.3, 0.8] } },
  // A prelude is one running figure under a melody that mostly stays out of its way: the same
  // texture from the first bar to the last, in quick notes, pedalled.
  prelude: { label: 'Prelude', beats: 4, tempo: 96, rubato: 0.6, pickup: 0.2, dynamic: [0.6, 0.22], oneFiguration: true, held: 0.85, wide: 0.5, subdiv: { 1: 0, 2: 0.6, 3: 2, 4: 3 }, kinds: { broken: 9, pedalPoint: 0.6 }, shapes: { alberti: 0.3, updown: 1, rising: 2.5, walk: 2.5, pedal: 1.5, sweep: 1 }, character: { density: [0.1, 0.35], grace: 0.1, leapiness: [0.5, 1.1] } },
  // A ballade is the big-boned one: bass in octaves, the left hand spread wide and deep, the
  // melody doubled in octaves when it climbs, and a dotted step in it.
  ballade: { label: 'Ballade', beats: 4, tempo: 84, rubato: 1.0, pickup: 0.3, dynamic: [0.68, 0.32], wide: 0.75, lowBass: 0.7, subdiv: { 1: 0.3, 2: 1, 3: 3.5, 4: 1 }, kinds: { broken: 3, octaves: 3, block: 0.6, bassChord: 0.3, pedalPoint: 0.5 }, shapes: { alberti: 0.2, updown: 1, rising: 1, walk: 0.5, pedal: 0.8, sweep: 3.5 }, character: { range: [9, 13], leapiness: [1.0, 1.7], octaves: 0.85, dotted: [0.5, 0.8] } },
  // A sonatina is dry and tidy: an Alberti bass or plain chords, next to no pedal.
  sonatina: { label: 'Sonatina', beats: 4, tempo: 112, rubato: 0.25, pickup: 0.5, dynamic: [0.62, 0.25], held: 0.15, wide: 0.15, lowBass: 0.15, kinds: { broken: 4, block: 1.2, bassChord: 1.2, octaves: 0.4, rhythmic: 0.4 }, shapes: { alberti: 6, updown: 0.6, rising: 0.3, walk: 0.3, pedal: 0.3, sweep: 0.1 }, character: { grace: 0.2, trill: 0.5, density: [0.3, 0.7] } },
  march: { label: 'March', beats: 4, tempo: 108, rubato: 0.2, pickup: 0.5, dynamic: [0.72, 0.28], rhythms: ['march', 'dotted', 'driving'], kinds: { broken: 0.6, block: 2, bassChord: 2.5, octaves: 2, rhythmic: 3, pedalPoint: 0.2 }, shapes: { alberti: 1, updown: 1, rising: 0.5, walk: 0.5, pedal: 0.5, sweep: 0.1 }, character: { dotted: [0.6, 0.95], syncopation: 0.1, triplets: 0.1, density: [0.3, 0.7] } },
  chorale: { label: 'Chorale', beats: 4, tempo: 64, rubato: 0.8, pickup: 0.15, dynamic: [0.48, 0.18], kinds: { broken: 0.8, block: 5, bassChord: 0.5, octaves: 0.1, rhythmic: 0.1, pedalPoint: 0.8 }, shapes: { alberti: 1, updown: 1, rising: 1, walk: 1, pedal: 1, sweep: 0.5 }, character: { density: [0.1, 0.4], syncopation: 0, triplets: 0.05, grace: 0.05, leapiness: [0.4, 0.9] } },
  elegy: { label: 'Elegy', beats: 4, tempo: 58, rubato: 1.0, pickup: 0.15, dynamic: [0.48, 0.18], kinds: { broken: 3, block: 1.2, bassChord: 0.3, octaves: 0.1, rhythmic: 0.1, pedalPoint: 2 }, shapes: { alberti: 0.3, updown: 2, rising: 1, walk: 1, pedal: 1.5, sweep: 1.5 }, character: { density: [0.15, 0.5], syncopation: 0.1, grace: 0.5, leapiness: [0.4, 1] } },
  // An etude drills one figure and never lets go of it: the same texture throughout, in the
  // fastest notes the tempo allows, no pedal to hide behind, and a busy right hand over it.
  etude: { label: 'Etude', beats: 4, tempo: 126, rubato: 0.2, pickup: 0.35, dynamic: [0.72, 0.28], oneFiguration: true, held: 0.1, wide: 0.3, subdiv: { 1: 0, 2: 0.5, 3: 4, 4: 4 }, kinds: { broken: 8, octaves: 1 }, shapes: { alberti: 1, updown: 2.5, rising: 1.5, walk: 1, pedal: 0.3, sweep: 2.5 }, character: { density: [0.45, 0.95], grace: 0.1, leapiness: [0.7, 1.3] } },
  waltz: { label: 'Waltz', beats: 3, tempo: 150, rubato: 0.5, pickup: 0.5, dynamic: [0.62, 0.25], kinds: { broken: 1.2, block: 0.5, bassChord: 5, octaves: 0.3, rhythmic: 0.6, pedalPoint: 0.3 }, shapes: { alberti: 0.5, updown: 1.5, rising: 1.5, walk: 0.5, pedal: 1, sweep: 0.5 }, character: { syncopation: 0.15 } },
  minuet: { label: 'Minuet', beats: 3, tempo: 118, rubato: 0.5, pickup: 0.5, dynamic: [0.62, 0.25], kinds: { broken: 2, block: 1.5, bassChord: 3, octaves: 0.4, rhythmic: 0.8, pedalPoint: 0.3 }, shapes: { alberti: 2.5, updown: 1, rising: 1, walk: 0.5, pedal: 0.5, sweep: 0.2 }, character: { density: [0.25, 0.65], syncopation: 0.1, triplets: 0.1, trill: 0.5, grace: 0.5 } },
  mazurka: { label: 'Mazurka', beats: 3, tempo: 132, accentBeat: 1, rubato: 0.5, pickup: 0.5, dynamic: [0.68, 0.26], rhythms: ['mazurka', 'pushed'], kinds: { broken: 0.6, block: 1, bassChord: 3, octaves: 0.3, rhythmic: 3, pedalPoint: 0.3 }, shapes: { alberti: 0.5, updown: 1, rising: 1, walk: 0.5, pedal: 1, sweep: 0.2 }, character: { dotted: [0.6, 0.95], triplets: 0.3, grace: 0.5 } },
  polonaise: { label: 'Polonaise', beats: 3, tempo: 100, rubato: 0.3, pickup: 0.45, dynamic: [0.72, 0.28], rhythms: ['polonaise', 'snapped'], kinds: { broken: 0.6, block: 1, bassChord: 1.5, octaves: 1, rhythmic: 4, pedalPoint: 0.3 }, shapes: { alberti: 0.5, updown: 1, rising: 1, walk: 0.5, pedal: 1, sweep: 0.5 }, character: { dotted: [0.6, 0.95], density: [0.4, 0.85], octaves: 0.5 } },
  barcarolle: { label: 'Barcarolle', beats: 2, beatUnit: 1.5, tempo: 60, rubato: 1.0, pickup: 0.3, dynamic: [0.55, 0.22], kinds: { broken: 4, block: 0.5, bassChord: 2.5, octaves: 0.2, rhythmic: 0.6, pedalPoint: 1 }, shapes: { alberti: 1, updown: 3, rising: 1.5, walk: 1, pedal: 1.5, sweep: 1.5 }, character: { density: [0.3, 0.75] } },
  lullaby: { label: 'Lullaby', beats: 2, beatUnit: 1.5, tempo: 52, rubato: 1.0, pickup: 0.15, dynamic: [0.48, 0.18], kinds: { broken: 4, block: 0.6, bassChord: 1.5, octaves: 0.1, rhythmic: 0.3, pedalPoint: 2 }, shapes: { alberti: 1, updown: 3, rising: 1.5, walk: 1, pedal: 2, sweep: 1 }, character: { density: [0.15, 0.55], leapiness: [0.4, 0.9], syncopation: 0.05, grace: 0.3, octaves: 0.05 } },
  blues: { label: 'Blues', beats: 4, tempo: 96, blues: true, rubato: 0.15, pickup: 0.4, dynamic: [0.66, 0.26], swing: true, backbeat: true, kinds: { boogie: 4, walking: 2, block: 1.5, bassChord: 0.6 }, shapes: { alberti: 1, updown: 1, rising: 1, walk: 1, pedal: 1, sweep: 0.5 }, character: { density: [0.3, 0.7], syncopation: 0.8, triplets: 1, dotted: [0, 0.1], grace: 0.75, register: [65, 76], trill: 0.05, octaves: 0.2 } },
  // Not classical piano, but the same machinery.
  gymnopedie: { label: 'Gymnopedie', beats: 3, tempo: 66, rubato: 0.85, pickup: 0.1, dynamic: [0.44, 0.15], held: 0.9, wide: 0.9, chordShort: 0, skipChord: 1, fill: 0, kinds: { bassChord: 9, pedalPoint: 0.6 }, shapes: { alberti: 0.2, updown: 2, rising: 1, walk: 1.5, pedal: 1.5, sweep: 1 }, character: { density: [0.03, 0.15], leapiness: [0.3, 0.8], syncopation: 0, triplets: 0, grace: 0.05, octaves: 0 } },
  tango: { label: 'Tango', beats: 4, tempo: 104, rubato: 0.35, pickup: 0.45, dynamic: [0.72, 0.3], rhythms: ['habanera', 'tresillo', 'son clave', 'rumba clave', 'syncopated'], kinds: { rhythmic: 5, bassChord: 1.5, octaves: 1.2, block: 1 }, shapes: { alberti: 0.4, updown: 1.5, rising: 1, walk: 0.6, pedal: 0.6, sweep: 0.5 }, character: { dotted: [0.55, 0.9], syncopation: 0.45, density: [0.35, 0.8], leapiness: [0.9, 1.6], grace: 0.3, octaves: 0.4 } },
  minimal: { label: 'Minimal', beats: 4, tempo: 116, rubato: 0.15, pickup: 0.05, dynamic: [0.5, 0.12], kinds: { broken: 8, pedalPoint: 1.2 }, shapes: { alberti: 1, updown: 2, rising: 2, walk: 1, pedal: 2, sweep: 0.4 }, character: { density: [0.03, 0.18], leapiness: [0.3, 0.8], syncopation: 0, triplets: 0, grace: 0 } },
  ragtime: { label: 'Ragtime', beats: 4, tempo: 84, rubato: 0.15, pickup: 0.5, dynamic: [0.7, 0.26], rhythms: ['charleston', 'syncopated'], kinds: { bassChord: 6, octaves: 1, block: 0.8, rhythmic: 2.2 }, shapes: { alberti: 0.6, updown: 1.5, rising: 1, walk: 0.8, pedal: 0.5, sweep: 0.4 }, character: { syncopation: 0.85, dotted: [0, 0.25], snap: [0.3, 0.7], density: [0.5, 0.9], grace: 0.35, leapiness: [0.8, 1.4] } },
  tarantella: { label: 'Tarantella', beats: 2, beatUnit: 1.5, tempo: 112, rubato: 0.25, pickup: 0.3, dynamic: [0.72, 0.28], rhythms: ['tarantella', 'galloping'], kinds: { broken: 1.5, block: 1, bassChord: 4, octaves: 1, rhythmic: 2.5, pedalPoint: 0.2 }, shapes: { alberti: 1, updown: 1.5, rising: 1, walk: 0.5, pedal: 1, sweep: 0.3 }, character: { density: [0.5, 0.95], leapiness: [0.8, 1.6], grace: 0.15, octaves: 0.5 } },
};

// Note budget: the shortest allowed rhythmic value (in pulses) follows the tempo.
const MELODY_NOTES_PER_SEC = 6;
const LEFT_NOTES_PER_SEC = 6.5;
const minMelodyDur = (tempo) => tempo / (60 * MELODY_NOTES_PER_SEC);

// How long the last chord rings, and how many bars that takes, so it neither drones nor cuts off.
const ringPulsesFor = (tempo) => (tempo <= 80 ? 3.6 : tempo <= 110 ? 3.1 : 2.7) * tempo / (60 * 1.35);
const finalBarsFor = (tempo, beats) => Math.max(1, Math.min(2, Math.round(ringPulsesFor(tempo) / beats)));

// Feature flags. Everything new lands switched off: with a flag unset the generator runs exactly
// the path it ran before the feature existed. Set them from the Labs panel, from #flags=... in the
// URL, or per call with generatePiece({ flags: { motif: true } }).
//
// `motif` is deliberately not offered in the Labs panel any more. It still works (#flags=motif,
// tools/render-ab.mjs, and composer.flags.test.mjs keeps it under test), but it stays hidden. Why:
// measured over 285 pieces the flag brings the opening figure back 8.0 times a piece against 5.7
// without it, makes the second bar sequence it in 72% against 35%, has the coda quote it in 42%
// against 1%, and cuts first bars with fewer than three pitches from 24% to 15% - and none of that
// could be heard in an honest A/B (same form, same left hand, same rhythm, only the motif and its
// consequences differ). The generator already had a recurring motif by construction: the parallel
// consequent copies the first two bars and the reprise brings the antecedent back, so on many
// seeds (65255 among them) the flag changes nothing but the order of the notes in the first bar.
// The author's verdict after listening, kept here verbatim, in Polish:
//   "nie potrafię zdecydować czy Recurring motif daje lepsze czy gorsze piosenki"
//   "ja widzę po prostu inny układ nut i tylko tyle"
//   "według mnie flaga Recurring motif równie dobrze mogłaby być czymś losowym zależnym od seeda"
// (I cannot tell whether it makes the pieces better or worse; I just see a different arrangement
// of notes and nothing more; it might as well be something random depending on the seed.)
// A switch nobody can judge by ear is not a switch worth showing. The code stays in case a later
// idea (a motif the B section answers, a motif in the left hand) gives it something audible to do.
export const FLAGS = {
  motif: false, // one short melodic figure, restated and sequenced through the piece; hidden, see above
  lift: false,  // the last A section a semitone or a tone higher, the way a song lifts its last chorus
  chords: true,  // chord tones under the melody, in the styles whose right hand is written in chords (off: one line, for A/B)
};
// Which styles put chords in the right hand, and under which notes: every note of a chorale
// (four voices), the strong beats of a march, a polonaise and a tango, every beat of a ragtime.
// The tones are the chord's own, in close position under the melody, within an octave.
const RH_CHORDS = { chorale: 'all', march: 'strong', polonaise: 'strong', tango: 'strong', ragtime: 'beats' };
export const setFlags = (next) => Object.assign(FLAGS, next);
const flagsFor = (options) => ({ ...FLAGS, ...(options.flags ?? {}) });

const MELODY_LOW = 60; // C4
const MELODY_HIGH = 88; // E6

const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
const rand = (rng, a, b) => a + rng() * (b - a);
const chance = (rng, p) => rng() < p;
const near = (t) => Math.round(t * 24) / 24; // grid positions without float drift
const isInt = (t) => Math.abs(t - Math.round(t)) < 1e-6;
const weighted = (rng, entries) => {
  const total = entries.reduce((s, e) => s + e[1], 0);
  let r = rng() * total;
  for (const [k, w] of entries) { r -= w; if (r <= 0) return k; }
  return entries[entries.length - 1][0];
};

// Figured-bass suffixes: [which chord tone goes in the bass, does the name imply a seventh].
const FIGURES = { 64: [2, false], 65: [1, true], 43: [2, true], 42: [3, true], 6: [1, false] };

function chordInfo(mode, rootPc, name) {
  let base = name, bassRole;
  for (const fig of ['64', '65', '43', '42', '6']) {
    if (name.length <= fig.length || !name.endsWith(fig)) continue;
    const [role, seventh] = FIGURES[fig];
    const target = name.slice(0, -fig.length) + (seventh ? '7' : '');
    if (CHORDS[mode][target] || (BLUES_CHORDS[mode] ?? {})[target]) { base = target; bassRole = role; }
    break;
  }
  const [offset, quality] = (CHORDS[mode][base] ?? (BLUES_CHORDS[mode] ?? {})[base]);
  const root = (rootPc + offset) % 12;
  const pcs = QUALITY[quality].map((i) => (root + i) % 12);
  return { name, quality, root, pcs, bassRole: bassRole !== undefined && bassRole < pcs.length ? bassRole : undefined };
}

// The scale to sing over a chord: the home scale with every chord tone that lies outside it
// replacing the diatonic note a semitone away. Over V in minor this yields harmonic minor, over a
// secondary dominant the applied scale, so the melody never sounds a semitone against the harmony.
// The seven pitch classes of a key, tonic first: what the score writer spells notes against.
export function keyScale(mode, rootPc) {
  return (SCALES[mode] ?? SCALES.major).map((x) => (x + rootPc) % 12);
}

function localScale(chord, scale) {
  if (chord.local) return chord.local;
  const out = scale.slice();
  for (const pc of chord.pcs) {
    if (out.includes(pc)) continue;
    const below = (pc + 11) % 12, above = (pc + 1) % 12;
    // Which scale note the foreign tone replaces depends on what it is. The seventh of a dominant
    // is a lowered note and stands in for the scale note above it (over V/IV in F, the E flat
    // replaces E, not D); a raised note such as an applied leading tone stands in for the note
    // below. Getting this wrong leaves both neighbours in the scale, and a melody that runs
    // E flat, E, F over an F7 sounds like a finger that missed the key.
    const seventh = chord.quality === 'dom7' && pc === (chord.root + 10) % 12;
    const order = seventh ? [above, below] : [below, above];
    let i = out.indexOf(order[0]);
    if (i < 0 || chord.pcs.includes(order[0])) i = out.indexOf(order[1]);
    if (i < 0 || chord.pcs.includes(out[i])) out.push(pc); else out[i] = pc;
  }
  chord.local = out;
  return out;
}

// A chromatic chord tone is raised or lowered, and the melody treats the two differently. Raised:
// the major third of an applied dominant (its leading note), that chord's fifth when the third
// is raised too, and the raised sixth and seventh of a minor key. Lowered: everything else a
// chord brings in from outside the key (a dominant's seventh, a borrowed chord's minor third,
// a flat-side root). A raised note leads somewhere and the ear follows it; a lowered one in the
// melody, a semitone under a note of the key, sounds like a finger on the wrong key.
export function isRaised(pc, chord, scale) {
  const root = chord.pcs[0];
  if (pc === (root + 4) % 12) return true;
  if (pc === (root + 7) % 12 && chord.pcs.includes((root + 4) % 12) && !scale.includes((root + 4) % 12)) return true;
  const tonic = scale[0];
  return !scale.includes((tonic + 11) % 12) && (pc === (tonic + 11) % 12 || pc === (tonic + 9) % 12);
}
function loweredTones(chord, scale) {
  if (!chord.lowered) chord.lowered = chord.pcs.filter((pc) => !scale.includes(pc) && !isRaised(pc, chord, scale));
  return chord.lowered;
}
// The chord as the melody may use it: without its lowered tones. They stay in the left hand,
// which is where the colour of a borrowed chord lives.
function melodyChord(chord, scale) {
  if (!chord.mel) {
    const low = loweredTones(chord, scale);
    chord.mel = low.length && low.length < chord.pcs.length ? { pcs: chord.pcs.filter((pc) => !low.includes(pc)) } : chord;
  }
  return chord.mel;
}
// The scale the melody moves in over a chord: the chord's local scale, less any lowered tone and
// the notes a semitone either side of it, which sound sour against it.
function melodyScale(chord, scale) {
  if (!chord.melScale) {
    const low = loweredTones(chord, scale);
    const local = localScale(chord, scale);
    chord.melScale = low.length ? local.filter((pc) => !low.some((l) => pc === l || pc === (l + 1) % 12 || pc === (l + 11) % 12)) : local;
  }
  return chord.melScale;
}

// "ii V7" -> segments with start time and length (in pulses) inside the bar.
function parseBar(str, mode, rootPc, beats) {
  const names = str.split(' ');
  if (names.length === 1) return [{ ...chordInfo(mode, rootPc, names[0]), start: 0, len: beats }];
  const first = beats === 3 ? 2 : beats / 2;
  return [
    { ...chordInfo(mode, rootPc, names[0]), start: 0, len: first },
    { ...chordInfo(mode, rootPc, names[1]), start: first, len: beats - first },
  ];
}
const parsePhrase = (bars, mode, rootPc, beats) => bars.map((b) => parseBar(b, mode, rootPc, beats));
const chordAt = (segments, t) => segments.find((s) => t >= s.start - 1e-6 && t < s.start + s.len - 1e-6) ?? segments[segments.length - 1];

function isStrong(t, beats) {
  if (!isInt(t)) return false;
  const b = Math.round(t);
  if (beats === 4) return b === 0 || b === 2;
  if (beats === 2) return true; // 6/8: both pulses are strong
  return b === 0;
}

function nearestPc(pitch, pc, low = MELODY_LOW, high = MELODY_HIGH) {
  let best = null;
  for (let p = low; p <= high; p++) {
    if (p % 12 !== pc) continue;
    if (best === null || Math.abs(p - pitch) < Math.abs(best - pitch)) best = p;
  }
  return best;
}

// ---------------------------------------------------------------------------
// Melodic character: a parameter set drawn once per piece, biased by the style.

const SHAPES = ['arch', 'wave', 'descend', 'ascend', 'plateau', 'lateArch'];

function drawCharacter(rng, bias = {}) {
  const num = (key, a, b) => (bias[key] ? rand(rng, bias[key][0], bias[key][1]) : rand(rng, a, b));
  const bool = (key, p) => chance(rng, bias[key] !== undefined ? bias[key] : p);
  return {
    density: num('density', 0.2, 0.95), // how often pulses are subdivided
    leapiness: num('leapiness', 0.4, 1.6), // appetite for leaps
    range: Math.round(num('range', 5, 12)), // span of the phrase contour
    syncopation: bool('syncopation', 0.45) ? rand(rng, 0.15, 0.5) : 0,
    triplets: bool('triplets', 0.3),
    dotted: num('dotted', 0, 0.5),
    snap: bias.snap ? rand(rng, bias.snap[0], bias.snap[1]) : 0, // short-long; drawn only where a style asks, so nothing else moves
    chordToneBias: rand(rng, 0.35, 0.8),
    shapes: [pick(rng, SHAPES), pick(rng, SHAPES)],
    motifRepeat: rand(rng, 0.3, 0.9), // chance that bar 2 reuses the rhythm of bar 1
    grace: bool('grace', 0.4) ? rand(rng, 0.2, 0.6) : 0,
    trill: bool('trill', 0.3),
    octaves: bool('octaves', 0.35),
    register: Math.round(num('register', 67, 79)),
    endLowBias: chance(rng, 0.5),
  };
}

// Bar rhythm built from one- and two-pulse cells weighted by the character.
function makeBarRhythm(rng, beats, ch, cadence, minDur = 0, compound = false, swing = false) {
  if (cadence) {
    const opts = swing ? [[4], [1, 3], [2 / 3, 1 / 3, 3], [2, 2], [1, 1, 2]] : compound ? [[2], [1, 1], [2 / 3, 1 / 3, 1], [1 / 3, 1 / 3, 1 / 3, 1]]
      : beats === 4 ? [[4], [1, 3], [0.5, 0.5, 3], [2, 2], [1, 1, 2]] : [[3], [1, 2], [0.5, 0.5, 2], [2, 1]];
    return pick(rng, opts);
  }
  const out = [];
  let b = 0;
  while (b < beats - 1e-6) {
    const twoLeft = beats - b >= 2 - 1e-6;
    const cells = [];
    const add = (cell, w) => { if (w > 0 && Math.min(...cell) >= minDur - 1e-6) cells.push([cell, w]); };
    if (swing) {
      // Shuffle: the offbeat sits on the last third of the pulse.
      add([1], 1.2);
      add([2 / 3, 1 / 3], 1.2 + ch.density * 1.5);
      add([1 / 3, 1 / 3, 1 / 3], ch.density * 0.8);
      add([1 / 3, 2 / 3], ch.syncopation + 0.3);
      if (twoLeft) { add([2], (1 - ch.density) * 1.4); add([1, 2 / 3, 1 / 3], 0.6); add([2 / 3, 1 / 3, 1], 0.6); add([5 / 3, 1 / 3], ch.syncopation); add([2 / 3, 4 / 3], ch.syncopation); }
    } else if (compound) {
      if (b === 0) add([beats], Math.max(0, 0.3 - ch.density) * 12); // one note for the whole bar
      add([1], 1.2);
      add([1 / 3, 1 / 3, 1 / 3], 0.6 + ch.density * 1.8);
      add([2 / 3, 1 / 3], 0.8 + ch.dotted + Math.max(0, ch.dotted - 0.5) * 6);
      add([1 / 3, 2 / 3], ch.syncopation + 0.2);
      add([1 / 6, 1 / 6, 1 / 3, 1 / 3], Math.max(0, ch.density - 0.6));
      add([1 / 3, 1 / 6, 1 / 6, 1 / 3], Math.max(0, ch.density - 0.5) * 0.8);
      add([1 / 3, 1 / 3, 1 / 6, 1 / 6], Math.max(0, ch.density - 0.5) * 0.8);
      add([0.5, 0.5], ch.syncopation * 1.5); // duplet against the triple pulse
      if (twoLeft) { add([2], (1 - ch.density) * 1.4); add([1, 2 / 3, 1 / 3], 0.5); add([4 / 3, 2 / 3], ch.dotted + Math.max(0, ch.dotted - 0.5) * 6); }
    } else {
      if (b === 0) add([beats], Math.max(0, 0.3 - ch.density) * 12); // one note for the whole bar
      add([1], 1.2);
      add([0.5, 0.5], 0.6 + ch.density * 1.6);
      // A style that asks for dotted rhythms gets them: below 0.5 (the default range) nothing
      // changes, above it the dotted cells outweigh the plain eighths.
      add([0.75, 0.25], ch.dotted * 0.8 + Math.max(0, ch.dotted - 0.5) * 8);
      add([0.25, 0.75], ch.dotted * ch.syncopation + (ch.snap ?? 0) * 4); // the Scotch snap
      add([0.25, 0.25, 0.5], ch.density * ch.density * 0.8);
      add([0.5, 0.25, 0.25], ch.density * ch.density * 0.8);
      add([0.25, 0.25, 0.25, 0.25], Math.max(0, ch.density - 0.6) * 1.5);
      if (ch.triplets) add([1 / 3, 1 / 3, 1 / 3], 0.5 + ch.density * 0.5);
      if (twoLeft) {
        add([2], (1 - ch.density) * 1.4);
        add([1.5, 0.5], ch.dotted * 1.2 + Math.max(0, ch.dotted - 0.5) * 8);
        add([0.5, 1.5], ch.syncopation * 1.5);
        add([0.5, 1, 0.5], ch.syncopation * 2);
        add([1, 0.5, 0.5], 0.4);
        if (ch.triplets) add([2 / 3, 2 / 3, 2 / 3], 0.4);
      }
    }
    if (!cells.length) cells.push([[1], 1]);
    const chosen = weighted(rng, cells);
    out.push(...chosen);
    b = near(b + chosen.reduce((s, x) => s + x, 0)); // rounded: thirds must add up exactly
  }
  return out;
}

function contour(shape, bar, rng) {
  const x = bar / 3;
  switch (shape) {
    case 'arch': return Math.sin(Math.PI * Math.min(1, x * 1.15));
    case 'lateArch': return x < 0.7 ? x / 0.7 : 1 - (x - 0.7) / 0.3 * 0.8;
    case 'wave': return [0.3, 1, 0.2, 0.8][bar];
    case 'descend': return 1 - x;
    case 'ascend': return x;
    default: return 0.5 + (rng() - 0.5) * 0.2; // plateau
  }
}

// Pitch choice for one melody note: candidates from the scale (or the chord),
// weighted by distance from the previous note, the contour target and the character.
function choosePitch(rng, prev, allowedPcs, target, lastLeap, ch, pull = 6, window = null, strictWindow = false, noRepeat = false) {
  const cands = [];
  for (let p = MELODY_LOW; p <= MELODY_HIGH; p++) {
    if (!allowedPcs.includes(p % 12)) continue;
    const dist = Math.abs(p - prev);
    if (dist > 12) continue;
    if (dist === 0 && noRepeat) continue;
    let w;
    if (dist === 0) w = 0.3;
    else if (dist <= 2) w = 3;
    else if (dist <= 4) w = 1.4 * ch.leapiness;
    else if (dist <= 7) w = 0.6 * ch.leapiness;
    else w = 0.12 * ch.leapiness * ch.leapiness;
    if (lastLeap !== 0 && dist <= 2 && Math.sign(p - prev) === -Math.sign(lastLeap)) w *= 2.2;
    if (lastLeap !== 0 && dist > 4) w *= 0.3;
    w *= 1 / (1 + Math.abs(p - target) / pull);
    if (window && (p < window[0] || p > window[1])) w *= 0.03; // outside the phrase register
    cands.push([p, w]);
  }
  if (!cands.length) return prev;
  // Hard cap: never wander more than a fourth beyond the phrase register when something inside exists
  // (no margin at all in a cadence bar, where the window is centred on the next phrase start).
  const margin = strictWindow ? 0 : 5;
  const inside = window ? cands.filter(([p]) => p >= window[0] - margin && p <= window[1] + margin) : cands;
  return weighted(rng, inside.length ? inside : cands);
}

// Phrase-ending note: the goal pitch class in the octave closest to both the
// previous note and the start of the next phrase (never more than an octave away).
function endPitchFor(prev, nearPitch, goalPc, nextStart) {
  const all = [];
  for (let p = MELODY_LOW; p <= MELODY_HIGH; p++) if (p % 12 === goalPc) all.push(p);
  const ok = all.filter((p) => Math.abs(p - prev) <= 12 && (nextStart === undefined || Math.abs(p - nextStart) <= 12));
  let best = null, bestCost = Infinity;
  for (const p of (ok.length ? ok : all)) {
    const a = Math.abs(p - prev), b = Math.abs(p - nearPitch);
    const cost = Math.max(a, b) * 2 + a + b;
    if (cost < bestCost) { bestCost = cost; best = p; }
  }
  return best;
}

// Pitch class to end a phrase on: a chord tone that steps into the next phrase's first note.
// The leading tone is kept for the cases where it actually resolves upward.
function endPcFor(rng, chord, nextPc, leadingPc, tonicPc) {
  const cands = chord.pcs.map((pc) => {
    const d = Math.min((pc - nextPc + 12) % 12, (nextPc - pc + 12) % 12);
    let w = d === 1 || d === 2 ? 3.5 : d === 0 ? 1.6 : 0.6;
    if (pc === leadingPc && nextPc !== tonicPc) w *= 0.25;
    return [pc, w];
  });
  return weighted(rng, cands);
}

function snapToChord(pitch, chord, prevOut) {
  if (chord.pcs.includes(pitch % 12)) return pitch;
  const cands = [];
  for (let p = MELODY_LOW; p <= MELODY_HIGH; p++) if (chord.pcs.includes(p % 12)) cands.push(p);
  const ok = cands.filter((p) => Math.abs(p - prevOut) <= 12);
  return (ok.length ? ok : cands).reduce((a, b) => (Math.abs(b - pitch) < Math.abs(a - pitch) ? b : a));
}

function nearestScaleStep(scale, pitch, dir) {
  for (let p = pitch + dir; p > MELODY_LOW - 3 && p < MELODY_HIGH + 3; p += dir) if (scale.includes(((p % 12) + 12) % 12)) return p;
  return pitch + dir * 2;
}

// Walk n steps up or down the scale from a pitch.
function stepBy(scale, pitch, steps) {
  let p = pitch;
  const dir = Math.sign(steps);
  for (let k = 0; k < Math.abs(steps); k++) p = nearestScaleStep(scale, p, dir);
  return p;
}

// The head motif (flag `motif`, hidden - see FLAGS): the figure the piece is about, stated in the
// first bar, sequenced in the second, repeated by every parallel consequent and every return of A.
//
// Its character is drawn per piece rather than fixed. A motif that always opened with a leap gave
// every piece the same gesture: different notes, one rhetoric. What makes a piece memorable is
// that it repeats its own figure, not that every piece repeats the same kind of figure.
const MOTIF_KINDS = [
  ['leap', 3],   // one wide interval, the rest steps
  ['step', 3],   // no leap at all: the identity is the rhythm and the shape
  ['turn', 2.5], // around one note, the way an ornament turns
  ['run', 1.5],  // a scale in one direction
  ['call', 2],   // a note said twice, then a move away from it
];
function makeHeadMotif(rng, ctx, rhythm, startPitch) {
  const n = rhythm.length;
  if (n < 2 || n > 8) return null;
  const kind = weighted(rng, MOTIF_KINDS);
  const step = () => pick(rng, [1, 1, 2, -1, -1, -2]);
  const degrees = [0];
  let cur = 0;
  if (kind === 'leap') {
    const at = 1 + Math.floor(rng() * Math.max(1, n - 1));
    for (let i = 1; i < n; i++) { cur += i === at ? pick(rng, [3, 4, 5, 6, 7, -3, -4, -5]) : step(); degrees.push(cur); }
  } else if (kind === 'run') {
    const dir = chance(rng, 0.55) ? 1 : -1;
    for (let i = 1; i < n; i++) { cur += dir * (chance(rng, 0.8) ? 1 : 2); degrees.push(cur); }
  } else if (kind === 'turn') {
    const dir = chance(rng, 0.5) ? 1 : -1;
    const shape = [dir, 0, -dir, 0, dir, 0];
    for (let i = 1; i < n; i++) degrees.push(shape[(i - 1) % shape.length]);
  } else if (kind === 'call') {
    const away = pick(rng, [2, 3, 4, -2, -3]);
    for (let i = 1; i < n; i++) { cur = i === 1 ? 0 : i === 2 ? away : cur + step(); degrees.push(cur); }
  } else {
    for (let i = 1; i < n; i++) { cur += step(); degrees.push(cur); }
  }
  const pitches = degrees
    .map((d) => Math.max(-6, Math.min(7, d)))
    .map((d) => Math.max(MELODY_LOW, Math.min(MELODY_HIGH, stepBy(ctx.scale, startPitch, d))));
  return { rhythm, pitches, head: true, kind };
}

// The nearest chord tone other than `prev`, looking first the way `dir` points, within a fifth:
// where a copied or sequenced note would repeat the one before it once too often.
function stepOff(prev, chord, dir = 1) {
  for (let d = 1; d <= 7; d++) {
    for (const q of [prev + dir * d, prev - dir * d]) if (q >= MELODY_LOW && q <= MELODY_HIGH && chord.pcs.includes(((q % 12) + 12) % 12)) return q;
  }
  return prev;
}

// Which way a note outside the home scale wants to go. The seventh of a dominant and the notes a
// borrowed chord brings in are lowered notes and fall; the third of a dominant is a raised
// leading note and rises. Played any other way they sound like a slip.
function tendency(pc, chord, scale) {
  return isRaised(pc, chord, scale) ? +1 : -1;
}
// The nearest chord tone that belongs to the scale, so a snap never lands on a chromatic note.
function snapToDiatonicChordTone(pitch, chord, scale, prev) {
  const pcs = chord.pcs.filter((pc) => scale.includes(pc));
  return pcs.length ? snapToChord(pitch, { pcs }, prev) : snapToChord(pitch, chord, prev);
}

// The note that steps into a phrase's goal note: 2-1, 7-1, 5-1, 3-1 are how cadences are sung.
function penultimateFor(rng, goal, chord, prev) {
  const cands = [[goal + 2, 4], [goal - 1, 3], [goal + 1, 1], [goal - 5, 1.5], [goal + 7, 1.2], [goal - 3, 1], [goal - 4, 1]]
    .filter(([p]) => p >= MELODY_LOW && p <= MELODY_HIGH && chord.pcs.includes(p % 12) && Math.abs(p - prev) <= 12);
  return cands.length ? weighted(rng, cands) : null;
}

const sameRhythm = (a, b) => !!a && !!b && a.length === b.length && a.every((d, i) => Math.abs(d - b[i]) < 1e-6);

// A rhythmic plan drawn once per piece: a motif bar, a variant of it and a contrasting bar.
// Phrases are laid out [a, a or a', b, cadence], so the ear hears one idea instead of four.
function drawRhythmPlan(rng, ctx) {
  const { beats, ch, minDur, compound, swing } = ctx;
  const a = makeBarRhythm(rng, beats, ch, false, minDur, compound, swing);
  return { a, a2: varyRhythm(rng, a, minDur), b: makeBarRhythm(rng, beats, ch, false, minDur, compound, swing) };
}
function varyRhythm(rng, cells, minDur) {
  const out = [...cells];
  const splittable = out.map((d, i) => [d, i]).filter(([d]) => d / 2 >= minDur - 1e-6 && d >= 0.5);
  if (splittable.length && chance(rng, 0.7)) {
    const [d, i] = pick(rng, splittable);
    out.splice(i, 1, d / 2, d / 2);
    return out;
  }
  for (let i = 0; i + 1 < out.length; i++) if (Math.abs(out[i] - out[i + 1]) < 1e-6) { out.splice(i, 2, out[i] * 2); return out; }
  return out;
}

// An upbeat into a phrase: a step or two leading into the downbeat.
function drawPickup(rng, ctx, chance0) {
  if (!chance(rng, chance0)) return null;
  const opts = ctx.compound ? [[1 / 3], [1 / 6, 1 / 6], [1 / 3, 1 / 3]] : [[1], [0.5, 0.5], [0.5], [0.25, 0.25, 0.5]];
  const usable = opts.filter((c) => Math.min(...c) >= ctx.minDur - 1e-6);
  return usable.length ? pick(rng, usable) : null;
}

// Melody for a four-bar phrase (times relative to the phrase start).
function generatePhrase(rng, ctx, bars, opts) {
  const { beats, scale, ch, compound } = ctx;
  const notes = [];
  const rhythms = [];
  let prev = opts.startPitch;
  let lastLeap = 0;
  let prevNct = false;
  let run = opts.startRun ?? 0; // how many notes in a row before this one said the same pitch
  const limit = ctx.repeatLimit ?? 1;
  // Set after a note outside the home scale: the next note goes that way, by step. A phrase resumed
  // after copied bars (the parallel consequent) inherits it from the note it starts on.
  let resolveDir = 0;
  if ((opts.fromBar ?? 0) > 0 && opts.startPitch !== undefined && !ctx.blues) {
    const startPc = ((opts.startPitch % 12) + 12) % 12;
    if (!scale.includes(startPc)) resolveDir = tendency(startPc, chordAt(bars[opts.fromBar - 1], beats - 1e-3), scale);
  }
  const anchor = opts.anchor ?? opts.startPitch;
  const base = anchor - Math.round(ch.range * 0.3);
  const window = [anchor - 7, anchor + ch.range + 4];
  const shape = opts.shape ?? ch.shapes[0];
  const fromBar = opts.fromBar ?? 0;
  const peak = opts.peak, peakBar = opts.peakBar ?? -1;
  let motif = opts.motif ?? null;

  for (let bar = fromBar; bar < 4; bar++) {
    const segments = bars[bar];
    const cadence = bar === 3;
    let rhythm;
    if (opts.rhythms && opts.rhythms[bar]) rhythm = opts.rhythms[bar];
    else if (bar === 1 && rhythms[0] && chance(rng, ch.motifRepeat)) rhythm = rhythms[0];
    else if (bar === 2 && rhythms[0] && chance(rng, ch.motifRepeat * 0.5)) rhythm = rhythms[0];
    else rhythm = makeBarRhythm(rng, beats, ch, cadence, ctx.minDur, compound, ctx.swing);
    rhythms[bar] = rhythm;

    // One high note per period: every other bar stays a third below it, so the climax is a climax.
    const hi = peak === undefined ? window[1] : bar === peakBar ? peak : Math.min(window[1], peak - 3);
    const barWindow = [window[0], Math.max(window[0] + 5, hi)];
    let target = base + Math.round(contour(shape, bar, rng) * ch.range) - (opts.endLow && bar === 3 ? 2 : 0);
    if (bar === peakBar) target = peak;
    if (cadence && opts.endNear !== undefined) target = opts.endNear;
    target = Math.max(barWindow[0], Math.min(target, barWindow[1]));

    // A cadence is planned backwards: the goal note first, then the note that steps into it.
    const goalPc = opts.endPc !== undefined ? opts.endPc : chordAt(segments, beats - 1e-3).pcs[0];
    let goal = null, penult = null;
    if (cadence) {
      goal = endPitchFor(prev, opts.endNear ?? prev, goalPc, opts.nextStart);
      // The penultimate note sounds where it sounds: in a bar written 'I64 V' that is usually the
      // first half, and a leading tone drawn from the V there sits a semitone against the tonic
      // in the 6/4. So it is chosen from the chord under its own onset.
      if (rhythm.length > 1) {
        const under = chordAt(segments, Math.max(0, beats - rhythm[rhythm.length - 1] - rhythm[rhythm.length - 2]));
        penult = penultimateFor(rng, goal, ctx.blues ? under : melodyChord(under, scale), prev);
      }
    }

    // When the motif's rhythm comes back, its shape comes with it: a sequence, not a new bar.
    // The phrase opens with the motif only where the opening bar has the motif's rhythm; a phrase
    // resumed from its third bar (the parallel consequent) is not an opening.
    const headFirst = motif && motif.head && bar === fromBar && !cadence && sameRhythm(rhythm, motif.rhythm) && motif.pitches.length === rhythm.length;
    const cand = !headFirst && !cadence && motif && sameRhythm(rhythm, motif.rhythm) && motif.pitches.length === rhythm.length;
    const seqRoll = cand ? chance(rng, 0.8) : false;
    const seq = headFirst || (cand && (motif.head || seqRoll)) ? motif : null;
    const shift = !seq ? 0
      : seq.head && bar === fromBar && opts.fixedStart ? opts.startPitch - seq.pitches[0]
      : [-5, -4, -3, -2, 2, 3, 4, 5].reduce((a, b) => (Math.abs(seq.pitches[0] + b - target) < Math.abs(seq.pitches[0] + a - target) ? b : a));

    let t = 0;
    rhythm.forEach((dur, i) => {
      const chord = chordAt(segments, t);
      const strong = isStrong(t, beats) || (segments.length > 1 && Math.abs(t - segments[1].start) < 1e-6);
      const isFirst = bar === fromBar && i === 0 && opts.fixedStart;
      const isLast = cadence && i === rhythm.length - 1;
      const isPenult = cadence && penult !== null && i === rhythm.length - 2;
      let pitch;
      const mel = ctx.blues ? chord : melodyChord(chord, scale);
      if (isFirst) pitch = snapToChord(prev, mel, prev);
      else if (isLast) pitch = Math.abs(goal - prev) <= 12 ? goal : endPitchFor(prev, opts.endNear ?? prev, goalPc, opts.nextStart);
      else if (isPenult && Math.abs(penult - prev) <= 12) pitch = penult;
      else if (seq) {
        // A sequence is transposed inside the key, not chromatically.
        let p = seq.pitches[i] + shift;
        const seqDir = Math.sign((seq.pitches[i + 1] ?? seq.pitches[i]) - seq.pitches[i]) || 1;
        const sc = ctx.blues ? scale : melodyScale(chord, scale);
        // A leap belongs between chord tones, on both ends of it: that is what keeps the motif's
        // jump from sounding like a wrong note.
        const nextP = i + 1 < seq.pitches.length ? seq.pitches[i + 1] + shift : null;
        const leaps = Math.abs(p - prev) > 2 || (nextP !== null && Math.abs(nextP - p) > 2);
        const meantToMove = seq.head && i > 0 && seq.pitches[i] !== seq.pitches[i - 1]; // the flag's motif only: the old sequences stay as they were
        if (strong || leaps) {
          p = snapToChord(p, mel, prev);
          if (meantToMove && p === prev) {
            // The nearest chord tone in the direction the motif was going, if there is one.
            const dir = Math.sign(seq.pitches[i] - seq.pitches[i - 1]);
            for (let q = prev + dir; Math.abs(q - prev) <= 7; q += dir) if (mel.pcs.includes(((q % 12) + 12) % 12)) { p = q; break; }
          }
        }
        else if (!sc.includes(((p % 12) + 12) % 12)) {
          const up = nearestScaleStep(sc, p, +1), dn = nearestScaleStep(sc, p, -1);
          p = up - p <= p - dn ? up : dn;
        }
        while (p - prev > 12) p -= 12;
        while (prev - p > 12) p += 12;
        // A sequenced note may not stand on the note before it once too often either.
        if (p === prev && run >= limit) p = stepOff(prev, mel, seqDir);
        pitch = Math.max(MELODY_LOW, Math.min(MELODY_HIGH, p));
        // Parity with the free branch this note would otherwise have taken, so the rest of the
        // melody draws the same numbers with the flag on as off.
        if (seq.head && !seqRoll) { if (!(strong || prevNct)) rng(); rng(); }
      } else {
        // A note outside the chord is reached by step and resolves by step; that is what makes it
        // a passing or neighbour note instead of a wrong note.
        const wantChordTone = strong || prevNct || chance(rng, ch.chordToneBias);
        let allowed = wantChordTone ? mel.pcs : (ctx.blues ? scale : melodyScale(chord, scale));
        let stepwise = prevNct || !wantChordTone;
        let win = cadence && opts.nextStart !== undefined ? [opts.nextStart - 10, opts.nextStart + 10]
          : stepwise ? [prev - 2, Math.min(prev + 2, barWindow[1])] : barWindow;
        if (!ctx.blues && !(cadence && opts.nextStart !== undefined)) {
          if (resolveDir) {
            // The note before was outside the home scale: this one resolves it, a step in its
            // own direction, to a note the chord or the scale allows.
            const steps = [prev + resolveDir, prev + 2 * resolveDir].filter((q) => allowed.includes(((q % 12) + 12) % 12) || scale.includes(((q % 12) + 12) % 12));
            if (steps.length) { allowed = steps.map((q) => ((q % 12) + 12) % 12); win = [Math.min(...steps), Math.max(...steps)]; stepwise = true; }
          } else {
            // A note outside the home scale is only reached by step.
            const reachable = allowed.filter((pc) => scale.includes(pc) || [prev - 2, prev - 1, prev + 1, prev + 2].some((q) => ((q % 12) + 12) % 12 === pc));
            if (reachable.length) allowed = reachable;
          }
          // A note that lasts into the next chord of the bar has to suit that chord too: held a
          // semitone from a chromatic tone that arrives under it (B over a borrowed iv, G over
          // V of V) it sours the moment the harmony changes.
          const later = segments.filter((s) => s.start > t + 1e-6 && s.start < t + dur - 1e-6);
          if (later.length) {
            const foreign = later.flatMap((s) => s.pcs.filter((pc) => !scale.includes(pc)));
            const safe = allowed.filter((pc) => !foreign.some((f) => pc === f || pc === (f + 1) % 12 || pc === (f + 11) % 12));
            if (safe.length) allowed = safe;
          }
        }
        const tgt = cadence && penult !== null ? penult : target;
        // The same note again: allowed as a pair, and past that only where a repeat is a figure,
        // at a phrase's opening (an upbeat said twice) or, in a dance, when the rhythm changes.
        const opening = bar === fromBar && i <= 2;
        const lastDur = notes.length ? notes[notes.length - 1].duration : -1;
        const noRepeat = run >= limit + (opening ? 1 : 0) || (run >= 1 && limit >= 2 && Math.abs(dur - lastDur) < 1e-6 && !opening);
        pitch = choosePitch(rng, prev, allowed, tgt, lastLeap, ch, cadence && opts.endNear !== undefined ? 2 : 6, win, stepwise || (cadence && opts.nextStart !== undefined), noRepeat);
      }
      prevNct = !chord.pcs.includes(((pitch % 12) + 12) % 12);
      resolveDir = !ctx.blues && !scale.includes(((pitch % 12) + 12) % 12) ? tendency(((pitch % 12) + 12) % 12, chord, scale) : 0;
      lastLeap = Math.abs(pitch - prev) > 4 ? pitch - prev : 0;
      notes.push({ time: near(bar * beats + t), duration: dur, pitch, strong, bar });
      run = pitch === prev ? run + 1 : 0;
      prev = pitch;
      t = near(t + dur);
    });
    if (bar === fromBar && !motif) motif = { rhythm, pitches: notes.filter((n) => n.bar === bar).map((n) => n.pitch) };
    // The motif is followed by a little silence: a figure with no air after it is a texture.
    if (motif && motif.head && bar === fromBar + 1) {
      const last = notes.filter((n) => n.bar === bar).pop();
      if (last && last.duration > ctx.minDur * 1.8) last.duration = Math.max(ctx.minDur, near(last.duration * 0.55));
    }
  }

  // A cadential trill runs at the speed of a trill (about ten notes a second), starts on the upper
  // auxiliary and closes with a turn. Too slow for that and it becomes a turn instead.
  if (opts.trill) {
    const last = notes[notes.length - 1];
    if (last.duration >= 2) {
      const seg = chordAt(bars[3], last.time - 3 * beats);
      const sc = ctx.blues ? scale : melodyScale(seg, scale);
      const upper = nearestScaleStep(sc, last.pitch, +1);
      const lower = nearestScaleStep(sc, last.pitch, -1);
      const step = Math.max(compound ? 1 / 12 : 1 / 8, near(0.085 * ctx.tempo / 60));
      // The resolution is a real note, not the tail of the shake: it needs its own length.
      const res = Math.max(2 * step, Math.min(1, last.duration * 0.3));
      const lowStart = near(last.duration - res - step);
      const body = [];
      let t = 0;
      for (let k = 0; ; k++) {
        const d = k < 2 ? near(step * 1.4) : step;
        if (t + d > lowStart + 1e-6) break;
        body.push([t, d, k % 2 ? last.pitch : upper]);
        t = near(t + d);
      }
      notes.pop();
      const orn = (time, duration, pitch, factor = 0.72) => notes.push({ time: near(last.time + time), duration, pitch, strong: false, bar: last.bar, ornament: true, ornFactor: factor });
      if (body.length >= 4 && step <= 0.34) {
        body.forEach(([bt, bd, bp], k) => orn(bt, k === body.length - 1 ? near(lowStart - bt) : bd, bp, 0.74 - 0.14 * (k / body.length)));
        orn(lowStart, step, lower);
        notes.push({ time: near(last.time + lowStart + step), duration: res, pitch: last.pitch, strong: true, bar: last.bar });
      } else {
        // Too slow for a trill: a turn instead, with the note held before and after it.
        const d = Math.max(compound ? 1 / 6 : 0.25, near(0.1 * ctx.tempo / 60));
        const tail = Math.max(2 * d, Math.min(1, last.duration * 0.3));
        const start = near(last.duration - 3 * d - tail);
        if (start >= d) {
          notes.push({ time: last.time, duration: start, pitch: last.pitch, strong: true, bar: last.bar });
          orn(start, d, upper); orn(near(start + d), d, last.pitch); orn(near(start + 2 * d), d, lower);
          notes.push({ time: near(last.time + start + 3 * d), duration: tail, pitch: last.pitch, strong: false, bar: last.bar });
        } else {
          notes.push({ ...last });
        }
      }
    }
  }
  return { notes, rhythms, endPitch: prev, startPitch: opts.startPitch, motif };
}

// Decorate a phrase that comes back: a passing tone inside a third, a turn on a long note.
// Strong-beat pitches and the cadence stay put so the theme is still the theme.
function varyPhrase(rng, ctx, phrase, amount = 2, keepBars = 0, bars = null) {
  const { scale, minDur } = ctx;
  // The note filled into a third belongs to the scale of the chord under it, which over a
  // secondary dominant is not the home scale.
  const scaleAt = (n) => (bars && !ctx.blues ? melodyScale(chordAt(bars[n.bar], n.time - n.bar * ctx.beats), scale) : scale);
  const src = phrase.notes;
  const out = [];
  let changed = 0;
  for (let i = 0; i < src.length; i++) {
    const n = src[i], nx = src[i + 1];
    const last = i >= src.length - 2;
    const gap = nx ? nx.pitch - n.pitch : 0;
    const eligible = !n.ornament && !last && changed < amount && nx && Math.abs(gap) >= 3 && Math.abs(gap) <= 4
      && n.duration / 2 >= minDur - 1e-6 && chance(rng, 0.55);
    // A reprise that decorates the hook is not a reprise of the hook (the draw above is still
    // spent, so the rest of the reprise varies the same way with the flag on as off).
    if (n.bar < keepBars) { out.push({ ...n }); continue; }
    if (eligible) {
      // Fill the third with the scale tone between the two notes.
      const mid = nearestScaleStep(scaleAt(n), n.pitch, Math.sign(gap));
      if (Math.abs(mid - n.pitch) <= 2 && mid !== nx.pitch) {
        out.push({ ...n, duration: n.duration / 2 });
        out.push({ ...n, time: near(n.time + n.duration / 2), duration: n.duration / 2, pitch: mid, strong: false });
        changed++;
        continue;
      }
    }
    if (!n.ornament && !last && changed < amount && n.duration >= 1.5 && n.duration / 3 >= minDur - 1e-6 && chance(rng, 0.45)) {
      // A turn on a long note: the note, its upper neighbour, the note again.
      const d = n.duration / 3;
      out.push({ ...n, duration: d });
      out.push({ ...n, time: near(n.time + d), duration: d, pitch: nearestScaleStep(scale, n.pitch, +1), strong: false, ornament: true });
      out.push({ ...n, time: near(n.time + 2 * d), duration: d, strong: false });
      changed++;
      continue;
    }
    out.push({ ...n });
  }
  return { ...phrase, notes: out };
}

// Parallel consequent: bars 1-2 copy the antecedent (snapped to the new harmony),
// bars 3-4 are new and lead to the requested ending.
function parallelConsequent(rng, ctx, bars, antecedent, opts = {}) {
  let prevOut = antecedent.endPitch;
  let runOut = 0; // how many copied notes in a row said the same pitch
  const limit = ctx.repeatLimit ?? 1;
  let pull = 0; // after a copied note outside the home scale: the way the next one must step
  const src = antecedent.notes.filter((n) => n.bar < 2);
  const copied = src.map((n, i) => {
    const chord = chordAt(bars[n.bar], n.time - n.bar * ctx.beats);
    const mel = ctx.blues ? chord : melodyChord(chord, ctx.scale);
    let pitch = n.pitch;
    if (pull && !n.ornament) {
      // The note before was chromatic: this one resolves it by step in its own direction, to a
      // chord tone or a scale note; the nearest such note replaces whatever was copied.
      const sc = ctx.blues ? ctx.scale : melodyScale(chord, ctx.scale);
      const step = [prevOut + pull, prevOut + 2 * pull].find((q) => mel.pcs.includes(((q % 12) + 12) % 12) || sc.includes(((q % 12) + 12) % 12));
      if (step !== undefined) pitch = step;
    }
    if (n.strong) pitch = snapToChord(pitch, mel, prevOut);
    else if (!chord.pcs.includes(pitch % 12) && !n.ornament) {
      // A weak note only survives under the new harmony when it is a real passing or neighbour
      // tone; otherwise it is pulled to the nearest chord tone.
      const nextPitch = src[i + 1]?.pitch;
      const passing = Math.abs(pitch - prevOut) <= 2 && (nextPitch === undefined || Math.abs(nextPitch - pitch) <= 2);
      // A passing note has to belong to the scale of the chord it passes over: a note the
      // antecedent borrowed from a secondary dominant is a wrong note over the plain chord.
      const inScale = (ctx.blues ? ctx.scale : melodyScale(chord, ctx.scale)).includes(((pitch % 12) + 12) % 12);
      if (!passing || !inScale) pitch = snapToChord(pitch, mel, prevOut);
    }
    // A copied note outside the home scale goes to the nearest chord tone that is in the scale
    // when it is lowered, or when it would now be reached by a leap.
    if (!ctx.blues && !ctx.scale.includes(((pitch % 12) + 12) % 12) && !n.ornament
      && (Math.abs(pitch - prevOut) > 2 || !isRaised(((pitch % 12) + 12) % 12, chord, ctx.scale))) {
      pitch = snapToDiatonicChordTone(pitch, chord, ctx.scale, prevOut);
    }
    // Snapping to a new harmony must not open a leap beyond an octave.
    if (Math.abs(pitch - prevOut) > 12) {
      const shifted = pitch + (pitch > prevOut ? -12 : 12);
      if (shifted >= MELODY_LOW && shifted <= MELODY_HIGH) pitch = shifted;
    }
    // A copy that lands on the note before it once too often steps off it, the way its
    // original moved.
    if (!n.ornament && pitch === prevOut && runOut >= limit) pitch = stepOff(prevOut, mel, Math.sign(n.pitch - (src[i - 1]?.pitch ?? n.pitch)) || 1);
    pull = !ctx.blues && !ctx.scale.includes(((pitch % 12) + 12) % 12) ? tendency(((pitch % 12) + 12) % 12, chord, ctx.scale) : 0;
    if (!n.ornament) runOut = pitch === prevOut ? runOut + 1 : 0;
    prevOut = pitch;
    return { ...n, pitch };
  });
  const startPitch = copied[copied.length - 1].pitch;
  const tail = generatePhrase(rng, ctx, bars, {
    startPitch, anchor: antecedent.startPitch, endLow: ctx.ch.endLowBias, fromBar: 2, shape: ctx.ch.shapes[1], startRun: runOut,
    motif: antecedent.motif, ...opts, nextStart: opts.nextStart ?? antecedent.startPitch,
  });
  return { notes: [...copied, ...tail.notes], endPitch: tail.endPitch, startPitch: antecedent.startPitch, motif: antecedent.motif };
}

// ---------------------------------------------------------------------------
// Accompaniment: a figuration drawn once per section.

const SUBDIV_NAMES = { 1: 'quarters', 2: 'eighths', 3: 'triplets', 4: 'sixteenths', 6: 'sixteenths' };
const COMPOUND_SUBDIV_NAMES = { 1: 'dotted quarters', 3: 'eighths', 6: 'sixteenths' };
const SHAPE_NAMES = { alberti: 'Alberti bass', updown: 'up and down', rising: 'rising', walk: 'wandering', pedal: 'bass pedal', sweep: 'two-octave sweep' };

// Rhythmic chord patterns (strike positions in pulses) per meter.
const RHYTHMIC = {
  4: [[[0, 0.5, 0.75, 1, 2, 2.5, 2.75, 3], 'dotted'], [[0, 1, 1.5, 2, 3, 3.5], 'snapped'], [[0, 0.75, 1, 1.5, 2, 2.75, 3, 3.5], 'march'], [[0, 1.5, 2, 3.5], 'syncopated'], [[0, 0.5, 1, 1.5, 2, 3], 'driving'], [[0, 1, 1.5, 2.5, 3], 'habanera'], [[0, 1.5, 3], 'tresillo', null, true],
    [[0, 1.5, 3], 'son clave', [1, 2], true], [[0, 1.5, 3.5], 'rumba clave', [1, 2], true], [[0, 1.5], 'charleston', null, true]],
  3: [[[0, 0.5, 0.75, 1, 1.5, 2, 2.5], 'polonaise'], [[0, 1, 1.5, 2], 'mazurka'], [[0, 0.5, 1, 2], 'snapped'], [[0, 1, 2, 2.5], 'pushed'], [[0, 0.5, 1, 1.5, 2, 2.5], 'driving']],
  2: [[[0, 2 / 3, 1, 5 / 3], 'tarantella'], [[0, 1 / 3, 1, 4 / 3], 'lilting'], [[0, 1 / 3, 2 / 3, 1, 5 / 3], 'galloping'], [[0, 1], 'rocking']],
};
// A dance has its own patterns: a style names the ones it plays, or draws from all of them.
// A pattern marked named-only (fourth element) is never drawn by a style that did not ask for it.
const rhythmPool = (style, beats) => {
  const pool = style.rhythms ? RHYTHMIC[beats].filter(([, n]) => style.rhythms.includes(n)) : RHYTHMIC[beats].filter((e) => !e[3]);
  return pool.length ? pool : RHYTHMIC[beats];
};
// Boogie patterns: chord-tone roles over eight shuffled steps (r = root, 3, 5, 6, b7, r8 = octave).
const BOOGIE = [
  [['r', '3', '5', '6', 'b7', '6', '5', '3'], 'classic'],
  [['r', '5', '6', '5', 'r', '5', '6', '5'], 'rocking'],
  [['r', '3', '5', '6', 'r8', '6', '5', '3'], 'climbing'],
  [['r', 'r8', 'b7', 'r8', '6', 'r8', '5', 'r8'], 'pedal-octave'],
  [['r', '5', 'b7', '5', '6', '5', '3', '5'], 'swaying'],
];
// Walking bass: four quarter notes per bar, the last one may approach the next chord.
const WALKING = [
  [['r', '3', '5', '6'], 'diatonic'],
  [['r', '5', '6', 'b7'], 'rising'],
  [['r', '3', '5', 'approach'], 'chromatic'],
  [['r', 'r8', 'b7', '5'], 'falling'],
];
const BLOCK = {
  swing: [[[0, 1, 2, 3], 'on every beat'], [[0, 2 / 3, 1, 5 / 3, 2, 8 / 3, 3, 11 / 3], 'shuffled'], [[2 / 3, 5 / 3, 8 / 3, 11 / 3], 'on the offbeat'], [[0, 2], 'sparse']],
  4: [[[0, 1, 2, 3], 'on every pulse'], [[0, 2], 'sparse'], [[0, 1.5, 3], 'syncopated'], [[0, 0.5, 2, 2.5], 'with a bounce'], [[0, 1, 2, 2.5, 3], 'with a push'], [[0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], 'repeated eighths']],
  3: [[[0, 1, 2], 'on every pulse'], [[0, 2], 'sparse'], [[0, 1.5], 'syncopated'], [[0, 1, 1.5, 2], 'with a push'], [[0, 0.5, 1, 1.5, 2, 2.5], 'repeated eighths']],
  2: [[[0, 1], 'on every pulse'], [[0], 'sparse'], [[0, 2 / 3, 1, 5 / 3], 'lilting'], [[0, 1 / 3, 2 / 3, 1, 4 / 3, 5 / 3], 'flowing']],
};

function drawFiguration(rng, style, tempo) {
  const beats = style.beats;
  const compound = beats === 2;
  const subdivs = compound ? [1, 3, 6] : [1, 2, 3, 4];
  const allowedSub = subdivs.filter((s) => (tempo / 60) * s <= LEFT_NOTES_PER_SEC);
  const kind = weighted(rng, Object.entries(style.kinds));
  // A style may pin the traits that make it recognisable (`held`, `wide`, `lowBass`, `subdiv`);
  // the defaults are what every style drew before those knobs existed.
  const fig = {
    kind, compound, held: chance(rng, style.held ?? 0.55), wide: chance(rng, style.wide ?? 0.4),
    lowBass: chance(rng, style.lowBass ?? 0.35), // bass an octave lower than usual
    accentBeat: style.accentBeat ?? 0,
    backbeat: !!style.backbeat,
    cadenceFill: weighted(rng, [['none', 3], ['block', 1], ['rest', 0.6], ['octave', 0.8]]), // what happens in the 4th bar of a phrase
    fill: chance(rng, style.fill ?? 0.6), // answer long melody notes with a short run
    swell: chance(rng, 0.3), // crescendo inside every bar
  };
  const subdivName = (s) => (compound ? COMPOUND_SUBDIV_NAMES[s] : SUBDIV_NAMES[s]);
  if (kind === 'broken') {
    const subWeights = allowedSub.map((s) => [s, style.subdiv?.[s] ?? (compound ? (s === 3 ? 4 : s === 6 ? 1 : 0.4) : (s === 1 ? 0.5 : s === 2 ? 3 : s === 3 ? 1.2 : 1.6))]);
    fig.subdiv = weighted(rng, subWeights);
    fig.shape = weighted(rng, Object.entries(style.shapes));
    const steps = beats * fig.subdiv;
    const minLen = 3; // a figure of two tones is an alternation, not a figure
    const lens = [3, 4, 6, 8].filter((l) => l >= minLen && l <= steps && (l === steps || steps % l === 0 || fig.shape === 'walk'));
    // A sweep only sweeps when it has the whole bar to climb.
    fig.cycleLen = fig.shape === 'sweep' ? Math.max(steps, minLen) : pick(rng, lens.length ? lens : [Math.max(steps, minLen)]);
    fig.cycle = makeCycle(rng, fig.shape, fig.cycleLen, minLen);
    fig.alternate = chance(rng, 0.35) ? makeCycle(rng, fig.shape, fig.cycleLen, minLen) : null; // second cycle on even bars
    fig.reverseEven = chance(rng, 0.25); // even bars run the cycle backwards
    fig.label = `broken chords in ${subdivName(fig.subdiv)} (${SHAPE_NAMES[fig.shape]}${fig.alternate ? ', alternating' : ''}${fig.reverseEven ? ', mirrored' : ''})`;
  } else if (kind === 'block') {
    const [strikes, name] = pick(rng, style.swing ? BLOCK.swing : BLOCK[beats]);
    fig.strikes = strikes;
    fig.bassEvery = chance(rng, 0.4);
    fig.rolled = chance(rng, (style.rubato ?? 0.5) >= 0.8 ? 0.6 : 0.25); // chords spread from the bottom
    fig.fourNote = chance(rng, 0.35);
    fig.label = `block chords ${name}${fig.rolled ? ', rolled' : ''}`;
  } else if (kind === 'bassChord') {
    fig.offbeat = !compound && chance(rng, 0.35);
    fig.march = beats === 4 && chance(rng, 0.5);
    fig.doublePulse = compound && chance(rng, 0.5); // bass on both pulses of a 6/8 bar
    fig.chordShort = chance(rng, style.chordShort ?? 0.6);
    fig.altBass = chance(rng, 0.45); // alternate root and fifth in the bass
    fig.skipChord = style.skipChord ?? (chance(rng, 0.25) ? pick(rng, [1, 2]) : 0); // leave one chord beat silent
    fig.label = `bass and chord${fig.offbeat ? ' on the offbeat' : ''}${fig.march ? ', march-like' : ''}${fig.altBass ? ', alternating bass' : ''}${fig.skipChord ? ', with rests' : ''}`;
  } else if (kind === 'octaves') {
    fig.subdiv = compound ? (allowedSub.includes(3) && chance(rng, 0.5) ? 3 : 1) : (allowedSub.includes(2) && chance(rng, 0.6) ? 2 : 1);
    fig.withChord = chance(rng, 0.6);
    fig.broken = chance(rng, 0.4); // alternate low and high octave instead of striking both
    fig.lineOffset = Math.floor(rng() * 5);
    fig.label = `${fig.broken ? 'broken octaves' : 'octaves'} in the bass in ${subdivName(fig.subdiv)}${fig.withChord ? ' with a chord' : ''}`;
  } else if (kind === 'boogie') {
    fig.pattern = Math.floor(rng() * BOOGIE.length);
    fig.octaves = chance(rng, 0.45);
    fig.label = `${BOOGIE[fig.pattern][1]} boogie bass${fig.octaves ? ' in octaves' : ''}`;
  } else if (kind === 'walking') {
    fig.pattern = Math.floor(rng() * WALKING.length);
    fig.withChord = chance(rng, 0.6);
    fig.label = `walking bass (${WALKING[fig.pattern][1]})${fig.withChord ? ' with offbeat chords' : ''}`;
  } else if (kind === 'rhythmic') {
    // A dance has its own pattern: a style names the ones it plays, or draws from all of them.
    const [strikes, name, even] = pick(rng, rhythmPool(style, beats));
    fig.strikes = strikes.filter((s) => s < beats);
    fig.strikesEven = even ? even.filter((s) => s < beats) : null; // a clave is two bars long
    fig.bassOnFirst = chance(rng, 0.7);
    fig.staccato = chance(rng, 0.5);
    fig.altBass = chance(rng, 0.5);
    fig.label = `${name} chord rhythm${fig.staccato ? ', staccato' : ''}`;
  } else {
    // pedalPoint: the bass holds through the bar while chords pulse above it.
    fig.pulse = compound ? pick(rng, [[1], [2 / 3, 4 / 3], [1 / 3, 2 / 3, 1, 4 / 3, 5 / 3]]) : beats === 4 ? pick(rng, [[1, 2, 3], [2], [1.5, 2.5, 3.5], [0.5, 1, 1.5, 2, 2.5, 3, 3.5]]) : pick(rng, [[1, 2], [1.5], [1, 1.5, 2, 2.5]]);
    fig.fifthAbove = chance(rng, 0.4); // pedal on root and fifth
    fig.label = `sustained bass${fig.fifthAbove ? ' with fifth' : ''} under pulsing chords`;
  }
  if (fig.held && (kind === 'broken' || kind === 'bassChord')) fig.label += ', pedal';
  if (fig.lowBass) fig.label += ', deep bass';
  if (fig.cadenceFill !== 'none') fig.label += `, ${{ block: 'block chord', rest: 'breath', octave: 'octave run' }[fig.cadenceFill]} at phrase ends`;
  fig.signature = JSON.stringify(fig);
  return fig;
}

// A variation of a figuration for a repeated section: same kind, one parameter changed.
function varyFiguration(rng, fig, style) {
  const copy = { ...fig };
  if (fig.kind === 'broken') {
    const roll = rng();
    if (roll < 0.4 && fig.cycleLen) { copy.shape = weighted(rng, Object.entries(style.shapes)); copy.cycle = makeCycle(rng, copy.shape, fig.cycleLen, 3); }
    else if (roll < 0.7) copy.held = !fig.held;
    else copy.wide = !fig.wide;
  } else if (fig.kind === 'block') { const [strikes] = pick(rng, BLOCK[style.beats]); copy.strikes = strikes; copy.rolled = chance(rng, 0.4); }
  else if (fig.kind === 'bassChord') copy.altBass = !fig.altBass;
  else if (fig.kind === 'rhythmic') { const [strikes, , even] = pick(rng, rhythmPool(style, style.beats)); copy.strikes = strikes.filter((s) => s < style.beats); copy.strikesEven = even ? even.filter((s) => s < style.beats) : null; copy.altBass = !fig.altBass; }
  else if (fig.kind === 'octaves') { copy.lineOffset = ((fig.lineOffset ?? 0) + 2) % 5; copy.broken = !fig.broken; }
  else copy.held = !fig.held;
  copy.label = fig.label + ' (varied)';
  copy.signature = JSON.stringify(copy);
  return copy;
}

// Cycle of chord-tone indices (-1 = bass) for a broken figuration.
function makeCycle(rng, shape, len, minDistinct = 3) {
  let cyc = [];
  if (shape === 'alberti') { const top = chance(rng, 0.5) ? 2 : 3; for (let i = 0; i < len; i++) cyc.push([0, top, 1, top][i % 4]); cyc[0] = -1; }
  else if (shape === 'updown') { const seq = [-1, 0, 1, 2, 3, 2, 1, 0]; for (let i = 0; i < len; i++) cyc.push(seq[i % seq.length]); }
  else if (shape === 'rising') { for (let i = 0; i < len; i++) cyc.push(i === 0 ? -1 : (i - 1) % 4); }
  else if (shape === 'pedal') { for (let i = 0; i < len; i++) cyc.push(i % 2 === 0 ? -1 : Math.floor(rng() * 3)); }
  else if (shape === 'sweep') { const seq = [-1, 0, 1, 2, 3, 4, 5, 4, 3, 2, 1, 0]; for (let i = 0; i < len; i++) cyc.push(seq[Math.floor(i * seq.length / Math.max(len, 1)) % seq.length]); }
  else { let idx = -1; for (let i = 0; i < len; i++) { cyc.push(idx); const step = pick(rng, [1, 1, 2, -1, -1, 0]); idx = Math.max(0, Math.min(3, idx + step)); } }
  // Too few different tones (e.g. bass and one chord tone alternating): fall back to an up-and-down sweep.
  if (new Set(cyc).size < Math.min(minDistinct, len)) { const seq = [-1, 0, 1, 2, 1]; cyc = []; for (let i = 0; i < len; i++) cyc.push(seq[i % seq.length]); }
  return cyc;
}

// Bass note for a chord. The root unless the chord name carries a figure (I64, ii6, V65...):
// an inversion chosen merely because it lies nearer the previous bass is a harmonic accident,
// and a fifth in the bass is a 6/4 chord, which only belongs where it is written.
function bassFor(chord, prevBass, forceRoot, low = 36) {
  const roles = forceRoot ? [[chord.pcs[0], 0]]
    : chord.bassRole !== undefined ? [[chord.pcs[chord.bassRole], 0]]
      : [[chord.pcs[0], 0], [chord.pcs[1], 5], [chord.pcs[2], 12]];
  const anchor = prevBass ?? low + 7;
  const lo = Math.max(24, low - 3), hi = low + 11; // a bass that creeps upward ends up inside the chord
  let best = null, bestCost = Infinity;
  for (const [pc, roleCost] of roles) {
    for (let p = lo; p <= hi; p++) {
      if (p % 12 !== pc) continue;
      let cost = Math.abs(p - anchor) + roleCost;
      if (p < low) cost += 2 * (low - p);
      if (p < 31) cost += 6; // never drift into the mud
      if (cost < bestCost) { bestCost = cost; best = p; }
    }
  }
  return best ?? nearestPc(anchor, roles[0][0], low, low + 11);
}

// Chord tones above the bass. The floor is C3 whatever the bass does: thirds below C3 are mud on
// a real piano, so a deep bass gets a wider gap rather than a lower chord.
const CHORD_FLOOR = 48;
// One hand: how many keys it holds at once and how far apart they may be (an octave is within
// every adult's reach; a ninth or a tenth is not), and how far apart the notes of a roll are.
const HAND_SPAN = 12, FINGERS = 5, ROLL_STEP = 1 / 24;
// How many times in a row the melody may say the same note, beyond the first: a pair is a
// figure, a third repeat in the middle of a cantabile phrase is a melody that got stuck. A
// dance or a march repeats a note as a rhythm and may go to three; minimal music lives on it.
const REPEAT_RUN = { minimal: 4, march: 2, polonaise: 2, tarantella: 2, mazurka: 2, ragtime: 2, blues: 2, tango: 2 };
const repeatLimitOf = (styleKey) => REPEAT_RUN[styleKey] ?? 1;
function midVoicing(chord, bass, span, bassLow = 36) {
  const from = Math.max(bass + 4, CHORD_FLOOR);
  const out = [];
  for (let p = from; p <= from + span; p++) if (chord.pcs.includes(p % 12)) out.push(p);
  return out;
}

// Accompaniment for one chord segment. `barInPhrase` is 0..3, `barIndex` counts bars globally.
function accompanySegment(fig, chord, segStart, segLen, beats, rng, state, barInPhrase, barIndex) {
  const notes = [];
  const push = (t, dur, pitch, vel) => { const n0 = { time: near(segStart + t), duration: Math.max(0.1, dur), pitch, velocity: Math.min(1, Math.max(0.05, vel)), hand: 'left' }; notes.push(n0); return n0; };
  const bassLow = fig.lowBass ? 31 : 36;
  const bass = bassFor(chord, state.prevBass, state.forceRoot, bassLow);
  state.prevBass = bass;
  // Register reaction: keep the chord below the melody's lowest note in this bar.
  const ceiling = state.melodyLow != null ? state.melodyLow - 3 : 99;
  state.ceiling = Math.max(ceiling, CHORD_FLOOR + 7); // the guards must not be boxed in by a low melody
  state.melodyCeiling = ceiling; // ...but they never climb above it
  const span = fig.shape === 'sweep' ? 24 : fig.wide ? 19 : 12;
  let mid = midVoicing(chord, bass, span, bassLow).filter((p) => p <= ceiling);
  if (mid.length < 3) mid = midVoicing(chord, bass, Math.max(span, 19), bassLow).filter((p) => p <= ceiling);
  if (mid.length < 3) {
    // Under a low melody the voicing gets squeezed; reach down to the chord floor rather than
    // shrink to two tones, which would turn any figure into an alternation.
    const low2 = [];
    for (let p = CHORD_FLOOR; p <= ceiling; p++) if (chord.pcs.includes(p % 12) && p > bass) low2.push(p);
    if (low2.length >= 3) mid = low2;
  }
  if (mid.length < 3) {
    // Nothing fits under the melody at the usual height: reach further down, and at worst up to the
    // melody's own lowest note. Crossing above it is always worse than a low or close voicing.
    const cap = ceiling + 2; // never in unison with the melody
    for (const floorAt of [bass + 3, bass + 1, 40]) {
      const v = [];
      for (let p = Math.max(floorAt, 36); p <= cap; p++) if (chord.pcs.includes(p % 12)) v.push(p);
      if (v.length >= 3) { mid = v; break; }
      if (v.length > mid.length) mid = v;
    }
  }
  if (!mid.length) mid = midVoicing(chord, bass, 19, bassLow);
  // The piece's own inversion for its chord figures: pieces in one key all began on the tonic
  // triad in root position in one register, and sounded like one piece starting over.
  const chordNotes = invert(mid.slice(0, fig.fourNote ? 4 : 3), state.voicingTurn ?? 0, ceiling);
  // Complementary density: thin out under a busy melody, add motion under a sparse one.
  const busy = (state.melodyOnsets ?? 0) >= beats * 2;
  const sparse = (state.melodyOnsets ?? 0) > 0 && state.melodyOnsets <= 2 && barInPhrase !== 3;
  const onPulse = (s) => isInt(s) || (fig.compound && isInt(s * 3));
  const fifthBass = nearestPc(bass, chord.pcs[2], bassLow, bassLow + 11);
  const tone = (idx) => (idx < 0 ? bass : mid[idx % mid.length]);
  const accent = (t) => {
    let a = isInt(t) && Math.round(t) === 0 ? 1.15 : isInt(t) ? 1 : 0.88;
    if (fig.accentBeat && isInt(t) && Math.round(t) === fig.accentBeat) a = 1.6;
    if (fig.backbeat && isInt(t) && Math.round(t) % 2 === 1) a *= 1.2;
    if (fig.swell) a *= 0.85 + 0.3 * (t / segLen);
    return a;
  };
  const even = barIndex % 2 === 1;

  // Phrase-end fills replace the normal pattern in the last bar of a phrase.
  if (barInPhrase === 3 && fig.cadenceFill !== 'none' && segStart % beats === 0) {
    if (fig.cadenceFill === 'block') {
      push(0, segLen, bass, 0.55); chordNotes.forEach((p) => push(0, segLen, p, 0.4));
      return limitRepeats(notes, chord, state, bassLow);
    }
    if (fig.cadenceFill === 'rest') {
      push(0, Math.min(1, segLen), bass, 0.5); chordNotes.forEach((p) => push(0, Math.min(1, segLen), p, 0.35));
      return limitRepeats(notes, chord, state, bassLow);
    }
    if (fig.cadenceFill === 'octave') {
      // An upward chord-tone run into the next chord: distinct pitches, not two notes alternating.
      const unit = fig.compound ? 1 / 3 : 0.5;
      const steps = Math.round(segLen / unit);
      const tones = [bass, ...midVoicing(chord, bass, 22, bassLow)].filter((p, i, a) => a.indexOf(p) === i && p <= ceiling);
      for (let i = 0; i < steps; i++) {
        let p = tones[Math.min(i, tones.length - 1)];
        if (i === steps - 1 && state.nextBass != null && tones.length > 1) {
          const goal = state.nextBass + 12;
          p = tones.reduce((a, b) => (Math.abs(b - goal) < Math.abs(a - goal) ? b : a));
        }
        push(i * unit, unit * 0.9, p, 0.42 + 0.02 * i);
      }
      return limitRepeats(notes, chord, state, bassLow);
    }
  }

  if (fig.kind === 'broken' && mid.length < 3) {
    // Squeezed under a low melody: a running figure would hammer two tones, so the texture thins
    // to a held chord for this bar instead.
    push(0, segLen, bass, 0.5 * accent(0));
    mid.forEach((p) => push(0, segLen, p, 0.34 * accent(0)));
  } else if (fig.kind === 'broken') {
    let subdiv = fig.subdiv;
    let cycle = fig.alternate && even ? fig.alternate : fig.cycle;
    if (fig.reverseEven && even) cycle = [cycle[0], ...cycle.slice(1).reverse()];
    if (busy && subdiv >= 2) { subdiv = subdiv === 3 ? 1 : subdiv / 2; cycle = cycle.filter((_, i) => i % 2 === 0); }
    const step = 1 / subdiv;
    const steps = Math.round(segLen * subdiv);
    for (let i = 0; i < steps; i++) {
      const t = i * step;
      const idx = cycle[i % cycle.length];
      const dur = fig.held ? segLen - t : step * 0.95;
      push(t, dur, tone(idx), (idx < 0 ? 0.5 : 0.36) * accent(t) + rng() * 0.04);
    }
  } else if (fig.kind === 'block') {
    const strikes = thinned(fig.strikesEven && barIndex % 2 === 1 ? fig.strikesEven : fig.strikes, segLen, busy, onPulse);
    // Chords struck many times in a bar travel through inversions instead of standing still.
    const travel = strikes.length >= 5 ? [0, 0, 1, 1, 2, 2, 1, 1] : strikes.length >= 3 ? [0, 1, 2, 1] : [0];
    strikes.forEach((s, i) => {
      const nextT = strikes[i + 1] ?? segLen;
      const dur = fig.held ? nextT - s : Math.min(0.9, nextT - s);
      if (i === 0 || fig.bassEvery) push(s, dur, fig.bassEvery && i % 2 === 1 ? fifthBass : bass, 0.5 * accent(s));
      const voicing = invert(chordNotes, travel[(i + (even ? 2 : 0)) % travel.length], ceiling);
      const wide = voicing[voicing.length - 1] - bass > 16;
      voicing.forEach((p) => { const n0 = push(s, dur, p, 0.36 * accent(s) + rng() * 0.04); if (fig.rolled || wide) n0.spread = true; });
      if ((fig.rolled || wide) && (i === 0 || fig.bassEvery)) notes.filter((x) => Math.abs(x.time - (segStart + s)) < 1e-6).forEach((x) => { x.spread = true; });
    });
  } else if (fig.kind === 'bassChord') {
    const unit = fig.compound ? 1 / 3 : 1;
    const bassBeats = fig.compound ? (fig.doublePulse && segLen >= 2 ? [0, 1] : [0]) : fig.march && segLen >= 4 ? [0, 2] : [0];
    if (busy) fig = { ...fig, offbeat: false, chordShort: true };
    const chordBeats = [];
    for (let b = 0; b < segLen - 1e-6; b = near(b + unit)) {
      if (bassBeats.some((x) => Math.abs(x - b) < 1e-6)) { if (fig.offbeat && b + 0.5 < segLen) chordBeats.push(b + 0.5); }
      else chordBeats.push(fig.offbeat && b + 0.5 < segLen ? b + 0.5 : b);
    }
    bassBeats.forEach((b, i) => push(b, fig.held ? segLen - b : 1.2 * unit, fig.altBass && (i % 2 === 1 || (bassBeats.length === 1 && even)) ? fifthBass : bass, 0.55 * accent(b)));
    chordBeats.forEach((b, i) => { if (fig.skipChord && (i + 1) % (fig.skipChord + 1) === 0) return; chordNotes.forEach((p) => { const n0 = push(b, fig.chordShort ? 0.45 * unit : 0.9 * unit, p, 0.33 * accent(b) + rng() * 0.04); if (fig.chordShort) n0.staccato = true; }); });
  } else if (fig.kind === 'octaves') {
    // Octaves follow a bass line (root, fifth, third, octave) instead of hammering one pitch;
    // the last step approaches the next chord's bass from the nearest chord tone.
    const step = 1 / fig.subdiv;
    const steps = Math.round(segLen * fig.subdiv);
    const low = bass - 12 >= 24 ? bass - 12 : bass;
    const lo = Math.max(24, low - 6);
    const third = nearestPc(low, chord.pcs[1], lo, lo + 11);
    const fifth = nearestPc(low, chord.pcs[2], lo, lo + 11);
    const lines = [[low, low, fifth, low], [low, fifth, low + 12, fifth], [low, third, fifth, low + 12], [low, low + 12, fifth, low], [low, fifth, third, low]];
    const line = lines[(barIndex + (fig.lineOffset ?? 0)) % lines.length];
    for (let i = 0; i < steps; i++) {
      const t = i * step;
      let p = line[i % line.length];
      if (i === steps - 1 && state.nextBass !== null && state.nextBass !== undefined && steps > 1) {
        const cands = [low, third, fifth, low + 12].filter((c) => c !== p);
        p = cands.reduce((a, b) => (Math.abs(b - state.nextBass) < Math.abs(a - state.nextBass) ? b : a));
      }
      if (fig.broken) push(t, step * 0.9, i % 2 ? p + 12 : p, 0.46 * accent(t));
      else { push(t, step * 0.9, p, 0.48 * accent(t)); push(t, step * 0.9, p + 12, 0.42 * accent(t)); }
    }
    if (fig.withChord) chordNotes.forEach((p) => push(0, fig.held ? segLen : 1, p, 0.3));
  } else if (fig.kind === 'boogie' || fig.kind === 'walking') {
    const root = nearestPc(bass, chord.pcs[0], bassLow, bassLow + 11);
    const isMinor = chord.quality === 'min7' || chord.quality === 'min';
    const roleMap = { r: root, 3: root + (isMinor ? 3 : 4), 5: root + 7, 6: root + 9, b7: root + 10, r8: root + 12 };
    if (fig.kind === 'boogie') {
      const roles = BOOGIE[fig.pattern][0];
      const times = [0, 2 / 3, 1, 5 / 3, 2, 8 / 3, 3, 11 / 3].filter((t) => t < segLen);
      times.forEach((t, i) => {
        const p = roleMap[roles[i % roles.length]];
        const vel = (isInt(t) ? 0.5 : 0.4) * accent(t);
        push(t, isInt(t) ? 0.6 : 0.3, p, vel);
        if (fig.octaves) push(t, isInt(t) ? 0.6 : 0.3, p + 12, vel * 0.85);
      });
    } else {
      const roles = WALKING[fig.pattern][0];
      for (let b = 0; b < segLen; b++) {
        let p = roleMap[roles[b % roles.length]];
        if (roles[b % roles.length] === 'approach' || (b === segLen - 1 && state.nextBass != null && chance(rng, 0.5))) {
          const target = state.nextBass ?? root;
          p = target === root ? root + 7 : target + (target > root ? -1 : 1);
        }
        push(b, 0.95, p, 0.5 * accent(b));
        if (fig.withChord && b + 2 / 3 < segLen) chordNotes.forEach((c) => push(b + 2 / 3, 0.3, c, 0.28 * accent(b)));
      }
    }
  } else if (fig.kind === 'rhythmic') {
    const strikes = thinned(fig.strikesEven && barIndex % 2 === 1 ? fig.strikesEven : fig.strikes, segLen, busy, onPulse);
    const base = barIndex % 3; // the inversion changes every bar
    strikes.forEach((s, i) => {
      const nextT = strikes[i + 1] ?? segLen;
      const dur = fig.staccato ? Math.min(0.3, nextT - s) : nextT - s;
      if (i === 0 && fig.bassOnFirst) push(s, fig.held ? segLen : dur, even && fig.altBass ? fifthBass : bass, 0.55 * accent(s));
      const voicing = invert(chordNotes, strikes.length >= 5 ? (base + [0, 0, 1, 1, 2, 1, 0, 1][i % 8]) % 3 : base, ceiling);
      voicing.forEach((p) => { const n0 = push(s, dur, p, 0.36 * accent(s) + rng() * 0.04); if (fig.staccato) n0.staccato = true; });
    });
  } else {
    // pedalPoint
    push(0, segLen, bass, 0.52);
    if (fig.fifthAbove) push(0, segLen, fifthBass > bass ? fifthBass : fifthBass + 12, 0.4);
    const voicings = [chordNotes, invert(chordNotes, 1, ceiling), invert(chordNotes, 2, ceiling), invert(chordNotes, 1, ceiling)];
    thinned(fig.pulse, segLen, busy, onPulse).forEach((s, i) => voicings[(i + barIndex) % voicings.length].forEach((p) => push(s, fig.held ? segLen - s : 0.6, p, 0.3 * accent(s) + rng() * 0.03)));
  }
  // Under a sparse melody a static texture answers with a short run of chord tones on the last pulse.
  if (sparse && fig.fill && ['block', 'bassChord', 'rhythmic', 'pedalPoint'].includes(fig.kind) && segLen >= 2) {
    const unit = fig.compound ? 1 / 3 : 0.5;
    const tones = even ? [...mid].reverse() : mid;
    for (let k = 0; k < 2; k++) push(segLen - 1 + k * unit, unit * 0.9, tones[k % tones.length], 0.34 + 0.03 * k);
  }
  return limitRepeats(notes, chord, state, bassLow);
}

// Strike positions inside a segment, reduced to the pulses under a busy melody (never empty).
function thinned(strikes, segLen, busy, onPulse) {
  const inSeg = strikes.filter((s) => s < segLen);
  if (!busy) return inSeg;
  const kept = inSeg.filter(onPulse);
  return kept.length ? kept : inSeg.slice(0, 1);
}

// Chord voicing with the lowest note moved up an octave `n` times.
function invert(voicing, n, ceiling = 999) {
  let v = [...voicing].sort((a, b) => a - b);
  for (let i = 0; i < n; i++) v = [...v.slice(1), v[0] + 12].sort((a, b) => a - b);
  v = [...new Set(v)]; // a wide voicing can land on an existing pitch: never double it
  // An inversion that climbs over the melody is voice crossing, not a variation: the whole voicing
  // comes down as a block, so no tone is lost and the figure keeps its shape.
  while (v[v.length - 1] > ceiling && v[0] - 12 >= 40) v = v.map((p) => p - 12);
  // An inversion that still does not fit under the melody is not taken at all.
  if (n > 0 && v[v.length - 1] > ceiling) return invert(voicing, 0, ceiling);
  return v;
}

// Repeat guards for the left hand, applied strike by strike (a strike = notes within an eighth of
// a pulse, so rolled chords count once):
//  1. the identical set of pitches is never struck more than twice in a row, and two strikes never
//     alternate (A B A B) for more than two cycles: the offender gets a variation (inversion, fifth or
//     third in the bass, octave shift);
//  2. no single pitch is struck more than HAMMER_MAX times in a row at eighth-note spacing or faster,
//     whatever else sounds around it (common tones survive inversions, bass pedals recur every other
//     step): the next two recurrences are replaced by another chord tone, or the voice rests.
// Repeated strikes also get a little softer so that repetition breathes.
const HAMMER_MAX = 4;

function limitRepeats(notes, chord, state, bassLow) {
  const sorted = [...notes].sort((a, b) => a.time - b.time);
  const onsets = [];
  for (const n of sorted) {
    const g = onsets[onsets.length - 1];
    // Rolled chords: each note follows the previous one closely, so chain them.
    if (g && n.time - g[g.length - 1].time < 0.1) g.push(n); else onsets.push([n]);
  }
  state.history = state.history ?? [];
  state.hammer = state.hammer ?? {}; // pitch -> { last, count }
  const live = (g) => g.filter((n) => !n.drop);
  const keyOf = (g) => live(g).map((n) => n.pitch).sort((a, b) => a - b).join(',');
  const h = state.history;

  for (const g of onsets) {
    const t = g[0].time;
    // The same pitch twice inside one strike (a fill or a bass landing on a chord tone): keep the first.
    const seen = new Set();
    for (const n of g) { if (seen.has(n.pitch)) n.drop = true; else seen.add(n.pitch); }
    const updates = {}; // hammer decisions taken inside this strike, applied to the state at the end
    const recOf = (p) => updates[p] ?? state.hammer[p];
    const hot = (p) => { const r = recOf(p); return r && t - r.last <= 0.5 + 1e-6 ? Math.max(0, r.count) : 0; };
    const cooling = (p) => { const r = recOf(p); return !!r && t - r.last <= 0.5 + 1e-6 && r.count <= 0; };
    const wouldHammer = (grp) => live(grp).some((n) => hot(n.pitch) + 1 > HAMMER_MAX || cooling(n.pitch));

    // 1. Strike-level repetition.
    let key = keyOf(g);
    const repeats = key === state.lastKey ? state.run + 1 : 1;
    const alternating = (k) => h.length >= 4 && k === h[h.length - 2] && h[h.length - 1] === h[h.length - 3] && h[h.length - 2] === h[h.length - 4];
    if (repeats >= 2) g.forEach((n) => { n.velocity *= Math.pow(0.93, Math.min(repeats, 4) - 1); });
    if (repeats >= 3 || alternating(key)) {
      const forbidden = new Set([key, h[h.length - 1], h[h.length - 2]]);
      const bassNotes = g.filter((n) => n.pitch < 48);
      const upper = g.filter((n) => n.pitch >= 48).sort((a, b) => a.pitch - b.pitch);
      const fifth = nearestPc(bassLow + 5, chord.pcs[2], bassLow, bassLow + 11);
      const third = nearestPc(bassLow + 5, chord.pcs[1], bassLow, bassLow + 11);
      const topCap = state.melodyCeiling ?? 72;
      // Downward variants first: moving the accompaniment up crosses the melody.
      const variants = [
        () => { if (upper.length > 1 && upper[upper.length - 1].pitch - 12 > (bassNotes[0]?.pitch ?? 0) + 2) upper[upper.length - 1].pitch -= 12; },
        () => { if (bassNotes.length) { const d = third - bassNotes[0].pitch; bassNotes.forEach((n) => { n.pitch += d; }); } },
        () => { if (bassNotes.length) { const d = fifth - bassNotes[0].pitch; bassNotes.forEach((n) => { n.pitch += d; }); } },
        () => { if (upper.length && upper[0].pitch + 12 <= topCap) upper[0].pitch += 12; }, // first inversion up
        () => { bassNotes.forEach((n) => { n.pitch += n.pitch + 12 <= 55 ? 12 : -12; }); },
        () => { g.forEach((n) => { n.pitch += n.pitch + 12 <= Math.min(72, topCap) ? 12 : -12; }); },
      ];
      const ceil = state.ceiling ?? 999;
      const startAt = state.variantSeed++ % variants.length;
      const original = g.map((n) => n.pitch);
      let accepted = false;
      for (let k = 0; k < variants.length && !accepted; k++) {
        g.forEach((n, i) => { n.pitch = original[i]; });
        variants[(startAt + k) % variants.length]();
        g.forEach((n) => { n.pitch = Math.max(21, Math.min(84, n.pitch)); });
        accepted = !forbidden.has(keyOf(g)) && !wouldHammer(g) && live(g).every((n) => n.pitch <= ceil);
      }
      if (!accepted) {
        // Accept any change of key that still stays under the melody; then any change at all.
        for (const strict of [true, false]) {
          for (let k = 0; k < variants.length; k++) {
            g.forEach((n, i) => { n.pitch = original[i]; });
            variants[(startAt + k) % variants.length]();
            g.forEach((n) => { n.pitch = Math.max(21, Math.min(84, n.pitch)); });
            if (!forbidden.has(keyOf(g)) && (!strict || live(g).every((n) => n.pitch <= ceil))) { accepted = true; break; }
          }
          if (accepted) break;
        }
        // Last resort: thin the strike, or drop it an octave. Anything but the same chord again.
        if (forbidden.has(keyOf(g))) {
          const alive = live(g).sort((a, b) => a.pitch - b.pitch);
          if (alive.length > 1) alive[alive.length - 1].drop = true;
          else if (alive[0].pitch - 12 >= 33) alive[0].pitch -= 12;
        }
      }
      key = keyOf(g);
    }

    // 2. Per-pitch hammering (decisions recorded, state applied at the end).
    const done = new Set();
    for (const n of g) {
      if (n.drop || done.has(n.pitch)) continue;
      const rec = state.hammer[n.pitch] ?? { last: -99, count: 0 };
      const fast = t - rec.last <= 0.5 + 1e-6;
      // A pitch that has just been substituted away comes back on probation, not with a clean slate.
      const count = fast ? (rec.count === 0 ? 3 : rec.count + 1) : 1;
      if (count > HAMMER_MAX || count <= 0) {
        const old = n.pitch;
        const present = new Set(live(g).map((x) => x.pitch));
        const ceil2 = state.ceiling ?? 72;
        const pool = [];
        for (let p = Math.max(24, old - 12); p <= Math.min(Math.min(72, ceil2), old + 12); p++) {
          if (p === old || present.has(p) || !chord.pcs.includes(p % 12)) continue;
          if ((old < 48) !== (p < 48)) continue;
          pool.push(p);
        }
        // A substitute that would not itself be hammered, is not simply the octave, and sits a
        // third or a fourth away: the figure keeps its shape instead of wobbling.
        const prevPitches = new Set((h[h.length - 1] ?? '').split(',').map(Number));
        const cands = pool.filter((p) => !updates[p] && !cooling(p) && hot(p) + 1 <= HAMMER_MAX)
          .map((p) => {
            const d = Math.abs(p - old);
            let cost = hot(p) * 10 + d;
            if (d === 12) cost += 20;
            if (d >= 3 && d <= 5) cost -= 3;
            if (prevPitches.has(p)) cost += 6;
            return [p, cost];
          }).sort((a, b) => a[1] - b[1]);
        // A substitution must not itself create the repetition the other guard just prevented.
        const wouldRepeat = (p) => live(g).length === 1 && h[h.length - 1] === String(p);
        const safe = cands.filter(([p]) => !wouldRepeat(p));
        const usable = safe.length ? safe : cands;
        if (usable.length) {
          const target = usable[0][0];
          g.forEach((x) => { if (x.pitch === old) x.pitch = target; });
          updates[target] = { last: t, count: hot(target) + 1 };
          done.add(target);
        } else {
          // No substitute that would not itself be hammered: the voice rests instead of hammering
          // on, even when it is the only note in the strike.
          g.forEach((x) => { if (x.pitch === old) x.drop = true; });
        }
        updates[old] = { last: t, count: count > HAMMER_MAX ? -1 : 0 }; // two substitutions, then it may return
        done.add(old);
        continue;
      }
      updates[n.pitch] = { last: t, count };
      done.add(n.pitch);
    }
    Object.assign(state.hammer, updates);

    // Safety net: whatever the substitutions did, three identical strikes never leave this function.
    if (keyOf(g) && keyOf(g) === h[h.length - 1] && keyOf(g) === h[h.length - 2]) {
      const alive = live(g).sort((a, b) => a.pitch - b.pitch);
      const down = alive[0].pitch - 12;
      if (alive.length > 1) alive[alive.length - 1].drop = true;
      else if (down >= 33 && hot(down) + 1 <= HAMMER_MAX && !cooling(down)) { alive[0].pitch = down; state.hammer[down] = { last: t, count: hot(down) + 1 }; }
      else alive[0].drop = true;
    }
    key = keyOf(g);
    // A strike that fell silent is not a repetition; the history only remembers what was heard.
    if (key) {
      state.run = key === state.lastKey ? state.run + 1 : 1;
      state.lastKey = key;
      h.push(key);
      if (h.length > 8) h.shift();
    }
  }
  return notes.filter((n) => !n.drop);
}

// ---------------------------------------------------------------------------

// Shared assembly of a piece: places melody phrases and accompaniment bars on the timeline.
function createAssembler({ rngMelody, rngLeft, beats, ch, scale, tempo, style, sectionDynamics, pickup, rhChords = null, voicingTurn = 0 }) {
  const melody = [];
  const accomp = [];
  const chordsTimeline = [];
  const sections = [];
  const phrases = []; // where each melodic phrase starts and ends, in pulses
  const accState = { prevBass: null, forceRoot: false, nextBass: null, lastKey: null, run: 0, variantSeed: 0, voicingTurn };
  const STATIC_KINDS = ['rhythmic', 'block', 'octaves', 'pedalPoint'];
  const secondHalf = new Map(); // figuration -> its variant used in the second phrase of a section
  let cursor = 0; // in bars
  let prevMelodyPitch = null;
  let innerVoices = []; // the right hand's last chord tones under the melody, for voice leading

  const addAccomp = (bars, fig, { forceRootFirst = true, phraseBars = true, phraseIndex = 0, alwaysRoot = false, dyn = 1 } = {}) => {
    // Static textures never run through a whole section unchanged: the second phrase gets a variant.
    if (phraseIndex === 1 && STATIC_KINDS.includes(fig.kind)) {
      if (!secondHalf.has(fig)) secondHalf.set(fig, varyFiguration(rngLeft, fig, style));
      fig = secondHalf.get(fig);
    }
    const flat = bars.flatMap((segments, i) => segments.map((seg, j) => ({ seg, i, j, segments })));
    flat.forEach(({ seg, i, j, segments }, idx) => {
      chordsTimeline.push({ bar: cursor + i, start: seg.start, chord: seg.name, pcs: seg.pcs });
      // What the melody does in this bar: how many notes, how low it goes.
      const b0 = (cursor + i) * beats, b1 = b0 + beats;
      const inBar = melody.filter((n) => !n.ornament && n.time >= b0 - 1e-6 && n.time < b1 - 1e-6);
      accState.melodyOnsets = new Set(inBar.map((n) => n.time.toFixed(3))).size;
      // How low it goes counts a note held into the bar from the one before, too.
      const sounding = melody.filter((n) => !n.ornament && n.time < b1 - 1e-6 && n.time + n.duration > b0 + 1e-6);
      accState.melodyLow = sounding.length ? Math.min(...sounding.map((n) => n.pitch)) : null;
      accState.forceRoot = alwaysRoot || (i === 0 && j === 0 && forceRootFirst) || (i === 3 && j === segments.length - 1);
      const next = flat[idx + 1]?.seg;
      accState.nextBass = next ? nearestPc(accState.prevBass ?? 43, next.pcs[0], fig.lowBass ? 31 : 36, (fig.lowBass ? 31 : 36) + 11) : null;
      // Staccato textures stay dry; everything else may be held by the pedal at playback.
      // A moving bass line is never pedalled: under the pedal a boogie or a walking bass turns into
      // a smear of neighbouring notes.
      const dry = !!(fig.staccato || fig.chordShort || fig.kind === 'rhythmic' || fig.kind === 'walking' || fig.kind === 'boogie');
      const segNotes = accompanySegment(fig, seg, (cursor + i) * beats + seg.start, seg.len, beats, rngLeft, accState, phraseBars ? i : -1, cursor + i).map((n) => ({ ...n, dyn, pedal: !dry }));
      // The same pitch twice at the same instant is one note struck once, whatever put it there.
      const seenAt = new Set();
      accomp.push(...segNotes.filter((n) => { const k = n.time.toFixed(3) + ':' + n.pitch; if (seenAt.has(k)) return false; seenAt.add(k); return true; }));
    });
  };

  // An upbeat into the phrase: scale steps leading into its first note, taken out of the
  // previous note's length so the two never overlap.
  const addPickup = (firstPitch, dyn) => {
    if (!pickup || cursor === 0) return;
    const len = pickup.reduce((s, d) => s + d, 0);
    const start = near(cursor * beats - len);
    if (start < 0) return;
    const seg = [...chordsTimeline].reverse().find((c) => c.bar * beats + c.start <= start + 1e-6);
    if (!seg) return;
    const pitches = [];
    let p = firstPitch;
    for (let k = 0; k < pickup.length; k++) { p = nearestScaleStep(scale, p, -1); pitches.unshift(p); }
    if (pitches[0] < MELODY_LOW - 4) return;
    if (prevMelodyPitch !== null && Math.abs(pitches[0] - prevMelodyPitch) > 12) return;
    if (pickup.length > 1 && !seg.pcs.includes(((pitches[0] % 12) + 12) % 12)) return;
    // The upbeat takes the previous note's tail; it never sounds on top of a note still to come.
    const lastNote = melody.length ? melody.reduce((a, b) => (b.time > a.time ? b : a)) : null;
    if (lastNote && lastNote.time > start - tempo / (60 * MELODY_NOTES_PER_SEC) + 1e-6) return;
    for (const n of melody) if (n.time < start && n.time + n.duration > start) n.duration = Math.max(0.05, start - n.time);
    let t = start;
    pitches.forEach((pitch, k) => {
      melody.push({ time: near(t), duration: pickup[k], pitch, hand: 'right', strong: false, bar: cursor - 1, dyn: dyn * 0.85, pickup: true });
      t = near(t + pickup[k]);
    });
    prevMelodyPitch = pitches[pitches.length - 1];
  };

  const addMelody = (phrase, sectionName, opts = {}) => {
    const from = melody.length;
    const dyn = opts.dyn ?? sectionDynamics[sectionName] ?? 1;
    // A grace note lasts about a tenth of a second whatever the tempo; shorter reads as a slip.
    const graceStep = Math.max(1 / 24, near(0.11 * tempo / 60));
    let firstNote = null, firstShift = 0;
    const pitchOf = (n) => (n === firstNote ? n.pitch + firstShift : n.pitch);
    // A phrase never opens more than an octave away from the note before it. Where it would, the
    // whole phrase moves by an octave: the join closes and the phrase keeps its shape.
    if (prevMelodyPitch !== null && phrase.notes.length) {
      const first = phrase.notes.find((n) => !n.ornament) ?? phrase.notes[0];
      const lo = Math.min(...phrase.notes.map((n) => n.pitch));
      const hi = Math.max(...phrase.notes.map((n) => n.pitch));
      let shift = 0;
      while (Math.abs(first.pitch + shift - prevMelodyPitch) > 12) {
        const step = first.pitch + shift > prevMelodyPitch ? -12 : 12;
        if (lo + shift + step < MELODY_LOW || hi + shift + step > MELODY_HIGH) break;
        shift += step;
      }
      if (shift) {
        phrase.notes.forEach((n, i) => { n.pitch += shift; });
        if (typeof phrase.endPitch === 'number') phrase.endPitch += shift;
        if (phrase.motif) phrase.motif = { ...phrase.motif, pitches: phrase.motif.pitches.map((x) => x + shift) };
      }
      // A phrase already sitting at the bottom of the melody's register cannot move. Then the one
      // note before it moves instead, which closes the join and rewrites nothing else.
      if (Math.abs(first.pitch - prevMelodyPitch) > 12) {
        firstNote = first;
        const plain = [];
        for (let i = melody.length - 1; i >= 0 && plain.length < 2; i--) if (!melody[i].ornament) plain.push(melody[i]);
        const [last, before] = plain;
        for (const step of [12, -12]) {
          const np = (last?.pitch ?? 0) + step;
          if (!last || np < MELODY_LOW || np > MELODY_HIGH) continue;
          if (Math.abs(first.pitch - np) > 12) continue;
          if (before && Math.abs(np - before.pitch) > 12) continue;
          last.pitch = np;
          prevMelodyPitch = np;
          firstNote = null;
          break;
        }
      }
      // Last resort: the opening note alone drops or climbs an octave. It is the smallest change
      // that closes the join, and it leaves the phrase itself untouched for its next appearance.
      if (firstNote && Math.abs(first.pitch - prevMelodyPitch) > 12) {
        const second = phrase.notes.find((n) => n !== first && !n.ornament);
        for (const step of [-12, 12]) {
          const np = first.pitch + step;
          if (np < MELODY_LOW - 5 || np > MELODY_HIGH) continue;
          if (Math.abs(np - prevMelodyPitch) > 12) continue;
          if (second && Math.abs(second.pitch - np) > 12) continue;
          firstShift = step;
          break;
        }
      }
    }
    if (opts.pickup && phrase.notes.length) addPickup(pitchOf(phrase.notes[0]), dyn);
    phrase.notes.forEach((n, i) => {
      let { time, duration } = n;
      const absTime = cursor * beats + time;
      const wantGrace = ch.grace > 0 && !n.ornament && ((i === 0 && chance(rngMelody, ch.grace)) || (n.strong && duration >= 1.5 && chance(rngMelody, ch.grace * 0.5)));
      // A grace note is crushed in before the beat, out of the previous note's tail, so the main
      // note lands where the ear expects it. On the beat, with the main note pushed late and
      // played soft, it sounded like a finger that brushed the wrong key first.
      if (wantGrace && duration >= 0.75) {
        const start = near(absTime - graceStep);
        let prev = null;
        for (let k = melody.length - 1; k >= 0; k--) if (!melody[k].ornament) { prev = melody[k]; break; }
        const room = start >= 0 && (!prev || prev.pickup !== true) && (!prev || prev.time < start - 1e-6);
        if (room) {
          if (prev && prev.time + prev.duration > start + 1e-6) prev.duration = Math.max(0.05, start - prev.time);
          // Grace note on the side of the previous note, so it never widens a leap.
          const dir = prevMelodyPitch === null ? -1 : prevMelodyPitch < pitchOf(n) ? -1 : +1;
          const gp = nearestScaleStep(scale, pitchOf(n), dir);
          melody.push({ time: start, duration: near(graceStep * 0.9), pitch: gp, hand: 'right', strong: false, bar: cursor + n.bar, dyn, ornament: true, ornFactor: 0.78 });
        }
      }
      melody.push({ time: near(cursor * beats + time), duration, pitch: pitchOf(n), hand: 'right', strong: n.strong, bar: cursor + n.bar, dyn, ornament: !!n.ornament, ornFactor: n.ornFactor });
      prevMelodyPitch = pitchOf(n);
      if (opts.octaves && duration >= 1 && pitchOf(n) - 12 >= 55) melody.push({ time: near(cursor * beats + time), duration, pitch: pitchOf(n) - 12, hand: 'right', strong: n.strong, bar: cursor + n.bar, dyn: dyn * 0.8 });
      // Flag `chords`: the chord's own tones under a melody note that is itself a chord tone, in
      // close position, the two nearest below within an octave and not under middle C: a chorale's
      // inner voices, a march's or a tango's chords on the beat. A passing note stays alone.
      if (rhChords && opts.bars && !n.ornament && duration >= 0.5 - 1e-6) {
        const isLast = i === phrase.notes.length - 1;
        const wants = rhChords === 'all' || (rhChords === 'strong' && (n.strong || isLast)) || (rhChords === 'beats' && isInt(time));
        const chord = wants ? chordAt(opts.bars[Math.min(n.bar, opts.bars.length - 1)], time - n.bar * beats) : null;
        const top = pitchOf(n);
        if (chord && chord.pcs.includes(((top % 12) + 12) % 12)) {
          // The inner voices lead: a tone the last chord had stays where it was when the new
          // chord has it too, and the rest move the shortest way; only with no chord before are
          // the nearest tones below taken. Always close-position triads sounded like one block
          // chord pushed around after the tune.
          const cands = [];
          // ...and never below middle C: the left hand needs the room under it.
          for (let q = top - 1; q >= Math.max(60, top - 12); q--) if (chord.pcs.includes(((q % 12) + 12) % 12) && ((q % 12) + 12) % 12 !== ((top % 12) + 12) % 12) cands.push(q);
          const chosen = [];
          const usedPc = new Set([((top % 12) + 12) % 12]);
          const take = (q) => { chosen.push(q); usedPc.add(((q % 12) + 12) % 12); };
          // On the strong beats a full chord every other bar, at a phrase's close and under a long
          // note; a single tone below (a third or a sixth) in between, so the chords are an accent,
          // not a block on every bar.
          const want = rhChords !== 'strong' || (cursor + n.bar) % 2 === 0 || isLast || duration >= 1.5 - 1e-6 ? 2 : 1;
          for (const q of cands) if (chosen.length < want && innerVoices.includes(q) && !usedPc.has(((q % 12) + 12) % 12)) take(q);
          while (chosen.length < want) {
            const rest = cands.filter((q) => !usedPc.has(((q % 12) + 12) % 12));
            if (!rest.length) break;
            const cost = (q) => (innerVoices.length ? Math.min(...innerVoices.map((v) => Math.abs(v - q))) : top - q);
            take(rest.reduce((x, y) => (cost(y) < cost(x) ? y : x)));
          }
          for (const q of chosen) melody.push({ time: near(cursor * beats + time), duration, pitch: q, hand: 'right', strong: n.strong, bar: cursor + n.bar, dyn: dyn * 0.75, chordTone: true });
          innerVoices = chosen;
        }
      }
    });
    const placed = melody.slice(from);
    if (placed.length) phrases.push({ start: Math.min(...placed.map((n) => n.time)), end: Math.max(...placed.map((n) => n.time + n.duration)) });
  };

  const ringPulses = ringPulsesFor(tempo);
  // The last chord is struck once and rolled from the bottom, the way a pianist ends a piece.
  // Striking it again in the second bar lands in the middle of the ritardando as a bump.
  const finalChord = (pitch, bars, fig) => {
    const len = beats * bars.length;
    const t0 = cursor * beats;
    const chord = bars[0][0];
    const bassLow = fig.lowBass ? 31 : 36;
    const bass = bassFor(chord, accState.prevBass, true, bassLow);
    // The final chord as it is written for two hands: the left takes the bass, its fifth and its
    // octave (one octave, three keys); the right takes the melody's last note with the chord's
    // tones under it, within an octave and above the left hand. Rolled from the bottom through
    // both hands, and held as struck: every key of it is within the hand that holds it.
    const stack = [...new Set([bass, bass + 7, bass + 12].filter((p) => chord.pcs.includes(((p % 12) + 12) % 12)))].sort((a, b) => a - b);
    const off = (k) => near(k * 0.04);
    const ring = Math.min(len, Math.max(1.5, ringPulses));
    stack.forEach((p, k) => accomp.push({ time: near(t0 + off(k)), duration: ring - off(k), pitch: p, velocity: k === 0 ? 0.52 : 0.4, hand: 'left', dyn: 1, roll: true }));
    const under = [];
    const floor = Math.max(55, stack[stack.length - 1] + 2, pitch - 12);
    for (let q = pitch - 1; q >= floor && under.length < 3; q--) {
      const pc = ((q % 12) + 12) % 12;
      if (chord.pcs.includes(pc) && !under.some((u) => ((u % 12) + 12) % 12 === pc && q !== pitch - 12)) under.push(q);
    }
    under.sort((a, b) => a - b);
    let k = stack.length;
    for (const q of under) melody.push({ time: near(t0 + off(k)), duration: ring - off(k), pitch: q, hand: 'right', strong: true, bar: cursor, dyn: 0.8, roll: true, chordTone: true }), k++;
    melody.push({ time: near(t0 + off(k)), duration: ring - off(k), pitch, hand: 'right', strong: true, bar: cursor, dyn: 0.95, roll: true });
    bars.forEach((segments, i) => segments.forEach((seg) => chordsTimeline.push({ bar: cursor + i, start: seg.start, chord: seg.name, pcs: seg.pcs })));
    cursor += bars.length;
  };

  return {
    melody, accomp, chordsTimeline, sections, addAccomp, addMelody, finalChord,
    section: (name) => sections.push({ name, bar: cursor }),
    phrases,
    advance: (n) => { cursor += n; },
    get cursor() { return cursor; },
  };
}

function finishPiece(asm, { rngMelody, beats, introLength, style, seed, melodySeed, leftSeed, mode, styleKey, rootPc, tempo, beatUnit, meter, features, description, finalBars, liftBy = 0, liftBar = null }) {
  const finalOnsetBars = finalBars ?? 2;
  const { melody, accomp } = asm;
  const totalBars = asm.cursor;
  const totalBeats = totalBars * beats;
  const secToPulse = tempo / 60; // seconds -> pulses
  const [level, range] = style.dynamic ?? [0.62, 0.24];
  const periodBeats = 8 * beats;
  const t0 = introLength * beats;

  // Where the melody peaks inside each eight-bar period, and how high it sits on average:
  // the phrase swell is built around that, not around a fixed staircase.
  const period = (t) => Math.floor(Math.max(0, t - t0) / periodBeats);
  const relPos = (t) => (Math.max(0, t - t0) % periodBeats) / periodBeats;
  const stat = new Map();
  for (const n of melody) {
    const k = period(n.time);
    const s0 = stat.get(k) ?? { peak: -1, peakPos: 0.55, sum: 0, count: 0 };
    if (n.pitch > s0.peak) { s0.peak = n.pitch; s0.peakPos = Math.max(0.3, Math.min(0.8, relPos(n.time))); }
    s0.sum += n.pitch; s0.count++;
    stat.set(k, s0);
  }
  const archAt = (t) => {
    const s0 = stat.get(period(t));
    const pp = s0 ? s0.peakPos : 0.55;
    const pos = relPos(t);
    const x = pos <= pp ? 0.5 * pos / Math.max(0.05, pp) : 0.5 + 0.5 * (pos - pp) / Math.max(0.05, 1 - pp);
    return Math.pow(Math.sin(Math.PI * Math.max(0, Math.min(1, x))), 0.8);
  };
  // A slow seeded drift reads as intention; white noise per note reads as dice.
  const drift = [];
  for (let i = 0; i <= Math.ceil(totalBeats / 2) + 1; i++) drift.push((rngMelody() - 0.5) * 0.05);
  const driftAt = (t) => {
    const x = Math.max(0, t) / 2, i = Math.floor(x), f = x - i;
    return drift[i] * (1 - f) + drift[Math.min(i + 1, drift.length - 1)] * f;
  };
  const accentAt = (n) => {
    const posInBar = n.time - Math.floor(n.time / beats + 1e-6) * beats;
    let a = n.strong ? (beats === 4 && Math.round(posInBar) === 2 ? 1.02 : 1.08) : 0.94;
    if (style.accentBeat && isInt(posInBar) && Math.round(posInBar) === style.accentBeat) a *= 1.14;
    if (style.backbeat && isInt(posInBar) && Math.round(posInBar) % 2 === 1) a *= 1.08;
    return a;
  };

  melody.forEach((n) => {
    const s0 = stat.get(period(n.time));
    const mean = s0 && s0.count ? s0.sum / s0.count : n.pitch;
    const contour = Math.max(-0.15, Math.min(0.15, 0.014 * (n.pitch - mean)));
    const tail = relPos(n.time) > 0.9 ? 0.92 : 1; // the phrase ends by tapering, not by stopping
    let v = level * (1 - range / 2 + range * archAt(n.time)) * (1 + contour) * accentAt(n) * (n.dyn ?? 1) * tail;
    if (s0 && n.pitch === s0.peak) v *= 1.06;
    v *= n.ornFactor ?? 1;
    n.velocity = Math.max(0.15, Math.min(1, v + driftAt(n.time) + (rngMelody() - 0.5) * 0.02));
  });

  // Articulation: legato inside a step, a breath after a leap, a real gap at phrase ends.
  const legato = 0.03 * secToPulse, lift = 0.06 * secToPulse, breath = 0.12 * secToPulse, phraseEnd = 0.25 * secToPulse;
  const staccatoStyle = ['march', 'polonaise', 'tarantella', 'mazurka'].includes(styleKey);
  const plain = melody.filter((n) => !n.ornament && !n.roll).sort((a, b) => a.time - b.time || b.pitch - a.pitch);
  const groups = [];
  for (const n of plain) {
    const g = groups[groups.length - 1];
    if (g && Math.abs(g.time - n.time) < 1e-6) g.notes.push(n); else groups.push({ time: n.time, notes: [n] });
  }
  groups.forEach((g, i) => {
    const nx = groups[i + 1];
    if (!nx) return;
    const ioi = nx.time - g.time;
    if (ioi <= 0) return;
    const top = g.notes[0], nextTop = nx.notes[0];
    const interval = Math.abs(nextTop.pitch - top.pitch);
    const barsApart = Math.floor((nx.time - t0) / periodBeats) !== Math.floor((g.time - t0) / periodBeats);
    let dur;
    // An upbeat runs straight into its downbeat: the gap at a phrase end is for the note that
    // closes the phrase, not for the notes that lead into the next one.
    if (top.pickup) dur = ioi + legato;
    else if (barsApart) dur = Math.min(top.duration, ioi - phraseEnd);
    else if (interval === 0) dur = ioi - lift;
    else if (staccatoStyle && top.strong && top.duration <= 0.5) { dur = 0.55 * ioi; g.notes.forEach((n) => { n.staccato = true; }); }
    else if (interval <= 2) dur = ioi + legato;
    else if (interval >= 5) dur = Math.max(0.6 * ioi, ioi - breath);
    else dur = ioi - 0.4 * lift;
    if (top.duration >= 1.5 && !barsApart) dur = Math.max(dur, top.duration * 0.95);
    // A gap never eats more than 45% of a note: a fixed floor let a quick note shrink to a click.
    dur = Math.max(ioi * 0.55, Math.min(dur, ioi + legato));
    g.notes.forEach((n) => { n.duration = dur; });
  });

  // No lowered chromatic note in the melody, whichever path wrote it: a borrowed chord's note
  // or a dominant's seventh in the right hand sounds like a wrong key. Such a note becomes the
  // nearest chord tone that belongs to the key of its section. Raised notes (leading notes)
  // stay. And a note held into a chord that brings a chromatic tone a semitone from it is lifted
  // where that chord arrives.
  if (!style.blues) {
    // The key a note is judged against: the home key, or the lifted key from the lift on.
    const homeAt = (t) => SCALES[mode].map((x) => (x + rootPc + (liftBar !== null && t >= liftBar * beats - 1e-6 ? liftBy : 0)) % 12);
    const timeline = asm.chordsTimeline.map((c) => ({ t: c.bar * beats + c.start, pcs: c.pcs })).sort((a, b) => a.t - b.t);
    const chordAtTime = (t) => { let i = 0; while (i + 1 < timeline.length && timeline[i + 1].t <= t + 1e-6) i++; return timeline[i]; };
    const plainNotes = melody.filter((n) => !n.ornament && !n.roll).sort((a, b) => a.time - b.time || b.pitch - a.pitch);
    // The top line: a note's neighbours are the top notes before and after it.
    const line = plainNotes.filter((n, i) => i === 0 || Math.abs(plainNotes[i - 1].time - n.time) > 1e-6);
    plainNotes.forEach((n) => {
      if (n.chordTone) return; // a chord's own tone under the melody is harmony, not a slip
      const pc = ((n.pitch % 12) + 12) % 12;
      const home = homeAt(n.time);
      if (home.includes(pc)) return;
      const c = chordAtTime(n.time);
      if (!c || isRaised(pc, { pcs: c.pcs }, home)) return;
      const i = line.indexOf(n);
      const top = i >= 0 ? null : plainNotes.find((d) => Math.abs(d.time - n.time) < 1e-6);
      const at = i >= 0 ? i : line.indexOf(top);
      const prev = at > 0 ? line[at - 1] : null, next = at + 1 < line.length ? line[at + 1] : null;
      // The replacement: a chord tone in the key, within an octave of both neighbours, as close
      // to the old note and to its neighbours as possible; an inner note stays under the top.
      let best = null, bestCost = Infinity;
      for (let q = MELODY_LOW; q <= MELODY_HIGH; q++) {
        const qpc = q % 12;
        if (!c.pcs.includes(qpc) || !home.includes(qpc)) continue;
        if (top && q >= top.pitch) continue;
        if (prev && Math.abs(q - prev.pitch) > 12) continue;
        if (next && Math.abs(q - next.pitch) > 12) continue;
        const cost = Math.abs(q - n.pitch) + 0.5 * ((prev ? Math.abs(q - prev.pitch) : 0) + (next ? Math.abs(q - next.pitch) : 0));
        if (cost < bestCost) { bestCost = cost; best = q; }
      }
      if (best !== null) {
        const delta = best - n.pitch;
        for (const d of plainNotes) if (d !== n && Math.abs(d.time - n.time) < 1e-6 && d.pitch === n.pitch - 12) d.pitch += delta;
        n.pitch = best;
      }
    });
    for (const n of plainNotes) {
      const pc = ((n.pitch % 12) + 12) % 12;
      for (const c of timeline) {
        if (c.t <= n.time + 1e-6) continue;
        if (c.t >= n.time + n.duration - 1e-6) break;
        const home = homeAt(c.t);
        const sour = c.pcs.some((f) => !home.includes(f) && (pc === (f + 1) % 12 || pc === (f + 11) % 12));
        // Only a note that lives inside one bar: a note written across a bar line is a coda's
        // or a final note, and cutting it would leave the bar it fills without a melody.
        const oneBar = Math.floor(n.time / beats + 1e-6) === Math.floor((n.time + n.duration - 1e-6) / beats);
        if (sour && oneBar && c.t - n.time >= 0.25) { n.duration = near(c.t - n.time); break; }
      }
    }
  }

  // The left hand stays under the melody, whichever figure or guard put a note above it. A
  // left-hand note sounding above a melody note that sounds at the same time goes down an octave
  // when that octave is free, would not hammer and would not meet the melody; otherwise it is
  // dropped. The melody's own octave doubling is not the melody here: the tune is its top voice.
  {
    const tune = melody.filter((n) => !n.ornament && !n.roll && !melody.some((m) => m !== n && m.pitch === n.pitch + 12 && Math.abs(m.time - n.time) < 1e-6));
    const tuneByTime = tune.slice().sort((a, b) => a.time - b.time);
    const under = (l) => tuneByTime.some((r) => r.pitch < l.pitch && r.time < l.time + l.duration - 1e-6 && l.time < r.time + r.duration - 1e-6);
    const meets = (pitch, l) => melody.some((r) => r.pitch === pitch && r.time < l.time + l.duration - 1e-6 && l.time < r.time + r.duration - 1e-6);
    const leftNear = (pitch, l) => accomp.some((m) => m !== l && !m.muddy && m.pitch === pitch && Math.abs(m.time - l.time) <= 0.5 + 1e-6);
    for (const l of accomp) {
      if (l.muddy || l.roll || !under(l)) continue;
      const down = l.pitch - 12;
      if (down >= 36 && !leftNear(down, l) && !meets(down, l) && !under({ ...l, pitch: down })) l.pitch = down;
      else l.muddy = true;
    }
  }

  // The same note once too often, whichever path wrote it: past the style's limit (a pair in a
  // cantabile style, three in a dance, one more at a phrase's opening) the note becomes the
  // nearest chord tone in the key, looking first the way the melody goes next; an octave
  // doubling moves with it.
  {
    const limit = repeatLimitOf(styleKey);
    const home = SCALES[mode].map((x) => (x + rootPc) % 12);
    const timeline = asm.chordsTimeline.map((c) => ({ t: c.bar * beats + c.start, pcs: c.pcs })).sort((a, b) => a.t - b.t);
    const chordAtTime = (t) => { let i = 0; while (i + 1 < timeline.length && timeline[i + 1].t <= t + 1e-6) i++; return timeline[i]; };
    const starts = (asm.phrases ?? []).map((ph) => ph.start);
    const ends = (asm.phrases ?? []).map((ph) => ph.end);
    const plain = melody.filter((n) => !n.ornament && !n.roll).sort((a, b) => a.time - b.time || b.pitch - a.pitch);
    const line = plain.filter((n, i) => i === 0 || Math.abs(plain[i - 1].time - n.time) > 1e-6);
    let run = 0;
    for (let i = 1; i < line.length; i++) {
      const n = line[i], prev = line[i - 1];
      if (n.pitch !== prev.pitch) { run = 0; continue; }
      run++;
      const opening = starts.some((st) => n.time - st < 2 * beats / 4 + 1e-6 && n.time >= st - 1e-6);
      // A phrase's last note is its cadence, chosen for where it lands, not for how it moves:
      // a tonic said again at the close stays.
      const closing = ends.some((e) => n.time < e - 1e-6 && n.time + n.duration > e - 1e-6);
      if (closing || run <= limit + (opening ? 1 : 0)) continue;
      const c = chordAtTime(n.time);
      if (!c) continue;
      const next = line[i + 1];
      const dir = next ? Math.sign(next.pitch - n.pitch) || 1 : 1;
      let best = null, bestCost = Infinity;
      for (let q = MELODY_LOW; q <= MELODY_HIGH; q++) {
        if (q === n.pitch || !c.pcs.includes(q % 12) || !home.includes(q % 12)) continue;
        if (Math.abs(q - prev.pitch) > 7 || (next && Math.abs(q - next.pitch) > 12)) continue;
        const cost = Math.abs(q - n.pitch) + (Math.sign(q - n.pitch) === dir ? 0 : 1.5);
        if (cost < bestCost) { bestCost = cost; best = q; }
      }
      if (best === null) continue;
      const delta = best - n.pitch;
      for (const d of plain) if (d !== n && Math.abs(d.time - n.time) < 1e-6 && d.pitch === n.pitch - 12) d.pitch += delta;
      n.pitch = best;
      run = 0;
    }
  }

  // Nothing closer than a fourth sounds below C3: on a piano that interval is mud, wherever it
  // came from (a guard substitution, a wide voicing, a deep bass).
  const lowGroups = new Map();
  for (const n of accomp) {
    if (n.pitch >= CHORD_FLOOR) continue;
    const k = n.time.toFixed(3);
    if (!lowGroups.has(k)) lowGroups.set(k, []);
    lowGroups.get(k).push(n);
  }
  for (const ns of lowGroups.values()) {
    ns.sort((a, b) => a.pitch - b.pitch);
    for (let i = 1; i < ns.length; i++) {
      const d = ns[i].pitch - ns[i - 1].pitch;
      if (d === 0 || d >= 5) continue;
      ns[i].muddy = true; // dropped, not moved: moving it could recreate a repetition
    }
  }

  // Two hands cannot hold one key. A left-hand note struck on a pitch the melody is sounding is
  // dropped (not moved: an octave down it would hammer the bass), and one struck before the
  // melody note ends where the melody takes the key, or is dropped when that leaves it no length.
  {
    const rightByPitch = new Map();
    for (const n of melody) { if (!rightByPitch.has(n.pitch)) rightByPitch.set(n.pitch, []); rightByPitch.get(n.pitch).push(n); }
    for (const l of accomp) {
      if (l.muddy) continue;
      const clash = (rightByPitch.get(l.pitch) ?? []).filter((r) => r.time < l.time + l.duration - 1e-6 && l.time < r.time + r.duration - 1e-6);
      if (!clash.length) continue;
      const first = Math.min(...clash.map((r) => r.time));
      if (first - l.time >= 0.25) l.duration = near(first - l.time - 1 / 24);
      else l.muddy = true;
    }
  }

  // A left-hand strike wider than an octave is voiced for one hand, the way a chord with its bass
  // is written for the piano: its lowest note goes up an octave until the strike fits. A doubling
  // that lands on a note already struck is dropped, and so is one that would be hammered (the
  // same pitch in a fifth fast strike in a row), that would sit within a fourth of another note
  // below C3, or that would meet the melody. (The performance model rolled such strikes; a roll
  // of quick, quiet notes reads as a slip and looks like litter on the page.) What still does
  // not fit is rolled by the hand model at the end. This runs before the repetition nets, which
  // then see the strikes as they will be heard.
  {
    const groups = [];
    for (const n of accomp.filter((x) => !x.muddy).sort((a, b) => a.time - b.time || a.pitch - b.pitch)) {
      const g = groups[groups.length - 1];
      if (g && Math.abs(n.time - g[0].time) < 1e-6) g.push(n); else groups.push([n]);
    }
    const recent = new Map(); // pitch -> { last, count }: how many fast strikes in a row carry it
    const meets = (pitch, t, until) => melody.some((r) => !r.muddy && r.pitch === pitch && r.time < until - 1e-6 && r.time + r.duration > t + 1e-6);
    for (const g of groups) {
      const t = g[0].time;
      let alive = g.slice().sort((a, b) => a.pitch - b.pitch);
      if (!g.some((n) => n.roll)) {
        for (let guard = 0; alive.length > 1 && alive[alive.length - 1].pitch - alive[0].pitch > HAND_SPAN && guard < 8; guard++) {
          const low = alive[0], up = low.pitch + 12;
          if (up > alive[alive.length - 1].pitch || meets(up, t, t + low.duration)) break;
          const rec = recent.get(up);
          const hammered = rec && t - rec.last <= 0.5 + 1e-6 && rec.count + 1 > HAMMER_MAX;
          const mud = up < CHORD_FLOOR && alive.some((n) => n !== low && n.pitch < CHORD_FLOOR && Math.abs(n.pitch - up) < 5);
          if (alive.some((n) => n.pitch === up) || hammered || mud) low.muddy = true; else { low.pitch = up; low.revoiced = true; }
          alive = g.filter((n) => !n.muddy).sort((a, b) => a.pitch - b.pitch);
        }
        if (alive.length > 1 && alive[alive.length - 1].pitch - alive[0].pitch <= HAND_SPAN) alive.forEach((n) => { n.spread = false; });
      }
      for (const n of alive) {
        const rec = recent.get(n.pitch);
        recent.set(n.pitch, { last: t, count: rec && t - rec.last <= 0.5 + 1e-6 ? rec.count + 1 : 1 });
      }
    }
    // A raised doubling can also start a run that the chord's own notes then continue: wherever
    // one pitch would be struck a fifth time in a row at eighth-note spacing or faster, the last
    // raised doubling in the run is dropped, which breaks it.
    const byPitch = new Map();
    for (const g of groups) for (const n of g) { if (n.muddy) continue; if (!byPitch.has(n.pitch)) byPitch.set(n.pitch, []); byPitch.get(n.pitch).push(n); }
    for (const ns of byPitch.values()) {
      ns.sort((a, b) => a.time - b.time);
      let run = [];
      for (const n of ns) {
        const last = run[run.length - 1];
        if (last && n.time <= last.time + 1e-6) continue;
        run = last && n.time - last.time <= 0.5 + 1e-6 ? [...run, n] : [n];
        if (run.length > HAMMER_MAX) {
          const at = run.map((x) => x.revoiced).lastIndexOf(true);
          if (at < 0) continue;
          run[at].muddy = true;
          run = run.slice(at + 1);
        }
      }
    }
  }

  // Dropping a note can flatten two different voicings into the same one, so the rule against
  // three identical strikes is enforced once more, on what actually survives to be heard.
  const heard = accomp.filter((n) => !n.muddy).sort((a, b) => a.time - b.time || a.pitch - b.pitch);
  const strikes = [];
  for (const n of heard) {
    const g = strikes[strikes.length - 1];
    if (g && n.time - g.time < 0.1) g.notes.push(n); else strikes.push({ time: n.time, notes: [n] });
  }
  const strikeKey = (g) => g.notes.filter((n) => !n.muddy).map((n) => n.pitch).sort((a, b) => a - b).join(',');
  const breakStrike = (g) => {
    const alive = g.notes.filter((n) => !n.muddy).sort((a, b) => a.pitch - b.pitch);
    if (alive.length > 1) alive[alive.length - 1].muddy = true;
    else if (alive[0].pitch - 12 >= 33) alive[0].pitch -= 12;
    else alive[0].pitch += 12; // a bass too low to go down goes up (it is under 45, so it lands under the melody)
  };
  // Both rules look back over the strikes that are actually heard: a strike emptied by an earlier
  // repair is not a gap to the ear, so it does not reset the count.
  const heardKeys = [];
  for (const g of strikes) {
    let k = strikeKey(g);
    if (!k) continue;
    const h = heardKeys;
    if (h.length >= 2 && k === h[h.length - 1] && k === h[h.length - 2]) { breakStrike(g); k = strikeKey(g); }
    // ...and neither do two strikes alternating beyond two cycles (A B A B A), which a pedal-bass
    // figure can produce when its chord tones are squeezed into a narrow range.
    else if (h.length >= 4 && k !== h[h.length - 1] && k === h[h.length - 2] && k === h[h.length - 4] && h[h.length - 1] === h[h.length - 3]) { breakStrike(g); k = strikeKey(g); }
    if (k) heardKeys.push(k);
  }

  // The left hand breathes with the phrase too, and sits under the melody.
  accomp.forEach((n) => {
    const d = Math.pow(n.dyn ?? 1, 0.7);
    n.velocity = Math.max(0.05, Math.min(1, n.velocity * d * (0.9 + 0.12 * archAt(n.time)) + driftAt(n.time) * 0.5));
    if (n.time >= (totalBars - 2) * beats) n.velocity *= 0.8;
  });

  // One hand: at most five notes in a strike (an octave doubling goes first, then the top), and a
  // strike wider than a tenth is spread from the bottom in performance, the way a pianist takes
  // a bass and a chord that one hand cannot cover at once.
  {
    const byOnset = new Map();
    for (const n of accomp) {
      if (n.muddy || n.roll) continue;
      const k = n.time.toFixed(3);
      if (!byOnset.has(k)) byOnset.set(k, []);
      byOnset.get(k).push(n);
    }
    for (const g of byOnset.values()) {
      let alive = g.sort((a, b) => a.pitch - b.pitch);
      while (alive.length > 5) {
        const dup = alive.slice(1).reverse().find((n) => alive.some((m) => m !== n && m.pitch < n.pitch && m.pitch % 12 === n.pitch % 12));
        (dup ?? alive[alive.length - 1]).muddy = true;
        alive = alive.filter((n) => !n.muddy);
      }
      if (alive.length > 1 && alive[alive.length - 1].pitch - alive[0].pitch > 16) alive.forEach((n) => { n.spread = true; });
    }
  }

  // Whatever the nets dropped, the accompaniment sounds in every bar: a bar left with nothing
  // gets its lowest dropped note back.
  for (let b = 0; b < totalBars; b++) {
    const inBar = accomp.filter((n) => n.time < (b + 1) * beats - 1e-6 && n.time + n.duration > b * beats + 1e-6);
    if (!inBar.length || inBar.some((n) => !n.muddy)) continue;
    const back = inBar.filter((n) => !n.roll).sort((a, b) => a.pitch - b.pitch)[0] ?? inBar[0];
    back.muddy = false;
  }

  // A key cannot be struck while it is still held: a note ends, at the latest, where the same
  // pitch in the same hand is struck again. Held figures and octave doublings produced such
  // overlaps, which drew as one smeared bar and could cut the second note short in MIDI.
  for (const hand of ['right', 'left']) {
    const byPitch = new Map();
    for (const n of [...melody, ...accomp]) {
      if (n.muddy || n.hand !== hand) continue;
      if (!byPitch.has(n.pitch)) byPitch.set(n.pitch, []);
      byPitch.get(n.pitch).push(n);
    }
    for (const ns of byPitch.values()) {
      ns.sort((a, b) => a.time - b.time);
      for (let i = 0; i + 1 < ns.length; i++) {
        const limit = ns[i + 1].time - ns[i].time - 1 / 24;
        if (ns[i].duration > limit) ns[i].duration = Math.max(0.05, limit);
      }
    }
  }
  // What one hand can do, written into the notes; the last word on timing and length.
  // A strike wider than an octave is a roll: its notes go up from the bottom a 1/24 pulse apart,
  // the way a pianist takes a bass and a chord one hand cannot cover at once. And at any moment a
  // hand holds at most five keys, all within an octave: where a new strike needs more, the keys
  // farthest from it are released as it lands. The pedal keeps their sound (see pedalledEnds).
  for (const hand of ['right', 'left']) {
    const strikesOf = () => {
      const ns = [...melody, ...accomp].filter((n) => !n.muddy && n.hand === hand).sort((a, b) => a.time - b.time || a.pitch - b.pitch);
      const groups = [];
      for (const n of ns) {
        const g = groups[groups.length - 1];
        if (g && Math.abs(n.time - g[0].time) < 1e-6) g.push(n); else groups.push([n]);
      }
      return { ns, groups };
    };
    const { ns, groups } = strikesOf();
    for (const g of groups) {
      if (g.length < 2 || g[g.length - 1].pitch - g[0].pitch <= HAND_SPAN || g.some((n) => n.roll)) continue;
      g.forEach((n, k) => {
        const end = n.time + n.duration;
        n.time = near(n.time + k * ROLL_STEP);
        n.duration = Math.max(ROLL_STEP, near(end - n.time));
        n.rolled = true;
        n.spread = false; // the roll is in the written time now; the performance adds nothing
      });
    }
    ns.sort((a, b) => a.time - b.time || a.pitch - b.pitch);
    const fingered = ns;
    let held = [];
    for (let i = 0; i < fingered.length;) {
      const t = fingered[i].time;
      let j = i;
      while (j + 1 < fingered.length && Math.abs(fingered[j + 1].time - t) < 1e-6) j++;
      const fresh = fingered.slice(i, j + 1);
      held = held.filter((n) => n.time + n.duration > t + 1e-6);
      held.push(...fresh);
      const centre = (fresh[0].pitch + fresh[fresh.length - 1].pitch) / 2;
      for (;;) {
        const lo = Math.min(...held.map((n) => n.pitch)), hi = Math.max(...held.map((n) => n.pitch));
        if (held.length <= FINGERS && hi - lo <= HAND_SPAN) break;
        const old = held.filter((n) => !fresh.includes(n));
        if (!old.length) break; // the strike itself is within reach, by the rules above
        const far = old.reduce((x, y) => (Math.abs(y.pitch - centre) > Math.abs(x.pitch - centre) ? y : x));
        if (far.heldTo === undefined) far.heldTo = near(far.time + far.duration); // the length the pedal keeps
        far.duration = Math.max(ROLL_STEP, near(t - far.time));
        held = held.filter((n) => n !== far);
      }
      i = j + 1;
    }
  }
  const notes = [...melody, ...accomp].filter((n) => !n.muddy).map((n) => ({
    time: n.time, duration: Math.max(0.02, n.duration), pitch: n.pitch, velocity: n.velocity, hand: n.hand,
    ornament: !!n.ornament, pickup: !!n.pickup, roll: !!n.roll, rolled: !!n.rolled, spread: !!n.spread, pedal: n.pedal !== false, staccato: !!n.staccato,
    ...(n.heldTo !== undefined ? { heldTo: n.heldTo } : {}),
  })).sort((a, b) => a.time - b.time || a.pitch - b.pitch);
  return {
    seed, melodySeed, leftSeed, mode, root: NOTE_NAMES[rootPc], style: styleKey, tempo, beats, beatUnit, meter,
    totalBars, totalBeats, sections: asm.sections, phrases: asm.phrases, chords: asm.chordsTimeline, notes, features, description,
    rubato: style.rubato ?? 0.5, swing: !!style.swing,
    // The slowing belongs to the last moving music, not to the chord that is already ringing.
    ritardando: { start: Math.max(0, totalBeats - finalOnsetBars * beats - 1.6 * beats), end: totalBeats - finalOnsetBars * beats },
  };
}

const melodyFeatures = (ch) => ({
  density: ch.density < 0.45 ? 'calm' : ch.density < 0.7 ? 'moderately busy' : 'busy',
  leaps: ch.leapiness < 0.8 ? 'stepwise' : ch.leapiness < 1.2 ? 'moderately leaping' : 'leaping',
  shape: { arch: 'arch', lateArch: 'late peak', wave: 'wave', descend: 'descending', ascend: 'ascending', plateau: 'plateau' }[ch.shapes[0]],
  syncopation: ch.syncopation > 0, triplets: ch.triplets, grace: ch.grace > 0, trill: ch.trill, octaves: ch.octaves,
});
const melodyText = (f, lastLabel) => {
  const orn = [f.syncopation && 'syncopation', f.triplets && 'triplets', f.grace && 'grace notes', f.trill && 'trill at the cadence', f.octaves && `octaves in the ${lastLabel}`].filter(Boolean);
  return `Melody: ${f.density}, ${f.leaps}, ${f.shape} contour${orn.length ? ', ' + orn.join(', ') : ''}.`;
};

export function generatePiece(options = {}) {
  const seed = options.seed ?? 1;
  let mode = SCALES[options.mode] ? options.mode : 'major';
  const styleKey = STYLES[options.style] ? options.style : 'nocturne';
  const style = STYLES[styleKey];
  const rootPc = NOTE_NAMES.indexOf(options.root ?? 'C');
  const beats = style.beats;
  const beatUnit = style.beatUnit ?? 1;
  const compound = beats === 2;
  const meter = compound ? '6/8' : `${beats}/4`;
  const tempo = options.tempo ?? style.tempo;
  // Three independent streams: the piece (form, harmony), the melody and the left hand.
  // Re-rolling one hand therefore leaves the other one untouched.
  const styleOffset = 7919 * Object.keys(STYLES).indexOf(styleKey);
  const melodySeed = options.melodySeed ?? seed;
  const leftSeed = options.leftSeed ?? seed;
  const rng = mulberry32(seed + styleOffset);
  const rngMelody = mulberry32(melodySeed * 3 + 104729 + styleOffset);
  const rngLeft = mulberry32(leftSeed * 5 + 1299709 + styleOffset);
  const ch = drawCharacter(rngMelody, style.character);
  // A modal blues is a contradiction: the blues path takes the mode's major or minor parent.
  if (style.blues) mode = MODE_PARENT[mode];
  const scale = (style.blues ? BLUES_SCALE[mode] : SCALES[mode]).map((i) => (rootPc + i) % 12);
  const flags = flagsFor(options);
  // Flag `lift`: how far the last A climbs, drawn on its own stream so nothing else moves.
  const liftBy = flags.lift ? (chance(mulberry32(((seed * 17 + 31) >>> 0)), 0.5) ? 1 : 2) : 0;
  const ctx = { beats, mode, rootPc, scale, ch, compound, tempo, blues: !!style.blues, swing: !!style.swing, minDur: minMelodyDur(tempo), leadingPc: (rootPc + 11) % 12, flags, repeatLimit: repeatLimitOf(styleKey) };
  const parse = (bars, m = mode, r = rootPc) => parsePhrase(bars, m, r, beats);
  const common = { rng, rngMelody, rngLeft, beats, ch, scale, tempo, style, seed, melodySeed, leftSeed, mode, styleKey, rootPc, beatUnit, compound, meter };
  if (style.blues) return generateBlues(ctx, parse, common);

  const prog = PROGRESSIONS[mode];
  const relMode = mode === 'major' ? 'minor' : 'major';
  const relRoot = (rootPc + (mode === 'major' ? 9 : 3)) % 12;
  const domRoot = (rootPc + 7) % 12;
  // Where the contrast section lives. A major piece can go to its dominant, which is the move
  // classical form is built on; a minor piece goes to its relative major, which is the same move.
  // C, when the form has one, takes the next key along so it is not a second B.
  const B_KEYS = mode === 'major' ? ['home', 'relative', 'dominant'] : mode === 'minor' ? ['home', 'relative'] : ['home'];
  const bKeyName = pick(rng, B_KEYS);
  const cKeyName = B_KEYS[(B_KEYS.indexOf(bKeyName) + 1) % B_KEYS.length];
  const bInRelative = bKeyName === 'relative';
  // A minor piece may end on a major chord.
  const picardy = mode === 'minor' && chance(rng, 0.35);

  const form = pick(rng, FORMS);
  const introBars = pick(rng, prog.intro);
  const codaBars = chance(rng, 0.5) ? pick(rng, prog.coda4) : pick(rng, prog.coda2);
  const figA = drawFiguration(rngLeft, style, tempo);
  // A prelude or an etude is one texture from the first bar to the last; the others may change
  // figuration between sections.
  const figA2 = style.oneFiguration ? figA : chance(rngLeft, 0.5) ? varyFiguration(rngLeft, figA, style) : figA;
  const figB = style.oneFiguration ? figA : chance(rngLeft, 0.7) ? drawFiguration(rngLeft, style, tempo) : figA;
  const figC = style.oneFiguration ? figA : drawFiguration(rngLeft, style, tempo);
  const figCoda = { kind: 'block', strikes: [0], held: true, bassEvery: true, wide: false, lowBass: figA.lowBass, cadenceFill: 'none', accentBeat: 0, label: 'sustained chords', signature: 'coda' };
  // Dynamics as a plan rather than noise: the contrast section really contrasts and the reprise lifts.
  const bLevel = chance(rng, 0.5) ? rand(rng, 0.78, 0.9) : rand(rng, 1.06, 1.18);
  const sectionDynamics = { A: 1, "A'": 0.96, B: bLevel, "B'": bLevel * 0.98, C: bLevel > 1 ? 0.9 : 1.08, coda: 0.7 };
  const plan = drawRhythmPlan(rngMelody, ctx);
  const pickup = drawPickup(rngMelody, ctx, style.pickup ?? 0.3);
  const voicingTurn = Math.floor(mulberry32(((leftSeed * 13 + 5) >>> 0))() * 3);
  const asm = createAssembler({ rngMelody, rngLeft, beats, ch, scale, tempo, style, sectionDynamics, pickup, rhChords: flags.chords ? RH_CHORDS[styleKey] ?? null : null, voicingTurn });

  // Intro.
  asm.section('Intro');
  const intro = parse(introBars);
  asm.addAccomp(intro, figA, { phraseBars: false });
  asm.advance(intro.length);

  // A material: one antecedent, two consequents (A and A').
  const antChords = parse(pick(rng, prog.antecedent));
  const consChords = parse(pick(rng, prog.consequent));
  const consChords2 = parse(pick(rng, prog.consequent));
  // Flag `lift`: chords and phrases moved up by liftBy, for the last A and whatever follows it.
  const liftBars = (bars) => bars.map((segs) => segs.map((seg) => ({ ...seg, root: (seg.root + liftBy) % 12, pcs: seg.pcs.map((x) => (x + liftBy) % 12), local: undefined, lowered: undefined, mel: undefined, melScale: undefined })));
  const liftPhrase = (ph) => ({ ...ph, notes: ph.notes.map((n) => ({ ...n, pitch: n.pitch + liftBy })), endPitch: ph.endPitch + liftBy });
  let lifted = false, liftedCons = null, liftBar = null;
  const startPitch = nearestPc(ch.register, antChords[0][0].pcs[chance(rngMelody, 0.5) ? 1 : 2]);
  // One climax per eight-bar period: in the consequent's third bar, or the antecedent's.
  const peak = Math.min(MELODY_HIGH - 1, startPitch + ch.range);
  const peakInAntecedent = chance(rngMelody, 0.3);
  // The head motif is drawn once and belongs to the piece, not to a phrase: A, its consequent and
  // every return of A open with it, so something actually comes back.
  // Its own random stream, and the same bar-two choice as without it: the piece with the flag on
  // is then the same piece with a motif in it, not a different piece, and the two can be compared.
  const headMotif = flags.motif ? makeHeadMotif(mulberry32(((melodySeed * 7 + 99991) >>> 0)), ctx, plan.a, startPitch) : null;
  const barTwoRepeats = chance(rngMelody, 0.5);
  const antecedent = generatePhrase(rngMelody, ctx, antChords, {
    startPitch, fixedStart: true, peak, peakBar: peakInAntecedent ? 2 : -1, motif: headMotif,
    rhythms: [plan.a, headMotif || barTwoRepeats ? plan.a : plan.a2, plan.b, null],
    endPc: endPcFor(rngMelody, antChords[3][antChords[3].length - 1], startPitch % 12, ctx.leadingPc, rootPc),
    endNear: startPitch - 3, nextStart: startPitch, trill: ch.trill, shape: ch.shapes[0],
  });
  const consOpts = { endPc: rootPc, endNear: startPitch - 5, peak, peakBar: peakInAntecedent ? -1 : 2 };
  const consequent = parallelConsequent(rngMelody, ctx, consChords, antecedent, { ...consOpts, rhythms: [null, null, chance(rngMelody, 0.6) ? plan.a : plan.a2, null] });
  const consequent2 = parallelConsequent(rngMelody, ctx, consChords2, antecedent, { ...consOpts, rhythms: [null, null, plan.a2, null] });

  // B material: contrast, ends on the home dominant (retransition).
  const makeB = (name, prevEnd, closing = false) => {
    // C is a third idea, not a second B: it takes the key B did not and the opposite contour.
    const isC = name === 'C';
    const keyName = isC ? cKeyName : bKeyName;
    const kMode = keyName === 'relative' ? relMode : mode;
    const kRoot = keyName === 'relative' ? relRoot : keyName === 'dominant' ? domRoot : rootPc;
    const bAntBars = keyName === 'home'
      ? parse(pick(rng, prog.bAntecedent))
      : parse(pick(rng, PROGRESSIONS[kMode].antecedent), kMode, kRoot);
    // In the dominant the second phrase closes in that key, and its tonic is the home dominant:
    // the retransition is the cadence itself. Coming back from the relative key needs a pivot.
    const bConsBars = closing ? parse(pick(rng, prog.bClosing))
      : keyName === 'dominant' ? parse(pick(rng, PROGRESSIONS[kMode].consequent), kMode, kRoot)
      : parse(pick(rng, keyName === 'relative' ? prog.bConsequentPivot : prog.bConsequent));
    const wanted = Math.max(prevEnd - 6, Math.min(prevEnd + 6, Math.min(startPitch + 5, MELODY_HIGH - 6)));
    const bStartPitch = nearestPc(wanted, bAntBars[0][0].pcs[1]);
    const bPlan = drawRhythmPlan(rngMelody, ctx);
    const bPeak = Math.min(MELODY_HIGH - 1, bStartPitch + ch.range);
    const shape1 = isC ? pick(rngMelody, ['descend', 'wave', 'plateau']) : pick(rngMelody, SHAPES);
    const p1 = generatePhrase(rngMelody, ctx, bAntBars, { startPitch: bStartPitch, fixedStart: true, rhythms: [bPlan.a, bPlan.a, bPlan.b, null], peak: bPeak, peakBar: -1, endPc: endPcFor(rngMelody, bAntBars[3][bAntBars[3].length - 1], bStartPitch % 12, ctx.leadingPc, rootPc), endNear: bStartPitch, shape: shape1 });
    const p2 = generatePhrase(rngMelody, ctx, bConsBars, {
      startPitch: p1.endPitch, anchor: startPitch - 2, rhythms: [bPlan.a, bPlan.a2, bPlan.b, null], motif: p1.motif, peak: bPeak, peakBar: 1,
      endPc: closing ? rootPc : endPcFor(rngMelody, bConsBars[3][bConsBars[3].length - 1], startPitch % 12, ctx.leadingPc, rootPc),
      endLow: true, endNear: startPitch - 2, nextStart: closing ? undefined : startPitch, shape: ch.shapes[1],
    });
    return { name, bars: [bAntBars, bConsBars], phrases: [p1, p2] };
  };
  const bMaterial = {};
  const getB = (name, prevEnd, closing) => { if (!bMaterial[name]) bMaterial[name] = makeB(name, prevEnd, closing); return bMaterial[name]; };
  const endPitchOf = (part) => (part === 'A' ? consequent : part === "A'" ? consequent2 : bMaterial[part].phrases[1]).endPitch;

  // The reprise is decorated rather than replayed, and it is the loudest thing in the piece.
  const antecedentVaried = varyPhrase(rngMelody, ctx, antecedent, 2, headMotif ? 1 : 0, antChords);
  const figLast = varyFiguration(rngLeft, figA, style);
  let lastSection = null, lastConsBars = null;
  // Flag `lift`: the key rises at the last A-type section and stays up for whatever follows it.
  const liftAt = Math.max(form.parts.lastIndexOf('A'), form.parts.lastIndexOf("A'"));
  form.parts.forEach((part, idx) => {
    const isLast = idx === form.parts.length - 1;
    const isLastA = isLast && part.startsWith('A');
    if (liftBy && idx === liftAt) { lifted = true; liftBar = asm.cursor; }
    asm.section(part);
    if (part === 'A' || part === "A'") {
      let cons = isLastA && part === 'A' ? consequent2 : part === 'A' ? consequent : consequent2;
      let consBars = isLastA && part === 'A' ? consChords2 : part === 'A' ? consChords : consChords2;
      const fig = isLastA ? figLast : part === 'A' ? figA : figA2;
      const dyn = isLastA ? 1.06 + (ch.octaves ? 0.04 : 0) : undefined;
      let ant = isLastA ? antecedentVaried : antecedent;
      let antBars = antChords;
      // Flag `lift`: from the last A on, everything is a step higher. The phrases are copied up
      // (the originals are shared with earlier sections), the chords are transposed, and the coda
      // follows in that key. No pivot: the key simply jumps, as it does in a song.
      if (lifted) { ant = liftPhrase(ant); cons = liftPhrase(cons); antBars = liftBars(antBars); consBars = liftBars(consBars); liftedCons = cons; }
      asm.addMelody(ant, part, { octaves: ch.octaves && isLastA, pickup: true, dyn, bars: antBars }); asm.addAccomp(antBars, fig, { phraseIndex: 0, dyn: dyn ?? sectionDynamics[part] ?? 1 }); asm.advance(4);
      asm.addMelody(cons, part, { octaves: ch.octaves && isLastA, pickup: true, dyn, bars: consBars }); asm.addAccomp(consBars, fig, { phraseIndex: 1, dyn: dyn ?? sectionDynamics[part] ?? 1 }); asm.advance(4);
      lastConsBars = consBars;
    } else {
      const b0 = getB(part, lastSection ? endPitchOf(lastSection) : startPitch, isLast);
      const b = lifted ? { ...b0, bars: b0.bars.map(liftBars), phrases: b0.phrases.map(liftPhrase) } : b0;
      const fig = part === 'C' ? figC : figB;
      const dyn = sectionDynamics[part] ?? 1;
      asm.addMelody(b.phrases[0], part, { pickup: true, bars: b.bars[0] }); asm.addAccomp(b.bars[0], fig, { phraseIndex: 0, dyn }); asm.advance(4);
      asm.addMelody(b.phrases[1], part, { pickup: true, bars: b.bars[1] }); asm.addAccomp(b.bars[1], fig, { phraseIndex: 1, dyn }); asm.advance(4);
      lastConsBars = b.bars[1];
      if (lifted) liftedCons = b.phrases[1];
    }
    lastSection = part;
  });

  // Coda: an echo of the last phrase ending (4-bar coda) and the final tonic.
  asm.section('Coda');
  const codaStart = asm.cursor;
  const finalBars = finalBarsFor(tempo, beats);
  // The echo repeats the cadence it just sang, so it sits on the chords it was composed over.
  const endRoot = (rootPc + liftBy) % 12; // the key the piece ends in (flag `lift` may have raised it)
  const tonicBars = parse(picardy ? ['I', 'I'] : [TONIC_OF[mode], TONIC_OF[mode]], mode, endRoot);
  const coda = codaBars.length === 4 ? [...lastConsBars.slice(2, 4), ...tonicBars] : tonicBars;
  const lastCons = liftedCons ?? (lastSection === 'A' && form.parts[form.parts.length - 1] === 'A' ? consequent2
    : lastSection === 'A' ? consequent : lastSection === "A'" ? consequent2 : bMaterial[lastSection].phrases[1]);
  const finalPitch = nearestPc(lastCons.endPitch, endRoot);
  if (coda.length === 4) {
    const src = lastCons.notes.filter((n) => n.bar >= 2 && !n.ornament);
    // Echo shifted by an octave (preferably down) so the leap from the phrase end stays within an octave.
    const lo = Math.min(...src.map((n) => n.pitch)), hi = Math.max(...src.map((n) => n.pitch));
    const shifts = [-12, 0, 12].filter((s) => lo + s >= MELODY_LOW && hi + s <= MELODY_HIGH && Math.abs(src[0].pitch + s - lastCons.endPitch) <= 12);
    let echo = [];
    if (headMotif) {
      // The last thing the piece says is the figure it was built on.
      const shift = nearestPc(finalPitch, ((headMotif.pitches[0] % 12) + 12) % 12) - headMotif.pitches[0];
      let t = 0;
      echo = headMotif.rhythm.map((d, i) => {
        const n = { time: near(t), duration: d, pitch: Math.max(MELODY_LOW, Math.min(MELODY_HIGH, headMotif.pitches[i] + shift)), strong: isStrong(t, beats), bar: 0 };
        t = near(t + d);
        return n;
      });
      echo.push({ time: near(beats), duration: beats, pitch: finalPitch, strong: true, bar: 1 });
    } else if (src.length && shifts.length) {
      const shift = shifts[0];
      echo = src.map((n) => ({ ...n, bar: n.bar - 2, time: near(n.time - 2 * beats), pitch: n.pitch + shift }));
    } else {
      echo = [{ time: 0, duration: beats * 2, pitch: finalPitch, strong: true, bar: 0 }];
    }
    if (echo.length) {
      const prevP = echo.length > 1 ? echo[echo.length - 2].pitch : echo[0].pitch;
      let last = nearestPc(echo[echo.length - 1].pitch, endRoot);
      while (last - prevP > 12 && last - 12 >= MELODY_LOW) last -= 12;
      while (prevP - last > 12 && last + 12 <= MELODY_HIGH) last += 12;
      echo[echo.length - 1].pitch = last;
    }
    asm.addMelody({ notes: echo }, 'coda', { bars: coda });
    asm.addAccomp(coda.slice(0, 2), figA, { forceRootFirst: false, phraseBars: false, dyn: 0.7 });
    asm.advance(2);
    asm.finalChord(nearestPc(echo.length ? echo[echo.length - 1].pitch : finalPitch, endRoot), coda.slice(2, 2 + finalBars), figCoda);
  } else {
    asm.finalChord(finalPitch, coda.slice(0, finalBars), figCoda);
  }

  const features = {
    form: form.name, parts: form.parts.join(' '), introBars: intro.length, codaBars: coda.length, bInRelative, bKey: bKeyName, picardy,
    motifKind: headMotif ? headMotif.kind : null, lift: liftBy,
    left: figA.label, leftA2: figA2 === figA ? null : figA2.label, leftB: figB === figA ? null : figB.label, leftC: form.parts.includes('C') && figC !== figA ? figC.label : null,
    leftSignature: figA.signature, leftBSignature: figB.signature, ...melodyFeatures(ch),
  };
  const leftParts = [`A: ${features.left}`];
  if (features.leftA2) leftParts.push(`A': ${features.leftA2}`);
  if (features.leftB) leftParts.push(`B: ${features.leftB}`);
  if (features.leftC) leftParts.push(`C: ${features.leftC}`);
  const description = `${meter}, form ${features.form} (${features.parts}), ${intro.length}-bar intro, ${asm.cursor - codaStart}-bar coda${bKeyName === 'home' ? '' : `, B in the ${bKeyName} key`}${picardy ? ', Picardy third' : ''}${headMotif ? `, ${headMotif.kind} motif` : ''}${liftBy ? `, last A ${liftBy === 1 ? 'a semitone' : 'a tone'} higher` : ''}. `
    + `Left hand ${leftParts.join('; ')}. ` + melodyText(features, 'last A');
  return finishPiece(asm, { ...common, introLength: intro.length, features, description, finalBars, liftBy, liftBar });
}

// Twelve-bar blues: intro, three choruses (call, call, response), final chord.
function generateBlues(ctx, parse, common) {
  const { rng, rngMelody, rngLeft, beats, ch, scale, tempo, style, mode, rootPc } = common;
  const tonic = mode === 'major' ? 'I7' : 'i7';
  const chorusChords = pick(rng, BLUES_FORMS[mode]);
  const introBars = pick(rng, [[tonic], [tonic, tonic], ['V7']]);
  const intro = parse(introBars);
  const figA = drawFiguration(rngLeft, style, tempo);
  const figB = chance(rngLeft, 0.75) ? drawFiguration(rngLeft, style, tempo) : varyFiguration(rngLeft, figA, style);
  for (const f of [figA, figB]) if (f.kind === 'boogie' || f.kind === 'walking') f.cadenceFill = 'none';
  const figCoda = { kind: 'block', strikes: [0], held: true, bassEvery: true, wide: false, lowBass: figA.lowBass, cadenceFill: 'none', accentBeat: 0, label: 'sustained chord', signature: 'coda' };
  const sectionDynamics = { 'Chorus 1': 0.95, 'Chorus 2': rand(rng, 0.85, 1.05), 'Chorus 3': 1.05, coda: 0.8 };
  const rplan = drawRhythmPlan(rngMelody, ctx);
  const pickup = drawPickup(rngMelody, ctx, style.pickup ?? 0.4);
  const asm = createAssembler({ rngMelody, rngLeft, beats, ch, scale, tempo, style, sectionDynamics, pickup });

  asm.section('Intro');
  asm.addAccomp(intro, figA, { phraseBars: false, alwaysRoot: true });
  asm.advance(intro.length);

  // The melody hears the turnaround bar as tonic; only the left hand plays V7 there.
  const accBars = [parse(chorusChords.slice(0, 4)), parse(chorusChords.slice(4, 8)), parse(chorusChords.slice(8, 12))];
  const melBars = [accBars[0], accBars[1], parse([...chorusChords.slice(8, 11), tonic])];
  const lastAcc = [accBars[0], accBars[1], parse([...chorusChords.slice(8, 11), tonic])];
  const startPitch = nearestPc(ch.register, accBars[0][0][0].pcs[chance(rngMelody, 0.5) ? 1 : 2]);
  const peak = Math.min(MELODY_HIGH - 1, startPitch + ch.range);
  const makeChorus = () => {
    const call = generatePhrase(rngMelody, ctx, melBars[0], { startPitch, fixedStart: true, rhythms: [rplan.a, rplan.a, rplan.b, null], peak, peakBar: -1, endPc: pick(rngMelody, [melBars[0][3][0].pcs[0], melBars[0][3][0].pcs[2]]), endNear: startPitch - 2, nextStart: startPitch, shape: ch.shapes[0] });
    const responseStart = nearestPc(Math.min(startPitch + 4, MELODY_HIGH - 6), melBars[2][0][0].pcs[1]);
    const call2 = parallelConsequent(rngMelody, ctx, melBars[1], call, { endPc: melBars[1][3][0].pcs[chance(rngMelody, 0.5) ? 0 : 2], endNear: responseStart - 3, nextStart: responseStart, peak, peakBar: 2, rhythms: [null, null, rplan.a2, null] });
    const response = generatePhrase(rngMelody, ctx, melBars[2], { startPitch: responseStart, fixedStart: true, anchor: startPitch, rhythms: [rplan.a, rplan.b, rplan.a2, null], motif: call.motif, peak, peakBar: 0, endPc: rootPc, endLow: true, endNear: startPitch - 4, nextStart: startPitch, shape: ch.shapes[1] });
    return [call, call2, response];
  };
  const chorus1 = makeChorus();
  const chorus2 = makeChorus();
  const plan = [['Chorus 1', chorus1, figA], ['Chorus 2', chorus2, figB], ['Chorus 3', chorus1, figA]];
  plan.forEach(([name, phrases, fig], idx) => {
    const last = idx === plan.length - 1;
    asm.section(name);
    phrases.forEach((phrase, i) => {
      asm.addMelody(phrase, name, { octaves: ch.octaves && last, pickup: i !== 2 });
      asm.addAccomp(last && i === 2 ? lastAcc[i] : accBars[i], fig, { phraseIndex: i === 1 ? 1 : 0, alwaysRoot: true });
      asm.advance(4);
    });
  });

  asm.section('Coda');
  asm.finalChord(nearestPc(chorus1[2].endPitch, rootPc), parse(finalBarsFor(tempo, beats) === 2 ? [tonic, tonic] : [tonic]), figCoda);

  const features = {
    form: '12-bar blues', parts: 'intro, 3 choruses, coda', introBars: intro.length, codaBars: 2, bInRelative: false,
    left: figA.label, leftB: figB.label, leftSignature: figA.signature, leftBSignature: figB.signature, ...melodyFeatures(ch),
  };
  const description = `${common.meter} shuffle, 12-bar blues, three choruses (call, call, response), ${intro.length}-bar intro, 2-bar coda. `
    + `Left hand choruses 1 and 3: ${figA.label}; chorus 2: ${figB.label}. ` + melodyText(features, 'last chorus');
  return finishPiece(asm, { ...common, introLength: intro.length, features, description, finalBars: finalBarsFor(tempo, beats) });
}

// Time map: pulses -> seconds. A pianist does not play to a metronome: a phrase leans forward and
// broadens into its cadence, a new section settles as it begins, and the last bars slow down. The
// tempo factor is a product of bounded terms; the map integrates it once and looks it up.
export function makeTimeMap(piece) {
  const { tempo, beats, totalBeats, sections, rubato = 0.5, ritardando } = piece;
  const secPerBeat = 60 / tempo;
  const rit = ritardando ?? { start: totalBeats - 2 * beats, end: totalBeats };
  const introBeats = (sections?.[1]?.bar ?? 0) * beats;
  const periodBeats = 8 * beats;
  const sectionStarts = (sections ?? []).slice(1).map((s) => s.bar * beats);

  const factorAt = (b) => {
    let f = 1;
    if (rubato > 0 && b >= introBeats) {
      const x = (b - introBeats) % periodBeats;
      const pos = x / periodBeats;
      f *= 1 + rubato * (pos < 0.65 ? -0.025 * Math.sin(Math.PI * pos / 0.65) : 0.05 * (pos - 0.65) / 0.35);
      const toBoundary = periodBeats - x;
      if (toBoundary <= 1) f *= 1 + 0.08 * rubato; // a breath before the cadence
      else if (Math.abs(toBoundary - periodBeats / 2) < 1) f *= 1 + 0.03 * rubato;
    }
    for (const s of sectionStarts) if (b >= s && b < s + 1) { f *= 1 + 0.04 * rubato; break; }
    if (b < 1) f *= 1.05;
    f = Math.max(0.95, Math.min(1.12, f));
    if (b >= rit.start) f *= 1 + 0.4 * Math.min(1, (b - rit.start) / Math.max(1e-6, rit.end - rit.start));
    return f;
  };

  // Integrate on a 1/24 grid once, then look up with linear interpolation.
  const step = 1 / 24;
  const n = Math.ceil(totalBeats / step) + 2;
  const table = new Float64Array(n);
  for (let i = 1; i < n; i++) table[i] = table[i - 1] + secPerBeat * step * factorAt((i - 0.5) * step);
  const toSeconds = (beat) => {
    const x = Math.max(0, beat) / step, i = Math.min(n - 2, Math.floor(x)), f = x - i;
    return table[i] + (table[i + 1] - table[i]) * f;
  };
  let lastEnd = 0;
  for (const nn of piece.notes) lastEnd = Math.max(lastEnd, toSeconds(nn.time + nn.duration));
  return { toSeconds, factorAt, totalSeconds: Math.max(lastEnd, toSeconds(totalBeats)) + 1.2 };
}

// The performance layer: what separates a pianist from a sequencer. One offset in seconds per note
// (same order as piece.notes), deterministic from the seed, applied to audio and MIDI only so the
// piano roll and the editor keep working on the written grid.
// Where each note's sound ends once the sustain pedal is counted in: at the written end, or
// later. A key the hand let go of to reach the next notes (`heldTo`) rings to the length it was
// composed with; a left-hand chord tone rings until the harmony changes, the pedal lifting just
// before the new chord so nothing smears; a bass below C3 stops when the next bass arrives (the
// upper note of a bass octave counts), the way a pianist changes the pedal on a new bass.
// Playback and MIDI both use this: the written notes are what the hands do, the sound is what
// the pedal keeps.
export function pedalledEnds(piece, { pedal = true } = {}) {
  const spans = piece.chords.map((c) => ({ t: c.bar * piece.beats + (c.start ?? 0), pcs: c.pcs ?? [] })).sort((a, b) => a.t - b.t);
  const spanIndexAt = (t) => { let i = 0; while (i + 1 < spans.length && spans[i + 1].t <= t + 1e-6) i++; return i; };
  const ends = piece.notes.map((n) => {
    let end = n.time + n.duration;
    if (pedal && n.heldTo !== undefined) end = Math.max(end, n.heldTo); // a dry style too: the bass it wrote long stays long
    if (pedal && n.hand === 'left' && n.pedal !== false && spans.length) {
      const k = spanIndexAt(n.time);
      if (spans[k].pcs.includes(((n.pitch % 12) + 12) % 12)) end = Math.max(end, spans[k + 1] ? spans[k + 1].t - 0.05 : piece.totalBeats);
    }
    return end;
  });
  const lows = piece.notes.map((n, i) => [n, i]).filter(([n]) => n.hand === 'left' && n.pitch < 48).sort((a, b) => a[0].time - b[0].time);
  for (let i = 0; i + 1 < lows.length; i++) {
    const [n, idx] = lows[i], [next] = lows[i + 1];
    if (next.pitch === n.pitch) continue;
    // The composed length is kept: a bass the hand let go of still rings as long as it was written.
    ends[idx] = Math.min(ends[idx], Math.max(n.heldTo ?? (n.time + n.duration), next.time - 0.02));
  }
  return ends;
}

export function performNotes(piece) {
  const rng = mulberry32((piece.seed * 11 + 7) >>> 0);
  const scale = piece.rubato >= 0.8 ? 1 : piece.rubato >= 0.45 ? 0.8 : 0.6;
  const secPerBeat = 60 / piece.tempo;
  const swingRatio = piece.swing ? rng() * 0.5 + 1.8 : 0; // 1.8..2.3 : 1 instead of an exact triplet
  const byOnset = new Map();
  for (const n of piece.notes) {
    const k = n.hand + ':' + n.time.toFixed(4);
    if (!byOnset.has(k)) byOnset.set(k, (rng() - 0.5) * (n.hand === 'right' ? 0.014 : 0.018) * scale);
  }
  // Wide or rolled left-hand chords are spread from the bottom, a little slower in slow music.
  const rollStep = piece.tempo <= 70 ? 0.03 : piece.tempo >= 118 ? 0.016 : 0.022;
  const strikes = new Map();
  piece.notes.forEach((n, i) => {
    if (!n.spread) return;
    const k = n.time.toFixed(4);
    if (!strikes.has(k)) strikes.set(k, []);
    strikes.get(k).push(i);
  });
  const rollOffset = new Map();
  for (const idxs of strikes.values()) {
    const sorted = [...idxs].sort((x, y) => piece.notes[x].pitch - piece.notes[y].pitch);
    sorted.forEach((idx, k) => rollOffset.set(idx, (k - (sorted.length - 1) / 2) * rollStep));
  }
  return piece.notes.map((n, i) => {
    if (n.roll) return 0; // a roll is already spread out in the written time
    let off = (byOnset.get(n.hand + ':' + n.time.toFixed(4)) ?? 0) + (rollOffset.get(i) ?? 0);
    if (n.hand === 'right' && !n.ornament) off -= 0.021 * scale; // the melody leads the bass
    if (n.pickup) off -= 0.012 * scale; // an upbeat pushes into the downbeat
    const frac = n.time - Math.floor(n.time);
    if (frac < 1e-6 && n.hand === 'left' && off < 0) off = 0; // a downbeat bass is never early
    if (swingRatio) {
      const third = Math.abs(frac - 2 / 3) < 1e-6;
      if (third) off += (swingRatio / (swingRatio + 1) - 2 / 3) * secPerBeat;
      if (third && n.hand === 'right') off += 0.014; // laid back
    }
    return Math.max(-0.06, Math.min(0.06, off));
  });
}
