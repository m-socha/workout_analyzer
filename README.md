# Workout analyzer

A dark, single-page dashboard for my workout log. It reads the Google Sheet
directly in the browser — no backend, no database.

## Develop

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (Vitest)
npm run typecheck
npm run lint
npm run build      # production build into dist/
```

## Deploy

`.github/workflows/deploy.yml` builds and publishes to GitHub Pages on every
push to `main`. One-time setup: in the repo's Settings → Pages, set
**Source** to **GitHub Actions**.

## Docs

- [docs/design.md](docs/design.md) — architecture and data model
- [docs/decisions.md](docs/decisions.md) — judgment calls made along the way
