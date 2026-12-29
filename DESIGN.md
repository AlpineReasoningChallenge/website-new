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

All of it comes from the logo. Values live in `src/styles/tokens.css`, once for light and once
for dark. **Use a token, never a literal colour**, so both themes keep working.

| Token | Use |
| --- | --- |
| `--paper`, `--mist`, `--card` | Page, alternate sections, panels |
| `--ink`, `--ink-2`, `--ink-3` | Headings, body text, small print |
| `--teal` #52D5BF | The logo's teal. A **fill**, with `--on-teal` text on it: buttons, the date block |
| `--teal-ink` | Links and small teal text on the page |
| `--strong` / `--on-strong` | The solid secondary button (dark by day, light by night) |
| `--panel` / `--on-panel` | The sign-up panel and classes tile (bright teal by day, deep teal by night) |
| `--night` | The footer, in both themes |

**Event card** (`NextEvent.astro`, on Home and Contests): date, what the event is, details and the
sign-up button. On phones the description goes under the button, to keep the button high up. If
the card's height changes on wide screens, adjust `bottom` on `.hero-surface` in `index.astro` so
the mountains' base still tucks just behind it. Sign-up links open in a new tab (`newTab` in
`site.ts`).

**Newsletter box** (`Newsletter.astro`): Substack's own form in a white card. Classes, Triathlon and
Contact place it themselves; every other page gets it near the bottom, from `NewsletterBand.astro`
while a sign-up is open and in the closing panel otherwise. The section always has the id
`newsletter`, so links on any page can jump to `#newsletter`. It's heavy, so it loads only when nearly
on screen. Use one per page, and say it isn't the contest sign-up.

**Supporters** (`Supporters.astro`, on Home and Sponsors): logos in white tiles, which stay white at
night because several logos are dark. Each logo's height is set by eye in `sponsors.ts`. A logo
that is only a symbol has the name beside it.

**People** (`People.astro`, on About): the team is a grid of tall photos with no card boxes. The
executive director has the first row, with the words beside the photo. Everyone else is four
across (three if four would leave one person alone on the last row), three below 68rem, two below
50rem. The split by department is commented out in `about.astro` until the team is larger. On
phones each person is a row (small photo beside the name, bio underneath), because two across
leaves about 20 characters a line. Alumni get cards with small round photos: two
to a row for people with a bio, then three to a row for the rest. Keep the cards: loose on the
background, their uneven bios read as a clump. Every bio
shows in full: never cut one short or hide it behind hover. Long achievement lists go behind a
"Notable achievements" button. Whatever someone leaves out isn't shown; without a photo they get
their initials.

**Profile links** (`ProfileLinks.astro`): the platforms' own logo shapes in one ink colour, turning
teal on hover. They open in a new tab.

**Icons:** the owner's choice is the old website's icon. `public/favicon.ico` is that file
unchanged (16 to 256 px): the logo's night sky, where the main peak stands in for the A before
"RC". `apple-touch-icon.png` is its 256 px picture shrunk to 180. Don't redraw it. If the icons
change, raise `?v=` in `Base.astro`.

### Light and dark

First-time visitors get light. To change that, edit `defaultTheme` in `src/data/site.ts`
(`'light'`, `'dark'` or `'system'`). The header button switches themes, the choice is
remembered, and the new look spreads out in a circle from the button. A small script in
`Base.astro` sets `data-theme` on `<html>` before the page paints, so there is no flash.

Dark is the logo's own setting: teal on near-black, with only a hint of teal in the greys, so
teal is the one strong colour. The earlier saturated blue-navy tinted everything and looked
"weird" to the owner. `NightSky` adds twinkling stars and the odd shooting star behind the home
page opening, inner page tops and the footer.

**The 3D at night** (`uNight` in `shaders.js`, night entries in `layout.js`):

- It reads the real page colour behind each picture (`backdropOf` in `surface.js`), because
  sections differ. Low parts of smooth shapes are painted exactly that colour, so there is no
  hazy halo. Never paint a fixed "night background" colour in the shader.
- Mountain feet fade into see-through graph paper. Painted dark, they left a band.
- Colours stay on the logo's green side of blue and keep their colour as they darken. Mixing
  straight between white and a dark shade goes grey, so snow has a mid-tone of its own.
- When blending toward see-through paper, blend colour and see-through together (`share`), or
  it leaves a dim wash.

Check a night change by switching themes on an open page too, with reduced motion on and off.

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

`src/scene/surface.js` draws one graph-paper sheet whose heights are computed on the GPU
(`shaders.js`), so it can morph between shapes.

**The gears:** each pixel takes its colour from whichever gear's own outline is nearer, and the
axles sit far enough apart (`REACH` in `layout.js`) that a tooth never comes within a mesh
cell of the other gear.

**Every change of shape must be a true morph:** one shape turns directly into the next. Never
flatten to blank paper and then bring the next shape up. The owner noticed this at once.

**Each shape is drawn only once, by the surface.** Pascal's triangle and the gears have upright
walls, which a plain height field draws ragged. An earlier version swapped in separate solid
meshes when a shape arrived, and the swap showed as a stutter (a visible glitch) just before the
morph finished. Instead, as one of these shapes settles, mesh points near its outlines slide
onto them (`ontoEdge` in `shaders.js`), so walls come out straight and corners sharp. Walls are
lit from the outline itself, and the shader draws their soft shadows and bevel light. All of it
eases in with the morph. Sizes, colours and gear angles are in `layout.js`.

Two limits to keep:

- Every flat strip between two edges (for example between a gear's hub and its spoke openings)
  must be wider than two mesh cells on the phone mesh, or its walls break up.
- Gear points close to a corner go exactly to the corner (`gearCorner`). Without that, the
  turning teeth shimmer. If you change a gear's outline, change its corners to match, and check
  consecutive frames of the turning gears up close.

The shader is built twice. Only the version with `SOLIDS` defined works out outlines, and it is
used only while a solid shape is on screen. Both are drawn once at load, so the switch doesn't
drop a frame. Each build only carries the shapes its page uses (`HAS_<NAME>` defines).

**Adding a shape:** give it an id and a kind in `kinds` (smooth, solid), a `VIEWS` entry, its
stills and a row below. Never compare ids with `>` to mean a kind. A **solid** needs a box or
outline function; keep its edges still and square to the mesh, or on lines of a tile grid like
the maze. Things that move on it should grow and sink, not slide: a robot "moves" by sinking in
one square while it rises in the next. A **standing wave must never pass through flat** (blank
paper); the plate shares two patterns instead.

Between a smooth shape and a solid, the low leftovers of the smooth one go back to see-through
paper early (`ground` in the fragment shader). Without that they sweep off as a grey smudge.

Scrolling moves through a sequence in order (`setPhase`). A tab click morphs straight from
the shape on screen to the chosen one (`morphTo`).

**To check a morph is smooth,** step through it in equal small amounts and measure how much the
picture changes at each step. It should rise and fall once. A flat spot followed by a jump is a
visible stutter.

The sheet fades out inside the canvas edges (`frame` in each view), so it is never sliced by a
straight line.

| Shape | What it is | Where it stands for |
| --- | --- | --- |
| `peaks` | The logo's three mountains, with its star and arc | ARC |
| `waves` | Two-source interference | Science |
| `swirl` | A spiral wave: three arms turning out of a middle peak | Mathematics |
| `plot` | z = sin r / r. Not used now; the owner found it too basic. To restore, switch the `maths` line in `index.astro` | (kept) |
| `blocks` | Pascal's triangle, rows 0 to 6 | Algorithmic thinking |
| `gears` | 18 teeth driving 12 | Engineering |
| `fib` | Fibonacci squares 1 to 8 as 104 unit blocks, with a wave and the logo's star drawing the spiral | Classes |
| `lost` | 404 in blocks, with a wave rolling across | Page not found |
| `saddle` | A monkey saddle, z = x³ − 3xy², levelled off at the rim and turning | Triathlon: mathematics |
| `plate` | A square plate easing between Chladni patterns (a textbook model), white where it stays still; a tap moves it on | Triathlon: engineering |
| `maze` | The 2026 two-robot puzzle: both try each move, walls stop them, and they meet under the logo's star | Triathlon: algorithmic thinking |

**New shapes belong to the same family:** drawn on this graph-paper sheet, as smooth teal
surfaces or crisp blocks with soft shadows. A separate 3D scene with its own look was turned
down. Each page's shapes are different from the home page's.

**The free lunch** (`food.js`, the `feast` option on `Surface`): at “And it’s free.” the star lands and
bursts into pizza, pop, chips and cookies, which bounce and settle in front of the mountains. It replays each
time the range forms again. With reduced motion the food is simply there. What is served, and where each
piece lands, is the `SERVING` list. Home page story only.

**The staircase** (`fib`) grows block by block when it appears, then loops: the star flies up the
spiral drawing it, and the blocks under it rise in a wave. The line must clear the blocks at every moment, so
check the clearance if you change heights or timing.

Use it with `<Surface sequence={['peaks']} alt="…" />`. A sequence of several shapes can be
moved through by scrolling (`data-story` on the home page) or by tabs (`data-tabs` on the
Triathlon page). Add `intro` for the opening and `lift` to tip the view as the page scrolls.

It also responds to people: the light follows the pointer, the view tilts a little, and a tap
or click sends a ripple across the sheet. Only smooth shapes and the mountains bend. Bending
solid shapes tore and warped them, so shapes made of blocks lift whole blocks in a ring instead
(`tapRise`), and the gears and the maze don't answer taps.

**Every tap gets its own ripple**, and they all travel on together (`RIPPLES` in `layout.js`,
`ringsAt` in `shaders.js`). One shared ripple restarted on each click, which the owner didn't
like. Where they cross they add up, levelling off smoothly. When many crowd a surface, their
colour eases off (`uRingTint`) so they don't merge into a flat patch, and at night it turns
teal instead of a greyish pale. `tapLift` in `surface.js` must keep summing them the same way,
or the staircase's blocks poke through its line.

**The mountains** are measured from the logo, with its teal left faces. They are worked out once
into a texture, and their colour and light are calculated for every pixel, so edges stay
smooth even on the coarser phone mesh. Four things made them jagged before, so avoid them:

- fine noise in the height, which makes teeth on the skyline;
- spurs or ridges that raise the surface: seen almost edge-on, they hide the slope behind along
  a stair-stepped edge, so draw that relief with lighting only (the third value in the texture);
- an angle whose jump from +π to −π lands on a visible face, which makes a notched ledge;
- a hard `max()` where two peaks meet, which leaves small teeth (use `softMax`).

To check a change, screenshot at 2× and enlarge the ridges, in both themes and at phone width.

**If you change how a shape looks, re-make its stills** in `public/surface/`:
`<shape>.webp` and `<shape>-night.webp` (1200×800, transparent). They show before the 3D loads,
and whenever it can't run (no WebGL, no JavaScript, a lost context). To make them, add a
temporary page with a full-window canvas, call
`createSurface(canvas, { sequence: ['waves'], still: true, night: false })`, and screenshot it
with a transparent background. Also re-make `public/og-default.jpg` if the mountains change.

## Motion

| Motion | How |
| --- | --- |
| Smooth wheel scrolling | Lenis; touch stays native |
| The opening | Mountains rise, then the star shoots in and draws its arc; the headline settles once |
| Morphing surface | Follows the scroll or the chosen tab |
| The pinned story (“What you’ll work on”) | Each step's text sticks mid-screen while you keep scrolling, then hands over; the shape holds with it and morphs during the handover. How long it holds is `--dwell` in `index.astro` (one value for wide screens, one for phones). It's sticky layout, plus a catch at each gap between the progress bars: as a new step arrives, the mouse wheel and trackpad move the page much less for a short stretch (`CATCH_LENGTH` and `CATCH_GRIP` in `site.js`). The wheel is slowed, never blocked. Touch, the keyboard, the scrollbar and reduced motion are left alone. Where a step wouldn't fit (short windows, landscape phones), it scrolls normally |
| Rhythm board | A full bar plays itself back, note by note; sound is off until asked for |
| Pictures and cards arriving | Add `data-reveal`, or `data-reveal="photo"` on a figure with a `.frame` to open upward (a few key items, not everything) |
| Timelines filling in | `data-timeline` (`Timeline`, `Milestones`) |
| The sign-up panel's arc | `ArcMark`: its star leads the line as it draws, then settles just beyond the end. It must sit straight on from the line, as in the 3D logo |
| Photos drifting slightly | `data-parallax="4"` on an image inside a clipping frame |
| Hovering a box | `hover-card`: rises 6px, teal edge, deeper shadow. `hover-pop` on a badge inside it grows and tilts |
| Hovering a column with a teal top line | `hover-rule`: rises 4px and a second line sweeps across |
| Hovering a home program card or photo | `hover-rise`: the card rises and its picture gets the shadow. `hover-photo`: the photo eases closer |
| Menu underline | Glides to the link under the pointer, then back to the current page |
| Page to page | View transitions. Give matching photos the same `view-transition-name` on both pages (unique within a page) |
| Theme change | A circle that grows from the header button |

**Hover effects** are the classes above, all in `motion.css`: use them rather than writing new
ones. Give them to boxes and cards that would otherwise sit still, not to tables, large single
panels, timelines or empty-state boxes. They need a real pointer, so phones are unaffected.
A card that animates in keeps its fade: the hover transition steps aside while `reveal-wait` or
`reveal-go` is on it. A photo zooms from its own resting size (`--photo-scale`).

Everything must still show with JavaScript off. With "reduce motion" on, nothing moves on its
own. Motion only adds a starting state; it never hides content by default.

## Writing

Short, plain sentences, so they translate well for parents who read Chinese. Only state what is
true. Describe plans as plans. Label anything from a past year with that year. No invented
numbers, quotes or sponsor logos.
