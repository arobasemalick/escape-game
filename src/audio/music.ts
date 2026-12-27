// The recordings the game can play. Every licence is that of the performance: the works are in the public domain.

export interface Piece {
  file: string;
  /** Shown to the players, in French. */
  title: string;
  performer: string;
  licence: string;
  /** Measured, so that every piece sounds as loud as the others. */
  gain: number;
}

export const PIECES: readonly Piece[] = [
  { file: 'gnossienne-1.ogg', title: 'Gnossienne nº 1, Satie', performer: 'La Pianista', licence: 'CC BY-SA 3.0', gain: 1.6 },
  { file: 'gnossienne-3.ogg', title: 'Gnossienne nº 3, Satie', performer: 'La Pianista', licence: 'CC BY-SA 3.0', gain: 1.68 },
  { file: 'gnossienne-5.ogg', title: 'Gnossienne nº 5, Satie', performer: 'La Pianista', licence: 'CC BY-SA 3.0', gain: 0.46 },
  { file: 'gymnopedie-1.ogg', title: 'Gymnopédie nº 1, Satie', performer: 'Robin Alciatore, Musopen', licence: 'domaine public', gain: 0.84 },
  { file: 'pavane.ogg', title: 'Pavane pour une infante défunte, Ravel', performer: 'Thérèse Dussaut', licence: 'CC BY-SA 2.0', gain: 0.68 },
  { file: 'canope.ogg', title: 'Canope, Debussy', performer: 'Giorgi Latsabidze', licence: 'Licence Art Libre', gain: 2.82 },
  { file: 'bruyeres.ogg', title: 'Bruyères, Debussy', performer: 'Giorgi Latsabidze', licence: 'Licence Art Libre', gain: 1.06 },
  { file: 'terrasse.ogg', title: 'La terrasse des audiences du clair de lune, Debussy', performer: 'Giorgi Latsabidze', licence: 'Licence Art Libre', gain: 0.9 },
  { file: 'fille-aux-cheveux-de-lin.mp3', title: 'La fille aux cheveux de lin, Debussy', performer: 'Patrizia Prati', licence: 'CC BY-SA 4.0', gain: 2.07 },
  { file: 'arabesque-1.mp3', title: 'Première arabesque, Debussy', performer: 'Patrizia Prati', licence: 'CC BY-SA 4.0', gain: 1.78 },
  { file: 'clair-de-lune.mp3', title: 'Clair de lune, Debussy', performer: 'Laurens Goedhart', licence: 'CC BY 3.0', gain: 0.56 },
];

/** How many pieces separate the first ones of two places. */
const PIECES_PER_PLACE = 4;

/** Position of the piece to play: the first one depends on the place, then they follow one another in a loop. */
export function nextPiece(previous: number | undefined, place: 1 | 2 | 3): number {
  return previous === undefined ? (place - 1) * PIECES_PER_PLACE : (previous + 1) % PIECES.length;
}

/** The performers and their licences, each named once. The invisible joiner keeps "BY-SA" on one line. */
export const MUSIC_CREDIT = `Musique : Satie, Ravel et Debussy, par ${
  [...new Set(PIECES.map(({ performer, licence }) => `${performer} (${licence})`))].join(', ').replaceAll('-', '-\u2060').replaceAll('CC BY', 'CC\u00a0BY')}.`;
