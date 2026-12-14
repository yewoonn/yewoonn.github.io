import { useState, useEffect, useLayoutEffect, useRef, lazy, Suspense } from "react";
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
  note?: string;        // e.g. "~16% acceptance"
  location: string;     // city
  award: string | null; // badge text, or null
  selection?: string;   // conference track selection, distinct from an award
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
  const where = p.venue + (p.note ? ` (${p.note})` : "");
  return `${p.kind}, ${where}, ${p.location}.`;
}

function presentationPdfLabel(p: Presentation): string {
  return p.kind === "Poster" ? "Poster (PDF)" : "Slides (PDF)";
}

const awardBadgeClass = "bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400";
const selectionBadgeClass = "bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-400";
const patentBadgeClass = "bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300";
const smallLinkButtonClass = "px-2 py-1 text-xs font-mono border border-border hover:bg-accent hover:text-white transition-colors rounded";

const PUBLICATIONS = [
  {
    type: "paper",
    year: "2026",
    authors: "Yewon Han, Sunghyun Kim, Eunyi Jeong, Sungkyung Lee, Seokwoo Yun, Sangsoo Lim*",
    title: "DiSPA: Differential Substructure-Pathway Attention for Drug Response Prediction",
    venue: "Bioinformatics, 42(Suppl. 1), btag272, 2026",
    doi: "https://doi.org/10.1093/bioinformatics/btag272",
    presentations: [
      {
        date: "Nov 18, 2026", kind: "Oral", venue: "BIOINFO/GIW ISCB-Asia 2026", note: "~8% selection rate", location: "Seoul", award: null, selection: "Highlight",
        fullName: "BIOINFO 2026 / GIW / ISCB-Asia Joint Conference",
        url: "https://giw2026.ksbi.or.kr/",
        pdf: "/presentations/giw2026-slides.pdf",
        photo: { src: "/office/assets/img/voice/giw2026.jpg", caption: "Presenting DiSPA at BIOINFO/GIW ISCB-Asia 2026, Seoul" },
        about: "Joint meeting of the Korean Society for Bioinformatics (BIOINFO), the International Conference on Genome Informatics (GIW), and ISCB-Asia. DiSPA was selected for an oral presentation in the Highlight Track.",
      },
      {
        date: "Jul 15, 2026", kind: "Oral", venue: "ISMB 2026", note: "~16% acceptance", location: "Washington, D.C.", award: null, selection: "Proceedings", pdf: "/presentations/ismb2026-slides.pdf",
        photo: { src: "/office/assets/img/voice/ismb.jpg", caption: "Presenting DiSPA at ISMB 2026, Washington, D.C.: my first talk in English" },
        fullName: "Intelligent Systems for Molecular Biology 2026",
        url: "https://www.iscb.org/ismb2026/home",
        about: "The flagship annual conference of the International Society for Computational Biology (ISCB). DiSPA was accepted to the Bioinformatics Proceedings Track (~16% acceptance rate), published in Bioinformatics, and presented as an oral talk.",
        paper: { label: "Paper (Bioinformatics)", href: "https://doi.org/10.1093/bioinformatics/btag272" },
      },
      {
        date: "Jun 24, 2026", kind: "Oral", venue: "KCC 2026", location: "Jeju", award: null, selection: "Top Conference Session", pdf: "/presentations/kcc2026-slides.pdf",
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
    authors: "Yewon Han†, Seoeun Lee†, Sungkyung Lee, Sangsoo Lim*",
    title: "A Pathway-Aware Bidirectional Cross Attention Framework for Drug Response Prediction",
    venue: "KCC, pp. 2347–2349, 2025",
    pdf: "/presentations/kcc2025-paper.pdf",
    link: "https://www.dbpia.co.kr/journal/articleDetail?nodeId=NODE12318842",
  },
  {
    type: "patent",
    year: "2026",
    authors: "Han Y., Ahn S., Kim J., Joo H., Kim J., Kim M., Lee G.",
    title: "Screen Reader-based Kiosk to Improve Accessibility for the Visually Impaired",
    venue: "Korean Patent Registration No. 10-3063637-0000 (Dec 10, 2026)",
    patentStatus: "Registered",
    doi: "https://doi.org/10.8080/1020250028145",
  },
  {
    type: "patent",
    year: "2025",
    authors: "Lim S., Lee M., Lee Y., Han Y.",
    title: "System and Method for Predicting Olfactory Characteristics of Odor Mixture Data",
    venue: "Korean Patent Application No. 10-2025-0003146 (2025)",
  },
  {
    type: "software", year: "2025", authors: "",
    title: "A Drug Response Prediction Framework Using Bidirectional Cross-Attention Based on Biological Pathways",
    venue: "Korea Copyright Commission, No. C-2025-040208 (2025)",
  },
  {
    type: "software", year: "2024", authors: "",
    title: "Deep Learning Model for Similarity Prediction of Graph-based Mixtures",
    venue: "Korea Copyright Commission, No. C-2024-042597 (2024)",
  },
];

// `link` turns the given `label` substring inside `text` into a link to the conference site.
type NewsItem = { date: string; text: string; link?: { label: string; href: string } };

const NEWS: NewsItem[] = [
  {
    date: "Dec 2026",
    text: "🎉 Our screen reader-based kiosk patent was registered in Korea!",
  },
  {
    date: "Nov 2026",
    text: "💬 Gave an oral presentation of DiSPA at BIOINFO/GIW ISCB-Asia 2026 in Seoul, Korea.",
    link: { label: "BIOINFO/GIW ISCB-Asia 2026", href: "https://giw2026.ksbi.or.kr/" },
  },
  {
    date: "Aug 2026",
    text: "🎓 Graduated summa cum laude from Dongguk University.",
  },
  {
    date: "Jul 2026",
    text: "💬 Gave an oral presentation of DiSPA at ISMB 2026 in Washington, D.C., USA.",
    link: { label: "ISMB 2026", href: "https://www.iscb.org/ismb2026/home" },
  },
  {
    date: "Jul 2026",
    text: "📄 Our paper DiSPA was published in Bioinformatics.",
    link: { label: "DiSPA", href: "https://doi.org/10.1093/bioinformatics/btag272" },
  },
  {
    date: "Jul 2026",
    text: "💰 Awarded an ISCB Fellowship from the International Society for Computational Biology.",
    link: { label: "ISCB", href: "https://www.iscb.org/" },
  },
  {
    date: "Jun 2026",
    text: "💬 Gave an oral presentation of DiSPA at KCC 2026 in Jeju, Korea.",
    link: { label: "KCC 2026", href: "https://www.kiise.or.kr/conference/kcc/2026/" },
  },
  {
    date: "Apr 2026",
    text: "🎉 DiSPA was accepted to the ISMB 2026 Proceedings Track!",
    link: { label: "ISMB 2026", href: "https://www.iscb.org/ismb2026/home" },
  },
  {
    date: "Feb 2026",
    text: "🏆 Received the Excellence Award for Poster Presentation at KOGO 2026 in Hongcheon, Korea.",
    link: { label: "KOGO 2026", href: "https://www.kogo.or.kr/html/" },
  },
  {
    date: "Jul 2025",
    text: "🏆 Received the Excellence Award (Undergraduate Division) at KCC 2025 in Jeju, Korea.",
    link: { label: "KCC 2025", href: "https://www.kiise.or.kr/conference/kcc/2025/" },
  },
  {
    date: "Apr 2025",
    text: "💬 Presented our research at RECOMB 2025 as a poster presentation in Seoul, Korea.",
    link: { label: "RECOMB 2025", href: "https://recomb.org/recomb2025/" },
  },
  {
    date: "Mar 2024",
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
      <div>
        <h1 className="font-garamond text-4xl md:text-5xl font-normal text-foreground leading-tight">
          <span className="font-semibold">Yewon</span>{" "}
          Han
        </h1>
        <p className="mt-2 text-sm text-muted-foreground font-sans tracking-wide">
          B.S. in Computer Science and Engineering
        </p>
        <p className="mt-1 text-sm text-muted-foreground font-sans tracking-wide md:whitespace-nowrap">
          Representation Learning · Generalization under Distribution Shift · <span className="whitespace-nowrap">Biomedical AI</span>
        </p>
        <div className="flex flex-wrap gap-2 mt-3">
          {[
            { label: "Email", href: "mailto:yewoonn02@gmail.com" },
            { label: "GitHub", href: "https://github.com/yewoonn" },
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
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-10 md:gap-16 items-start">
        <div className="space-y-5">
          <p className="text-base leading-relaxed font-sans text-foreground">
            I am a Computer Science and Engineering graduate from Dongguk University. My research interests include representation learning, generalization under distribution shift, and biomedical AI. I am particularly interested in how biological knowledge can guide the learning of transferable representations across diverse biological contexts.
          </p>

          <p className="text-base leading-relaxed font-sans text-foreground">
            During my undergraduate research at the PRISM Lab, I led the development of DiSPA, a drug response prediction model that integrates drug substructures with pathway-level gene expression through differential cross-attention. This first-author work was published in Bioinformatics and presented at ISMB 2026 (Proceedings Track) and BIOINFO/GIW ISCB-Asia 2026 (Highlight Track). Through model development, attention analysis, and exploratory applications to single-cell and spatial transcriptomic data, I became interested in how biological information should be represented to support generalization.
          </p>
        </div>

        <div className="flex-shrink-0 order-first md:order-none">
          <div className="w-42 md:w-54 overflow-hidden border border-border/40 shadow-sm md:mt-8">
            <ImageWithFallback
              src={profilePhoto}
              alt="Yewon Han"
              className="w-full object-cover grayscale-[15%] hover:grayscale-0 transition-all duration-500"
            />
          </div>
        </div>
      </div>

      <p className="text-base leading-relaxed font-sans text-foreground">
        Through future research, I hope to develop biologically informed machine learning methods that support precision medicine. I would be glad to connect with researchers, students, and mentors who share these interests.
      </p>

    </div>
  );
}

const PUBLICATION_GROUPS = [
  { title: "Papers", type: "paper" },
  { title: "Patents", type: "patent" },
  { title: "Software Registration", type: "software" },
] as const;

function PublicationsSection({ onPublicationClick, showPapersHeading = true }: { onPublicationClick?: (pub: typeof PUBLICATIONS[0]) => void; showPapersHeading?: boolean }) {
  return (
    <div className="space-y-10">
      {PUBLICATION_GROUPS.map((group) => {
        const items = PUBLICATIONS.filter((pub) => pub.type === group.type);
        return (
          <section key={group.type}>
            {(showPapersHeading || group.type !== "paper") && (
              <h2 className="font-garamond text-2xl text-foreground border-b border-border pb-2 mb-4">{group.title}</h2>
            )}
            <div className="space-y-0">
              {items.map((pub, i) => (
                <div key={i} className={`grid grid-cols-[3rem_minmax(0,1fr)] gap-4 ${i > 0 ? 'border-t border-border pt-5' : 'pb-5'}`}>
                  <span className="font-mono text-xs text-muted-foreground pt-0.5">{pub.year}</span>
                  <div className="min-w-0">
                    {pub.authors && <div className="flex flex-wrap items-center gap-2 mb-1">
                      <p className="text-sm font-sans text-muted-foreground">
                        {pub.type === "patent" && "Inventors: "}
                        {pub.authors.split(', ').map((author, idx, arr) => (
                          <span key={idx}>
                            {author.startsWith("Yewon Han") || author.startsWith("Han Y.") ? (
                              <span className="font-bold underline underline-offset-2">{author}</span>
                            ) : author}
                            {idx < arr.length - 1 ? ', ' : ''}
                          </span>
                        ))}
                      </p>
                      {pub.type === "patent" && !("patentStatus" in pub && pub.patentStatus === "Registered") && <span className={`px-1.5 py-0.5 text-xs font-sans rounded whitespace-nowrap ${patentBadgeClass}`}>Patent Application</span>}
                    </div>}
                    {pub.type === "paper" && <p className="text-xs font-sans text-muted-foreground mb-1">
                      {pub.title.startsWith("DiSPA") ? "* Corresponding author" : "† Equal contribution (co-first authors) · * Corresponding author"}
                    </p>}
                    {pub.type !== "software" && onPublicationClick ? (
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
                        <a href={pub.doi} target="_blank" rel="noreferrer" className={smallLinkButtonClass}>
                          Paper
                        </a>
                      )}
                      {pub.type === "patent" && pub.doi && (
                        <a href={pub.doi} target="_blank" rel="noreferrer" className={smallLinkButtonClass}>
                          Patent (KIPRIS)
                        </a>
                      )}
                      {"link" in pub && pub.link && (
                        <a href={pub.link} target="_blank" rel="noreferrer" className={smallLinkButtonClass}>
                          Paper
                        </a>
                      )}
                      {"pdf" in pub && pub.pdf && (
                        <a href={pub.pdf} target="_blank" rel="noreferrer" className={smallLinkButtonClass}>
                          PDF
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}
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
              {pres.selection && <span className={`px-1.5 py-0.5 text-xs font-sans rounded whitespace-nowrap ${selectionBadgeClass}`}>{pres.selection}</span>}
              {pres.award && (
                <span className={`px-1.5 py-0.5 text-xs font-sans rounded whitespace-nowrap ${awardBadgeClass}`}>
                  {pres.award}
                </span>
              )}
            </div>
            <p className="font-garamond text-lg text-foreground leading-snug group-hover:text-primary transition-colors">
              {pres.venue}
            </p>
            <p className="mt-1 text-sm font-sans text-muted-foreground">
              {[pres.kind, pres.location].join(" · ")}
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
          {p.selection && <span className={`px-2 py-0.5 text-xs font-sans rounded whitespace-nowrap ${selectionBadgeClass}`}>{p.selection}</span>}
          {p.award && (
            <span className={`px-2 py-0.5 text-xs font-sans rounded whitespace-nowrap ${awardBadgeClass}`}>{p.award}</span>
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
            {p.kind + " presentation"}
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
        { period: "", title: "Representation Learning · Generalization under Distribution Shift · Biomedical\u00a0AI", detail: "" },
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
          title: "Research Assistant, Precision Research in Smart Medicine (PRISM) Lab",
          detail: "Dongguk University, Seoul, Korea · Advisor: Dr.\u00a0Sangsoo\u00a0Lim",
          projects: [
            {
              title: "DiSPA: Differential Substructure-Pathway Attention for Drug Response Prediction",
              bullets: [
                "Designed and developed DiSPA, integrating cell line gene expression and drug molecular structures through dual-view differential cross-attention.",
                "Developed pathway-level representations from 1,692 genes across 94 KEGG pathways, reducing GPU memory usage by 91.3% and test RMSE by 11.9% compared with the gene-level representation.",
                "Evaluated generalization across four data splitting settings, achieving a 3.09% lower RMSE than the strongest baseline in the disjoint setting with unseen cell lines and drugs.",
                "Analyzed and visualized attention weights to explore biological patterns and assess prediction plausibility.",
                "Applied DiSPA without retraining to single-cell and spatial transcriptomic data to explore predicted drug response variations across cell types and tissue regions.",
              ],
            },
            {
              title: "GNN-Based Machine Learning Force Fields (2024 Samsung AI Challenge)",
              bullets: [
                "Incorporated edge-variant graph filters into a GNN-based machine learning force field model for capturing atom-to-atom interactions; achieved a top 10% ranking among 100+ teams.",
              ],
            },
            {
              title: "Odor Similarity Prediction Model for Molecular Mixtures (2024 DREAM Challenge)",
              bullets: [
                "Constructed olfactory receptor graphs using M2OR and STRING data with ProtBERT node embeddings; integrated receptor representations into a compound-based odor similarity prediction model.",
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
            { period: "2024–2025", title: "Merit-Based Scholarship", detail: "Dongguk University, Korea" },
            { period: "2025", title: "IoT-COSS Micro Degree Academic Excellence Scholarship", detail: "Dongguk University, Korea" },
          ],
        },
      ],
    },
    {
      heading: "Fellowships & Grants",
      items: [
        { period: "2026", title: "ISCB Fellowship", detail: "International Society for Computational Biology (ISCB)" },
        { period: "2025", title: "Creative Independent Research Support Program", detail: "Project Lead · Dongguk University, Korea · PathDCA: Pathway-Level Differential Cross Attention for Enhanced Drug Response Prediction" },
      ],
    },
    {
      heading: "Patents & Software Registration",
      items: [
        { period: "2025", title: "Software Registration No. C-2025-040208", detail: "A Drug Response Prediction Framework Using Bidirectional Cross-Attention Based on Biological Pathways, Korea Copyright Commission" },
        { period: "2024", title: "Software Registration No. C-2024-042597", detail: "Deep Learning Model for Similarity Prediction of Graph-based Mixtures, Korea Copyright Commission" },
        { period: "2026", title: "Korean Patent No. 10-3063637", detail: "Screen Reader-Based Kiosk System for Improving Accessibility for the Visually Impaired" },
        { period: "2025", title: "Korean Patent Application No. 10-2025-0003146", detail: "System and Method for Predicting Olfactory Characteristics of Odor Mixture Data" },
      ],
    },
    {
      heading: "Leadership & Outreach",
      items: [
        { period: "2024–2026", title: "President & Mentor, HI-SW Volunteer Corps (IT Mentoring Club)", detail: "Led a 60+ member club and standardized shared teaching materials, increasing editable materials from 28% to 88%. Led tailored IT lessons for special education and high school students; received the Best Mentor Award and SW Specialized Activity Scholarship. Coordinated mentor teams and teaching schedules with Rehabilitation International Korea." },
        { period: "2025–2026", title: "Executive Member, PTSTAR (Intercollegiate Presentation Club)", detail: "Delivered a presentation workshop and coached competition teams; developed an interactive peer-feedback website. Earned an Excellence Award (3rd out of 27 teams) before an audience of 100+." },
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
  const isKCC = publication.title.startsWith("A Pathway-Aware");
  const overviewImage = isDREAM ? dreamOverview : overviewPDF;
  
  return (
    <div className="max-w-3xl">
      <div className="mb-8">
        <h1 className="font-garamond text-3xl md:text-4xl text-foreground mb-4 leading-tight">
          {publication.title}
        </h1>
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <p className="text-base font-sans text-muted-foreground">{publication.type === "patent" && "Inventors: "}{publication.authors}</p>
          {publication.type === "patent" && !("patentStatus" in publication && publication.patentStatus === "Registered") && <span className={`px-1.5 py-0.5 text-xs font-sans rounded whitespace-nowrap ${patentBadgeClass}`}>Patent Application</span>}
        </div>
        {publication.type === "paper" && <p className="text-xs font-sans text-muted-foreground mb-2">
          {isKCC && "† Equal contribution (co-first authors) · "}* Corresponding author
        </p>}
        <p className="text-sm font-mono text-muted-foreground italic">{publication.venue}</p>
      </div>
      
      <div className="prose prose-neutral dark:prose-invert max-w-none">
        {!isVOISK && !isKCC && (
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
              This invention is an NFC-based mobile ordering and kiosk-linked system designed to make ordering more accessible for visually impaired users. By scanning an NFC tag placed on a table or near a kiosk, users can access a simplified mobile menu interface that is compatible with built-in accessibility tools such as VoiceOver and TalkBack. The system provides text-based menu structures and voice-guided navigation, allowing users to browse menus, select items, and complete orders without relying on visually complex graphical interfaces.
            </p>
          </>
        ) : isKCC ? (
          <>
            <h2 className="font-garamond text-2xl text-foreground mb-4">Summary</h2>
            <p className="text-base font-sans text-foreground leading-relaxed mb-6">
              This KCC 2025 paper presents a framework for predicting drug response by modeling bidirectional interactions between drug substructures and pathway-based gene expression. The evaluation uses GDSC data, and attention analysis explores differences across drugs, cell lines, and pathways. This is the earlier conference paper associated with the DiSPA research.
            </p>
          </>
        ) : !isDREAM ? (
          <>
            <h2 className="font-garamond text-2xl text-foreground mb-4">Research Summary</h2>
            <p className="text-base font-sans text-foreground leading-relaxed mb-6">
              DiSPA models bidirectional interactions between drug substructures and pathway-level gene expression from cancer cell lines using differential cross-attention. On the GDSC benchmark, it improves prediction in the disjoint setting with unseen drugs and cell lines and performs strongly in random and drug-blind splits. Attention analyses show more selective pathway–substructure patterns and prioritize predefined target-related pathways, but do not establish biological mechanisms. External CTRP and cross-dataset results are promising and need further validation. The model was also applied without retraining to spatial and single-cell transcriptomic data; those drug response predictions are exploratory and lack ground-truth validation.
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
                    {pres.selection && <span className={`px-1.5 py-0.5 text-xs font-sans rounded whitespace-nowrap ${selectionBadgeClass}`}>{pres.selection}</span>}
                    {pres.award && (
                      <span className={`px-1.5 py-0.5 text-xs font-sans rounded whitespace-nowrap ${awardBadgeClass}`}>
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

        {isVOISK && publication.doi && (
          <div className="mt-8">
            <a href={publication.doi} target="_blank" rel="noreferrer" className="px-4 py-2 border border-border hover:bg-accent hover:text-white transition-colors text-sm font-sans rounded">
              Patent (KIPRIS)
            </a>
          </div>
        )}
        {!isVOISK && (
          <div className="flex gap-4 mt-8">
            {isKCC ? (
              <>
                <a href="https://www.dbpia.co.kr/journal/articleDetail?nodeId=NODE12318842" target="_blank" rel="noreferrer" className="px-4 py-2 border border-border hover:bg-accent hover:text-white transition-colors text-sm font-sans rounded">Paper (DBpia)</a>
                <a href="/presentations/kcc2025-paper.pdf" target="_blank" rel="noreferrer" className="px-4 py-2 border border-border hover:bg-accent hover:text-white transition-colors text-sm font-sans rounded">Paper (PDF)</a>
              </>
            ) : !isDREAM && (
              <a href="https://doi.org/10.1093/bioinformatics/btag272" target="_blank" rel="noreferrer" className="px-4 py-2 border border-border hover:bg-accent hover:text-white transition-colors text-sm font-sans rounded">
                Paper (DOI)
              </a>
            )}
            {!isKCC && <a href={isDREAM ? "https://github.com/yewoonn/2024-DREAM-challenge" : "https://github.com/sslim-aidrug/DiSPA"} className="px-4 py-2 border border-border hover:bg-accent hover:text-white transition-colors text-sm font-sans rounded">
              GitHub
            </a>}
          </div>
        )}
      </div>
    </div>
  );
}

function ContactSection() {
  const links = [
    { label: "Email", value: "yewoonn02@gmail.com", href: "mailto:yewoonn02@gmail.com", desc: "Reach out anytime" },
    { label: "GitHub", value: "github.com/yewoonn", href: "https://github.com/yewoonn", desc: "Code & projects" },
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
  const presentationReturnScrollRef = useRef<number | null>(null);

  // On phones the nav is one scrollable row: keep the current tab in view.
  useEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !active) return;
    const left = nav.scrollLeft + active.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - active.clientWidth) / 2;
    nav.scrollTo({ left, behavior: "smooth" });
  }, [activeSection]);

  // Open a talk at the top, then restore the previous list position on return.
  useLayoutEffect(() => {
    if (activeSection === "presentation-detail") {
      window.scrollTo(0, 0);
      return;
    }
    if (activeSection !== "publications" || presentationReturnScrollRef.current === null) return;
    const y = presentationReturnScrollRef.current;
    const frame = window.requestAnimationFrame(() => {
      window.scrollTo(0, y);
      presentationReturnScrollRef.current = null;
    });
    return () => window.cancelAnimationFrame(frame);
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
                <h2 className="font-garamond text-2xl text-foreground">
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
              <h2 className="font-garamond text-2xl text-foreground mb-6 border-b border-border pb-3">
                Publications
              </h2>
              <PublicationsSection showPapersHeading={false} onPublicationClick={(pub) => {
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
                presentationReturnScrollRef.current = window.scrollY;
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
