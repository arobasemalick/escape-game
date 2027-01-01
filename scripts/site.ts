// Where GitHub Pages serves the game. The path is the name of the repository.
export const SITE = { origin: 'https://arobasemalick.github.io', base: '/escape-game/' } as const;

/** The page that players open on their phone to get their notebook. */
export const NOTEBOOKS_PAGE = `${SITE.origin}${SITE.base}notebooks.html`;
