// The two annual contests. Anything about a past year is labelled with that year on the page.
// Sources: ARC's newsletter posts, contest booklets and event information documents.

export const rmjsc = {
  slug: 'rmjsc',
  name: 'Rocky Mountain Junior Science Contest',
  shortName: 'RMJSC',
  href: '/rmjsc/',
  tagline: 'A hands-on science contest for teams of three.',
  summary:
    'Teams of three write up a live experiment, design one of their own and take on a written science round, built largely on Alberta’s grade 8 to 10 science curriculum.',
  facts: ['Teams of 3', 'Sunday, January 24, 2027', 'Free, lunch and snacks included'],

  roundsYear: 2026,
  rounds: [
    {
      name: 'Lab report',
      length: '1 h 15 min',
      text: 'We run an experiment at the front of the room. Your team gets the data and writes it up as a lab report.',
    },
    {
      name: 'Experiment design',
      length: '1 h 30 min',
      text: 'You get a question about something everyday. Your team designs its own experiment, builds it and records data.',
    },
    {
      name: 'Written round',
      length: '1 h',
      text: 'Multiple-choice and short-answer science questions, run as a relay: finish one set to unlock the next, harder one.',
    },
  ],

  scheduleLabel: 'May 24, 2026',
  schedule: [
    { time: '9:00', title: 'Check-in' },
    { time: '10:00', title: 'Opening remarks' },
    { time: '10:15', title: 'Round 1: lab report' },
    { time: '11:30', title: 'Lunch, on us' },
    { time: '12:15', title: 'Round 2: experiment design' },
    { time: '2:00', title: 'Round 3: written relay' },
    { time: '3:00', title: 'Workshop and Kahoot' },
    { time: '3:45', title: 'Awards' },
  ],

  syllabus: [
    {
      area: 'Scientific skills',
      note: 'Used in all three rounds',
      topics: [
        'Testable questions, variables and hypotheses',
        'Fair tests: controls, trials and sample size',
        'Writing safe, step-by-step procedures',
        'Sources of error, reliability and validity',
        'Tables, graphs, units and averages',
        'Lab safety and basic WHMIS symbols',
      ],
    },
    {
      area: 'Life science',
      note: 'Cells to ecosystems',
      topics: [
        'Cells, and the levels from cell to organism',
        'The digestive, circulatory, respiratory and nervous systems',
        'Ecosystems, food webs and human impacts',
        'Biodiversity, variation and classification',
        'Plants, photosynthesis, soil and farming',
      ],
    },
    {
      area: 'Physical science',
      note: 'Matter, energy, forces, electricity',
      topics: [
        'States of matter, mixtures and solutions',
        'Physical and chemical change, acids and bases',
        'Heat transfer: conduction, convection, radiation',
        'Forces, structures and how they fail',
        'Simple machines, friction and efficiency',
        'Series and parallel circuits, electrical safety',
      ],
    },
    {
      area: 'Earth and space',
      note: 'Rocks, water, climate, planets',
      topics: [
        'Rocks, the rock cycle, erosion and plate tectonics',
        'The water cycle and water quality',
        'Weather, climate and local environmental issues',
        'The solar system, day, night and seasons',
        'Telescopes, satellites and probes',
      ],
    },
  ],

  history: [
    { year: '2020', text: 'The first contest is held at the University of Calgary, started by a student group called the Rocky Mountain Science Committee.' },
    { year: '2021', text: 'The second edition runs online.' },
    { year: '2024', text: 'The fifth edition is run together with ARC, which has organized the contest since.' },
    { year: '2025', text: 'Sixth edition, in March.' },
    { year: '2026', text: 'Seventh edition, in May.' },
    { year: '2027', text: 'Eighth edition, Sunday, January 24.' },
  ],

  // First name and last initial only, and only with their OK. Their photos are in rmjsc.astro.
  champions: [
    { year: '2025', edition: '6th annual contest', names: ['Alexander C.', 'Aaron H.', 'Danny W.'] },
    { year: '2024', edition: '5th annual contest', names: ['Alexander C.', 'Aaron H.', 'Danny W.'] },
  ],

  faq: [
    {
      q: 'Who can join?',
      a: 'Anyone in grade 10 or under. The 2027 contest is aimed at grades 7 to 10, and first-timers are welcome.',
    },
    {
      q: 'How do I register?',
      a: 'Sign in on our registration site with a Google account. One person fills out the form for the whole team. Have everyone’s name, email, gender, grade and school ready, plus a parent or emergency contact. Your progress saves, so you can stop and come back.',
      link: { label: 'Register at rmjsc.archallenge.org', href: 'https://rmjsc.archallenge.org/' },
    },
    {
      q: 'What if I can’t sign in to register?',
      a: 'Many school accounts block it, so use a personal or parent’s Google account instead. If you don’t have one, or you’re still stuck, email us.',
      link: { label: 'alpinereasoningcontest@gmail.com', href: 'mailto:alpinereasoningcontest@gmail.com' },
    },
    {
      q: 'Is there a limit on spots?',
      a: 'Yes. Spots are first come, first served, so register early if you can.',
    },
    {
      q: 'Can I sign up without a team?',
      a: 'Yes. Teams have three people. If you sign up alone or as a pair, we do our best to find you a team. If you have a team, one person registers everyone.',
    },
    {
      q: 'Where do we go on the day?',
      a: 'The contest is at the University of Calgary. We will email registered teams to confirm the room.',
    },
    {
      q: 'Do I need to memorize formulas?',
      a: 'No. We give you a formula sheet, and the goal is to apply ideas, not to recite them. That said, it helps to know the formulas already, and many of our winners prepare ahead of time.',
    },
    {
      q: 'Is lunch provided?',
      a: 'Yes, lunch and snacks are free. Tell us about dietary restrictions when you register.',
    },
  ],
};

export const sst = {
  slug: 'sst',
  name: 'Summit STEM Triathlon',
  shortName: 'SST',
  href: '/sst/',
  tagline: 'Three rounds from across STEM, for teams of two.',
  summary:
    'A one-day contest for pairs, with three rounds from different parts of STEM. The mix changes from year to year, and you don’t need contest experience.',
  facts: ['Teams of 2', 'Next date to be announced', 'Free, lunch included'],

  roundsYear: 2026,
  rounds: [
    {
      name: 'Mathematics',
      length: '45 min',
      text: 'Three multi-part problems. The first gives you everything you need. The harder ones reward contest practice.',
    },
    {
      name: 'Engineering',
      length: '60 min',
      text: 'Hands-on labs: plan and run an experiment to reach a goal. In 2026 the challenges included building a scale and a clock.',
    },
    {
      name: 'Algorithmic thinking',
      length: '45 min',
      text: 'Think like a programmer, with no code: count rhythms, guide robots through walls and design a barcode-reading machine.',
    },
  ],

  scoring:
    'A team’s total is its best single problem score from each round, added together. Sound reasoning can earn marks even when the answer is wrong.',

  scheduleLabel: 'January 25, 2026',
  schedule: [
    { time: '9:00', title: 'Check-in' },
    { time: '10:00', title: 'Introductions' },
    { time: '10:15', title: 'Round 1: mathematics' },
    { time: '11:05', title: 'Round 2: engineering labs' },
    { time: '12:15', title: 'Lunch, on us' },
    { time: '1:15', title: 'Round 3: algorithmic thinking' },
    { time: '2:10', title: 'Workshop and Kahoot' },
    { time: '2:45', title: 'Awards' },
  ],

  history: [
    {
      year: '2025',
      text: 'The first Triathlon: physics, computing and math rounds, then an olympiad final for the top teams.',
    },
    {
      year: '2026',
      text: 'The second, on January 25: math, engineering and algorithmic thinking. Grade 10 students joined for the first time.',
    },
  ],

  faq: [
    {
      q: 'Who can join?',
      a: 'The 2026 Triathlon was open to grade 10 and under, with grades 7 and up encouraged. We will post this year’s rules with the date.',
    },
    {
      q: 'Can I sign up on my own?',
      a: 'Yes. Teams have two people. Students who sign up alone are paired on the day.',
    },
    {
      q: 'What should I bring?',
      a: 'Pencils and a calculator. In 2026, calculators could not have internet access, stored notes or a computer algebra system.',
    },
    {
      q: 'Do I need to know how to code?',
      a: 'No. The algorithmic thinking round tests how you reason, not any programming language.',
    },
  ],
};
