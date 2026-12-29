// Fillers for people who haven't sent a photo or bio yet.

/** In place of a photo's file name: draws a plain figure. */
export const SAMPLE_PHOTO = 'sample';

/** In place of a bio: says that they haven't added one yet. */
export const SAMPLE_BIO = 'sample';
export const sampleBio = (name: string) => `A bio has not been added yet for ${name.split(' ')[0]}.`;
