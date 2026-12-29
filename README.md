# archallenge.org

The website for Alpine Reasoning Challenge (ARC), a student-run nonprofit in Calgary that runs
free STEM contests and classes. It replaces the old Wix site, which archallenge.org currently
shows inside an iframe.

**Status:** all pages are built. The domain has not been switched over yet; see
[docs/site-plan.md](docs/site-plan.md).

## Run it

You need Node 22.23.4 or newer (see `.nvmrc`).

```sh
npm install
npm run dev       # live preview at http://localhost:4321, updates as you save
npm run build     # writes the finished site to dist/
npm run preview   # serves dist/ the way it will be deployed
```

If the live preview is already running in the background, `npx astro dev status` shows its
address and `npx astro dev stop` stops it.

## Pages

| Address | File |
| --- | --- |
| `/` | `src/pages/index.astro` |
| `/contests/` | `src/pages/contests.astro` |
| `/rmjsc/` | `src/pages/rmjsc.astro` |
| `/sst/` | `src/pages/sst.astro` |
| `/classes/` | `src/pages/classes.astro` |
| `/archive/` (past papers) | `src/pages/archive.astro` |
| `/about/` (with `#join`) | `src/pages/about.astro` |
| `/sponsors/` (with `#donate`) | `src/pages/sponsors.astro` |
| `/contact/` | `src/pages/contact.astro` |
| Not found | `src/pages/404.astro` |

Old Wix addresses are redirected in `public/_redirects`.

## Where to change things

**Most updates happen in `src/data/`.**

| File | What's in it |
| --- | --- |
| `site.ts` | The next event and its sign-up status, email, social links, menu, parent FAQ, default light or dark |
| `contests.ts` | RMJSC and Triathlon: rounds, schedules, study guide, history, FAQ |
| `sponsors.ts` | Supporters and sponsorship levels |
| `team.ts` | The team, alumni and departments |
| `team-samples.ts` | Fillers for a missing photo or bio on the team |
| `archive.ts` | Past-paper links and what each year contains |

Elsewhere: `src/components/` (header, footer and shared pieces), `src/styles/` (colours, type,
motion), `src/scripts/site.js` (scrolling and scroll effects), `src/scene/` (the 3D surface),
`src/assets/photos/` (photos, resized automatically). [DESIGN.md](DESIGN.md) explains the look
and the 3D. `context/` holds private background notes and is not in git.

## Common edits

**Choose the default look** (`src/data/site.ts`): `defaultTheme` can be `'light'`, `'dark'` or
`'system'` (follow the visitor's device). Visitors can always switch with the header button.

**Open registration** (`src/data/site.ts`): change

```ts
registration: { status: 'soon' } as Registration,
```

to

```ts
registration: { status: 'open', url: 'https://rmjsc.archallenge.org/' } as Registration,
```

The home page, contest page, header and page-bottom buttons all switch to "Register", and the
alert bar appears at the top of the other pages. Use
`{ status: 'closed' }` once the form closes.

**Announce the venue:** change `place` in `nextEvent`. Search engines read it from there too.

**Move on to a new event:** edit `nextEvent` (name, `href`, `about`, `isoDate`, `time`, `edition` and facts).
The dates and countdown are worked out from `isoDate`. Also update the "Next date" row in
`contests.astro` and the contest's `facts` in `contests.ts`.

**Edit the team and alumni:** change `roster` or `alumni` in `src/data/team.ts`. The top of that
file shows what an entry looks like. Someone with no bio yet has a filler: a sample bio with
`npm run dev`, and "Bio coming soon." on the published site. Replace `...waiting` in their entry
with their own `photo` and `bio`.

- Get each person's OK first, and a parent's too for anyone under 18. This repository is public,
  so what you add stays in its history even if you remove it later.
- Bios are 30 to 50 words, and all show in full. Profile links go in `links`, only with their OK.
  No personal email addresses or phone numbers.
- Photos go in `src/assets/team/`: portraits about 4:5, at least 1,000 pixels wide, on a plain
  background. **Remove location and camera details first.** The published site drops them, but
  the file in the repository keeps them.

**Add a sponsor logo:** put the file in `src/assets/sponsors/`, then import it in `sponsors.ts` and add
`logo` and `height` to that entry, like the others. Sponsors at $250 or more are promised a logo.

**Put the RMJSC papers online:** paste the public folder link into `link` for `rmjsc` in
`archive.ts`.

**Swap a photo:** add a JPEG at least 1600px wide to `src/assets/photos/`, import it in the page,
and write an `alt` that describes it. Don't use photos where names are readable.

After a change, run `npm run build`, then check the page at phone width.

## Rules

- Only state what is true today. Label details from past years with the year.
- No participant names or results without consent. Most participants are minors.
- Keep `/rmjsc/` and `/sst/` working: they are on past posters and other sites.
- Everything must work with JavaScript off and with "reduce motion" on.
- Check changes in both light and dark, and use colour tokens rather than literal colours.

## Deploying

Plain static files on Cloudflare, in the same account that holds the archallenge.org domain
and its email forwarding. `wrangler.jsonc` tells Cloudflare to serve `dist/` and to use
`404.html` for unknown paths. The one-time set-up and domain switch are in
[docs/site-plan.md](docs/site-plan.md#hosting-and-switching-the-domain).
