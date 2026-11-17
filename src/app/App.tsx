import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { ImageWithFallback } from "@/app/components/figma/ImageWithFallback";
import profilePhoto from "@/imports/Yewon.jpg";
import overviewPDF from "@/imports/DiSPA_Overview.png";
import dreamOverview from "@/imports/DREAM_Overview.png";
import { logVisit, markOwner, startDwell, trackSection } from "@/lib/analytics";

// Lazy-loaded so the admin bundle (incl. firebase/auth) isn't shipped to normal visitors.
const AdminDashboard = lazy(() => import("@/app/components/AdminDashboard"));

// The private analytics page lives at #<ADMIN_SLUG>. Keep this secret and hard to guess.
// Override it via VITE_ADMIN_SLUG in .env.local.
const ADMIN_SLUG = import.meta.env.VITE_ADMIN_SLUG || "admin-8f3k9x2p";

type Section = "about" | "publications" | "news" | "vitae" | "publication-detail" | "presentation-detail" | "contact";

const NAV_LINKS: { id: Section; label: string }[] = [
  { id: "about", label: "about" },
  { id: "publications", label: "publications" },
  { id: "news", label: "news" },
  { id: "vitae", label: "vitae" },
  { id: "contact", label: "contact" },
];

// The walk-in 3D office is a separate static page in `public/office/` (served at /office/).
const OFFICE_URL = "/office/";
const CV_URL = "https://drive.google.com/file/d/1ta6kIAYb7hwDXzKqQ4mfRqlANlNm2J5w/view?usp=sharing";

// Slides/posters live in `public/presentations/` and are linked as `/presentations/<file>.pdf`.
type Presentation = {
  date: string;
  kind: "Oral" | "Poster";
  venue: string;        // e.g. "ISMB 2026"
  session?: string;     // e.g. "Top Conference Session"
  note?: string;        // e.g. "~8% selection"
  location: string;     // city
  award: string | null; // badge text, or null
  pdf?: string;         // "/presentations/<file>.pdf" (slides or poster)
  // Fields below feed the presentation detail page.
  fullName?: string;    // conference full name
  url?: string;         // conference website
  about?: string;       // 1–3 sentences about the venue / what happened there
  title?: string;       // title of the presented work (defaults to the DiSPA paper title)
  paper?: { label: string; href: string }; // accompanying paper, if any
  photo?: { src: string; caption: string };  // a photo from the day (files live in public/office/assets/img/voice/)
};

// One-line summary used in the publication detail page and award box.
function presentationLine(p: Presentation): string {
  const where = [p.venue, p.session].filter(Boolean).join(" ") + (p.note ? ` (${p.note})` : "");
  return `${p.kind}, ${where}, ${p.location}.`;
}

function presentationPdfLabel(p: Presentation): string {
  return p.kind === "Poster" ? "Poster (PDF)" : "Slides (PDF)";
}

// Badge color per award kind: Highlight-track selections are blue, everything else (awards) amber.
function awardBadgeClass(award: string): string {
  return award.includes("Highlight")
    ? "bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-400"
    : "bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400";
}

const PUBLICATIONS = [
  {
    type: "paper",
    year: "2026",
    authors: "Han Y., Kim S., Jeong E., Lee S., Yun S., Lim S.",
    title: "DiSPA: Differential Substructure-Pathway Attention for Drug Response Prediction",
    venue: "Bioinformatics, Vol. 42, Issue Supplement_1, July 2026, btag272 (ISMB 2026 Proceedings)",
    doi: "https://doi.org/10.1093/bioinformatics/btag272",
    presentations: [
      {
        date: "Nov 18, 2026", kind: "Oral", venue: "BIOINFO/GIW ISCB-Asia 2026", note: "~8% selection", location: "Seoul", award: "⭐ Highlight Track",
        fullName: "BIOINFO 2026 / GIW / ISCB-Asia Joint Conference",
        about: "Joint meeting of the Korean Society for Bioinformatics (BIOINFO), the International Conference on Genome Informatics (GIW), and ISCB-Asia. DiSPA was selected for an oral presentation in the Highlight Track (~8% selection rate).",
      },
      {
        date: "Jul 15, 2026", kind: "Oral", venue: "ISMB 2026", session: "Bioinformatics Proceedings Track", note: "~16% acceptance", location: "Washington, D.C.", award: null, pdf: "/presentations/ismb2026-slides.pdf",
        photo: { src: "/office/assets/img/voice/ismb.jpg", caption: "Presenting DiSPA at ISMB 2026, Washington, D.C.: my first talk in English" },
        fullName: "Intelligent Systems for Molecular Biology 2026",
        url: "https://www.iscb.org/ismb2026/home",
        about: "The flagship annual conference of the International Society for Computational Biology (ISCB). DiSPA was accepted to the Bioinformatics Proceedings Track (~16% acceptance rate), published in Bioinformatics, and presented as an oral talk.",
        paper: { label: "Paper (Bioinformatics)", href: "https://doi.org/10.1093/bioinformatics/btag272" },
      },
      {
        date: "Jun 24, 2026", kind: "Oral", venue: "KCC 2026", session: "Top Conference Session", location: "Jeju", award: null, pdf: "/presentations/kcc2026-slides.pdf",
        photo: { src: "/office/assets/img/voice/kcc2026.jpg", caption: "Presenting DiSPA in the Top Conference Session at KCC 2026, Jeju" },
        fullName: "Korea Computer Congress 2026",
        url: "https://www.kiise.or.kr/conference/kcc/2026/",
        about: "The annual conference of the Korean Institute of Information Scientists and Engineers (KIISE). DiSPA was presented in the Top Conference Session, which showcases work published at top-tier international venues.",
      },
      {
        date: "Feb 06, 2026", kind: "Poster", venue: "KOGO 2026", location: "Hongcheon", award: "🎉 Excellence Award", pdf: "/presentations/kogo2026-poster.pdf",
        photo: { src: "/office/assets/img/voice/kogo2026.jpg", caption: "Receiving the Excellence Award for poster presentation at KOGO 2026, Hongcheon" },
        fullName: "The 22nd KOGO Winter Symposium",
        url: "https://www.kogo.or.kr/html/",
        about: "Winter symposium of the Korean Genome Organization (KOGO). The DiSPA poster received the Excellence Award for poster presentation.",
      },
      {
        date: "Jul 04, 2025", kind: "Poster", venue: "KCC 2025", location: "Jeju", award: "🎉 Excellence Award (Undergraduate Division)", pdf: "/presentations/kcc2025-poster.pdf",
        photo: { src: "/office/assets/img/voice/conference2.jpg", caption: "Explaining the poster at KCC 2025, Jeju" },
        fullName: "Korea Computer Congress 2025",
        url: "https://www.kiise.or.kr/conference/kcc/2025/",
        title: "A Pathway-Aware Bidirectional Cross Attention Framework for Drug Response Prediction",
        about: "The annual conference of KIISE. An early version of this work was published in the KCC 2025 proceedings (Han†, Lee†, Lee, Lim; † equal contribution) and presented as a poster, which received the Excellence Award (Undergraduate Division).",
        paper: { label: "Paper (PDF)", href: "/presentations/kcc2025-paper.pdf" },
      },
      {
        date: "Apr 26, 2025", kind: "Poster", venue: "RECOMB 2025", location: "Seoul", award: null, pdf: "/presentations/recomb2025-poster.pdf",
        photo: { src: "/office/assets/img/voice/conference.jpg", caption: "My first poster, at RECOMB 2025, Seoul" },
        fullName: "The 29th International Conference on Research in Computational Molecular Biology",
        url: "https://recomb.org/recomb2025/",
        about: "RECOMB is a leading international conference in computational biology. The first poster presentation of this work.",
      },
    ] as Presentation[],
  },
  {
    type: "paper",
    year: "2025",
    authors: "Han Y.†, Lee S.†, Lee S., Lim S.",
    title: "A Pathway-Aware Bidirectional Cross Attention Framework for Drug Response Prediction",
    venue: "Proceedings of the Korea Computer Congress (KCC), pp. 2347–2349, 2025 · † Equal contribution",
    pdf: "/presentations/kcc2025-paper.pdf",
    link: "https://www.dbpia.co.kr/journal/articleDetail?nodeId=NODE12318842",
  },
  {
    type: "patent",
    year: "2025",
    authors: "Han Y., Lim S., Lee M., Lee Y.",
    title: "System and Method for Predicting Olfactory Characteristics of Odor Mixture Data",
    venue: "Korean Patent Application (pending) No. 10-2025-0003146",
  },
  {
    type: "patent",
    year: "2025",
    authors: "Han Y., Ahn S., Kim J., Joo H., Kim J., Kim M., Lee G.",
    title: "Screen Reader-based Kiosk to Improve Accessibility for the Visually Impaired",
    venue: "Korean Patent Application (pending) No. 10-2025-0028145",
  },
];

// `link` turns the given `label` substring inside `text` into a link to the conference site.
type NewsItem = { date: string; text: string; link?: { label: string; href: string } };

const NEWS: NewsItem[] = [
  {
    date: "Jul 15, 2026",
    text: "💬 Presented DiSPA at ISMB 2026 as an oral presentation in Washington, D.C., USA.",
    link: { label: "ISMB 2026", href: "https://www.iscb.org/ismb2026/home" },
  },
  {
    date: "Jul 2026",
    text: "🎉 Awarded an ISCB Fellowship from the International Society for Computational Biology.",
    link: { label: "ISCB", href: "https://www.iscb.org/" },
  },
  {
    date: "Jun 24, 2026",
    text: "💬 Presented DiSPA at KCC 2026 as an oral presentation (Top Conference Session) in Jeju, Korea.",
    link: { label: "KCC 2026", href: "https://www.kiise.or.kr/conference/kcc/2026/" },
  },
  {
    date: "Apr 02, 2026",
    text: "🎉 DiSPA was accepted to the ISMB 2026 Proceedings Track!",
    link: { label: "ISMB 2026", href: "https://www.iscb.org/ismb2026/home" },
  },
  {
    date: "Feb 06, 2026",
    text: "💬 Presented our research at KOGO 2026 as a poster presentation in Hongcheon, Korea.",
    link: { label: "KOGO 2026", href: "https://www.kogo.or.kr/html/" },
  },
  {
    date: "Jul 04, 2025",
    text: "💬 Presented our research at KCC 2025 as a poster presentation in Jeju, Korea.",
    link: { label: "KCC 2025", href: "https://www.kiise.or.kr/conference/kcc/2025/" },
  },
  {
    date: "Apr 26, 2025",
    text: "💬 Presented our research at RECOMB 2025 as a poster presentation in Seoul, Korea.",
    link: { label: "RECOMB 2025", href: "https://recomb.org/recomb2025/" },
  },
  {
    date: "Feb 01, 2024",
    text: "🚀 Began my research journey at PRISM Lab, Dongguk University.",
  },
];

// Render news text, turning `link.label` (if present) into a hyperlink to the conference site.
function renderNewsText(item: NewsItem) {
  if (!item.link) return item.text;
  const idx = item.text.indexOf(item.link.label);
  if (idx === -1) return item.text;
  const before = item.text.slice(0, idx);
  const after = item.text.slice(idx + item.link.label.length);
  return (
    <>
      {before}
      <a
        href={item.link.href}
        target="_blank"
        rel="noreferrer"
        className="text-primary hover:underline underline-offset-2"
      >
        {item.link.label}
      </a>
      {after}
    </>
  );
}

function AboutSection() {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-10 md:gap-16 items-start">
        <div className="space-y-5">
          <div>
            <h1 className="font-garamond text-4xl md:text-5xl font-normal text-foreground leading-tight">
              <span className="font-semibold">Yewon</span>{" "}
              Han
            </h1>
            <p className="mt-2 text-sm text-muted-foreground font-sans tracking-wide">
              B.S. in Computer Science and Engineering
            </p>
            <p className="mt-1 text-sm text-muted-foreground font-sans tracking-wide">
              Representation Learning · Generalization | Biomedical AI
            </p>
            <div className="flex flex-wrap gap-2 mt-3">
              {[
                { label: "Email", href: "mailto:yewoonn02@gmail.com" },
                { label: "GitHub", href: "http://github.com/yewoonn" },
                { label: "LinkedIn", href: "https://www.linkedin.com/in/han-yewon" },
                { label: "CV (PDF)", href: "https://drive.google.com/file/d/1ta6kIAYb7hwDXzKqQ4mfRqlANlNm2J5w/view?usp=sharing" },
              ].map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  className="text-xs font-mono text-foreground border border-border px-3 py-1 rounded hover:bg-accent hover:text-white transition-colors duration-150"
                >
                  {link.label}
                </a>
              ))}
            </div>
          </div>

          <p className="text-base leading-relaxed font-sans text-foreground">
            I am a Computer Science and Engineering graduate from Dongguk University, seeking MS/PhD and research opportunities in machine learning, biomedical AI, and computational biology. My research interests include representation learning, generalization, and model interpretability.
          </p>

          <p className="text-base leading-relaxed font-sans text-foreground">
            During my undergraduate research at the PRISM Lab, I led the development of DiSPA, a drug response prediction model that integrates drug substructures with pathway-level gene expression. This first-author work was published in Bioinformatics and presented at the ISMB 2026 Proceedings Track. Through model development, attention analysis, and exploratory applications to single-cell and spatial transcriptomic data, I became interested in how biological information should be represented to help models generalize across tissues, cell types, and experimental conditions.
          </p>
        </div>

        <div className="flex-shrink-0 order-first md:order-none">
          <div className="w-42 md:w-54 overflow-hidden border border-border/40 shadow-sm md:mt-36">
            <ImageWithFallback
              src={profilePhoto}
              alt="Yewon Han"
              className="w-full object-cover grayscale-[15%] hover:grayscale-0 transition-all duration-500"
            />
          </div>
        </div>
      </div>

      <p className="text-base leading-relaxed font-sans text-foreground">
        Through future research, I hope to develop reliable and biologically meaningful machine learning methods that support personalized treatment. I would be glad to connect with researchers, students, and mentors who share these interests.{" "}
        <a href="mailto:yewoonn02@gmail.com" className="text-primary hover:underline underline-offset-2">
          Get in touch.
        </a>
      </p>

    </div>
  );
}

function PublicationsSection({ onPublicationClick }: { onPublicationClick?: (pub: typeof PUBLICATIONS[0]) => void }) {
  return (
    <div className="space-y-8">
      <div className="space-y-6">
        {PUBLICATIONS.map((pub, i) => (
          <div key={i} className={`grid grid-cols-[3rem_1fr] gap-4 ${i > 0 ? 'border-t border-border pt-5' : 'pb-5'}`}>
            <span className="font-mono text-xs text-muted-foreground pt-0.5">{pub.year}</span>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <p className="text-sm font-sans text-muted-foreground">
                  {pub.authors.split(', ').map((author, idx, arr) => (
                    <span key={idx}>
                      {author.startsWith("Han Y.") ? (
                        <span className="font-bold underline underline-offset-2">{author}</span>
                      ) : author}
                      {idx < arr.length - 1 ? ', ' : ''}
                    </span>
                  ))}
                </p>
                {pub.type === "patent" && (
                  <span className="px-1.5 py-0.5 bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-400 text-xs font-sans rounded">
                    PATENT
                  </span>
                )}
              </div>
              {(pub.title.startsWith("DiSPA") || pub.type === "patent") && onPublicationClick ? (
                <button
                  onClick={() => onPublicationClick(pub)}
                  className="font-garamond text-lg text-foreground hover:text-primary transition-colors leading-snug text-left"
                >
                  {pub.title}
                </button>
              ) : (
                <span className="font-garamond text-lg text-foreground leading-snug">
                  {pub.title}
                </span>
              )}
              <p className="mt-1 text-xs font-mono text-muted-foreground italic">{pub.venue}</p>
              <div className="flex items-center gap-2 mt-3">
                {pub.type === "paper" && pub.doi && (
                  <>
                    <a
                      href={pub.doi}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2 py-1 text-xs font-mono border border-border hover:bg-accent hover:text-white transition-colors rounded"
                    >
                      DOI
                    </a>
                    <button
                      className="px-2 py-1 text-xs font-mono border border-border hover:bg-accent hover:text-white transition-colors rounded"
                    >
                      BIB
                    </button>
                  </>
                )}
                {"link" in pub && pub.link && (
                  <a
                    href={pub.link}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2 py-1 text-xs font-mono border border-border hover:bg-accent hover:text-white transition-colors rounded"
                  >
                    LINK
                  </a>
                )}
                {"pdf" in pub && pub.pdf && (
                  <a
                    href={pub.pdf}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2 py-1 text-xs font-mono border border-border hover:bg-accent hover:text-white transition-colors rounded"
                  >
                    PDF
                  </a>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// All DiSPA talks/posters as cards. Clicking a card opens its detail page.
const DISPA_PRESENTATIONS = (PUBLICATIONS[0].presentations ?? []) as Presentation[];

function presentationResources(p: Presentation): string[] {
  const out: string[] = [];
  if (p.paper) out.push("Paper");
  if (p.pdf) out.push(p.kind === "Poster" ? "Poster" : "Slides");
  if (p.photo) out.push("Photo");
  return out;
}

function PresentationsSection({ onSelect }: { onSelect: (p: Presentation) => void }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {DISPA_PRESENTATIONS.map((pres, i) => {
        const resources = presentationResources(pres);
        return (
          <button
            key={i}
            onClick={() => onSelect(pres)}
            className="group flex flex-col justify-start text-left p-5 border border-border rounded-lg hover:border-foreground/40 hover:shadow-sm transition-all duration-200"
          >
            {pres.photo ? (
              <img
                src={pres.photo.src}
                alt=""
                loading="lazy"
                className="w-full aspect-[16/9] object-cover rounded mb-4 border border-border/40"
              />
            ) : (
              // Placeholder of the same size, so cards without a photo line up with the rest.
              <div className="w-full aspect-[16/9] rounded mb-4 border border-dashed border-border flex items-center justify-center bg-muted/40">
                <span className="font-garamond italic text-xl text-muted-foreground">Coming soon!</span>
              </div>
            )}
            <div className="flex items-start justify-between gap-2 mb-2">
              <span className="font-mono text-xs text-muted-foreground">{pres.date}</span>
              {pres.award && (
                <span className={`px-1.5 py-0.5 text-xs font-sans rounded whitespace-nowrap ${awardBadgeClass(pres.award)}`}>
                  {pres.award}
                </span>
              )}
            </div>
            <p className="font-garamond text-lg text-foreground leading-snug group-hover:text-primary transition-colors">
              {pres.venue}
            </p>
            <p className="mt-1 text-sm font-sans text-muted-foreground">
              {[pres.kind, pres.session, pres.location].filter(Boolean).join(" · ")}
              {pres.note && <span className="font-mono text-xs"> ({pres.note})</span>}
            </p>
            <p className="mt-3 text-xs font-mono text-muted-foreground">
              {resources.length > 0 ? resources.join(" · ") : "Details"}
              <span className="ml-1 group-hover:text-primary transition-colors">→</span>
            </p>
          </button>
        );
      })}
    </div>
  );
}

const LINK_BTN = "px-4 py-2 border border-border hover:bg-accent hover:text-white transition-colors text-sm font-sans rounded";

function PresentationDetailSection({ presentation, onBack }: { presentation: Presentation | null; onBack: () => void }) {
  if (!presentation) return null;
  const p = presentation;
  const title = p.title ?? PUBLICATIONS[0].title;
  return (
    <div className="max-w-3xl">
      <button onClick={onBack} className="text-xs font-mono text-muted-foreground hover:text-primary transition-colors mb-6">
        ← Presentations
      </button>
      <div className="mb-8">
        <div className="flex items-center gap-3 flex-wrap mb-3">
          <h1 className="font-garamond text-3xl md:text-4xl text-foreground leading-tight">{p.venue}</h1>
          {p.award && (
            <span className={`px-2 py-0.5 text-xs font-sans rounded whitespace-nowrap ${awardBadgeClass(p.award)}`}>{p.award}</span>
          )}
        </div>
        {p.fullName && <p className="text-base font-sans text-muted-foreground">{p.fullName}</p>}
        <p className="mt-1 text-sm font-mono text-muted-foreground">
          {[p.date, p.location].join(" · ")}
        </p>
      </div>

      <div className="space-y-8">
        {p.photo && (
          <figure>
            <img src={p.photo.src} alt={p.photo.caption} className="w-full rounded-lg border border-border/40" />
            <figcaption className="mt-2 text-xs font-sans text-muted-foreground">{p.photo.caption}</figcaption>
          </figure>
        )}
        <section>
          <h2 className="font-garamond text-2xl text-foreground mb-3">Presentation</h2>
          <p className="font-garamond text-lg text-foreground leading-snug">{title}</p>
          <p className="mt-1 text-sm font-sans text-muted-foreground">
            {[p.kind + " presentation", p.session].filter(Boolean).join(" · ")}
            {p.note && <span className="font-mono text-xs"> ({p.note})</span>}
          </p>
        </section>

        {p.about && (
          <section>
            <h2 className="font-garamond text-2xl text-foreground mb-3">About the venue</h2>
            <p className="text-base font-sans text-foreground leading-relaxed">{p.about}</p>
          </section>
        )}

        <div className="flex gap-3 flex-wrap pt-2">
          {p.paper && (
            <a href={p.paper.href} target="_blank" rel="noreferrer" className={LINK_BTN}>{p.paper.label}</a>
          )}
          {p.pdf && (
            <a href={p.pdf} target="_blank" rel="noreferrer" className={LINK_BTN}>{presentationPdfLabel(p)}</a>
          )}
          {p.url && (
            <a href={p.url} target="_blank" rel="noreferrer" className={LINK_BTN}>Conference website</a>
          )}
        </div>
      </div>
    </div>
  );
}

function NewsSection() {
  return (
    <div className="space-y-0">
      {NEWS.map((item, i) => (
        <div key={i} className={`grid grid-cols-1 sm:grid-cols-[7rem_1fr] gap-1 sm:gap-4 ${i > 0 ? 'border-t' : ''} border-border ${i === 0 ? 'pb-4' : 'py-4'}`}>
          <span className="font-mono text-xs text-muted-foreground pt-0.5">{item.date}</span>
          <p className="text-base font-sans text-foreground leading-relaxed">{renderNewsText(item)}</p>
        </div>
      ))}
    </div>
  );
}

type VitaeItem = {
  period: string;
  title: string;
  detail: string;
  projects?: { title: string; bullets: string[] }[]; // nested sub-projects (e.g. lab work)
};

function VitaeProjects({ projects }: { projects: VitaeItem["projects"] }) {
  if (!projects?.length) return null;
  return (
    <div className="mt-3 space-y-3">
      {projects.map((proj, i) => (
        <div key={i}>
          <p className="text-sm font-sans text-foreground">
            <span className="font-mono text-xs text-muted-foreground mr-2">({i + 1})</span>
            {proj.title}
          </p>
          <ul className="mt-1 space-y-1 pl-4">
            {proj.bullets.map((b, j) => (
              <li key={j} className="text-sm font-sans text-muted-foreground leading-relaxed list-['–'] pl-2">
                {b}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function VitaeSection() {
  const sections = [
    {
      heading: "Research Interests",
      items: [
        { period: "", title: "Representation Learning · Generalization · Biomedical AI", detail: "" },
      ],
    },
    {
      heading: "Education",
      items: [
        { period: "Aug 2026", title: "B.S. in Computer Science and Engineering", detail: "Dongguk University, Seoul, Korea · GPA 4.3/4.5 (Major 4.34/4.5) · Summa cum laude" },
      ],
    },
    {
      heading: "Research Experience",
      items: [
        {
          period: "Mar 2024–Present",
          title: "Undergraduate Research Assistant, PRISM Lab",
          detail: "Precision Research in Smart Medicine (PRISM) Lab, Dongguk University, Seoul, Korea · Advisor: Dr. Sangsoo Lim",
          projects: [
            {
              title: "DiSPA: Differential Substructure-Pathway Attention for Drug Response Prediction",
              bullets: [
                "Developed an interpretable deep learning framework; proposed and implemented pathway-level tokenization of 1,692 genes into 94 KEGG pathway representations, reducing GPU memory usage by 91.3% and test RMSE by 11.9%.",
                "Modeled context-dependent drug substructure–pathway interactions using dual-view differential cross-attention, achieving the lowest RMSE across all four evaluation settings, including a 3.09% reduction over the strongest baseline on the disjoint-set split.",
                "Analyzed substructure–pathway attention for context-dependent drug responses; applied DiSPA without retraining to single-cell and spatial transcriptomic data to explore predicted drug response variations across cell types and tissue regions.",
              ],
            },
            {
              title: "GNN-Based Atomic Energy and Force Prediction (2024 Samsung AI Challenge)",
              bullets: [
                "Incorporated edge-variant graph filters into a GNN-based machine learning force field model for capturing atom-to-atom interactions; achieved a top 10% ranking among 100+ teams.",
              ],
            },
            {
              title: "Odor Similarity Prediction Model for Molecular Mixtures (2024 DREAM Challenge)",
              bullets: [
                "Constructed olfactory receptor graphs using M2OR and STRING data with ProtBert node embeddings; integrated receptor representations into a compound-based odor similarity prediction model.",
              ],
            },
          ],
        },
      ],
    },
    {
      heading: "Professional Experience",
      items: [
        { period: "Aug–Dec 2025", title: "AI Engineer Intern, Lawchat", detail: "Seoul, Korea · Developed a FastAPI-based case-law retrieval module for an LLM-powered legal AI assistant integrating an external government legal API; designed an extensible Adapter-pattern architecture with response preprocessing and API-key protection" },
      ],
    },
    {
      heading: "Honors & Awards",
      subsections: [
        {
          subheading: "Presentation Awards",
          items: [
            { period: "2026", title: "Excellence Award for Poster Presentation", detail: "The 22nd KOGO Winter Symposium, Korean Genome Organization (KOGO), Korea" },
            { period: "2025", title: "Excellence Award (Undergraduate Division)", detail: "Korea Computer Congress (KCC), KIISE, Korea" },
          ],
        },
        {
          subheading: "Academic Scholarship",
          items: [
            { period: "2022–2026", title: "Dean's List", detail: "Dongguk University, Korea" },
            { period: "2024–2026", title: "Merit-Based Scholarship", detail: "Dongguk University, Korea" },
            { period: "2026", title: "IoT-COSS Micro Degree Academic Excellence Scholarship", detail: "Dongguk University, Korea" },
          ],
        },
      ],
    },
    {
      heading: "Fellowships & Grants",
      items: [
        { period: "2026", title: "ISCB Fellowship", detail: "International Society for Computational Biology (ISCB)" },
        { period: "2025", title: "Creative Independent Research Support Program", detail: "Dongguk University, Korea · Project Title: PathDCA: Pathway-Level Differential Cross Attention for Enhanced Drug Response Prediction" },
      ],
    },
    {
      heading: "Patents & Software Registration",
      items: [
        { period: "2025", title: "Software Registration No. C-2025-040208", detail: "A Drug Response Prediction Framework Using Bidirectional Cross-Attention Based on Biological Pathways, Korea Copyright Commission" },
        { period: "2025", title: "Korean Patent Application (pending) No. 10-2025-0003146", detail: "System and Method for Predicting Olfactory Characteristics of Odor Mixture Data" },
        { period: "2025", title: "Korean Patent Application (pending) No. 10-2025-0028145", detail: "Screen Reader-based Kiosk to Improve Accessibility for the Visually Impaired" },
      ],
    },
    {
      heading: "Leadership & Outreach",
      items: [
        { period: "2024–2026", title: "President & Mentor, HI-SW Volunteer Corps (IT Mentoring Club)", detail: "Led a 60+ member club; standardized teaching materials and established a shared repository, increasing the proportion of editable materials from 28% to 88%. Delivered IT mentoring across three schools, including 1.5 years of special education instruction and data analysis classes for high school seniors; received the Best Mentor Award." },
        { period: "2025–2026", title: "Executive Member, PTSTAR (Intercollegiate Presentation Club)", detail: "Co-presented to 100+ attendees at an interclub competition (Excellence Award); developed an interactive peer-feedback website integrated into the club's curriculum and delivered a one-hour workshop on presentation development and slide design." },
      ],
    },
    {
      heading: "Technical Skills",
      items: [
        { period: "", title: "Programming", detail: "Python, C/C++, Java, SQL" },
        { period: "", title: "Machine Learning", detail: "PyTorch, PyTorch Geometric, scikit-learn, Pandas, NumPy" },
        { period: "", title: "Web Development", detail: "HTML, CSS, JavaScript, React" },
        { period: "", title: "Bioinformatics", detail: "RDKit, Scanpy, Cytoscape" },
      ],
    },
  ];

  return (
    <div className="space-y-10">
      <p className="text-sm text-muted-foreground font-sans">
        Abbreviated curriculum vitae.{" "}
        <a href="https://drive.google.com/file/d/1ta6kIAYb7hwDXzKqQ4mfRqlANlNm2J5w/view?usp=sharing" target="_blank" rel="noreferrer" className="text-primary hover:underline underline-offset-2">
          Download full CV (PDF)
        </a>
      </p>
      {sections.map((sec) => (
        <div key={sec.heading}>
          <h2 className="font-garamond text-2xl text-foreground mb-4 font-normal">{sec.heading}</h2>
          {'subsections' in sec ? (
            <div className="space-y-6">
              {(sec as { heading: string; subsections: { subheading: string; items: VitaeItem[] }[] }).subsections.map((sub) => (
                <div key={sub.subheading}>
                  <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-1">{sub.subheading}</p>
                  <div className="space-y-0">
                    {sub.items.map((item, i) => (
                      <div key={i} className="grid grid-cols-1 sm:grid-cols-[8rem_1fr] gap-1 sm:gap-4 border-t border-border py-3">
                        <span className="font-mono text-xs text-muted-foreground pt-0.5 empty:hidden sm:empty:block">{item.period}</span>
                        <div>
                          <p className="text-base font-sans font-medium text-foreground leading-snug">{item.title}</p>
                          {item.detail && <p className="text-sm font-sans text-muted-foreground">{item.detail}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-0">
              {(sec as { heading: string; items: VitaeItem[] }).items.map((item, i) => (
                <div key={i} className="grid grid-cols-1 sm:grid-cols-[8rem_1fr] gap-1 sm:gap-4 border-t border-border py-3">
                  <span className="font-mono text-xs text-muted-foreground pt-0.5 empty:hidden sm:empty:block">{item.period}</span>
                  <div>
                    <p className="text-base font-sans font-medium text-foreground leading-snug">{item.title}</p>
                    <p className="text-sm font-sans text-muted-foreground">{item.detail}</p>
                    <VitaeProjects projects={item.projects} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}


function PublicationDetailSection({ publication }: { publication: typeof PUBLICATIONS[0] | null }) {
  if (!publication) return null;
  
  const isDREAM = publication.title.includes("Olfactory");
  const isVOISK = publication.title.includes("Screen Reader");
  const overviewImage = isDREAM ? dreamOverview : overviewPDF;
  
  return (
    <div className="max-w-3xl">
      <div className="mb-8">
        <h1 className="font-garamond text-3xl md:text-4xl text-foreground mb-4 leading-tight">
          {publication.title}
        </h1>
        <p className="text-base font-sans text-muted-foreground mb-2">{publication.authors}</p>
        <p className="text-sm font-mono text-muted-foreground italic">{publication.venue}</p>
      </div>
      
      <div className="prose prose-neutral dark:prose-invert max-w-none">
        {!isVOISK && (
          <div className="mb-8">
            <h2 className="font-garamond text-2xl text-foreground mb-4">Overview</h2>
            <div className="w-full border border-border rounded-lg overflow-hidden">
              <img 
                src={overviewImage} 
                alt={isDREAM ? "DREAM Overview" : "DiSPA Overview"}
                className="w-full h-auto"
              />
            </div>
          </div>
        )}
        
        {isVOISK ? (
          <>
            <h2 className="font-garamond text-2xl text-foreground mb-4">Model Summary</h2>
            <p className="text-base font-sans text-foreground leading-relaxed mb-6">
              This patent application is an NFC-based mobile ordering and kiosk-linked system designed to make ordering more accessible for visually impaired users. By scanning an NFC tag placed on a table or near a kiosk, users can access a simplified mobile menu interface that is compatible with built-in accessibility tools such as VoiceOver and TalkBack. The system provides text-based menu structures and voice-guided navigation, allowing users to browse menus, select items, and complete orders without relying on visually complex graphical interfaces.
            </p>
          </>
        ) : !isDREAM ? (
          <>
            <h2 className="font-garamond text-2xl text-foreground mb-4">Abstract</h2>
            <p className="text-base font-sans text-foreground leading-relaxed mb-6">
              Motivation: Accurate prediction of drug response in precision medicine requires models that capture how specific chemical substructures interact with cellular pathway states. However, most existing deep learning approaches treat chemical and transcriptomic modalities independently or combine them only at late stages, limiting their ability to model fine-grained, context-dependent mechanisms of drug action. In addition, standard attention mechanisms are often sensitive to noise and sparsity in high-dimensional biological networks, hindering both generalization and interpretability.
    Results: We present DiSPA (Differential Substructure-Pathway Attention), a representation learning framework that explicitly disentangles structure-driven and context-driven mechanisms of drug response through bidirectional conditioning between chemical substructures and pathway-level gene expression. DiSPA introduces a differential cross-attention module that suppresses spurious pathway–substructure associations while amplifying contextually relevant interactions. Across multiple evaluation settings on the GDSC benchmark, DiSPA achieves state-of-the-art performance, with particularly strong improvements in the disjoint-set setting (RMSE = 2.453), which assesses generalization to unseen drug-cell combinations. Beyond predictive accuracy, DiSPA yields mechanistically informative representations: learned attention patterns recover known pharmacophores, distinguish structure-driven from context-dependent compounds, and exhibit coherent organization across biological pathways. Furthermore, we demonstrate that DiSPA trained solely on bulk RNA-seq data enables zero-shot transfer to spatial transcriptomics, revealing region-specific drug sensitivity patterns without retraining. Together, these results establish DiSPA as a robust and interpretable framework for integrative pharmacogenomic modeling, enabling principled analysis of drug response mechanisms beyond post hoc interpretation.
            </p>
          </>
        ) : (
          <>
            <h2 className="font-garamond text-2xl text-foreground mb-4">Model Summary</h2>
            <p className="text-base font-sans text-foreground leading-relaxed mb-6">
              This patent application introduces a GNN-based pipeline for predicting olfactory characteristics of odor mixture data. The system extracts chemical fingerprints such as MACCS, ECFP4, and PubChem from SMILES strings, constructs mixture graphs based on compound similarity, and learns mixture-level embeddings using a GIN-based graph neural network. Attention layers are applied to integrate graph and fingerprint representations, enabling more effective prediction of similarity between complex odor mixtures.
            </p>
          </>
        )}
        
        {'presentations' in publication && publication.presentations && (
          <div className="mt-8">
            <h2 className="font-garamond text-2xl text-foreground mb-4">Presentation History</h2>
            <div className="space-y-0">
              {(publication.presentations as Presentation[]).map((pres, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-[7rem_1fr] gap-1 sm:gap-4 border-t border-border py-3">
                  <span className="font-mono text-xs text-muted-foreground pt-0.5">{pres.date}</span>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-sans text-foreground">{presentationLine(pres)}</span>
                    {pres.award && (
                      <span className={`px-1.5 py-0.5 text-xs font-sans rounded whitespace-nowrap ${awardBadgeClass(pres.award)}`}>
                        {pres.award}
                      </span>
                    )}
                    {pres.pdf && (
                      <a
                        href={pres.pdf}
                        target="_blank"
                        rel="noreferrer"
                        className="px-1.5 py-0.5 text-xs font-mono border border-border hover:bg-accent hover:text-white transition-colors rounded"
                      >
                        {presentationPdfLabel(pres)}
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {!isVOISK && (
          <div className="flex gap-4 mt-8">
            {!isDREAM && (
              <>
                <a href="https://doi.org/10.1093/bioinformatics/btag272" target="_blank" rel="noreferrer" className="px-4 py-2 border border-border hover:bg-accent hover:text-white transition-colors text-sm font-sans rounded">
                  Paper (DOI)
                </a>
                <a href="https://arxiv.org/abs/2601.14346" target="_blank" rel="noreferrer" className="px-4 py-2 border border-border hover:bg-accent hover:text-white transition-colors text-sm font-sans rounded">
                  Preprint
                </a>
              </>
            )}
            <a href={isDREAM ? "https://github.com/yewoonn/2024-DREAM-challenge" : "https://github.com/yewoonn/DiSPA"} className="px-4 py-2 border border-border hover:bg-accent hover:text-white transition-colors text-sm font-sans rounded">
              GitHub
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

function ContactSection() {
  const links = [
    { label: "Email", value: "yewoonn02@gmail.com", href: "mailto:yewoonn02@gmail.com", desc: "Reach out anytime" },
    { label: "GitHub", value: "github.com/yewoonn", href: "http://github.com/yewoonn", desc: "Code & projects" },
    { label: "LinkedIn", value: "linkedin.com/in/han-yewon", href: "https://www.linkedin.com/in/han-yewon", desc: "Professional profile" },
    { label: "CV (PDF)", value: "Download CV", href: "https://drive.google.com/file/d/1ta6kIAYb7hwDXzKqQ4mfRqlANlNm2J5w/view?usp=sharing", desc: "Full curriculum vitae" },
  ];

  return (
    <div className="space-y-10 max-w-2xl">
      <p className="text-base font-sans text-muted-foreground leading-relaxed">
        I'm always happy to connect with researchers, students, and mentors. Feel free to reach out via any of the channels below.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {links.map((item) => (
          <a
            key={item.label}
            href={item.href}
            target={item.href.startsWith("mailto") ? undefined : "_blank"}
            rel="noreferrer"
            className="group block p-5 border border-border rounded-lg hover:border-primary hover:bg-accent/30 transition-all duration-200"
          >
            <p className="font-mono text-xs text-muted-foreground mb-1 uppercase tracking-widest">{item.label}</p>
            <p className="font-sans text-base font-medium text-foreground group-hover:text-primary transition-colors">{item.value}</p>
            <p className="font-sans text-xs text-muted-foreground mt-1">{item.desc}</p>
          </a>
        ))}
      </div>

    </div>
  );
}

export default function App() {
  const [activeSection, setActiveSection] = useState<Section>(() => {
    const hash = window.location.hash.slice(1);
    return (hash as Section) || "about";
  });
  const [selectedPublication, setSelectedPublication] = useState<typeof PUBLICATIONS[0] | null>(null);
  const [selectedPresentation, setSelectedPresentation] = useState<Presentation | null>(null);
  const [isAdmin, setIsAdmin] = useState(() => window.location.hash.slice(1) === ADMIN_SLUG);
  const navRef = useRef<HTMLElement>(null);

  // On phones the nav is one scrollable row: keep the current tab in view.
  useEffect(() => {
    navRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [activeSection]);

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.slice(1);
      const admin = hash === ADMIN_SLUG;
      setIsAdmin(admin);
      if (admin) markOwner(); // Remember this browser as the owner's, so its visits aren't counted.
      if (hash && !admin) {
        setActiveSection(hash as Section);
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Record one visit per page load (skip the private admin page).
  useEffect(() => {
    if (window.location.hash.slice(1) === ADMIN_SLUG) {
      markOwner(); // Loading the admin page directly also marks this browser as the owner's.
      return;
    }
    const entry = window.location.hash.slice(1) || "about";
    logVisit(entry);
    startDwell();
  }, []);

  // Time-on-section: tell the tracker which section is on screen (nothing while on the admin page).
  // Detail pages say which paper or talk: "pub-<title start>" / "pres-<venue>".
  useEffect(() => {
    let key: string = activeSection;
    if (activeSection === "publication-detail" && selectedPublication) key = "pub-" + selectedPublication.title.split(/[:(]/)[0].trim().slice(0, 30);
    if (activeSection === "presentation-detail" && selectedPresentation) key = "pres-" + selectedPresentation.venue;
    trackSection(isAdmin ? "" : key);
  }, [activeSection, isAdmin, selectedPublication, selectedPresentation]);

  if (isAdmin) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-background" />}>
        <AdminDashboard />
      </Suspense>
    );
  }

  const handleSectionChange = (section: Section) => {
    setActiveSection(section);
    window.location.hash = section;
  };

  return (
    <div
      className="min-h-screen bg-background"
      style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}
    >
      <style>{`
        .font-garamond { font-family: 'EB Garamond', Georgia, serif; }
        .font-mono { font-family: 'DM Mono', 'Courier New', monospace; }
        .font-sans { font-family: 'DM Sans', system-ui, sans-serif; }
      `}</style>

      {/* Top navigation */}
      <header className="border-b border-border/50">
        <div className="max-w-4xl mx-auto px-6 md:px-10 py-4">
          <nav
            ref={navRef}
            className="flex flex-nowrap sm:flex-wrap justify-start sm:justify-end gap-x-5 sm:gap-x-6 gap-y-2 overflow-x-auto whitespace-nowrap -mx-6 px-6 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [mask-image:linear-gradient(to_right,black_82%,transparent)] sm:[mask-image:none]"
          >
            {NAV_LINKS.map((link) => (
              <button
                key={link.id}
                aria-current={activeSection === link.id ? "page" : undefined}
                onClick={() => handleSectionChange(link.id)}
                className={`text-sm font-sans tracking-wide transition-colors duration-150 ${
                  activeSection === link.id
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {link.label}
              </button>
            ))}
            <a
              href={OFFICE_URL}
              className="text-sm font-sans tracking-wide text-muted-foreground hover:text-foreground transition-colors duration-150"
              title="Walk into my corner (3D)"
            >
              my corner
            </a>
            <span className="hidden sm:inline text-muted-foreground/30">|</span>
            <a
              href={CV_URL}
              target="_blank"
              rel="noreferrer"
              className="text-sm font-sans text-muted-foreground hover:text-foreground transition-colors pr-6 sm:pr-0"
              aria-label="CV"
              title="Download CV"
            >
              ★
            </a>
          </nav>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-4xl mx-auto px-6 md:px-10 py-12 md:py-16">
        {activeSection === "about" && (
          <div className="space-y-16">
            <AboutSection />
            <section>
              <div className="flex items-baseline justify-between border-b border-border pb-3 mb-6">
                <h2 className="font-garamond text-2xl font-normal text-foreground">
                  News
                </h2>
                <button
                  onClick={() => handleSectionChange("news")}
                  className="text-xs font-mono text-muted-foreground hover:text-primary transition-colors underline underline-offset-2"
                >
                  more →
                </button>
              </div>
              <div className="space-y-0">
                {NEWS.slice(0, 3).map((item, i) => (
                  <div key={i} className={`grid grid-cols-1 sm:grid-cols-[7rem_1fr] gap-1 sm:gap-4 ${i > 0 ? 'border-t' : ''} border-border ${i === 0 ? 'pb-4' : 'py-4'}`}>
                    <span className="font-mono text-xs text-muted-foreground pt-0.5">{item.date}</span>
                    <p className="text-base font-sans text-foreground leading-relaxed">{renderNewsText(item)}</p>
                  </div>
                ))}
              </div>
            </section>
            <section>
              <h2 className="font-garamond text-2xl font-normal text-foreground mb-6 border-b border-border pb-3">
                Publications
              </h2>
              <PublicationsSection onPublicationClick={(pub) => {
                setSelectedPublication(pub);
                handleSectionChange("publication-detail");
              }} />
            </section>
          </div>
        )}
        {activeSection === "publications" && (
          <div className="space-y-8">
            <h1 className="font-garamond text-3xl md:text-4xl font-normal text-foreground border-b border-border pb-4">Publications</h1>
            <PublicationsSection onPublicationClick={(pub) => {
              setSelectedPublication(pub);
              handleSectionChange("publication-detail");
            }} />
            <section className="pt-4">
              <h2 className="font-garamond text-2xl font-normal text-foreground mb-2 border-b border-border pb-3">
                Presentations
              </h2>
              <p className="text-sm text-muted-foreground font-sans mb-6">
                Talks and posters on DiSPA. Click a card to open the slides or poster.
              </p>
              <PresentationsSection onSelect={(pres) => {
                setSelectedPresentation(pres);
                handleSectionChange("presentation-detail");
              }} />
            </section>
          </div>
        )}
        {activeSection === "news" && (
          <div className="space-y-8">
            <h1 className="font-garamond text-3xl md:text-4xl font-normal text-foreground border-b border-border pb-4">News</h1>
            <NewsSection />
          </div>
        )}
        {activeSection === "vitae" && (
          <div className="space-y-8">
            <h1 className="font-garamond text-3xl md:text-4xl font-normal text-foreground border-b border-border pb-4">Curriculum Vitae</h1>
            <VitaeSection />
          </div>
        )}
        {activeSection === "contact" && (
          <div className="space-y-8">
            <h1 className="font-garamond text-3xl md:text-4xl font-normal text-foreground border-b border-border pb-4">Contact</h1>
            <ContactSection />
          </div>
        )}
        {activeSection === "publication-detail" && <PublicationDetailSection publication={selectedPublication} />}
        {activeSection === "presentation-detail" && (
          <PresentationDetailSection presentation={selectedPresentation} onBack={() => handleSectionChange("publications")} />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border/50 mt-20">
        <div className="max-w-4xl mx-auto px-6 md:px-10 py-6">
          <p className="font-mono text-xs text-muted-foreground/60">
            © {new Date().getFullYear()} Yewon Han &nbsp;·&nbsp; Dongguk University
          </p>
        </div>
      </footer>
    </div>
  );
}
