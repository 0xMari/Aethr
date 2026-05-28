## TravelCo Workspace

Frontend container for an AI travel workspace that is:

- a decision-support workspace
- an AI-assisted planning environment
- an orchestration layer for travel reasoning

It is intentionally not framed as a booking platform, OTA, flight metasearch clone, or autonomous travel agent.

## Stack

- Next.js 16
- TypeScript
- Tailwind CSS 4
- Framer Motion
- Zustand

## Getting Started

Run the development server:

```bash
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

Useful scripts:

- `npm run dev`
- `npm run lint`
- `npm run typecheck`
- `npm run build`

## Project Shape

- `src/app`: App Router entrypoints and global styles
- `src/components`: UI building blocks for the workspace container
- `src/store`: Zustand state for workspace interactions

## Node Version Note

This machine is currently on Node `21.5.0`. The starter installed successfully, but current Next.js tooling and a few dependencies prefer Node `20` LTS or `22+`, so switching before day-to-day development is recommended.

## Next Step

When you send the UI prompt, we can turn this starter shell into the actual travel workspace experience.
