// MusicXML writer: the piece as a two-stave piano score, for MuseScore, the Sheet view and anything
// else that reads notation. MIDI carries the sound; this carries the page, and a page follows
// conventions of its own: notes are spelled by their function in the key, a note fills its time
// unless it was meant short, a bass that rings under moving chords is a second voice, a note that
// crosses a bar line is tied, a rolled chord gets an arpeggio sign, an ornament run a trill, a
// phrase a slur and a hairpin where it swells, and a system begins where a phrase does.
//
// What it still does not do: fingering.

import { isRaised, keyScale } from './composer.js';

const DIV = 24; // divisions per quarter note: enough for 32nds and for triplets

// Key signature: how many sharps (positive) or flats (negative). A mode is written with the
// signature of the major scale that shares its notes, which is what `mode` in the file then names.
const MAJOR_OFFSET = { major: 0, minor: 3, dorian: -2, phrygian: -4, lydian: -5, mixolydian: -7 };
const FIFTHS = { 0: 0, 7: 1, 2: 2, 9: 3, 4: 4, 11: 5, 6: 6, 1: -5, 8: -4, 3: -3, 10: -2, 5: -1 };
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NATURAL = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const LETTER_BY_FIFTH = ['F', 'C', 'G', 'D', 'A', 'E', 'B']; // the tonic letter of a major key, by its fifths

// Every note value the writer can spell, longest first. A duration that is not one of these is
// written as several of them tied together.
const VALUES = [
  { divs: 96, type: 'whole' }, { divs: 72, type: 'half', dots: 1 }, { divs: 48, type: 'half' },
  { divs: 36, type: 'quarter', dots: 1 }, { divs: 24, type: 'quarter' },
  { divs: 18, type: 'eighth', dots: 1 }, { divs: 16, type: 'quarter', triplet: true },
  { divs: 12, type: 'eighth' }, { divs: 9, type: '16th', dots: 1 }, { divs: 8, type: 'eighth', triplet: true },
  { divs: 6, type: '16th' }, { divs: 4, type: '16th', triplet: true }, { divs: 3, type: '32nd' },
  { divs: 2, type: '32nd', triplet: true }, { divs: 1, type: '64th' },
];
const GRACE_MAX = 3; // divisions: an ornament shorter than a 32nd is a grace note
const SWELL = 0.08; // how much louder a phrase has to get for a hairpin
const mod12 = (p) => ((p % 12) + 12) % 12;
const esc = (s) => String(s).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));

// Greedy from the longest value down: the first piece carries most of the length, so a dotted
// quarter stays a dotted quarter instead of becoming a quarter tied to an eighth.
function split(divs) {
  const out = [];
  let left = Math.round(divs);
  while (left > 0 && out.length < 8) {
    const v = VALUES.find((x) => x.divs <= left) ?? VALUES[VALUES.length - 1];
    out.push(v);
    left -= v.divs;
  }
  return out;
}

// A value on the grid of sixteenths or triplet eighths, whichever is nearer.
function nice(d) {
  const a = Math.max(6, Math.round(d / 6) * 6), b = Math.max(8, Math.round(d / 8) * 8);
  return Math.abs(a - d) <= Math.abs(b - d) ? a : b;
}

// How a pitch is spelled in this key: a scale note by the key's own letters (E sharp in F sharp
// major, C flat in G flat), a chromatic one by what it does. A raised note, the leading note of an
// applied dominant or of a minor key, is the scale note below it sharpened; a lowered one, a
// borrowed chord's note or a dominant's seventh, is the scale note above it flattened.
function makeSpeller(piece, rootPc) {
  const majorPc = mod12(rootPc + (MAJOR_OFFSET[piece.mode] ?? 0));
  const fifths = FIFTHS[majorPc] ?? 0;
  const tonicLetter = LETTER_BY_FIFTH[(((fifths + 1) % 7) + 7) % 7];
  const letterOf = new Map();
  [0, 2, 4, 5, 7, 9, 11].forEach((step, i) => letterOf.set(mod12(majorPc + step), LETTERS[(LETTERS.indexOf(tonicLetter) + i) % 7]));
  const scale = keyScale(piece.mode, rootPc);
  const timeline = (piece.chords ?? []).map((c) => ({ t: c.bar * piece.beats + (c.start ?? 0), pcs: c.pcs ?? [] })).sort((a, b) => a.t - b.t);
  const chordAt = (t) => { let i = 0; while (i + 1 < timeline.length && timeline[i + 1].t <= t + 1e-6) i++; return timeline[i]; };
  const spell = (midi, t) => {
    const pc = mod12(midi);
    let letter = letterOf.get(pc);
    if (letter === undefined) {
      const chord = chordAt(t);
      const raised = chord && chord.pcs.length ? isRaised(pc, chord, scale) : fifths >= 0;
      letter = letterOf.get(mod12(pc + (raised ? -1 : 1)));
    }
    const alter = (((pc - NATURAL[letter]) % 12) + 18) % 12 - 6;
    const octave = Math.floor(midi / 12) - 1 + (letter === 'B' && alter === 1 && pc === 0 ? -1 : 0) + (letter === 'C' && alter === -1 && pc === 11 ? 1 : 0);
    return { letter, alter, octave };
  };
  return { spell, fifths };
}

function noteXml(v, { pitch = null, voice, staff, chord = false, tie = null, grace = false, notations = [] }) {
  const parts = [];
  if (grace) parts.push('<grace slash="yes"/>');
  if (chord) parts.push('<chord/>');
  if (pitch === null) parts.push(v.measure ? '<rest measure="yes"/>' : '<rest/>');
  else parts.push(`<pitch><step>${pitch.letter}</step>${pitch.alter ? `<alter>${pitch.alter}</alter>` : ''}<octave>${pitch.octave}</octave></pitch>`);
  if (!grace) parts.push(`<duration>${v.divs}</duration>`);
  if (tie === 'start' || tie === 'both') parts.push('<tie type="start"/>');
  if (tie === 'stop' || tie === 'both') parts.push('<tie type="stop"/>');
  parts.push(`<voice>${voice}</voice>`);
  if (v.type) parts.push(`<type>${v.type}</type>`);
  for (let d = 0; d < (v.dots ?? 0); d++) parts.push('<dot/>');
  if (v.triplet) parts.push('<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>');
  parts.push(`<staff>${staff}</staff>`);
  const nots = [...notations];
  if (tie) nots.unshift(tie === 'both' ? '<tied type="stop"/><tied type="start"/>' : `<tied type="${tie}"/>`);
  if (nots.length) parts.push(`<notations>${nots.join('')}</notations>`);
  return `      <note>${parts.join('')}</note>`;
}

const direction = (inner, staff, placement = 'below') => `      <direction placement="${placement}"><direction-type>${inner}</direction-type><staff>${staff}</staff></direction>`;

// The notes of one hand as the page will show them: rolls back onto one onset, ornament runs
// into trills, the shortest ornaments into grace notes, and every note with its composed length.
function prepareHand(notes, piece, hand) {
  const events = notes.map((n) => ({ t: n.time, end: n.heldTo ?? n.time + n.duration, pitch: n.pitch, vel: n.velocity, ornament: !!n.ornament, staccato: !!n.staccato, spread: !!(n.spread || n.rolled || n.roll), roll: !!n.roll }))
    .sort((a, b) => a.t - b.t || a.pitch - b.pitch);
  // A roll is one chord on the page: its notes, written a 1/24 pulse apart, go back onto the
  // onset of the lowest. The final chord's roll starts on a beat; a lone rolled note in this hand
  // (the melody's top of that chord) goes back to that beat.
  let anchor = null;
  for (const e of events) {
    if (e.spread && anchor !== null && e.t - anchor < 0.25) e.t = anchor;
    else anchor = e.spread ? (e.roll ? Math.floor(e.t * 4 + 1e-6) / 4 : e.t) : null;
    if (e.spread && e.roll) e.t = Math.floor(e.t * 4 + 1e-6) / 4; // back onto the beat the roll starts on
  }
  if (hand !== 'right') return events;
  // An ornament run of four or more notes on two or three pitches is a trill: one note with tr,
  // lasting until the note it resolves to.
  const out = [];
  for (let i = 0; i < events.length;) {
    if (!events[i].ornament) { out.push(events[i]); i++; continue; }
    let j = i;
    while (j + 1 < events.length && events[j + 1].ornament && events[j + 1].t - events[j].end < 0.3) j++;
    const run = events.slice(i, j + 1);
    const pitches = new Set(run.map((e) => e.pitch));
    if (run.length >= 4 && pitches.size <= 3) {
      const count = new Map();
      run.forEach((e) => count.set(e.pitch, (count.get(e.pitch) ?? 0) + 1));
      const main = [...count.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
      const next = events[j + 1];
      out.push({ t: run[0].t, end: next ? next.t : run[run.length - 1].end, pitch: main, vel: run[0].vel, trill: true, ornament: false, spread: false, roll: false });
    } else {
      // Short ornaments are grace notes; a turn's or a long ornament's notes are notes.
      run.forEach((e) => out.push((e.end - e.t) * (piece.beatUnit ?? 1) * DIV <= GRACE_MAX ? { ...e, grace: true } : e));
    }
    i = j + 1;
  }
  return out;
}

// Which notes of the left hand are a second voice: a bass that goes on ringing, for a pulse or
// more, under the notes that follow it, and well past the notes struck with it. Nothing may be
// sounding below it already (the notes of a broken figure over a held bass are the upper voice,
// whatever their length), and a fifth held with the bass goes down with it.
function splitVoices(events) {
  const plain = events.filter((e) => !e.grace);
  const onsets = [...new Set(plain.map((e) => e.t))].sort((a, b) => a - b);
  const nextOnset = (t) => onsets.find((o) => o > t + 1e-6);
  const lower = new Set();
  for (const t of onsets) {
    const group = plain.filter((e) => Math.abs(e.t - t) < 1e-6).sort((a, b) => a.pitch - b.pitch);
    const nx = nextOnset(t);
    if (nx === undefined) continue;
    const below = (e) => plain.some((o) => o !== e && o.t < t - 1e-6 && o.end > t + 1e-6 && o.pitch < e.pitch);
    let k = 0;
    while (k < group.length) {
      const e = group[k];
      const others = Math.max(0, ...group.slice(k + 1).map((o) => o.end - t));
      if (!(e.end > nx + 1 / 12 && e.end - t >= 1 - 1e-6 && e.end - t >= 1.5 * others && !below(e))) break;
      k++;
    }
    for (const e of group.slice(0, k)) lower.add(e);
  }
  return { upper: events.filter((e) => !lower.has(e)), lower: [...lower] };
}

// One voice as a list of written parts, each inside one measure, with ties across bar lines.
// `fill`: a note fills its time to the next one unless it was meant short (a staccato dot then)
// or plays under a third of it; a held voice keeps its composed length instead. With `phrases`,
// each phrase without staccato gets a slur, and a hairpin where its loudness rises or falls.
function layoutVoice(events, piece, qpp, { fill, phrases = null, slurs = true }) {
  const barLen = Math.round(piece.beats * qpp * DIV);
  const toDivs = (pulses) => Math.round(pulses * qpp * DIV);
  const pieceEnd = toDivs(piece.totalBeats);
  // Onsets in whole divisions: two events that round onto one division are one chord.
  const groups = [];
  const graces = [];
  for (const e of events.slice().sort((a, b) => a.t - b.t || a.pitch - b.pitch)) {
    if (e.grace) { graces.push({ ...e, d: toDivs(e.t) }); continue; }
    const d = toDivs(e.t);
    const g = groups[groups.length - 1];
    if (g && g.d === d) g.notes.push(e); else groups.push({ d, notes: [e], t: e.t });
  }
  // Slurs and hairpins, phrase by phrase.
  const wedges = [];
  if (phrases) {
    // A group belongs to the last phrase that has begun (a phrase's final note may still be
    // sounding when the next phrase's pickup starts), so no note carries two slurs.
    const starts = phrases.map((ph) => ph.start).sort((a, b) => a - b);
    const phraseOf = (g) => { let k = -1; for (let i = 0; i < starts.length; i++) if (starts[i] <= g.t + 1e-6) k = i; return k; };
    for (let k = 0; k < starts.length; k++) {
      const inside = groups.filter((g) => phraseOf(g) === k);
      if (inside.length < 2) continue;
      if (slurs && !inside.some((g) => g.notes.some((e) => e.staccato))) { inside[0].slurStart = true; inside[inside.length - 1].slurStop = true; }
      const vel = inside.map((g) => Math.max(...g.notes.map((e) => e.vel ?? 0.5)));
      let peak = 0;
      vel.forEach((v, i) => { if (v > vel[peak]) peak = i; });
      if (peak > 0 && vel[peak] - vel[0] >= SWELL) wedges.push({ d: inside[0].d, type: 'crescendo' }, { d: inside[peak].d, type: 'stop' });
      if (peak < inside.length - 1 && vel[peak] - vel[inside.length - 1] >= SWELL) wedges.push({ d: inside[peak].d, type: 'diminuendo' }, { d: inside[inside.length - 1].d, type: 'stop' });
    }
  }
  const parts = []; // { measure, at, divs, notes, tieIn, tieOut, staccato, graces, slurStart, slurStop }
  groups.forEach((g, i) => {
    const room = (i + 1 < groups.length ? groups[i + 1].d : pieceEnd) - g.d;
    if (room <= 0) return;
    const composed = Math.max(1, toDivs(Math.max(...g.notes.map((e) => e.end))) - g.d);
    const gap = room - composed;
    const beat = 24 * qpp;
    let len, staccato = false;
    if (g.notes.some((e) => e.trill)) len = room;
    else if (!fill) len = Math.max(1, Math.min(nice(composed), room));
    else if (g.notes.some((e) => e.staccato) && gap <= beat) { len = room; staccato = composed < 0.8 * room; }
    else if (gap <= beat / 2 || (composed >= 0.3 * room && gap <= beat)) len = room;
    else len = Math.max(1, Math.min(nice(composed), room));
    len = Math.max(1, Math.round(len));
    // Grace notes lean on the note that follows them.
    const lean = graces.filter((x) => x.d <= g.d + 1 && !x.used);
    lean.forEach((x) => { x.used = true; });
    // Across bar lines: one part per measure, tied.
    let start = g.d, left = len, first = true;
    const mine = [];
    while (left > 0) {
      const measure = Math.floor(start / barLen + 1e-6);
      const at = start - measure * barLen;
      const take = Math.min(left, barLen - at);
      if (measure >= piece.totalBars || take <= 0) break;
      const part = { measure, at, divs: take, notes: g.notes, tieIn: !first, tieOut: left - take > 0, staccato: staccato && first, graces: first ? lean : [], slurStart: !!g.slurStart && first, slurStop: false };
      parts.push(part);
      mine.push(part);
      start += take; left -= take; first = false;
    }
    if (g.slurStop && mine.length) mine[0].slurStop = true; // on the note itself, not on a tied continuation
  });
  return { parts, wedges };
}

// One measure of one voice: its parts with rests in the gaps, directions where they fall, and
// tuplet brackets over each beat's worth of triplet values.
function voiceXml(parts, barLen, { voice, staff, spell, measureStart, hidden = false, marks = [], qpp = 1 }) {
  const items = [];
  let t = 0;
  let m = 0;
  const flush = (upTo) => { while (m < marks.length && marks[m].at <= upTo + 1e-6) items.push({ kind: 'mark', xml: marks[m++].xml }); };
  const rest = (divs, at) => {
    if (hidden) { flush(at); items.push({ kind: 'forward', divs }); return; }
    for (const v of split(divs)) { flush(at); items.push({ kind: 'rest', v, notations: [] }); at += v.divs; }
  };
  if (!parts.length) {
    flush(0);
    if (hidden) items.push({ kind: 'forward', divs: barLen }); else items.push({ kind: 'rest', v: { divs: barLen, measure: true }, notations: [] });
    flush(barLen);
  } else {
    for (const p of parts.sort((a, b) => a.at - b.at)) {
      if (p.at > t) rest(p.at - t, t);
      flush(p.at);
      const tAbs = measureStart + p.at;
      for (const g of p.graces) items.push({ kind: 'note', v: { divs: 0, type: '16th' }, pitch: spell(g.pitch, tAbs), grace: true, notations: [] });
      const pieces = split(p.divs);
      const notes = p.notes.slice().sort((a, b) => b.pitch - a.pitch);
      pieces.forEach((v, j) => {
        const tieStart = j < pieces.length - 1 || p.tieOut;
        const tieStop = j > 0 || p.tieIn;
        const tie = tieStart && tieStop ? 'both' : tieStart ? 'start' : tieStop ? 'stop' : null;
        notes.forEach((n, k) => {
          const notations = [];
          if (k === 0 && j === 0 && p.slurStart) notations.push('<slur type="start" number="1"/>');
          if (k === 0 && j === 0 && p.slurStop) notations.push('<slur type="stop" number="1"/>');
          if (n.spread) notations.push('<arpeggiate/>');
          if (n.trill && j === 0 && !p.tieIn) notations.push('<ornaments><trill-mark/></ornaments>');
          if (p.staccato && j === pieces.length - 1) notations.push('<articulations><staccato/></articulations>');
          items.push({ kind: 'note', v, pitch: spell(n.pitch, tAbs), chord: k > 0, tie, notations });
        });
      });
      t = p.at + p.divs;
    }
    if (t < barLen) rest(barLen - t, t);
    flush(barLen);
  }
  // Tuplet brackets: a run of triplet values, closed at every beat.
  let run = [], sum = 0;
  const close = () => {
    if (run.length) { run[0].notations.push('<tuplet type="start" bracket="yes"/>'); run[run.length - 1].notations.push('<tuplet type="stop"/>'); }
    run = []; sum = 0;
  };
  for (const it of items) {
    if (it.kind === 'forward') { close(); continue; }
    if (it.kind === 'mark' || (it.kind === 'note' && (it.grace || it.chord))) continue;
    if (!it.v.triplet) { close(); continue; }
    run.push(it); sum += it.v.divs;
    if (sum >= 24 * qpp - 1e-6) close();
  }
  close();
  return items.map((it) => {
    if (it.kind === 'mark') return it.xml;
    if (it.kind === 'forward') return `      <forward><duration>${it.divs}</duration><voice>${voice}</voice><staff>${staff}</staff></forward>`;
    if (it.kind === 'rest') return noteXml(it.v, { voice, staff, notations: it.notations });
    return noteXml(it.v, { pitch: it.pitch, voice, staff, chord: it.chord, tie: it.tie, grace: it.grace, notations: it.notations });
  });
}

const DYNAMICS = [[0.3, 'pp'], [0.45, 'p'], [0.58, 'mp'], [0.72, 'mf'], [0.86, 'f'], [Infinity, 'ff']];

// `slurs: false` leaves the phrase slurs out: the Sheet view's renderer draws a long slur as a
// high arch over the whole system, so the view goes without them and the export keeps them.
export function pieceToMusicXml(piece, title = 'Piano Music Generator', { slurs = true } = {}) {
  const qpp = piece.beatUnit ?? 1; // quarter notes per pulse (1.5 in compound meter)
  const barLen = Math.round(piece.beats * qpp * DIV);
  const [beatsSig, beatType] = (piece.meter ?? '4/4').split('/');
  const rootPc = Math.max(0, NOTE_NAMES.indexOf(piece.root)); // an unknown root reads as C rather than as nothing
  const { spell, fifths } = makeSpeller(piece, rootPc);
  const at = (d) => ({ measure: Math.floor(d / barLen + 1e-6), at: d - Math.floor(d / barLen + 1e-6) * barLen });

  const right = prepareHand(piece.notes.filter((n) => n.hand === 'right'), piece, 'right');
  const { upper, lower } = splitVoices(prepareHand(piece.notes.filter((n) => n.hand !== 'right'), piece, 'left'));
  const melody = layoutVoice(right, piece, qpp, { fill: true, phrases: piece.phrases ?? null, slurs });
  const voices = [
    { parts: melody.parts, voice: 1, staff: 1 },
    { parts: layoutVoice(upper, piece, qpp, { fill: true }).parts, voice: 5, staff: 2 },
    { parts: layoutVoice(lower, piece, qpp, { fill: false }).parts, voice: 6, staff: 2, hidden: true },
  ];
  const byMeasure = voices.map((v) => { const m = []; for (const p of v.parts) (m[p.measure] ??= []).push(p); return m; });

  // Marks on the page: dynamics at each section from how loud the melody is, hairpins where a
  // phrase swells, rit. where the slowing starts, the pedal at every change of harmony.
  const rightMarks = [];
  // The sections, as the roll names them: rehearsal marks at each one's first bar.
  (piece.sections ?? []).forEach((s) => { if (s.bar < piece.totalBars) rightMarks.push({ measure: s.bar, at: 0, xml: direction(`<rehearsal>${esc(s.name)}</rehearsal>`, 1, 'above') }); });
  let lastDyn = null;
  (piece.sections ?? []).forEach((s, i) => {
    const endBar = piece.sections[i + 1]?.bar ?? piece.totalBars;
    const ns = piece.notes.filter((n) => n.hand === 'right' && !n.ornament && n.time >= s.bar * piece.beats && n.time < endBar * piece.beats);
    if (!ns.length) return;
    const v = ns.reduce((a, n) => a + n.velocity, 0) / ns.length;
    const dyn = DYNAMICS.find(([max]) => v < max)[1];
    if (dyn !== lastDyn) { rightMarks.push({ measure: s.bar, at: 0, xml: direction(`<dynamics><${dyn}/></dynamics>`, 1) }); lastDyn = dyn; }
  });
  for (const w of melody.wedges) rightMarks.push({ ...at(w.d), xml: direction(`<wedge type="${w.type}"/>`, 1) });
  if (piece.ritardando && piece.ritardando.start < piece.totalBeats) {
    rightMarks.push({ ...at(Math.round(piece.ritardando.start * qpp * DIV)), xml: direction('<words>rit.</words>', 1, 'above') });
  }
  const leftMarks = [];
  const changes = (piece.chords ?? []).map((c) => c.bar * piece.beats + (c.start ?? 0)).filter((t, i, a) => a.indexOf(t) === i).sort((a, b) => a - b);
  const firstLeft = Math.min(...[...upper, ...lower].map((e) => e.t), Infinity);
  changes.forEach((t) => {
    if (t < firstLeft - 1e-6) return;
    const pos = at(Math.round(t * qpp * DIV));
    if (pos.measure >= piece.totalBars) return;
    leftMarks.push({ ...pos, xml: direction(`<pedal type="${leftMarks.length ? 'change' : 'start'}" line="yes"/>`, 2) });
  });
  if (leftMarks.length) leftMarks.push({ measure: piece.totalBars - 1, at: barLen, xml: direction('<pedal type="stop" line="yes"/>', 2) });
  // A stop comes before a start at the same spot, so hairpins never overlap.
  const order = (x) => (/type="stop"/.test(x.xml) ? 0 : 1);
  const marksFor = (marks, measure) => marks.filter((k) => k.measure === measure).sort((a, b) => a.at - b.at || order(a) - order(b));

  // The left staff's clef follows its register: a bar entirely above middle C reads in the treble.
  const leftLow = [];
  for (let b = 0; b < piece.totalBars; b++) leftLow.push(Math.min(...[...upper, ...lower].filter((e) => Math.floor(e.t / piece.beats + 1e-6) === b).map((e) => e.pitch), Infinity));
  const clefFor = (b) => (leftLow[b] >= 60 ? 'G' : 'F');
  const clefXml = (sign) => `<clef number="2"><sign>${sign}</sign><line>${sign === 'G' ? 2 : 4}</line></clef>`;

  // A system begins where a phrase does (a pickup stays at the end of the line before).
  const breaks = new Set();
  let lastBreak = 0;
  for (const ph of [...(piece.phrases ?? [])].sort((a, b) => a.start - b.start)) {
    const m = Math.round(ph.start / piece.beats);
    // The first line may hold just a short intro; after that a line holds a whole phrase (a coda
    // shorter than that shares the last line).
    if (m > 0 && m < piece.totalBars && m - lastBreak >= (lastBreak === 0 ? 2 : 4)) { breaks.add(m); lastBreak = m; }
  }

  const measures = [];
  let clef = null;
  for (let i = 0; i < piece.totalBars; i++) {
    const wanted = clefFor(i);
    let head = breaks.has(i) ? '      <print new-system="yes"/>\n' : '';
    if (i === 0) {
      head += `      <attributes><divisions>${DIV}</divisions>`
        + `<key><fifths>${fifths}</fifths><mode>${piece.mode}</mode></key>`
        + `<time><beats>${beatsSig}</beats><beat-type>${beatType}</beat-type></time>`
        + '<staves>2</staves>'
        + '<clef number="1"><sign>G</sign><line>2</line></clef>'
        + `${clefXml(wanted)}</attributes>\n`
        + '      <direction placement="above"><direction-type><metronome>'
        + `<beat-unit>quarter</beat-unit>${qpp === 1.5 ? '<beat-unit-dot/>' : ''}`
        + `<per-minute>${Math.round(piece.tempo)}</per-minute></metronome></direction-type>`
        + `<sound tempo="${Math.round(piece.tempo * qpp)}"/></direction>\n`;
    } else if (wanted !== clef) {
      head += `      <attributes>${clefXml(wanted)}</attributes>\n`;
    }
    clef = wanted;
    const measureStart = i * barLen;
    const lines = [
      ...voiceXml(byMeasure[0][i] ?? [], barLen, { voice: 1, staff: 1, spell, measureStart, marks: marksFor(rightMarks, i), qpp }),
      `      <backup><duration>${barLen}</duration></backup>`,
      ...voiceXml(byMeasure[1][i] ?? [], barLen, { voice: 5, staff: 2, spell, measureStart, marks: marksFor(leftMarks, i), qpp }),
    ];
    if ((byMeasure[2][i] ?? []).length) {
      lines.push(`      <backup><duration>${barLen}</duration></backup>`);
      lines.push(...voiceXml(byMeasure[2][i], barLen, { voice: 6, staff: 2, spell, measureStart, hidden: true, qpp }));
    }
    if (i === piece.totalBars - 1) lines.push('      <barline location="right"><bar-style>light-heavy</bar-style></barline>');
    measures.push(`    <measure number="${i + 1}">\n${head}${lines.join('\n')}\n    </measure>`);
  }

  return '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">\n'
    + '<score-partwise version="4.0">\n'
    + `  <work><work-title>${esc(title)}</work-title></work>\n`
    + `  <identification><creator type="composer">Piano Music Generator, seed ${piece.seed}</creator>`
    + '<encoding><software>Piano Music Generator</software>'
    + `<encoding-description>seed ${piece.seed}</encoding-description></encoding></identification>\n`
    + '  <part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>\n'
    + '  <part id="P1">\n'
    + measures.join('\n')
    + '\n  </part>\n</score-partwise>\n';
}
