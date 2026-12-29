// The team and alumni on the About page. If a list is empty, the page leaves that section out.
//
// Before adding anyone:
// - Get their OK, and a parent's too if they're under 18. This repository is public: what you add
//   can be seen on GitHub, and stays in its history even if you remove it later.
// - Only add links to profiles they want shown. No personal email addresses or phone numbers.
// - Remove the location and camera details from photos before adding them.
//
// Someone looks like this:
//   { name: 'First Last', role: 'Executive', school: 'School name', photo: 'first-last.jpg',
//     bio: 'Thirty to fifty words about them.',
//     links: [{ on: 'instagram', href: 'https://www.instagram.com/their-name/' }] },
// Everything but name and role can be left out, and then it isn't shown. Without a photo, they
// get a tile with their initials. Photos go in src/assets/team/: portraits about 4:5, ideally at
// least 1,000 pixels wide.
//
// Until someone sends a photo or bio, use SAMPLE_PHOTO and SAMPLE_BIO (see team-samples.ts).
import { SAMPLE_BIO, SAMPLE_PHOTO } from './team-samples';

export type Link = {
  on: 'website' | 'github' | 'linkedin' | 'codeforces' | 'devpost' | 'instagram' | 'discord';
  href: string;
};

export type Person = {
  name: string;
  role: string;
  school?: string;
  years?: string;
  /** Thirty to fifty words. */
  bio?: string;
  /** Listed under the bio, behind a "Notable achievements" button. */
  achievements?: string[];
  /** A file name in src/assets/team/. */
  photo?: string;
  links?: Link[];
};

/** For splitting the team by department. Not used now: see the commented-out part of about.astro. */
export const groups = ['Leadership', 'Content', 'Marketing', 'Outreach'] as const;
export type Member = Person & { group?: (typeof groups)[number] };

export const teamYear = '2026–27';

const waiting = { photo: SAMPLE_PHOTO, bio: SAMPLE_BIO };

export const roster: Member[] = [
  {
    name: 'Danny Wang',
    role: 'Executive Director',
    photo: SAMPLE_PHOTO,
    bio: 'Danny is a Grade 11 full IB student at Sir Winston Churchill High School. What began with building simple Python games at age seven has grown into a passion for competitive programming, mathematics, and machine learning research. He hopes to help younger students discover the thrill of solving a seemingly impossible problem. Outside of academics, you’ll find him competing in badminton tournaments or practicing piano. As executive director, he oversees all of ARC’s operations, from leading sponsorships and fundraising to managing volunteers, directing contest materials and event logistics, and building the website and registration system.',
    achievements: [
      'Canadian Mathematical Olympiad (CMO) qualifier',
      '33rd in Canada, 2026 Canadian Open Mathematics Challenge (COMC)',
      'Codeforces Master (2103 rating)',
      '3-time AIME qualifier (2025, 2026, 2027)',
      'USACO Gold',
      'CCC Senior Group II (top 1%)',
      '70+ mathematics contest awards and honour roll placements',
      '6-time Waterloo mathematics contest school champion',
      '2+ hackathon wins against post-secondary teams',
      '1st in Alberta for Grade 10, 2025 Canada Lynx Math Competition',
      'Calgary Youth Science Fair Gold Medal and Structure & Design Award',
      'RCM Level 10 piano, with First Class Honours with Distinction in Levels 6 to 9',
    ],
    links: [
      { on: 'website', href: 'https://dannywang.dev' },
      { on: 'github', href: 'https://github.com/ThePeeps191' },
      { on: 'linkedin', href: 'https://www.linkedin.com/in/dannywang-dev' },
      { on: 'codeforces', href: 'https://codeforces.com/profile/danny.wang' },
      { on: 'instagram', href: 'https://www.instagram.com/thepeeps191/' },
      { on: 'devpost', href: 'https://devpost.com/ThePeeps191' },
    ],
  },
  {
    name: 'Raymond Ma',
    role: 'Executive',
    photo: SAMPLE_PHOTO,
    bio: 'Raymond is a Grade 11 student at Sir Winston Churchill High School. He likes math and enjoys participating in math contests. In his free time, he plays piano and competes in badminton tournaments.',
    achievements: [
      '2027 AIME qualifier',
      'Cayley Contest school champion',
      '15+ other math contest awards',
      '10+ badminton medals, ranked 22nd in Alberta',
      'RCM Level 10 piano, 5+ exams with honours',
    ],
    links: [{ on: 'instagram', href: 'https://www.instagram.com/ruii.ze/' }],
  },
  {
    name: 'Jayden Lam',
    role: 'Executive',
    photo: 'jayden-lam.jpg',
    bio: 'Jayden is a Grade 11 student at Sir Winston Churchill High School. He enjoys mathematics and science contests, especially advanced calculus, which he is largely self-taught in. Outside of STEM, he also enjoys volunteering at the YMCA and other organizations.',
    achievements: [
      'AHSMC Part II qualifier',
      'Calgary Junior Math Contest Top 50',
      'CJMC Performance with Honours',
      'Youth Science Fair Silver Award',
      '100+ hours of STEM tutoring services',
    ],
    links: [{ on: 'instagram', href: 'https://www.instagram.com/illuminav2/' }],
  },
  {
    name: 'Justin Yang',
    role: 'Outreach Liaison',
    ...waiting,
    links: [{ on: 'instagram', href: 'https://www.instagram.com/blobbyblobberblob/' }],
  },
  {
    name: 'Kevin Kan',
    role: 'Executive',
    ...waiting,
    links: [{ on: 'instagram', href: 'https://www.instagram.com/myne.kan/' }],
  },
  {
    name: 'Siddhant Arora',
    role: 'Executive',
    photo: 'siddhant-arora.jpg',
    bio: 'Siddhant is a junior at Westmount Charter School in Calgary, Canada. He enjoys spending time thinking deeply about abstract math and computer science problems. Conducting AI research is something he has been fascinated with and pursues. In his free time, he enjoys playing soccer and watching K-dramas.',
    achievements: [
      'Codeforces Candidate Master',
      '2027 AIME qualifier',
      'USACO Gold',
      'CCC Senior Group III',
      'AHSMC Honourable Mention, top 20 in Alberta',
      'AI research accepted to Bench2Evidence, an AAAI-27 Bridge Program',
      '2 hackathon wins, competing against post-secondary students',
    ],
    links: [
      { on: 'website', href: 'https://www.siddhantarora.ink/' },
      { on: 'github', href: 'https://github.com/siddhantarora7' },
      { on: 'linkedin', href: 'https://www.linkedin.com/in/siddhant-arora-017023400/' },
      { on: 'codeforces', href: 'https://codeforces.com/profile/beansQ' },
    ],
  },
  {
    name: 'Tony Wangshou',
    role: 'Executive',
    photo: SAMPLE_PHOTO,
    bio: 'Tony is a Grade 11 student at Sir Winston Churchill High School. As a two-time AIME qualifier, he enjoys mathematics and math contests. In his free time, he plays badminton recreationally for fun and enjoys playing piano.',
    achievements: [
      '2-time AIME qualifier',
      '10+ other math contest awards',
    ],
    links: [{ on: 'instagram', href: 'https://www.instagram.com/tonyw.yyc/' }],
  },
  { name: 'Kevin Cui', role: 'Executive', ...waiting },
  { name: 'Emer Geng', role: 'Executive', ...waiting },
];

// From the "Our Team" page of the previous website. On wide screens they sit two to a row, in
// this order.
export const alumni: Person[] = [
  {
    name: 'Luotong Shi',
    role: 'Organizer',
    school: 'University of Waterloo',
    photo: 'luotong-shi.jpg',
    bio: 'Professional water drinker and future basket weaver.',
    links: [{ on: 'instagram', href: 'https://www.instagram.com/pinezy_/' }],
  },
  {
    name: 'Maxwell Li',
    role: 'Organizer',
    school: 'University of Waterloo',
    photo: 'maxwell-li.jpg',
    bio: 'Maxwell strives for greater bounds and to push his limits academically. In his free time, he plays badminton and trains his piano skills.',
    achievements: [
      '30+ awards in dozens of robotics tournaments and qualified for the VEX Worlds Championship 5 years in a row',
      'Top 100 Global leaderboard (TrueSkill rating) for the 2024 Over Under VEX Robotics Season',
      'Consistently in the top 0.25% performance worldwide out of 20,000+ teams',
      'Lead Coder in VEX VRC team, fluent in C++ and Java with 5+ years of experience',
      'Design and Tournament Champion awards in the 2024 FTC season',
      'Participates in numerous student advisory boards for transnational corporations and worked as a student ambassador to the REC Foundation in 2024',
    ],
    links: [{ on: 'instagram', href: 'https://www.instagram.com/maxwell.li.8/' }],
  },
  {
    name: 'Jack Nie',
    role: 'Content Writer',
    school: 'University of Waterloo',
    photo: 'jack-nie.jpg',
    bio: 'A description will be added once a relevant and significant achievement has been accomplished.',
    links: [{ on: 'instagram', href: 'https://www.instagram.com/jack.j.h' }],
  },
  {
    name: 'Michael Zheng',
    role: 'Technical',
    school: 'University of Washington',
    photo: 'michael-zheng.jpg',
    bio: 'Michael is at the University of Washington in Seattle, intending Electrical and Computer Engineering. He enjoys programming, making his creations publicly online in the hopes that someone else can fix them. He prefers reading over fixing his creations.',
    achievements: [
      'Semifinalists @ 2025 Wharton High School Data Science Competition',
      'Judges’ Award @ One World-UC Berk. Robotics Signature Event (3rd in Canada for TrueSkill)',
      'Developer of AmogOS and Pi-Apps, which have a combined 500k+ downloads',
    ],
    links: [
      { on: 'website', href: 'https://nooz.dev' },
      { on: 'github', href: 'https://github.com/NoozAbooz' },
    ],
  },
  {
    name: 'Jimmy Yuan',
    role: 'Content Writer',
    school: 'University of Toronto',
    photo: 'jimmy-yuan.jpg',
    bio: 'Jimmy is studying math and physics at the University of Toronto. Too many calculation errors, too many wrong notes, too many disqualifications.',
    achievements: [
      '5-time AIME qualifier (2022 to 2026)',
      'Gauss 2022 perfect scorer',
      'CMO 2024 contestant',
      'Canada IMO Training Camp 2024 attendee',
      'Henry Wise Wood math and instrumental music (band) award recipient',
      'RCM 10 piano certified',
      'Rotary Calgary Concerto Competition contestant',
      'Bronze medal at Summer Provincials LC (swimming)',
      '2x Gold medal at ASSA Provincials',
    ],
    links: [{ on: 'instagram', href: 'https://www.instagram.com/_galoistorrent/' }],
  },
  {
    name: 'Edward Xue',
    role: 'Content Writer',
    school: 'Duke University',
    photo: 'edward-xue.jpg',
    bio: 'Edward is an enthusiastic, passionate mathematician that hopes to share his interest in mathematics with others. In his free time, he plays badminton, grinds contest mathematics problems, and occasionally organizes mathematics-related events.',
    achievements: [
      'Self learned calculus (up to multivariable) and linear algebra from Gr. 8 to 9',
      'Scored Top 10% in AIME, qualified two years in a row as well as top 1% for AMC 10',
      'Executive for school math club and Co-president of two mathematics nonprofits',
      'Participates in national math contests, achieved 10+ provincial/national awards',
    ],
    links: [
      { on: 'linkedin', href: 'https://www.linkedin.com/in/edward-xue-07a0a538b/' },
      { on: 'discord', href: 'https://discord.com/users/687838064084910125' },
    ],
  },
  {
    name: 'Daniella Ling',
    role: 'Outreach Director',
    school: 'Rice University',
    photo: 'daniella-ling.jpg',
    bio: 'Daniella has a keen interest in math, chemistry, and biology. Outside of academics, she enjoys reading, making art, and building puzzles.',
    achievements: [
      'AIME 2024 Qualifier',
      '2024 CBO Bronze Medalist',
      '2025 BBO Gold Medalist',
      'Published research on dissociative identity disorder and adverse childhood experiences',
    ],
    links: [{ on: 'instagram', href: 'https://www.instagram.com/danniiling/' }],
  },
  {
    name: 'Albert He',
    role: 'Content Writer',
    school: 'Carnegie Mellon University',
    photo: 'albert-he.jpg',
    bio: 'Hey, I’m Albert, and I’m a regular guy. In fact, we’re probably pretty similar; we share over 99.9% of our DNA, so if you want to know about me, you can get most of the way there simply by turning inward! Then again, we also share about half our genes with a banana, so that’ll probably work too. 🙂',
    links: [{ on: 'instagram', href: 'https://www.instagram.com/albert522_2/' }],
  },
  { name: 'Annika Gupta', role: 'Outreach', school: 'Louis Riel School', photo: 'annika-gupta.jpg' },
  { name: 'Klaire Xiao', role: 'Outreach', school: 'Louis Riel School', photo: 'klaire-xiao.jpg' },
  { name: 'Mindy Liang', role: 'Outreach', school: 'Western Canada High School', photo: 'mindy-liang.jpg' },
  {
    name: 'Carrie Ma',
    role: 'Marketing Director',
    school: 'University of Toronto',
    photo: 'carrie-ma.jpg',
    links: [{ on: 'instagram', href: 'https://www.instagram.com/cocoarie.m/' }],
  },
  { name: 'Sarah Wei', role: 'Marketing', school: 'Western Canada High School', photo: 'sarah-wei.jpg' },
  { name: 'Sachika Karthikeyan', role: 'Marketing', school: 'Louis Riel School', photo: 'sachika-karthikeyan.jpg' },
];

export const departments = [
  {
    name: 'Content',
    text: 'Writes the original problems and materials for ARC events and programs, then marks and reviews what competitors hand in.',
  },
  {
    name: 'Marketing',
    text: 'Gets the word out about events and programs, and designs the posters and posts, online and in person.',
  },
  {
    name: 'Outreach',
    text: 'Represents ARC in meetings, researches grants and works with sponsors and partner organizations.',
  },
];
