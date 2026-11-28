// The team. The About page shows the roster only when this list has people in it.
// Add one entry per person, with their permission:
//   { name: 'First Last', role: 'Content lead', school: 'School name' },

export type Person = { name: string; role: string; school?: string };

export const roster: Person[] = [];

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
