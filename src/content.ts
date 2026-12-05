/**
 * Every word on the site lives here. Edit text, links and projects in this
 * file only; components read from it and never hold copy of their own.
 */

export type Project = {
  /** Used for the element id, e.g. #work-argent. Lowercase, no spaces. */
  slug: string;
  title: string;
  year: string;
  /** One line, shown in the index. */
  summary: string;
  /** Shown when the project is opened. One string per paragraph. */
  body: string[];
  /** Short label/value facts shown beside the body. */
  facts?: { label: string; value: string }[];
  /** Optional image: the .webp path from `npm run images` (an .avif beside it is used automatically). */
  image?: { src: string; alt: string; width: number; height: number };
  /** Optional links. External links open in a new tab. */
  links?: { label: string; href: string }[];
};

export const site = {
  name: "darren zhao",
  /** Full origin, no trailing slash. Change this if the domain changes. */
  url: "https://darrenzhao.me",
  title: "Darren Zhao",
  description:
    "a student in northern virginia who swims, runs, and builds things with ai.",
};

export const nav = [
  { label: "work", href: "#work" },
  { label: "currently", href: "#currently" },
  { label: "contact", href: "#contact" },
];

export const opening = {
  line: "a student in northern virginia who swims, runs, and builds things with ai.",
};

export const intro = [
  "Most of my time goes to the pool, the road, and small tools I build with AI to make my own days run better.",
  "I'm drawn to markets, design, and photography, where discipline and taste show up in the result.",
];

export const projects: Project[] = [
  {
    slug: "argent",
    title: "argent",
    year: "2026",
    summary: "a homework system I built with Claude.",
    body: [
      "It captures assignments I email to myself, keeps a homework calendar and a dashboard in sync, and sends a morning brief, a plan for the night, and a nightly check-in, with a weekly review on Sundays.",
    ],
    facts: [
      { label: "built with", value: "Claude" },
      { label: "link", value: "not public yet" },
    ],
  },
];

/** Add rows as { label: "reading", value: "…" }. Order is kept. */
export const currently: { label: string; value: string }[] = [
  { label: "building", value: "argent" },
];

export type Photo = { src: string; alt: string; width: number; height: number; caption?: string };

/**
 * The film strip. Stays hidden until there's at least one photo here.
 * Process images with `npm run images` first (strips location data).
 */
export const photos = {
  title: "photographs",
  items: [] as Photo[],
};

export const contact = {
  line: "say hello.",
  /** Stored in parts so the address never appears whole in the HTML. */
  email: { user: "darren", domain: "darrenzhao.me" },
  links: [
    { label: "instagram", value: "@darrendzhao", href: "https://instagram.com/darrendzhao" },
    { label: "github", value: "zhaoholdings", href: "https://github.com/zhaoholdings" },
  ],
  closing: "that's everything, for now.",
};

export const notFound = {
  title: "Not found — Darren Zhao",
  line: "this one never developed.",
  back: "back to the start",
};
