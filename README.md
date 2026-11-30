# 花札 Hanafuda — Neo Kyoto Match-3

A Hanafuda-themed match-3 game built with React, Vite and Tailwind CSS.

## Play

The game is hosted on GitHub Pages: **https://aquaslopper.github.io/a-simple-3match-game/**

## Develop locally

```bash
npm install
npm run dev      # http://localhost:5173
```

## Build

```bash
npm run build    # outputs a self-contained dist/index.html
npm run preview  # serve the production build locally
```

Thanks to `vite-plugin-singlefile`, the build inlines all JS, CSS and images into a
single `dist/index.html`, so it can be dropped onto any static host (GitHub Pages,
Netlify, Vercel, itch.io, an S3 bucket, …) without extra configuration.

## Deploy

Deployment is automatic: every push to `main` runs
[`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml),
which builds the game and publishes it to GitHub Pages.
