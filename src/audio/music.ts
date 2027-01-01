// The recordings the game can play. Every licence is that of the performance: the works are in the public domain.

export interface Piece {
  file: string;
  /** Shown to the players, in French. */
  title: string;
  performer: string;
  licence: string;
  /** The page of the recording. It is checked against CREDITS.md. */
  source: string;
  /** Absent in the public domain. */
  licenceUrl?: string;
  /** Measured, so that every piece sounds as loud as the others. */
  gain: number;
}

export const PIECES: readonly Piece[] = [
  { file: 'gnossienne-1.ogg', title: 'Gnossienne nº 1, Satie', performer: 'La Pianista', licence: 'CC BY-SA 3.0', gain: 1.6,
    source: 'https://commons.wikimedia.org/wiki/File:Satie_-_Gnossienne_1.ogg',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/3.0/' },
  { file: 'gnossienne-3.ogg', title: 'Gnossienne nº 3, Satie', performer: 'La Pianista', licence: 'CC BY-SA 3.0', gain: 1.68,
    source: 'https://commons.wikimedia.org/wiki/File:Gnossienne_3_%28Satie%29.ogg',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/3.0/' },
  { file: 'gnossienne-5.ogg', title: 'Gnossienne nº 5, Satie', performer: 'La Pianista', licence: 'CC BY-SA 3.0', gain: 0.46,
    source: 'https://commons.wikimedia.org/wiki/File:Gnossienne_5_%28Satie%29.ogg',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/3.0/' },
  { file: 'gymnopedie-1.ogg', title: 'Gymnopédie nº 1, Satie', performer: 'Robin Alciatore, Musopen', licence: 'domaine public', gain: 0.84,
    source: 'https://commons.wikimedia.org/wiki/File:Erik_Satie_-_gymnopedies_-_la_1_ere._lent_et_douloureux.ogg' },
  { file: 'pavane.ogg', title: 'Pavane pour une infante défunte, Ravel', performer: 'Thérèse Dussaut', licence: 'CC BY-SA 2.0', gain: 0.68,
    source: 'https://commons.wikimedia.org/wiki/File:Maurice_Ravel_-_Th%C3%A9r%C3%A8se_Dussaut_-_Pavane_pour_une_infante_d%C3%A9funte.ogg',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/2.0/' },
  { file: 'canope.ogg', title: 'Canope, Debussy', performer: 'Giorgi Latsabidze', licence: 'Licence Art Libre', gain: 2.82,
    source: 'https://commons.wikimedia.org/wiki/File:Debussy-_Preludes,_Book_2-_X._Canope.oga',
    licenceUrl: 'https://artlibre.org/licence/lal/en/' },
  { file: 'bruyeres.ogg', title: 'Bruyères, Debussy', performer: 'Giorgi Latsabidze', licence: 'Licence Art Libre', gain: 1.06,
    source: 'https://commons.wikimedia.org/wiki/File:Debussy-_Preludes,_Book_2-_V._Bruyeres._Giorgi_Latsabidze.oga',
    licenceUrl: 'https://artlibre.org/licence/lal/en/' },
  { file: 'terrasse.ogg', title: 'La terrasse des audiences du clair de lune, Debussy', performer: 'Giorgi Latsabidze', licence: 'Licence Art Libre', gain: 0.9,
    source: 'https://commons.wikimedia.org/wiki/File:Debussy-_Pr%C3%A9ludes,_Book_2-_VII._La_Terrasse_Des_Audiences_Du_Clair_De_Lune.oga',
    licenceUrl: 'https://artlibre.org/licence/lal/en/' },
  { file: 'fille-aux-cheveux-de-lin.mp3', title: 'La fille aux cheveux de lin, Debussy', performer: 'Patrizia Prati', licence: 'CC BY-SA 4.0', gain: 2.07,
    source: 'https://commons.wikimedia.org/wiki/File:Claude_Debussy_-_I_Livre_Prelude_VIII..._%28...La_fille_aux_cheveux_de_lin%29_-_Patrizia_Prati.ogg',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' },
  { file: 'arabesque-1.mp3', title: 'Première arabesque, Debussy', performer: 'Patrizia Prati', licence: 'CC BY-SA 4.0', gain: 1.78,
    source: 'https://commons.wikimedia.org/wiki/File:Claude_Debussy_-_Premi%C3%A8re_Arabesque_-_Patrizia_Prati.ogg',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' },
  { file: 'clair-de-lune.mp3', title: 'Clair de lune, Debussy', performer: 'Laurens Goedhart', licence: 'CC BY 3.0', gain: 0.56,
    source: 'https://commons.wikimedia.org/wiki/File:Clair_de_lune_%28Claude_Debussy%29_Suite_bergamasque.ogg',
    licenceUrl: 'https://creativecommons.org/licenses/by/3.0/' },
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
