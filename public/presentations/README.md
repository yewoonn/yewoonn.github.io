# Presentation PDFs

Put slide decks / posters here, e.g. `giw2026-slides.pdf`, `kogo2026-poster.pdf`.
Files in this folder are served as-is at `/presentations/<file>` on the deployed site.

To attach one to a conference presentation, add a `pdf` field to the matching entry
in the `presentations` array of `src/app/App.tsx`:

    { date: "Nov 18, 2026", kind: "Oral", venue: "BIOINFO/GIW ISCB-Asia 2026", location: "Seoul", award: null, pdf: "/presentations/giw2026-slides.pdf" },

The presentation card and detail page then show a slides or poster link. If a photo is available, add it to `public/office/assets/img/voice/` and set the entry's `photo` field.
Keep each file well under 100 MB (GitHub Pages limit); a few MB is ideal.
