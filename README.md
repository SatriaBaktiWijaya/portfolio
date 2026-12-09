# Satria Portfolio

Personal web developer portfolio built with **React 19**, **TypeScript**, **Vite**, **Tailwind CSS v4**, **Framer Motion (`motion/react`)**, **Lenis**, and **React Router**.

## Features

- **Procedural Pixel-Dithered Sky (`SkyCanvas.tsx`)**: Pure Canvas 2D 24 FPS cloud generator using Mulberry32 PRNG, 3-octave value noise (FBM), 2x2 checkerboard `CanvasPattern` dithering, hero text clearing, and live ink theme switching (`Azure`, `Cobalt`, `Cerulean`).
- **Bilingual (EN / ID)**: Instant toggle persisted in `localStorage` across UI labels, case studies, FAQ, and Visitor Pass.
- **5 Featured Projects**: RiceGuard, Field Shift (NASA Space Apps Challenge 2026), Ngelaprak, Etalase Pertanian, and Kopi Loka, each with interactive coded UI previews and drop-in MP4/WebP support (`Recording.tsx`).
- **Interactive Ask / FAQ Panel (`AskPanel.tsx`)**: Staggered pill questions with deep links to case studies and capabilities.
- **Visitor Pass Printer (`VisitorPass.tsx`)**: 4x4 Ordered Bayer dithered canvas stamp animated via 14 horizontal DOM strips along a Quadratic Bezier curve with damped-spring physics.
- **Custom Text Highlighter (`useHighlighter.ts`)**: Browser-native CSS Custom Highlight API marker with clear controls.

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Customizing Links & Media

- Edit personal links (email, GitHub, LinkedIn, Cal.com / WhatsApp) in `src/data/profile.ts`.
- Edit project details and repository/live URLs in `src/data/projects.ts`.
- Drop `.mp4` and `.webp` poster recordings in `public/media/` and reference them via `media: { video, poster }` in `src/data/projects.ts`.
