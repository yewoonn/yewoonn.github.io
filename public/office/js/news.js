// News, as data, newest first. `date` is YYYY-MM (the day, where known, in `day`); `title` is one short
// sentence; `detail` only what the title does not say (omit it when the title is enough); `href` makes
// the title a link; `paper` adds a small "Paper ↗" link. The panel shows the latest SHOW_FIRST entries
// and folds the rest behind "Earlier updates"; the lobby notice board shows the first three.
export const SHOW_FIRST = 6;

export const NEWS = [
    { date: '2026-07', day: 15, title: 'Presented DiSPA at ISMB 2026', detail: 'Oral presentation · Washington, D.C.', href: 'https://www.iscb.org/ismb2026/home' },
    { date: '2026-07',          title: 'Received an ISCB Fellowship', href: 'https://www.iscb.org/' },
    { date: '2026-06', day: 24, title: 'Presented DiSPA at KCC 2026', detail: 'Top Conference Session · Jeju, Korea', href: 'https://www.kiise.or.kr/conference/kcc/2026/' },
    { date: '2026-04', day: 2,  title: 'DiSPA accepted to ISMB 2026', detail: 'Proceedings Track · Bioinformatics', paper: 'https://doi.org/10.1093/bioinformatics/btag272' },
    { date: '2026-02', day: 5,  title: 'Received a Poster Excellence Award at KOGO 2026', href: 'https://www.kogo.or.kr/html/' },
    { date: '2025-07', day: 4,  title: 'Received a Poster Excellence Award at KCC 2025', href: 'https://www.kiise.or.kr/conference/kcc/2025/' },
    { date: '2025-04', day: 27, title: 'Presented a poster at RECOMB 2025', detail: 'Seoul, Korea', href: 'https://recomb.org/recomb2025/' },
    { date: '2024-02', day: 1,  title: 'Joined PRISM Lab', detail: 'Dongguk University' },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const newsYear = (n) => n.date.slice(0, 4);
export const newsMonth = (n) => MONTHS[Number(n.date.slice(5, 7)) - 1];
// Newest first, whatever order the entries were typed in (same month keeps the typed order).
export const sortedNews = () => [...NEWS].sort((a, b) => (b.date + String(b.day || 0).padStart(2, '0')).localeCompare(a.date + String(a.day || 0).padStart(2, '0')));
