// Recognition, as data. Each entry: `category` (small grey label), `title` (short display title),
// `official` (the full name, kept for the record and used as the title's tooltip), `detail` (institution
// or format), `year` (a year or a period, shown at the right), optional `note` (kept in the data, not
// shown: selection and acceptance rates), optional `href`. Sections are rendered newest first.
export const RECOGNITION = [
    {
        heading: 'Selected Recognition',
        items: [
            { category: 'Proceedings', title: 'ISMB · DiSPA', official: 'ISMB 2026 Proceedings Track (Bioinformatics)', detail: 'Proceedings paper · Oral presentation', year: '2026', note: '~16% acceptance', href: 'https://doi.org/10.1093/bioinformatics/btag272' },
            { category: 'Highlight',   title: 'GIW/ISCB-Asia · DiSPA', official: 'BIOINFO 2026 / GIW / ISCB-Asia Joint Conference, Highlight Track', detail: 'Highlight Track · Oral presentation', year: '2026', note: '~8% selection' },
            { category: 'Fellowship',  title: 'ISCB Fellowship', official: 'ISCB Fellowship', detail: 'International Society for Computational Biology', year: '2026' },
            { category: 'Award',       title: 'Poster Presentation Excellence Award', official: 'Excellence Award for Poster Presentation, The 22nd KOGO Winter Symposium', detail: 'KOGO Winter Symposium', year: '2026' },
            { category: 'Award',       title: 'Poster Presentation Excellence Award', official: 'Excellence Award for Poster Presentation, Korea Computer Congress (KCC), KIISE', detail: 'KCC · KIISE', year: '2025' },
        ],
    },
    {
        heading: 'Funding & Academic Honors',
        items: [
            { category: 'Scholarship', title: 'IoT-COSS Micro Degree Scholarship', official: 'IoT-COSS Micro Degree Academic Excellence Scholarship', detail: 'Dongguk University', year: '2026' },
            { category: 'Grant',       title: 'Creative Independent Research Support', official: 'Creative Independent Research Support Program', detail: 'Dongguk University · PathDCA', year: '2025' },
            { category: 'Scholarship', title: 'Merit-Based Scholarship', official: 'Merit-Based Scholarship', detail: 'Dongguk University', year: '2024–2026' },
            { category: 'Honor',       title: 'Dean’s List', official: 'Dean’s List', detail: 'Dongguk University', year: '2022–2026' },
        ],
    },
];

// Sort key: the latest year an entry covers.
export const latestYear = (y) => Math.max(...String(y).split(/[–-]/).map(Number));
