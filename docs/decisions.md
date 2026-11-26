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

- **The calendar is one row per month, days 1–31 left to right** (chosen over
  GitHub-style week columns so days read horizontally). Weekday alignment is
  lost, so weekend rest days get a slightly lighter shade. It shows the
  whole current year; days after today are outlined so the year reads as
  progress. There's no year
  switcher yet; on Jan 1 the calendar starts empty. Adding one is a small
  change (`year` in `App.tsx`).
- **"Today" is the viewer's local date.** Ranges are relative to it: 30D and
  90D include today; YTD starts Jan 1.
- **Movement counts are sessions**, not rows: a movement logged twice in one
  session counts once.
- **The fifth stat is "Last leg day"**, partly as a nudge. Easy to swap in
  `src/view/stats.ts`.
- **Search text isn't in the URL**; the selected movement, color mode and
  range are. Enter selects the top match; Esc clears the selection.
- **Day details are a hover tooltip**, so they're mouse-only. Keyboard and
  screen-reader users get the per-range summary but can't inspect a single
  day. Worth fixing if anyone but me uses this.
- **On phones** the 31-column calendar fits the screen without scrolling (only
  every fifth day is numbered), and the lookup panel moves above the movement
  table.
- **Unreadable rows don't block the page.** They're listed in a collapsible
  strip at the top with tab and row number.

## Tooling

- **SheetJS** is installed from `cdn.sheetjs.com`; the npm registry copy is
  years out of date.
- **Fonts** (Space Grotesk, JetBrains Mono) are self-hosted via Fontsource
  instead of Google Fonts, so the page has no third-party font requests.
- **SheetJS is lazy-loaded** with the sheet download, so a cached page draws
  from a 77 kB (gzip) bundle before the 122 kB parser arrives.
- **Base path:** `npm run dev` serves at `/`; `build` and `preview` use
  `/workout_analyzer/` to match GitHub Pages.
