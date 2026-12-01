// News, as data. `date` is YYYY-MM (the day, where known, in `day`); `title` is one short sentence.
// Only the lobby notice board reads it (the newest three, linking to the classic site's #news), so the
// `detail`, `href` and `paper` fields are kept for the record but not shown.

export const NEWS = [
    { date: '2026-11', day: 18, title: 'Presented DiSPA at BIOINFO/GIW ISCB-Asia 2026', detail: 'Highlight Track oral · ~8% selection', href: 'https://giw2026.ksbi.or.kr/' },
    { date: '2026-08', title: 'Graduated summa cum laude from Dongguk University' },
    { date: '2026-07', day: 15, title: 'Presented DiSPA at ISMB 2026', detail: 'Oral presentation · Washington, D.C.', href: 'https://www.iscb.org/ismb2026/home' },
    { date: '2026-07',          title: 'Received an ISCB Fellowship', href: 'https://www.iscb.org/' },
    { date: '2026-07', day: 7, title: 'DiSPA published in Bioinformatics', paper: 'https://doi.org/10.1093/bioinformatics/btag272' },
    { date: '2026-06', day: 24, title: 'Presented DiSPA at KCC 2026', detail: 'Top Conference Session · Jeju, Korea', href: 'https://www.kiise.or.kr/conference/kcc/2026/' },
    { date: '2026-04', day: 2,  title: 'DiSPA accepted to ISMB 2026', detail: 'Proceedings Track · Bioinformatics', paper: 'https://doi.org/10.1093/bioinformatics/btag272' },
    { date: '2026-02', day: 6,  title: 'Received a Poster Excellence Award at KOGO 2026', href: 'https://www.kogo.or.kr/html/' },
    { date: '2025-07', day: 4,  title: 'Received the Excellence Award (Undergraduate Division) at KCC 2025', href: 'https://www.kiise.or.kr/conference/kcc/2025/' },
    { date: '2025-04', day: 26, title: 'Presented a poster at RECOMB 2025', detail: 'Seoul, Korea', href: 'https://recomb.org/recomb2025/' },
    { date: '2024-03', title: 'Joined PRISM Lab', detail: 'Dongguk University' },
];

export const newsYear = (n) => n.date.slice(0, 4);
// Newest first, whatever order the entries were typed in (same month keeps the typed order).
export const sortedNews = () => [...NEWS].sort((a, b) => (b.date + String(b.day || 0).padStart(2, '0')).localeCompare(a.date + String(a.day || 0).padStart(2, '0')));
