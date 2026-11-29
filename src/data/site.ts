// Facts used across the site. Change them here, not in the pages.

export const site = {
  name: 'Alpine Reasoning Challenge',
  shortName: 'ARC',
  url: 'https://archallenge.org',
  description:
    'Alpine Reasoning Challenge (ARC) is a student-run nonprofit in Calgary. We run free STEM contests and classes for young people.',
  email: 'info@archallenge.org',
  sponsorEmail: 'sponsor@archallenge.org',
  newsletter: 'https://alpinereasoning.substack.com/',
  instagram: 'https://www.instagram.com/archallenge_/',
  discord: 'https://discord.gg/un5cdbqEAF',
};

// The look a first-time visitor gets: 'light', 'dark', or 'system' to follow their device.
// The button in the header switches it, and their choice is remembered.
export const defaultTheme: 'light' | 'dark' | 'system' = 'light';

export const nav = [
  { label: 'Contests', href: '/contests/', also: ['/rmjsc/', '/sst/'] },
  { label: 'Classes', href: '/classes/' },
  { label: 'Past papers', href: '/archive/' },
  { label: 'About', href: '/about/' },
  { label: 'Sponsors', href: '/sponsors/' },
  { label: 'Contact', href: '/contact/' },
];

export type Registration =
  | { status: 'soon' }
  | { status: 'open'; url: string }
  | { status: 'closed' };

// The next event. It drives the home page banner, the header button and the contest page.
// When the form is live, change registration to: { status: 'open', url: 'https://forms.gle/...' }
export const nextEvent = {
  name: 'Rocky Mountain Junior Science Contest',
  shortName: 'RMJSC',
  edition: '8th annual',
  href: '/rmjsc/',
  isoDate: '2027-01-24',
  place: 'Calgary, venue to be announced',
  team: 'Teams of 3',
  cost: 'Free, lunch included',
  registration: { status: 'soon' } as Registration,
};

// Dates are formatted at build time in UTC, so they never shift with a time zone.
export function formatDate(iso: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC', ...options }).format(new Date(`${iso}T00:00:00Z`));
}

export const faq = [
  {
    q: 'Does it cost anything?',
    a: 'No. ARC contests and classes are free, and in-person contests include lunch. Sponsors and donors cover the costs.',
  },
  {
    q: 'Does my child need a team?',
    a: 'No. Students can sign up on their own, and we place them on a team.',
  },
  {
    q: 'Do you need contest experience?',
    a: 'No. Our contests welcome first-timers. Problems usually start with ideas from school and get harder part by part, and partial work earns marks.',
  },
  {
    q: 'What ages can take part?',
    a: 'Each event lists who can enter. In 2026, the science contest was recommended for grades 7 to 9, with younger students welcome. The Summit STEM Triathlon was open to grade 10 and under.',
  },
  {
    q: 'Who runs ARC?',
    a: 'Student volunteers write the problems, run the events and teach the workshops. ARC has been an incorporated Alberta nonprofit since October 2024.',
  },
  {
    q: 'Where are events held?',
    a: 'In Calgary. Past in-person contests were held at the University of Calgary. We post each venue once it is booked.',
  },
  {
    q: 'What about allergies or dietary needs?',
    a: 'Tell us when you register. We try to accommodate dietary restrictions and most allergies.',
  },
];
