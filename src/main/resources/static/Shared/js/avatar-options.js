// avatar-options.js – a választható avatarok és háttérszínek (a profilkép "Netflix-stílusú" készlete).
// A kulcsokat tároljuk (nem fájlnevet, nem színkódot), a kinézetük a sprite-ban (avatars.svg) és a CSS-ben (.avatar-color--kulcs) van.
// TODO-BACKEND: ugyanez a két lista a szerver AccountValidator osztályában is megvan, a szerver csak ezeket fogadja el.

export const AVATARS = [
  { key: 'rocket', label: 'Rakéta' },
  { key: 'robot', label: 'Robot' },
  { key: 'ball', label: 'Labda' },
  { key: 'rook', label: 'Bástya' },
  { key: 'note', label: 'Hangjegy' },
  { key: 'code', label: 'Kód' },
  { key: 'palette', label: 'Paletta' },
  { key: 'leaf', label: 'Levél' },
  { key: 'book', label: 'Könyv' },
  { key: 'owl', label: 'Bagoly' },
  { key: 'trophy', label: 'Serleg' },
  { key: 'star', label: 'Csillag' },
  { key: 'cat', label: 'Macska' },
  { key: 'dog', label: 'Kutya' },
  { key: 'dumbbell', label: 'Súlyzó' },
  { key: 'game', label: 'Játék' },
  { key: 'flask', label: 'Lombik' },
];

export const AVATAR_COLORS = [
  { key: 'blue', label: 'Kék' },
  { key: 'indigo', label: 'Indigó' },
  { key: 'purple', label: 'Lila' },
  { key: 'fuchsia', label: 'Fukszia' },
  { key: 'pink', label: 'Rózsaszín' },
  { key: 'red', label: 'Piros' },
  { key: 'orange', label: 'Narancs' },
  { key: 'amber', label: 'Borostyán' },
  { key: 'lime', label: 'Lime' },
  { key: 'green', label: 'Zöld' },
  { key: 'teal', label: 'Pávakék' },
  { key: 'cyan', label: 'Ciánkék' },
  { key: 'sky', label: 'Égkék' },
  { key: 'brown', label: 'Barna' },
  { key: 'slate', label: 'Palakék' },
  { key: 'graphite', label: 'Grafit' },
];

export const DEFAULT_AVATAR_COLOR = 'blue';

export const isAvatarKey = (key) => AVATARS.some((avatar) => avatar.key === key);
export const isAvatarColorKey = (key) => AVATAR_COLORS.some((color) => color.key === key);
