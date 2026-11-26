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

## Tooling

- **SheetJS** is installed from `cdn.sheetjs.com`; the npm registry copy is
  years out of date.
- **Fonts** (Space Grotesk, JetBrains Mono) are self-hosted via Fontsource
  instead of Google Fonts, so the page has no third-party font requests.
