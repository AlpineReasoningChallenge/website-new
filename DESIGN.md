# Design notes

How the site should look and behave, so new pages match. These are working guidelines, not
laws: use judgement.

## Who it's for

- Students in Calgary who might take part.
- Parents, often on a phone from a WeChat post or a teacher's email, who want the date, place,
  cost, ages and how to sign up.
- Teachers, sponsors, and students who might join the team.

## The feel

A well-made nonprofit site with some real life in it. Not a WordPress theme with no motion,
and not a flashy startup or award-show site either. It should look cared for, be easy to get
around, and say plainly what is true today.

- Use real contest photos wherever a picture helps.
- Motion and 3D should explain something or make an action feel good.
- Keep text readable and normal-sized. No scroll hijacking, custom cursors, marquees or
  letter-by-letter headlines.

## Colour

All of it comes from the logo. Values live in `src/styles/tokens.css`.

| Token | Use |
| --- | --- |
| `--paper` white, `--mist` | Page and alternate sections |
| `--ink`, `--ink-2`, `--ink-3` | Headings, body text, small print (ink is the logo's night sky) |
| `--teal` #52D5BF | The logo's teal. A **fill**, with ink text on it: buttons, the date block, the sign-up panel |
| `--teal-ink` | Links and small teal text on white (the bright teal is too light for text) |
| `--night` | The footer |

## Type

Schibsted Grotesk everywhere, self-hosted. Headings are heavy (700 to 780) and tracked a
little tight. Body text is 17px with generous line height. Sizes are the `--text-*` tokens.

Avoid `font-variant-numeric: tabular-nums` on text with punctuation: this font also widens
commas and colons ("9 : 00").

## Layout

- Content sits in `.wrap` (75rem). Sections use `.section`; `.on-mist` tints alternate ones.
- Inner pages open with `PageHero` (title, intro, buttons, and a photo or surface).
- Corners: `--r-sm` for buttons and inputs, `--r` and `--r-lg` for panels and photos.
- Breakpoints: 68rem (menu button), 56rem (columns stack), 36rem (phones).

## The 3D surface

`src/scene/surface.js` and `shaders.js` draw one mesh whose heights are computed on the GPU, so
it can morph between shapes:

| Shape | What it is | Where it stands for |
| --- | --- | --- |
| `peaks` | The logo's three mountains, with its star and arc | ARC |
| `waves` | Two-source interference | Science |
| `plot` | z = sin r / r | Mathematics |
| `blocks` | Pascal's triangle, rows 0 to 6 | Algorithmic thinking |
| `gears` | 18 teeth driving 12 | Engineering |

Use it with `<Surface sequence={['peaks']} alt="…" />`. A sequence of several shapes can be
moved through by scrolling (`data-story` on the home page) or by tabs (`data-tabs` on the
Triathlon page). Add `intro` for the opening animation and `lift` to tip the view as the page
scrolls.

The peaks are measured from the logo. Their left faces are teal and their right faces are snow,
like the mark. They are drawn once into a texture, which keeps phones smooth.

**If you change how a shape looks, re-make its still** in `public/surface/<shape>.webp`
(1200×800, transparent background). The stills show before the 3D loads, and on devices
without WebGL or with JavaScript off. To make one, add a temporary page with a full-window
canvas, call `createSurface(canvas, { sequence: ['waves'], still: true })`, and screenshot it
with a transparent background.

## Motion

| Motion | How |
| --- | --- |
| Smooth wheel scrolling | Lenis; touch stays native |
| The opening | Mountains rise, then the star draws its arc; headline settles once |
| Morphing surface | Follows the scroll or the chosen tab |
| Pictures and cards arriving | Add `data-reveal` (a few key items, not every paragraph) |
| Timelines filling in | `data-timeline` (`Timeline`, `Milestones`) |
| The arc drawing itself | `ArcMark` |
| Photos drifting slightly | `data-parallax="4"` on an image inside a clipping frame |
| Page to page | View transitions. Give matching photos the same `view-transition-name` on both pages (unique within a page) |

Everything must still show with JavaScript off, and with "reduce motion" on nothing moves on
its own. Motion only adds a starting state; it never hides content by default.

## Writing

Short, plain sentences, so they translate well for parents who read Chinese. Only state what is
true. Describe plans as plans. Label anything from a past year with that year. No invented
numbers, quotes or sponsor logos.
