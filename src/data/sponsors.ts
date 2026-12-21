// Past and present supporters, from ARC's previous website, records and the
// RMJSC 2027 sign-up page.
// Sponsors at $250 or more are promised a logo on this site: add `logo: '/sponsors/name.svg'`
// (put the file in public/sponsors/) and it replaces the name.

export type Supporter = { name: string; url?: string; logo?: string };

export const supporters: Supporter[] = [
  { name: 'Kiwanis International', url: 'https://www.kiwanis.org/' },
  { name: 'Walmart.org', url: 'https://walmart.org/' },
  { name: 'Cenovus Energy', url: 'https://www.cenovus.com/' },
  { name: 'Mount Royal University', url: 'https://www.mtroyal.ca/' },
  { name: 'CNOOC' },
  { name: 'ABCRC' },
  { name: 'World Health Institute', url: 'https://www.worldhealthinstitute.org/' },
  { name: 'Western Mechatronics', url: 'https://www.westernmech.ca/' },
  { name: 'AUAV Tech', url: 'https://auav.ca/' },
  { name: 'Inthinking GLC', url: 'https://inthinkingyouthclub.com/' },
  { name: 'Rocky Mountain Science' },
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
