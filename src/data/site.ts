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
// registration is { status: 'soon' }, { status: 'open', url: '...' } or { status: 'closed' }.
export const nextEvent = {
  name: 'Rocky Mountain Junior Science Contest',
  shortName: 'RMJSC',
  edition: '8th annual',
  href: '/rmjsc/',
  // Two or three sentences for someone who has never heard of it. Shown on the event card.
  about:
    'RMJSC is a one-day, hands-on science contest. In teams of three, you’ll write up a live experiment, design one of your own and work through a round of science questions. You don’t need to know everything, and first-timers are welcome.',
  isoDate: '2027-01-24',
  // For search engines: the same times as `time`, with Calgary’s winter offset.
  starts: '2027-01-24T10:00:00-07:00',
  ends: '2027-01-24T16:00:00-07:00',
  time: '10:00 AM to 4:00 PM',
  place: 'University of Calgary',
  grades: 'Grade 10 and under',
  aimedAt: 'Aimed at grades 7 to 10',
  team: 'Teams of 3',
  cost: 'Free, lunch and snacks included',
  registration: { status: 'open', url: 'https://rmjsc.archallenge.org/' } as Registration,
};

// Register links open the sign-up site in a new tab. Screen readers hear so from the hidden note.
export const newTab = { target: '_blank', rel: 'noopener' };

// Dates are formatted at build time in UTC, so they never shift with a time zone.
export function formatDate(iso: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC', ...options }).format(new Date(`${iso}T00:00:00Z`));
}

const reg = nextEvent.registration;

type Question = { q: string; a: string; link?: { label: string; href: string } };

export const faq: Question[] = [
  // Only while sign-up is open.
  ...(reg.status === 'open'
    ? [
        {
          q: 'How do we sign up for the next contest?',
          a: `Registration for the ${nextEvent.name} is open now. One person fills out the form for the whole team, and spots are first come, first served.`,
          link: { label: `Register for ${nextEvent.shortName}`, href: reg.url },
        },
      ]
    : []),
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
    a: 'Each event lists who can enter. The 2027 science contest is open to grade 10 and under, and aimed at grades 7 to 10. The 2026 Summit STEM Triathlon was also open to grade 10 and under.',
  },
  {
    q: 'Who runs ARC?',
    a: 'Student volunteers write the problems, run the events and teach the workshops. ARC has been an incorporated Alberta nonprofit since October 2024.',
    link: { label: 'Meet the team', href: '/about/#team' },
  },
  {
    q: 'Where are events held?',
    a: 'In Calgary. The next science contest is at the University of Calgary, where our past in-person contests were held. Some future events will also be at Mount Royal University. We post each venue once it is booked.',
  },
  {
    q: 'What about allergies or dietary needs?',
    a: 'Tell us when you register. We try to accommodate dietary restrictions and most allergies.',
  },
];
