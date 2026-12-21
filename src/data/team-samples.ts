// Fillers for people who haven't sent a photo or bio yet.

/** In place of a photo's file name: draws a plain figure. */
export const SAMPLE_PHOTO = 'sample';

/** In place of a bio: the long filler below with `npm run dev`, a short line on the published site. */
export const SAMPLE_BIO = 'sample';
export const sampleBio = import.meta.env.DEV
  ? 'Sample bio of about forty words. Say what you do at ARC and how you got involved. You could add a subject or kind of problem you enjoy, what you like most about running contests, and something about you away from school.'
  : 'Bio coming soon.';
