import type { Content } from './schema';

const gameIcon = (what: string, author: 'Lorc' | 'Delapouite', slug: string) => ({
  what: `${what} icon`,
  author,
  license: 'CC BY 3.0',
  url: `https://game-icons.net/1x1/${author.toLowerCase()}/${slug}.html`,
});

/** Every third-party asset must be listed here (shown on the Credits screen). */
export const credits: Content['credits'] = [
  gameIcon('Meditation', 'Lorc', 'meditation'),
  gameIcon('Lungs', 'Delapouite', 'lungs'),
  gameIcon('Lotus', 'Lorc', 'lotus'),
  gameIcon('Vortex', 'Lorc', 'vortex'),
  gameIcon('Pill', 'Lorc', 'pill'),
  gameIcon('Broadsword', 'Lorc', 'broadsword'),
  gameIcon('Sun', 'Lorc', 'sun'),
  gameIcon('Yin yang', 'Delapouite', 'yin-yang'),
  gameIcon('Lightning helix', 'Lorc', 'lightning-helix'),
  gameIcon('Scroll unfurled', 'Lorc', 'scroll-unfurled'),
  gameIcon('Hourglass', 'Lorc', 'hourglass'),
  gameIcon('Cog', 'Lorc', 'cog'),
  gameIcon('Quill ink', 'Lorc', 'quill-ink'),
  gameIcon('Crystal growth', 'Lorc', 'crystal-growth'),
  gameIcon('Open book', 'Lorc', 'open-book'),
  gameIcon('Third eye', 'Lorc', 'third-eye'),
  {
    what: 'Fonts: Cinzel, EB Garamond, Ma Shan Zheng',
    author: 'Natanael Gama; Georg Duffner & Octavio Pardo; Ma ShanZheng',
    license: 'SIL Open Font License 1.1',
    url: 'https://fonts.google.com/',
  },
  {
    what: 'break_infinity.js',
    author: 'Patashu & contributors',
    license: 'MIT',
    url: 'https://github.com/Patashu/break_infinity.js',
  },
];
