// AETHERFALL Online - music themes for the Tone.js soundtrack.
// Pure data (no browser objects), so it can be checked with node --check.
//
// Each theme: root MIDI note, scale, tempo, a 4-bar chord list (scale degrees),
// a 16-step bass line and arpeggio (degrees relative to the bar's chord root,
// null = rest), and 16-step kick / snare / hat strings ('x' = hit, '.' = rest).

export const THEMES = {
  hub: {
    name: 'Gate of Starlight', bpm: 76, root: 50, scale: 'lydian', arpKind: 'bell', drums: false,
    chords: [[0, 2, 4, 6], [5, 7, 9, 11], [3, 5, 7, 9], [1, 3, 5, 7]],
    bass: [0, null, null, null, null, null, null, null, 0, null, null, null, 4, null, null, null],
    arp: [4, null, 6, 7, 6, null, 4, null, 2, null, 4, 6, 7, null, 6, null],
    kick: '', snare: '', hat: '',
  },
  forest: {
    name: 'Verdant Circuit', bpm: 92, root: 52, scale: 'major', arpKind: 'pluck', drums: true,
    chords: [[0, 2, 4, 6], [3, 5, 7, 9], [5, 7, 9, 11], [4, 6, 8, 10]],
    bass: [0, null, null, null, 4, null, null, null, 2, null, null, null, 4, null, null, null],
    arp: [0, 2, 4, 2, 5, 4, 2, null, 4, 2, 0, 2, 4, 5, 7, null],
    kick: 'x.......x.......', snare: '....x.......x...', hat: '..x...x...x...x.',
  },
  marsh: {
    name: 'Glasswater Marsh', bpm: 84, root: 50, scale: 'dorian', arpKind: 'bell', drums: true,
    chords: [[0, 2, 4, 6], [3, 5, 7, 9], [5, 7, 9, 11], [4, 6, 8, 10]],
    bass: [0, null, null, null, null, null, 0, null, null, null, 4, null, null, null, null, null],
    arp: [null, 4, null, 7, null, 6, 4, null, null, 5, null, 7, null, 4, 2, null],
    kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
  },
  foundry: {
    name: 'Cinder Foundry', bpm: 110, root: 45, scale: 'phrygian', arpKind: 'pluck', drums: true,
    chords: [[0, 2, 4, 6], [1, 3, 5, 7], [0, 2, 4, 6], [5, 7, 9, 11]],
    bass: [0, 0, null, 0, null, 0, null, 0, 4, 0, null, 0, null, 0, 2, 0],
    arp: [0, 2, 4, 2, 0, 2, 4, 5, 4, 2, 0, 2, 4, 5, 7, 5],
    kick: 'x..x..x...x.x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
  },
  chasm: {
    name: 'Umbral Chasm', bpm: 72, root: 38, scale: 'aeolian', arpKind: 'bell', drums: true,
    chords: [[0, 2, 4, 6], [5, 7, 9, 11], [3, 5, 7, 9], [4, 6, 8, 10]],
    bass: [0, null, null, null, null, null, null, null, 2, null, null, null, null, null, 0, null],
    arp: [null, null, 6, null, null, 4, null, 7, null, null, 5, null, 4, null, 2, null],
    kick: 'x.......x.......', snare: '............x...', hat: '..x...x...x...x.',
  },
  frost: {
    name: 'Frostspire Reach', bpm: 90, root: 53, scale: 'aeolian', arpKind: 'bell', drums: true,
    chords: [[0, 2, 4, 6], [3, 5, 7, 9], [5, 7, 9, 11], [4, 6, 8, 10]],
    bass: [0, null, null, null, null, null, 4, null, 0, null, null, null, 2, null, null, null],
    arp: [7, 6, 4, 6, 7, 9, 7, 6, 4, 6, 7, 6, 4, 2, null, null],
    kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
  },
  solstice: {
    name: 'Solstice Wastes', bpm: 102, root: 55, scale: 'mixolydian', arpKind: 'pluck', drums: true,
    chords: [[0, 2, 4, 6], [6, 8, 10, 12], [3, 5, 7, 9], [4, 6, 8, 10]],
    bass: [0, null, 0, null, 2, null, 0, null, 4, null, 0, null, 2, null, 4, null],
    arp: [0, 2, 4, 2, 5, 4, 2, 4, 7, 5, 4, 2, 4, 5, 6, null],
    kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
  },
  gloam: {
    name: 'Gloamcap Hollow', bpm: 80, root: 51, scale: 'dorian', arpKind: 'bell', drums: true,
    chords: [[0, 2, 4, 6], [5, 7, 9, 11], [2, 4, 6, 8], [4, 6, 8, 10]],
    bass: [0, null, null, null, null, null, 2, null, 0, null, null, null, 4, null, null, null],
    arp: [4, null, 6, null, 7, 6, 4, null, 2, null, 4, null, 5, 4, 2, null],
    kick: 'x.......x.......', snare: '....x.......x...', hat: '..x...x...x...x.',
  },
  shore: {
    name: 'Tideglass Shore', bpm: 96, root: 53, scale: 'lydian', arpKind: 'pluck', drums: true,
    chords: [[0, 2, 4, 6], [4, 6, 8, 10], [5, 7, 9, 11], [3, 5, 7, 9]],
    bass: [0, null, null, 4, null, null, 2, null, 0, null, null, 4, null, null, 5, null],
    arp: [4, 6, 7, 6, 9, 7, 6, 4, 2, 4, 6, 7, 6, 4, 2, null],
    kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
  },
  prism: {
    name: 'Prism Basin', bpm: 100, root: 56, scale: 'lydian', arpKind: 'bell', drums: true,
    chords: [[0, 2, 4, 6], [4, 6, 8, 10], [5, 7, 9, 11], [3, 5, 7, 9]],
    bass: [0, null, null, 4, null, null, 2, null, 0, null, null, 4, null, 2, null, null],
    arp: [7, 9, 4, 7, 6, 9, 4, 6, 5, 7, 2, 5, 4, 6, 7, 11],
    kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
  },
  thornmoor: {
    name: 'Thornmoor', bpm: 86, root: 49, scale: 'dorian', arpKind: 'pluck', drums: true,
    chords: [[0, 2, 4, 6], [5, 7, 9, 11], [3, 5, 7, 9], [4, 6, 8, 10]],
    bass: [0, null, null, null, 2, null, null, null, 0, null, null, null, 4, null, 2, null],
    arp: [0, 4, 2, 4, 5, 4, 2, null, 4, 5, 7, 5, 4, 2, 4, null],
    kick: 'x.......x.x.....', snare: '....x.......x...', hat: '..x...x...x...x.',
  },
  bonereach: {
    name: 'The Bonereach', bpm: 74, root: 40, scale: 'phrygian', arpKind: 'bell', drums: true,
    chords: [[0, 2, 4, 6], [1, 3, 5, 7], [0, 2, 4, 6], [5, 7, 9, 11]],
    bass: [0, null, null, null, null, null, 0, null, null, null, 2, null, null, null, 0, null],
    arp: [null, 4, null, 6, 7, null, 4, null, null, 6, null, 5, 4, null, 2, null],
    kick: 'x.......x.......', snare: '............x...', hat: '..x...x...x...x.',
  },
  emberleaf: {
    name: 'Emberleaf Wilds', bpm: 98, root: 54, scale: 'mixolydian', arpKind: 'pluck', drums: true,
    chords: [[0, 2, 4, 6], [3, 5, 7, 9], [6, 8, 10, 12], [4, 6, 8, 10]],
    bass: [0, null, null, null, 4, null, null, null, 0, null, 2, null, 4, null, null, 5],
    arp: [4, 6, 4, 2, 5, 4, 2, 4, 7, 6, 4, 5, 6, 4, 2, null],
    kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
  },
  galewatch: {
    name: 'Galewatch Heights', bpm: 108, root: 48, scale: 'dorian', arpKind: 'bell', drums: true,
    chords: [[0, 2, 4, 6], [5, 7, 9, 11], [3, 5, 7, 9], [4, 6, 8, 10]],
    bass: [0, null, 0, null, 0, null, 4, null, 0, null, 2, null, 0, null, 4, null],
    arp: [7, null, 6, 7, 9, null, 7, 6, 4, null, 6, 7, 9, 11, 9, null],
    kick: 'x...x.x...x.x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
  },
  whisperfen: {
    name: 'Whisperfen', bpm: 82, root: 46, scale: 'aeolian', arpKind: 'pluck', drums: true,
    chords: [[0, 2, 4, 6], [5, 7, 9, 11], [2, 4, 6, 8], [4, 6, 8, 10]],
    bass: [0, null, null, null, null, null, 0, null, 4, null, null, null, 2, null, null, null],
    arp: [null, 4, null, 6, 7, null, 4, null, 2, null, 4, 5, 4, null, 2, null],
    kick: 'x.......x.......', snare: '............x...', hat: '..x...x...x...x.',
  },
  rift: {
    name: 'The Endless Rift', bpm: 126, root: 44, scale: 'phrygian', arpKind: 'bell', drums: true,
    chords: [[0, 2, 4, 6], [0, 2, 4, 6], [5, 7, 9, 11], [1, 3, 5, 7]],
    bass: [0, 0, 2, 0, 0, 0, 4, 0, 0, 0, 2, 0, 5, 0, 4, 0],
    arp: [7, 9, 7, 6, 4, 6, 7, null, 9, 11, 9, 7, 6, 4, 2, null],
    kick: 'x..x..x.x..x..x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
  },
};

// Scale table (semitones above the root).
export const SCALES = {
  lydian: [0, 2, 4, 6, 7, 9, 11],
  major: [0, 2, 4, 5, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  aeolian: [0, 2, 3, 5, 7, 8, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
};
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// Turns a scale degree into a MIDI note number. Degrees wrap into higher octaves.
export function degToMidi(root, scaleName, degree, octave = 0) {
  const sc = SCALES[scaleName] || SCALES.major;
  const n = sc.length;
  const idx = ((degree % n) + n) % n;
  const oct = Math.floor(degree / n);
  return root + octave * 12 + sc[idx] + oct * 12;
}

export function midiName(midi) {
  return NOTE_NAMES[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
}
