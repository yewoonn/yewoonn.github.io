// People & Experiences, year by year, for the desktop folder. Only years stated in the record are used;
// photos whose year is not known sit under `undated` rather than being guessed. Edit freely.
export const EXPERIENCES = {
    intro: 'The people and the work outside the lab: volunteering, mentoring, presenting.',
    roles: [
        { title: 'President & Mentor, HI-SW Mentoring Club', period: '2024 – 2026', detail: 'Led a 60+ member club and built a shared repository of teaching materials (editable materials 28% → 88%); mentored across three schools, including 1.5 years of special education and data analysis classes for high school seniors; Best Mentor Award.' },
        { title: 'Executive Member, PTSTAR (Intercollegiate Presentation Club)', period: '2025 – 2026', detail: 'Co-presented to 100+ attendees at an interclub competition (Excellence Award); developed an interactive peer-feedback website for the club’s curriculum and gave a one-hour workshop on presentation and slide design.' },
    ],
    years: [
        { year: '2026', photos: [
            { src: 'assets/img/voice/ismb.jpg', caption: 'ISMB 2026, Washington, D.C.: the first talk in English' },
            { src: 'assets/img/voice/kcc2026.jpg', caption: 'KCC 2026, Jeju: presenting DiSPA in the Top Conference Session' },
            { src: 'assets/img/voice/kogo2026.jpg', caption: 'KOGO 2026, Hongcheon: receiving the poster Excellence Award' },
        ] },
        { year: '2025', photos: [
            { src: 'assets/img/voice/conference.jpg',  caption: 'RECOMB 2025, Seoul: the first poster' },
            { src: 'assets/img/voice/conference2.jpg', caption: 'KCC 2025, Jeju: explaining the poster' },
        ] },
        { year: '2023', photos: [
            { src: 'assets/img/voice/festival.jpg', caption: 'Festival planning volunteers' },
        ] },
    ],
    undated: [
        { src: 'assets/img/voice/mentoring2.jpg', caption: 'Setting up the robots at a mentoring booth' },
        { src: 'assets/img/voice/mentoring3.jpg', caption: 'A class with the robots' },
        { src: 'assets/img/voice/club2.jpg',      caption: 'Introducing HI-SW to new members, as president' },
        { src: 'assets/img/voice/mentoring.jpg',  caption: 'Co-presenting at the HI-SW open seminar' },
        { src: 'assets/img/voice/club.jpg',       caption: 'Excellence Award at the intercollegiate presentation contest' },
    ],
};

// Moments: small things outside work.
export const MOMENTS = [
    { title: 'Always a Beginner', text: 'I like trying things I have never done, especially the active kind.', photos: 'exercise' },
    { title: 'Yeba', text: 'In high school a friend gave me the nickname “Yeba” and drew a picture to go with it. The drawings are on the corkboard.', photos: [
        { src: 'assets/img/moments/yeba.jpg', caption: null }, { src: 'assets/img/moments/yeba2.jpeg', caption: null },
    ] },
];
