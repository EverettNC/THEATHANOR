# Aether Robotics Lab

Multi-expert research console for AI · robotics · plastics.

## What's included

- Research console (team / solo / full lab)
- 8 specialists with Speak voices + language settings
- Knowledge library, notebook, downloadable briefs
- Built with React, TanStack Start, Vite, Tailwind

## Run locally

```bash
npm install
npm run dev
```

App serves on port 8080.

```bash
npm run build
npm run typecheck
```

## Notes

- Speak defaults to browser voice (works offline). Switch to neural under Voices when an xAI API key is available as `XAI_API_KEY`.
- Research falls back to offline lab knowledge when live model access is unavailable.
- Optional sign-in is for account identity only; the lab works without it.
