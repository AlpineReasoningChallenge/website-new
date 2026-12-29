// Past and present supporters. The ones on the RMJSC 2027 sign-up page come first, in its order.
// Sponsors at $250 or more are promised a logo on this site: put the file in src/assets/sponsors/
// and import it here. Someone without a logo shows as their name.
import type { ImageMetadata } from 'astro';
import walmart from '../assets/sponsors/walmart-org.webp';
import cenovus from '../assets/sponsors/cenovus.webp';
import abcrc from '../assets/sponsors/abcrc.webp';
import mountRoyal from '../assets/sponsors/mount-royal.webp';
import kiwanis from '../assets/sponsors/kiwanis.webp';
import cnooc from '../assets/sponsors/cnooc.webp';
import westernMechatronics from '../assets/sponsors/western-mechatronics.webp';
import auav from '../assets/sponsors/auav.webp';

export type Supporter = {
  name: string;
  url?: string;
  logo?: ImageMetadata;
  /** The logo's height in pixels, set by eye so they all look about the same size. */
  height?: number;
  /** For a logo that is only a symbol: writes the name beside it. */
  showName?: boolean;
};

export const supporters: Supporter[] = [
  { name: 'Walmart.org', url: 'https://walmart.org/', logo: walmart, height: 42 },
  { name: 'Cenovus Energy', url: 'https://www.cenovus.com/', logo: cenovus, height: 42 },
  { name: 'ABCRC', url: 'https://www.abcrc.com/', logo: abcrc, height: 40 },
  { name: 'Mount Royal University', url: 'https://www.mtroyal.ca/', logo: mountRoyal, height: 62 },
  { name: 'Kiwanis International', url: 'https://www.kiwanis.org/', logo: kiwanis, height: 88 },
  { name: 'CNOOC', url: 'https://cnoocinternational.com/', logo: cnooc, height: 48 },
  { name: 'Western Mechatronics', url: 'https://www.westernmech.ca/', logo: westernMechatronics, height: 46, showName: true },
  { name: 'AUAV Tech', url: 'https://auav.ca/', logo: auav, height: 52, showName: true },
];

// From the ARC sponsorship package. Each level includes the ones before it.
export const tiers = [
  {
    level: 'Any support',
    perks: ['Send promotional material or merchandise', 'Be named an official ARC supporter'],
  },
  {
    level: '$250',
    perks: ['Be named an official ARC sponsor', 'Your logo on this website'],
  },
  {
    level: '$500',
    perks: ['Your logo on event posters and ads', 'A mention at the opening ceremony'],
  },
  {
    level: '$750',
    perks: ['A mention at the closing ceremony too'],
  },
  {
    level: '$1,000',
    perks: ['Send technical mentors or guest speakers', 'The largest gift of $1,000 or more is named title sponsor'],
  },
];
