// Stand-ins that show how the team and alumni sections will look. They are not people. They show
// only with `npm run dev`, and only while the real lists in team.ts are empty. A build for the
// published site never uses them. The mix tries the layout: short and long bios, no bio, no
// photo, long names, roles and schools.
import type { Member, Person } from './team';

/** In place of a file name: draws a stand-in figure where a photo will go. */
export const SAMPLE_PHOTO = 'sample';

const bio30 =
  'Sample bio of about thirty words. Say what you do at ARC and something you enjoy, such as a subject, a kind of problem or a hobby. Leave out all contact details.';
const bio40 =
  'Sample bio of about forty words. Say what you do at ARC and how you got involved. You could add a subject or kind of problem you enjoy, and something about you away from school. Leave out contact details and social media handles.';
const bio50 =
  'Sample bio of fifty words, the longest we suggest. Say what you do at ARC, how you got involved and what you like most about it. You could add a kind of problem you enjoy, and something about you away from school. Leave out contact details and social media handles.';

const member = (group: Member['group'], role: string, bio?: string, extra: Partial<Member> = {}): Member => ({
  name: 'Member name',
  role,
  group,
  school: 'School name (optional)',
  photo: SAMPLE_PHOTO,
  bio,
  ...extra,
});

export const sampleRoster: Member[] = [
  member('Leadership', 'Leadership role', bio40),
  member('Leadership', 'Leadership role', bio50),
  member('Leadership', 'Leadership role', bio30),
  member('Leadership', 'A longer role title that runs onto two lines', bio40, {
    name: 'A Much Longer Member Name-Surname',
    school: 'A school with a rather long name (optional)',
  }),
  member('Content', 'Content lead', bio50),
  member('Content', 'Content', bio30),
  member('Content', 'Content', bio40),
  member('Content', 'Content', undefined),
  member('Content', 'Content', bio40),
  member('Marketing', 'Marketing lead', bio40),
  member('Marketing', 'Marketing', bio50, { photo: undefined }),
  member('Marketing', 'Marketing', bio30, { school: undefined }),
  member('Outreach', 'Outreach lead', bio50),
  member('Outreach', 'Outreach', bio30),
  member('Outreach', 'Outreach', bio40),
];

const alum = (bio?: string, extra: Partial<Person> = {}): Person => ({
  name: 'Alum name',
  role: 'Former role',
  school: 'School now (optional)',
  years: 'Years at ARC (optional)',
  photo: SAMPLE_PHOTO,
  bio,
  ...extra,
});

export const sampleAlumni: Person[] = [
  alum(bio40),
  alum(bio30),
  alum(bio50),
  alum(undefined),
  alum(bio30, { photo: undefined }),
  alum(bio40, { years: undefined }),
  alum(bio50, { school: undefined, years: undefined }),
  alum(bio30),
];
