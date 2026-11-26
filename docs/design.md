# Design

## What it is

A static single-page app that reads the workout Google Sheet straight from the
browser and draws a year calendar of sessions plus movement-frequency views.
No backend, no database: every number on screen is derived from the sheet on
load, which takes milliseconds.

## Architecture

```
Google Sheet
   │  fetch  /export?format=xlsx     data/source.ts   (last snapshot cached in localStorage)
   ▼
parse      workbook → SheetRow[]      data/parse.ts    (SheetJS, every tab with a Date/Movement header)
   ▼
build      SheetRow[] → Model         data/model.ts    (fill-down, catalog lookups, derivation)
   ▼
selectors  (Model, UI state) → view   view/*.ts        (pure functions, unit tested)
   ▼
components                            components/*.tsx (render only)
```

- Everything above the components is plain TypeScript with no React, so it can
  be tested against a snapshot of the real sheet
  (`src/data/__fixtures__/`).
- UI state is four values (`colorBy`, `range`, `movement`, `query`), mirrored
  into the URL query string so any view is a shareable link.
- `useWorkouts` shows the cached snapshot immediately, then replaces it with
  the live sheet when the fetch returns.

## Data model

Three sources: **sheet** (typed by hand), **catalog** (lookup tables in
`src/data/catalog.ts`, edited by hand in code), **derived** (computed on load).

```
            CATALOG (code)
 ┌──────────┐ 1   n ┌──────────┐ 1   n ┌──────────┐
 │ Category ├───────┤ Activity ├───────┤ Movement │   abs: class = neutral
 └──────────┘       └────┬─────┘       └────┬─────┘
                         │ derived          │ matched by name
 ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┼ ─ ─ ─ ─ ─ ─ ─ ─ ─┼─ ─ ─ ─ ─ ─ ─ ─
            DERIVED      │                  │
 ┌─────┐ 1  n ┌──────────┴┐ 1   n  ┌───────┴┐
 │ Day ├──────┤  Session  ├────────┤ Entry  │
 └─────┘      └─────┬─────┘        └───┬────┘
                    │ n                │ 1
                    │ 1                │ 1
              ┌─────┴────┐        ┌────┴─────┐
              │ Location │        │ SheetRow │   ← SHEET
              └──────────┘        └──────────┘
```

| Entity | Field | Source | Notes |
|---|---|---|---|
| SheetRow | `tab`, `row` | sheet | Where it came from, for error messages |
| | `date?`, `gym?` | sheet | Only on a session's first row |
| | `movement`, `sets?`, `notes?` | sheet | |
| Entry | `movementId` | derived | Slug of the catalog name, e.g. `lat-pulldown` |
| | `sets`, `notes`, `order` | sheet | Notes are parsed but not shown yet |
| Session | `id` | derived | `2026-03-03#2` (second session that day) |
| | `date`, `gymRaw` | sheet | Filled down from the first row |
| | `activity` | derived | Most common non-neutral activity among its entries; `mixed` on a tie, `unclassified` if nothing is in the catalog |
| | `category` | derived | From the activity |
| | `location` | derived | `Trails` for hikes, else the gym name |
| Movement | `name`, `class` | catalog | Case-insensitive match; aliases first (`Cardio` → `Biking`). Not in catalog → `class: null` and an issue |
| Activity | `id`, `name`, `category` | catalog | Push, Pull, Legs › Lifting; Biking, Hiking, Pickleball › Cardio |
| Day | `date`, `sessions[]` | derived | `Model.byDate`; zero, one or two sessions |

Colors live in `src/theme.ts`, not the catalog, so the data layer stays UI-free.

### Rules, in order

1. A row with a date starts a session; rows below it without one belong to it.
   Sessions never continue across tabs.
2. Each movement name is resolved through `ALIASES` then `MOVEMENTS`.
3. A session's activity is derived from its entries; abs never count.
4. Location is derived from activity, so new trails bucket themselves.
5. Sessions are grouped by date for the calendar.

Anything the parser or builder can't make sense of becomes an `Issue` with the
tab and row, shown in the UI instead of being silently dropped.

## Adding a new movement

Log it in the sheet as usual. The dashboard flags it as unclassified; add one
line to `MOVEMENTS` in `src/data/catalog.ts`.
