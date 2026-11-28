// Past papers. These Drive folders were already public on the previous website.
// To publish the RMJSC archive, paste its public folder link into `link` below.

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

export const classMaterials =
  'https://drive.google.com/drive/folders/13Uy0aWCZ0nNYqI0gr2AlJpYFR_fr1v_4';
