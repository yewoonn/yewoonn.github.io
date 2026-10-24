# Presentation PDFs

Put slide decks / posters here, e.g. `ismb2026-slides.pdf`, `kogo2026-poster.pdf`.
Files in this folder are served as-is at `/presentations/<file>` on the deployed site.

To attach one to a conference presentation, add a `pdf` field to the matching entry
in the `presentations` array of `src/app/App.tsx`:

    { date: "Jul 15, 2026", text: "Oral Presentation, ISMB 2026 ...", award: null, pdf: "/presentations/ismb2026-slides.pdf" },

The publication detail page then shows a "Slides (PDF)" or "Poster (PDF)" button next to that entry.
Keep each file well under 100 MB (GitHub Pages limit); a few MB is ideal.
