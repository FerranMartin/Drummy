import { describe, expect, test } from 'vitest';
import { buildNotes } from '../src/core/notes.js';
import { pieceIndex } from '../src/core/pieces.js';
import { createProfile, mergeProfiles, restoreProfile } from '../src/core/profile.js';
import { collectMisses, createRun, hitInTime, isOver } from '../src/core/run.js';
import { PERFECT } from '../src/core/scoring.js';
import { AS_PLAYED, BASIC, addSection, restoreSong, toLesson } from '../src/core/song.js';

const CAJA = pieceIndex('caja');
const rhythm = { id: 'pulso', count: '1, 2, 3, 4', bars: [{ caja: 'x...x...x...x...' }] };
const song = {
  id: 'cancion-1',
  name: 'Prueba',
  duration: 21,
  hasDrums: false,
  isSplit: false,
  taps: Array.from({ length: 36 }, (_, i) => 1 + i * 0.5), // 120 bpm, desde el segundo 1
  shift: 0,
  sections: [],
  hits: null,
  volume: 0.8,
  drumsVolume: 0.2,
};

describe('una canción como lección', () => {
  const lesson = toLesson(song, () => rhythm);

  test('toma el ritmo de otra y dura los compases enteros que caben', () => {
    expect(lesson).toMatchObject({ kind: 'song', bpm: 120, barCount: 10, rhythms: { verse: rhythm } });
    expect(lesson.pulse.start).toBeCloseTo(1);
  });

  test('las notas siguen a su pulso, no a los bpm', () => {
    const notes = buildNotes(lesson, 60, 1);
    [0, 0.5, 1, 1.5].forEach((time, i) => expect(notes[i].time).toBeCloseTo(time));
  });

  test('se puntúa como cualquier lección', () => {
    const run = createRun('play', lesson, lesson.bpm, 1);
    expect(run.time).toBeCloseTo(-2); // cuatro clics
    expect(hitInTime(run, CAJA, 0.51).result).toBe(PERFECT);
    expect(collectMisses(run, 0.4)).toHaveLength(1);
    run.time = run.length + 0.2;
    expect(isOver(run)).toBe(true);
  });
});

describe('las partes', () => {
  const chorus = { id: 'dos', count: '', bars: [{ ride: 'x' }, { crash: 'x' }] };
  const { pulse } = toLesson(song, () => rhythm); // un compás cada 2 s, desde el segundo 1
  const withSections = (sections) =>
    toLesson({ ...song, sections }, (part) => (part === 'chorus' ? chorus : rhythm));

  test('cada una toca su ritmo, desde el primer compás', () => {
    const [a] = rhythm.bars;
    const [x, y] = chorus.bars;
    const lesson = withSections([
      { time: 7, part: 'chorus' },
      { time: 13, part: 'verse' },
      { time: 17, part: 'chorus' },
    ]);
    expect(lesson.bars).toEqual([a, a, a, x, y, x, a, a, x, y]);
    expect(Object.keys(lesson.rhythms)).toEqual(['verse', 'chorus']);
    expect(lesson.sections.map(({ bar }) => bar)).toEqual([0, 3, 6, 8]);
  });

  test('sin marcar o con una sola, es una canción normal', () => {
    expect(withSections([])).toMatchObject({ sections: [], count: rhythm.count });
    const onlyChorus = withSections([{ time: 1, part: 'chorus' }]);
    expect(Object.keys(onlyChorus.rhythms)).toEqual(['chorus']);
    expect(onlyChorus.bars).toHaveLength(10);
  });

  test('se colocan en el 1 más cercano, y una por compás', () => {
    let sections = addSection([], pulse, 7.6, 'chorus'); // un poco tarde
    expect(sections[0].time).toBeCloseTo(7);
    sections = addSection(sections, pulse, 6.5, 'bridge'); // un poco pronto: el mismo compás
    expect(sections).toMatchObject([{ part: 'bridge' }]);
    sections = addSection(sections, pulse, 0, 'chorus');
    expect(sections.map(({ part }) => part)).toEqual(['chorus', 'bridge']);
  });
});

test('las canciones guardadas que están rotas se quedan fuera', () => {
  expect(restoreSong(JSON.parse(JSON.stringify(song)))).toEqual(song);
  for (const broken of [
    null,
    { ...song, id: '"><img>' },
    { ...song, duration: 1e9 },
    { ...song, taps: [1, 2, 3] },
    { ...song, taps: [...song.taps, 0] },
  ]) {
    expect(restoreSong(broken)).toBeNull();
  }
  expect(restoreSong({ ...song, shift: 9, volume: 50 })).toMatchObject({ shift: 0, volume: 0.8 });
  expect(restoreSong({ ...song, isSplit: true })).toMatchObject({ isSplit: false }); // sin batería que restar
  const sections = [{ time: 5, part: 'chorus' }, { time: 9, part: '<img>' }, null];
  expect(restoreSong({ ...song, sections }).sections).toEqual([{ time: 5, part: 'chorus' }]);
});

test('cada perfil guarda qué ritmo toca en cada canción', () => {
  const ana = { ...createProfile('Ana'), songRhythms: { 'cancion-1': 'funk' }, songBars: 8 };
  expect(restoreProfile(ana)).toMatchObject({ songRhythms: { 'cancion-1': 'funk' }, songBars: 8 });
  expect(restoreProfile({ ...ana, songRhythms: { a: 1 }, songBars: 5 })).toMatchObject({
    songRhythms: {},
    songBars: 0,
  });
  const other = { ...ana, songRhythms: { 'cancion-1': 'disco', 'cancion-2': 'rock' } };
  expect(mergeProfiles(ana, other, String).songRhythms).toEqual({ 'cancion-1': 'funk', 'cancion-2': 'rock' });
});

describe('la batería de la propia canción', () => {
  const none = { kick: [], snare: [], toms: [], hihat: [], cymbals: [] };
  // Bombo en todos los 1 y, además, una caja suelta en el tercer compás
  const hits = { ...none, kick: Array.from({ length: 10 }, (_, i) => 1000 + i * 2000), snare: [5500] };
  const played = (sections, rhythmOf) => toLesson({ ...song, hits, sections }, rhythmOf).bars;
  const kick = { bombo: 'x...............' };

  test('tal como suena, cada compás es el suyo', () => {
    const bars = played([], () => ({ id: AS_PLAYED }));
    expect(bars).toHaveLength(10);
    expect(bars[2]).toEqual({ ...kick, caja: '....x...........' });
    expect(bars[3]).toEqual(kick);
  });

  test('en el ritmo básico solo queda lo que se repite', () => {
    expect(played([], () => ({ id: BASIC }))).toEqual(Array(10).fill(kick));
  });

  test('se puede combinar con otro ritmo en otra parte, sin descolocarse', () => {
    const bars = played([{ time: 5, part: 'chorus' }], (part) =>
      part === 'chorus' ? { id: AS_PLAYED } : rhythm,
    );
    expect(bars[1]).toEqual(rhythm.bars[0]);
    expect(bars[2]).toEqual({ ...kick, caja: '....x...........' });
  });

  test('un trozo sin batería se puede tocar y termina', () => {
    const empty = { ...song, hits: { ...none, kick: [19000] } };
    const lesson = toLesson(empty, () => ({ id: AS_PLAYED }));
    for (const mode of ['play', 'wait']) {
      const run = createRun(mode, lesson, lesson.bpm, 4);
      expect(run.notes).toHaveLength(0);
      run.time = run.length + 0.2;
      expect(isOver(run)).toBe(true);
    }
  });

  test('los golpes guardados que están rotos se descartan, y la canción no', () => {
    expect(restoreSong({ ...song, hits }).hits).toEqual(hits);
    for (const broken of [
      {},
      'x',
      { ...hits, kick: [3, 1] },
      { ...hits, toms: undefined },
      { ...hits, snare: ['a'] },
    ])
      expect(restoreSong({ ...song, hits: broken }).hits).toBeNull();
  });
});
