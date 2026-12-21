// Past papers. Only link folders that open while signed out, and look inside first.
// Without a link, the page offers an email button instead.
// To publish the RMJSC archive, paste its public folder link into `link` below. Its 2023 folder
// had internal planning documents in it on 2026-12-20: take those out before linking it.

export const collections = [
  {
    id: 'sst',
    contest: 'Summit STEM Triathlon',
    years: '2025 and 2026',
    link: 'https://drive.google.com/drive/folders/1LOVcKhaGVrRqndRsH22FoMh7bl-2KsbQ' as string | null,
    editions: [
      { year: '2026', rounds: ['Mathematics', 'Algorithmic thinking', 'Engineering labs'] },
      { year: '2025', rounds: ['Physics', 'Algorithmic thinking', 'Pure math', 'Olympiad final'] },
    ],
  },
  {
    id: 'rmjsc',
    contest: 'Rocky Mountain Junior Science Contest',
    years: '2020 to 2025',
    link: null as string | null,
    editions: [
      { year: '2025', rounds: ['Full paper, with solutions'] },
      { year: '2024', rounds: ['Knockout', 'Practical', 'Design'] },
      { year: '2023', rounds: ['Knockout 1 and 2', 'Lab', 'Design'] },
      { year: '2022', rounds: ['Knockout', 'Lab', 'Design'] },
      { year: '2021', rounds: ['Time trial', 'Knockout', 'Application', 'Design'] },
      { year: '2020', rounds: ['Physics', 'Chemistry', 'Biology', 'Lab'] },
    ],
  },
];

// The 2023 class handouts. Their folder stopped being public, so it isn't linked. Once it opens
// while signed out, put its link here.
export const classMaterials = null as string | null;
