// The team and alumni on the About page. A section shows on the published site only once its list
// has people in it. While a list is empty, `npm run dev` shows the stand-ins from team-samples.ts.
//
// Before adding anyone:
// - Get their OK, and a parent's too if they're under 18. This repository is public: what you add
//   can be seen on GitHub, and stays in its history even if you remove it later.
// - No contact details or social media handles.
// - Remove the location and camera details from photos before adding them.
//
// A member looks like this:
//   { name: 'First Last', role: 'Content lead', group: 'Content', school: 'School name',
//     photo: 'first-last.jpg', bio: 'Thirty to fifty words about them.' },
// An alum is the same without `group`. They can also have `years`, such as '2023–25'.
// school, years, photo and bio can all be left out: whatever is missing just isn't shown, and
// someone without a photo gets a tile with their initials.
// Photos go in src/assets/team/. Use portraits about 4:5 and at least 1,000 pixels wide.

export type Person = {
  name: string;
  role: string;
  school?: string;
  years?: string;
  /** Thirty to fifty words. */
  bio?: string;
  /** A file name in src/assets/team/. */
  photo?: string;
};

/** The team is listed under these headings, in this order. */
export const groups = ['Leadership', 'Content', 'Marketing', 'Outreach'] as const;
export type Member = Person & { group: (typeof groups)[number] };

export const teamYear = '2026–27';

export const roster: Member[] = [];
export const alumni: Person[] = [];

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
