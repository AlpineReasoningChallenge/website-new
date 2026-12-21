# Site plan

The plan for the new archallenge.org, agreed with the owner in November 2026. It covers what pages the site needs, how the domain moves off the old Wix setup, and what still has to be confirmed.

## What the site is for

ARC is a nonprofit run by junior high and high school students in Calgary. It runs free STEM
contests (the Rocky Mountain Junior Science Contest and the Summit STEM Triathlon) and free
classes, and plans to add general STEM events and more kinds of competitions. The site has to
make the next event, and how to take part, obvious within seconds, especially for parents on a
phone. See [DESIGN.md](../DESIGN.md) for the look.

## Decisions so far

| Decision | Source |
| --- | --- |
| Build from scratch; no resemblance to the old Wix site needed. | Owner |
| Between a plain WordPress-style site and an over-the-top startup site: real animation and 3D, curated, not flashy. | Owner |
| Light inspiration from student nonprofits such as Math Attack. | Owner |
| Don't frame ARC only around contests, only grades 7 to 10, or only the University of Calgary. | Owner |
| The old "Question of the Day" app is not carried over. | Owner |
| ARCane (the 2025 puzzle hunt) is not shown. | Owner |
| Astro static site, plain CSS, three.js for 3D, hosted on Cloudflare. | Recommended, accepted |
| Registration has its own site (rmjsc.archallenge.org for RMJSC); the newsletter stays on Substack. | Recommended |

## Pages

All built: home, contests, RMJSC, Summit STEM Triathlon, classes, past papers, about (with
joining), sponsors (with donations), contact and a not-found page. Old addresses redirect in
`public/_redirects`: `/newsletter` (to Substack), `/donate`, `/qotd`, `/mobile`, and the Wix
page names.

## Hosting and switching the domain

archallenge.org is registered on Cloudflare, and its DNS and email forwarding (info@ and sponsor@) are there too. Today a Cloudflare Worker named `website` serves a page that frames the Wix site. Someone with admin access to that Cloudflare account has to do these steps.

1. In Cloudflare, create a Worker connected to this repository (Workers Builds). Build command `npm run build`; `wrangler.jsonc` points it at `dist/`. Turn on preview builds for branches.
2. Check the site on its `*.workers.dev` address.
3. Move the domain: remove `archallenge.org` from the old `website` Worker's custom domains and add it to the new one. To roll back, attach it to the old Worker again.
4. Fix `www.archallenge.org`, which currently returns an error: add it as a second custom domain, or add a redirect rule from `www` to the bare domain.
5. Do not touch the MX records, the SPF and `google-site-verification` TXT records, or the `arcane` record. Email forwarding and the ARCane app depend on them.
6. Submit `https://archallenge.org/sitemap-index.xml` in Google Search Console (already verified for the domain).
7. Unpublish the Wix site, or stop it being indexed, so search engines stop treating it as the real site.
8. Archive the old `website` repository after about a month.

Turn on Cloudflare Web Analytics for the domain if visitor counts are wanted. It uses no cookies, so no cookie banner is needed.

## To confirm before launch

- **RMJSC 2027:** the room (sign-up says likely HNSC 122). Sign-up is open at
  rmjsc.archallenge.org; date, time, venue and grades come from there. Set registration to
  `closed` when it ends.
- **Study guide:** the topics on `/rmjsc/` come from the current planning guide. Confirm they
  can be public.
- **Triathlon:** next date and grade range.
- **Team and alumni:** for `/about/`. For each person: name, role and, if they like, school, a
  photo and a bio of 30 to 50 words, with their permission (a parent's too for minors). Until
  the lists in `src/data/team.ts` have people in them, the published page leaves both out.
- **Supporters:** who may be listed (CNOOC was on neither the old site nor the 2027 sign-up page), and logo files
  for anyone who gave $250 or more.
- **Sponsorship levels:** confirm they can be public. They are from the sponsorship package.
- **Emails:** `info@` and `sponsor@archallenge.org` are used. Check both still forward.
- **Discord:** pick one permanent invite.
- **Past papers:** the Triathlon folder is public and linked. The RMJSC folder is public (the
  sign-up page links it), but its 2023 folder holds internal planning documents. Take them out,
  then add the link in `src/data/archive.ts`. The 2023 class folder is no longer public.
- **Donations:** how people can give. The site says to email. ARC is not a registered charity,
  so no tax receipts.
- **Phone number:** the old site listed one. It is not on the new site.
- **Sample problem credit:** "Proposed by Danny Wang" is shown, as on the paper.

## Checks before each release

- At 390px wide, the home page shows the next event's date, place, cost and button without
  scrolling.
- No sideways scrolling from 320px to 1920px.
- Everything is visible with JavaScript off and with reduced motion on.
- Check each page in light and in dark.
- Link previews: `public/og-default.jpg` (1200 by 630).
- Test in Safari and in WeChat's built-in browser on a real phone.
