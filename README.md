# portfolio-2026

Finn Vangronsveld's portfolio: a character-select start screen (Personal, Education, Professional) that opens into a scroll story per character, with a character wheel (press **C**) to switch.

- Next.js (App Router) + GSAP
- All copy lives in `content/index.ts`. Anything still unknown is a `todo` and shows on the site as a dashed **TODO** label. Nothing is guessed.
- Photos: `public/photos/highlights` (pre-optimised WebP) with metadata in `content/photos.generated.json`.

```bash
npm install
npm run dev
```

Test build: https://test.finnvangronsveld.be
