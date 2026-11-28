// Pixel-art sprites for Kitty Dash. Generated from hand-drawn grids: each character is one pixel,
// '.' is transparent and other letters look up a color in the sprite's palette.

export type SpriteGrid = readonly string[];
export type Palette = Readonly<Record<string, string>>;

export const FRAMES = {
  cat_run1: [
    '.......k......k.',
    '......kpk....kpk',
    '......kookkkkook',
    '......kooooooook',
    '.k....koeooooeok',
    'kok...kpoolloopk',
    '.ko.kkkooooooook',
    '..kkoooooooooook',
    '...koooolllloook',
    '...kooolllllook.',
    '...kkkkkkkkkkk..',
    '....OO.....OO...',
    '...OO.....OO....',
  ],
  cat_run2: [
    '.......k......k.',
    '......kpk....kpk',
    '......kookkkkook',
    '......kooooooook',
    '.k....koeooooeok',
    'kok...kpoolloopk',
    '.ko.kkkooooooook',
    '..kkoooooooooook',
    '...koooolllloook',
    '...kooolllllook.',
    '...kkkkkkkkkkk..',
    '.....OO...OO....',
    '.....OO....OO...',
  ],
  cat_jump: [
    '.......k......k.',
    '......kpk....kpk',
    '......kookkkkook',
    '......kooooooook',
    '.k....koeooooeok',
    'kok...kpoolloopk',
    '.ko.kkkooooooook',
    '..kkoooooooooook',
    '...koooolllloook',
    '...kooolllllook.',
    '...kkkkkkkkkkk..',
    '...OO......OO...',
    '................',
  ],
  dog_run1: [
    '...kkkkk........',
    '..kbbbbbk.......',
    '.kbebbbddk....k.',
    'kkbbbbbddk...kbk',
    'nllbbbbddkkkkbk.',
    'kpllbbbdkbbbbbk.',
    '.kkkbbbbbbbbbbk.',
    '...kbblllllbbbk.',
    '...kbbbbbbbbbbk.',
    '...kkkkkkkkkkkk.',
    '....DD.....DD...',
    '...DD.....DD....',
  ],
  dog_run2: [
    '...kkkkk........',
    '..kbbbbbk.......',
    '.kbebbbddk....k.',
    'kkbbbbbddk...kbk',
    'nllbbbbddkkkkbk.',
    'kpllbbbdkbbbbbk.',
    '.kkkbbbbbbbbbbk.',
    '...kbblllllbbbk.',
    '...kbbbbbbbbbbk.',
    '...kkkkkkkkkkkk.',
    '.....DD...DD....',
    '.....DD....DD...',
  ],
  fish: [
    '...kkkkk...',
    '..kbbbbbk.k',
    '.kebcbbbbkk',
    '.kbbcbbbbkk',
    '..kbbbbbk.k',
    '...kkkkk...',
  ],
} as const satisfies Record<string, SpriteGrid>;

export const PALETTES = {
  cat: { k: '#2b1d14', o: '#f4a340', O: '#c9741f', l: '#fde6c8', p: '#f472b6', e: '#1a1a1a' },
  cat_hurt: { k: '#2b1d14', o: '#f4a340', O: '#c9741f', l: '#fde6c8', p: '#f472b6', e: '#ffffff' },
  dog_brown: { k: '#2a1a10', b: '#b07a4f', d: '#7a4f2e', l: '#f1dcc0', D: '#5e3b21', e: '#111111', p: '#f472b6', n: '#111111' },
  dog_spotty: { k: '#1f1f1f', b: '#ece7df', d: '#3b3b3b', l: '#ffffff', D: '#555555', e: '#111111', p: '#f472b6', n: '#111111' },
  fish: { k: '#1e3a5f', b: '#4f9ee8', c: '#a9d6ff', e: '#0b1b2e' },
} as const satisfies Record<string, Palette>;

/** Pre-render a grid to an offscreen canvas at an integer pixel scale (crisp when drawn with smoothing off). */
export function renderSprite(grid: SpriteGrid, palette: Palette, scale: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = grid[0].length * scale;
  canvas.height = grid.length * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = palette[row[x]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  });
  return canvas;
}
