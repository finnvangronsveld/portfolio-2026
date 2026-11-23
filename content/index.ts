// All copy comes from FINN.md and the content of launch-from-retie.
// Nothing here is invented: anything still unknown is a TODO and renders as a visible gap on the site.
import photosJson from "./photos.generated.json";

export type Link = { label: string; href: string };
export type CharacterId = "personal" | "education" | "professional";

/** A value that may still be missing. `todo` is shown on the site as an open placeholder. */
export type Maybe = { value: string } | { todo: string };

export const site = {
  name: "Finn Vangronsveld",
  place: "Retie, Belgium",
  coordinates: "51.27° N · 5.08° E",
  email: "finnvangronsveld@gmail.com",
  socials: [
    { label: "Instagram", href: "https://instagram.com/finnvangronsveld" },
    { label: "ATLAZ", href: "https://atlazmusic.be" },
    { label: "FlipForward", href: "https://flipforward.be" },
  ] satisfies Link[],
};

export const characters: {
  id: CharacterId;
  name: string;
  tag: string;
  line: string;
  accent: string;
}[] = [
  { id: "personal", name: "Personal", tag: "ATLAZ · Scouts · Travel", line: "Hardstyle, scouts, the road and the photos from it.", accent: "#ff2e88" },
  { id: "education", name: "Education", tag: "Thomas More · Geel", line: "Applied Computer Science, and everything I built along the way.", accent: "#19e3d1" },
  { id: "professional", name: "Professional", tag: "FlipForward · Skolio · DriverDash", line: "The companies I run and the work I do.", accent: "#ff8a3d" },
];

/* ---------------- Personal ---------------- */
export const atlaz = {
  genre: "Hardstyle",
  sound: "From euphoric, emotional anthems to raw, extra raw and uptempo.",
  intro: [
    "I was twelve when a Headhunterz track hit me in 2017 and hardstyle never let go. In 2023 I stood behind a pair of decks for the first time at a summer bar. A few months later I bought my own gear and ATLAZ was born.",
    "Since then I've played club stages, written a festival anthem and turned the whole thing into ATLAZ Records.",
  ],
  milestones: [
    { date: "2017", title: "Hooked on hardstyle", detail: "A Headhunterz track at age twelve." },
    { date: "Sep 2023", title: "First time behind the decks", detail: "A summer bar." },
    { date: "Jan 2024", title: "ATLAZ is born", detail: "My own setup and a name to play under." },
    { date: "Oct 2025", title: "First big club set", detail: "KOKORICO." },
    { date: "Feb 2026", title: "ATLAZ Records", detail: "My DJ work and content creation, turned into a real business." },
    { date: "2026", title: "Festibal 2026, Secret Stage", detail: 'Played the Secret Stage and made the official anthem, "Our Sound (Festibal 2026 Anthem)".', todo: "month of Festibal 2026" },
  ] as { date: string; title: string; detail: string; todo?: string }[],
  socials: [
    { label: "Instagram", href: "https://instagram.com/atlazmusicbe" },
    { label: "SoundCloud", href: "https://soundcloud.com/atlazmusicbe" },
    { label: "Spotify", href: "https://open.spotify.com/artist/3eXIEA0f6BK8ibuR8m9EkF" },
    { label: "YouTube", href: "https://www.youtube.com/@atlazmusicbe" },
    { label: "TikTok", href: "https://tiktok.com/@atlazmusicbe" },
  ] satisfies Link[],
  website: { label: "atlazmusic.be", href: "https://atlazmusic.be" },
  bookings: "bookings@atlazmusic.be",
};

export const scouts = {
  group: "Scouts en Gidsen Retie",
  since: "Sep 2023",
  intro: "Since September 2023 I'm a leader at Scouts en Gidsen Retie: every week, every camp, a group of kids that counts on us.",
  branch: { todo: "which branch (tak) you lead" } as Maybe,
  highlights: { todo: "highlights: camps, events" } as Maybe,
};

export const travel = {
  intro: "I collect places. Every trip resets how I look at home, and most of my favourite photos come from the road.",
  trips: [
    { when: "Summer 2026", where: "South Africa" },
    { when: "Jul 2024", where: "Bali and Java, Indonesia" },
    { when: "Jul 2023", where: "South Korea" },
    { when: "Jul 2023", where: "Morocco" },
  ],
};

export const photography = {
  intro: "Photography is where most of my creative work started: from shooting for my first client website to documenting trips and gigs.",
};

type PhotoJson = { variants: { src: string; width: number }[]; width: number; height: number; blur: string };
export const photos = (photosJson.highlights as PhotoJson[]).map((p) => ({
  src: p.variants[p.variants.length - 1].src,
  small: p.variants[0].src,
  width: p.width,
  height: p.height,
  blur: p.blur,
}));

/* ---------------- Education ---------------- */
export const education = {
  intro: "Science in secondary school, code at university. Somewhere in between I learned that I learn fastest by building things.",
  schools: [
    { name: "Thomas More University of Applied Sciences", place: "Geel", period: "2024 – now", degree: "Bachelor Applied Computer Science, Application Development" },
    { name: "Sint-Clara College", place: "Arendonk", period: "2018 – 2024", degree: "Secondary education, ASO STEM (Science)" },
  ],
  graduation: { todo: "expected graduation and internship" } as Maybe,
  projects: [
    { title: "Feest Op Tafel", course: "SKIL2", summary: "Ordering platform for desserts, party tables and workshops.", stack: "Laravel, Livewire", href: "https://feestoptafel.com" },
    { title: "B&B Booking System", course: "SKIL2", summary: "Guest booking flow plus an admin calendar for the owners." },
    { title: "ATLAZ Project", course: "Web Development", summary: "The ATLAZ concept rebuilt as a Laravel application.", stack: "Laravel, Livewire", href: "https://project.atlazmusic.be" },
    { title: "Spuddy", course: "Digital Startup", summary: "A startup concept for finding sports buddies nearby.", href: "https://spuddy.be" },
    { title: "EcoRise", course: "Team week", summary: "A sustainability strategy game built by a team of three in a few days.", stack: "Phaser 3" },
    { title: "Hyperdrive Festival", course: "Full Stack", summary: "Website for a fictional music festival, including the festival anthem.", stack: "Bootstrap", href: "https://hyperdrivefestival.netlify.app" },
    { title: "WingByte", course: "SKIL1", summary: "Promo site for an educational game about PC hardware.", href: "https://wingbyte.netlify.app" },
  ] as { title: string; course: string; summary: string; stack?: string; href?: string }[],
};

/* ---------------- Professional ---------------- */
export const ventures = [
  {
    name: "FlipForward",
    status: "Active",
    since: { todo: "founding month and year" } as Maybe,
    role: "Founder and web developer",
    summary: "A web studio for freelancers and small businesses in the Kempen.",
    body: [
      "FlipForward builds websites for local entrepreneurs and then takes care of everything after launch: domain, hosting, security, updates and SEO.",
      "One fixed contact person, clear packages, no account managers. In short: you run your business, we handle the rest.",
    ],
    link: { label: "flipforward.be", href: "https://flipforward.be" },
  },
  {
    name: "Skolio",
    status: "In development",
    since: { value: "Coming soon" } as Maybe,
    role: "Founder",
    roleTodo: "confirm your role and who you build it with",
    summary: "School communication, finally simple.",
    body: [
      "School information is scattered across emails, apps and paper notes in school bags. Skolio brings messages, a calendar per child, digital forms and school moments together in one place for parents and school teams.",
      "Built for Belgian nursery and primary schools, with privacy as the starting point. We're listening and designing now; pilot schools come next.",
    ],
    link: { label: "skolio.be", href: "https://skolio.be" },
  },
];

export const driverdash = {
  title: "DriverDash",
  kind: "Web app",
  summary: "A web app where chauffeurs log their rides and see exactly what they earn, including overtime, night bonus and mileage.",
  link: { label: "driverdash.be", href: "https://driverdash.be" },
  stack: { todo: "stack" } as Maybe,
  started: { todo: "start date" } as Maybe,
  users: { todo: "roughly how many drivers use it" } as Maybe,
  story: [
    { heading: "Solving my own pain", text: "I work as a private chauffeur at Get Driven. Keeping track of rides, hours and what I was owed was a mess, so I built myself a tool. It started as a glorified Excel sheet." },
    { heading: "Then the other drivers wanted it", text: "Colleagues saw it and asked if they could use it too. That changed everything: accounts, a proper interface and calculations everyone could trust. It turned from a spreadsheet into a real product." },
    { heading: "What it does", text: "Log a ride in seconds and DriverDash works out your pay, with overtime, night bonus and mileage included. Stats per month, per client and per car show where the hours and the money go." },
  ],
};

export const cv = {
  headline: "Entrepreneur · Applied Computer Science student",
  profile: "Driven and curious. Anything tech-related can pull me in, from photography to code. I like diving into new projects, and there's not much that can keep me still.",
  pdf: "/docs/finn-vangronsveld-cv.pdf",
  experience: [
    { period: "2026 – now", role: "Founder", org: "FlipForward", detail: "Web studio for freelancers and SMEs.", todo: "start date (CV says 2026, your first client site was Feb 2023)" },
    { period: "2026 – now", role: "Founder", org: "ATLAZ Records", detail: "DJ bookings, music and content." },
    { period: "2025 – now", role: "Private chauffeur", org: "Get Driven" },
    { period: "2025", role: "Waiter, dishwasher, bartender", org: "Bistro", todo: "full name of the bistro" },
    { period: "2023", role: "Brand redesign", org: "Ground-Field BV" },
    { period: "2023", role: "Website with own photography", org: "Tom van Remortel" },
    { period: "2022", role: "Office maintenance", org: "Claessen-Cleaning" },
  ] as { period: string; role: string; org: string; detail?: string; todo?: string }[],
  skills: [
    { group: "Programming", items: ["Java", "C#", ".NET (WPF, ASP.NET MVC)", "PHP", "Python"] },
    { group: "Front-end", items: ["HTML", "CSS", "JavaScript", "TypeScript", "React", "Next.js"] },
    { group: "Data and analysis", items: ["SQL", "OO analysis", "Requirements models"] },
    { group: "Creative", items: ["Photography", "Photo editing", "Content creation", "Music production"] },
    { group: "Soft skills", items: ["Communication", "Teamwork", "Project-based thinking"] },
  ],
  languages: ["Dutch (native)", "English", "French (basic)"],
};
