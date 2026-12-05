# Decisions

Judgment calls made while building, so they can be reviewed and reversed.

## Data

- **Sheet access** uses the link-sharing export URL
  (`/spreadsheets/d/<id>/export?format=xlsx`), not Publish to web. It's live
  (no ~5 min publish delay) and allows cross-origin fetches. It isn't a
  documented API; if Google breaks it, switch `SHEET_EXPORT_URL` in
  `src/data/source.ts` to a Publish-to-web `.xlsx` link.
- **Root `Workouts.xlsx` is git-ignored.** It's a stale copy; the app reads the
  live sheet. Tests use a dated snapshot in `src/data/__fixtures__/`.
- **Movement names match case-insensitively** and with whitespace collapsed,
  so "lat pulldown" and "Lat  Pulldown" are the same movement. The catalog
  spelling is what's displayed.
- **Borderline classifications:** lat pushdowns, face pulls, rear-delt work and
  shrugs are Pull; lateral raises and shoulder press are Push; tricep
  "pulldown" variants are Push. None of these change any session's activity
  in the current data.
- **Sessions don't continue across tabs.** An undated row at the top of a tab
  is reported as an issue rather than attached to last month's final session.
- **Dates** are read as sheet serials, `YYYY-MM-DD` text, or `M/D/YYYY` text.
  Anything else is reported.
- **Notes** are parsed into the model but not shown, per discussion.

## UI

- **The calendar is twelve mini month calendars**, Monday-first, laid out
  6 across on wide screens and 4/3 across as the window narrows. (Tried
  GitHub-style week columns, then one row per month; this reads most like a
  real calendar and keeps weekdays aligned.) Weekend rest days get a slightly
  lighter shade. Days after today are outlined.
- **Year switcher** (`‹ 2026 ›` in the header, `year=` in the URL) steps
  through years that have data, up to the current one. Everything follows
  the selected year, Trends included (always that year's 12 months). In a
  past year ranges end on Dec 31: "YTD" becomes "Year", 30D/90D are that
  year's last 30/90 days, and dates outside the current year show the year.
  The page body is keyed by year and rebuilt on a switch: swapping a year's
  keyed lists in place crashed React when the page first drew from the
  cached snapshot (reproduced in dev and production builds).
- **Months are ranges too.** Clicking a month name selects that month
  (`range=2026-03`) and everything range-based follows: stats, legend counts,
  the movement table (whose "last" column shows dates for a past month), and
  the lookup panel. Ranges now have an end date; a month in progress ends
  today, and months that haven't started can't be selected.
- **"Today" is the viewer's local date.** Ranges are relative to it: 30D and
  90D include today; YTD starts Jan 1.
- **Movement counts are sessions**, not rows: a movement logged twice in one
  session counts once.
- **Legend entries are filters.** Clicking one (or a nested group title
  like "Lifting ›") filters the stats, movement table, equipment panel and
  lookup counts to matching sessions, highlights its days, and shows a
  "FILTER · LEGS ×" chip. The legend itself is never filtered, so another
  entry can always be picked. Switching color mode clears the filter. In the
  URL as `filter=` (old `focus=` links still work).
- **Movements and equipment are highlights,** not filters: they ring
  matching days within the active filter (Big Iron + Lat pulldown rings
  lat-pulldown days at Big Iron). Picking one keeps the filter. Esc clears
  filter and highlights.
- **Equipment mix** counts lifting *sets* by equipment for the selected
  range (cable, machine, dumbbell, barbell, bodyweight), from
  `MOVEMENT_EQUIPMENT` in the catalog. Rule: cable = a pulley handle you
  steer; machine = a station whose pad, lever or track guides the path
  (Smith machine and assisted dips/pull-ups count); added load doesn't
  change the category (weighted leg raises are bodyweight). Clicking a
  segment highlights days that used it; it survives color-mode changes.
  Under a legend filter it shows that slice's mix (e.g. one gym).
- **Trends** is one general panel rather than special-purpose charts: a
  column per month of the year, stacked by the calendar's color mode or by
  equipment, as counts or % share, always within the legend filter.
  Selecting a movement adds its sessions-per-month row; an equipment
  highlight dims the other segments. The range only dims months (trends need
  the whole year), and clicking a column selects that month. Each month shows
  its session count (`n`) so small months aren't over-read in share mode.
  Split/unit/table choices are local, not in the URL. Has a table view.
- **Search text isn't in the URL**; the selected movement, color mode and
  range are. Enter selects the top match; Esc clears the selection.
- **Days open a day panel** (a drawer on the right)
  with each session's movements, sets and notes; ← → step between workout
  days, skipping rest days, and clicking a movement highlights it. The open
  day is in the URL as `day=`. Hover still shows a quick tooltip.
- **The calendar is keyboard-usable:** days are buttons with a single tab
  stop; arrow keys move by day/week and Enter opens the panel.
- **Desktop only.** There's no phone layout; narrow browser windows still
  reflow the months to 4 or 3 across.
- **Unreadable rows don't block the page.** They're listed in a collapsible
  strip at the top with tab and row number.

## Colors

- **The palette is chosen for red-green colorblindness** (I'm colorblind;
  blue vs purple is also hard). Every color pair was checked by simulating
  protan and deutan vision (Machado 2009) and measuring distance in OKLab;
  the activity palette's closest pair stays about 15.6 apart (target
  15+), and the categories (blue vs yellow) 34+. No purples anywhere.
- **Families still read as families:** lifting is cyan → azure → deep teal,
  cardio is yellow → tan → dark mustard, stepping light to dark so lightness
  alone separates them.
- **Shape backs up color where no color works:** no gray is distinct from all
  six activity colors, so ab movements get hollow dots and unclassified days
  are striped. The highlight ring has a dark gap so it shows on any cell, and
  the offline status dot is hollow instead of orange.
- **Equipment colors** were re-searched for the Trends chart (the first
  gray ramp failed contrast and couldn't be told apart in a stack): cyan,
  salmon, blue, rust, teal. Every pair stays apart under simulated protan/
  deutan (>= 11) and normal vision (>= 18); the teal is a hair under the
  dataviz chroma floor because fixing it cost colorblind separation.
- **Locations** use a separately searched 7-color palette (the 7th added for
  Olympia Muscle & Fitness in Dec 2026); an 8th location reuses colors from
  the start. With more locations, consider folding rare ones into "Other".
  New gyms need no code: any name in the Gym column shows up.

## Tooling

- **SheetJS** is installed from `cdn.sheetjs.com`; the npm registry copy is
  years out of date.
- **Fonts** (Space Grotesk, JetBrains Mono) are self-hosted via Fontsource
  instead of Google Fonts, so the page has no third-party font requests.
- **SheetJS is lazy-loaded** with the sheet download, so a cached page draws
  from a 77 kB (gzip) bundle before the 122 kB parser arrives.
- **Base path:** `npm run dev` serves at `/`; `build` and `preview` use
  `/workout_analyzer/` to match GitHub Pages.
