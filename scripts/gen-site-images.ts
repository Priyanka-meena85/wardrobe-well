/** Renders the homepage editorial and tile illustrations into public/images/site. Run: npm run gen:site-images */
import { mkdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { sceneSvg, type FigureOpts } from "./illustrate";

const OUT = path.join(process.cwd(), "public", "images", "site");
mkdirSync(OUT, { recursive: true });
const fig = (
  type: FigureOpts["type"],
  hex: string,
  motif: FigureOpts["motif"],
  seed: number,
  view: "front" | "back" = "front",
): FigureOpts => ({ type, hex, motif, seed, view });

type Job = {
  file: string;
  w: number;
  h: number;
  bg: [string, string];
  figs: { o: FigureOpts; x: number; y: number; s: number }[];
  arch?: boolean;
  frame?: boolean;
  sun?: string;
};
const single = (o: FigureOpts, w: number, h: number) => {
  const s = (h * 0.88) / 1500;
  return [{ o, x: (w - 1200 * s) / 2, y: h * 0.05 - 150 * s * 0.4, s }];
};

const jobs: Job[] = [
  // Hero slides (16:9), one per shop category. The left third stays empty for the headline.
  {
    file: "hero-1",
    w: 1920,
    h: 1080,
    bg: ["#DCEAF5", "#F1ECE2"],
    arch: true,
    figs: [
      { o: fig("kurta", "#B5CFE4", "floral", 1), x: 800, y: -20, s: 0.76 },
      { o: fig("kurta", "#E8B4B8", "floral", 5), x: 1180, y: 10, s: 0.72 },
      { o: fig("kurta", "#F3EBDD", "chikankari", 7), x: 1480, y: -10, s: 0.7 },
    ],
  },
  {
    file: "hero-2",
    w: 1920,
    h: 1080,
    bg: ["#F1ECE2", "#D6E3EE"],
    arch: true,
    figs: [
      { o: fig("coord", "#CDB78F", "border", 2), x: 860, y: -20, s: 0.76 },
      { o: fig("coord", "#9FBCD6", "plain", 6), x: 1300, y: 10, s: 0.72 },
    ],
  },
  {
    file: "hero-3",
    w: 1920,
    h: 1080,
    bg: ["#E9D9C2", "#DCEAF5"],
    arch: true,
    figs: [
      { o: fig("kurta", "#2F4E7A", "print", 0), x: 800, y: -20, s: 0.76 },
      { o: fig("kurta", "#D4A62A", "chikankari", 4), x: 1200, y: 10, s: 0.72 },
      { o: fig("bottom", "#D8C7A8", "plain", 8), x: 1480, y: 10, s: 0.7 },
    ],
  },
  {
    file: "hero-4",
    w: 1920,
    h: 1080,
    bg: ["#F1ECE2", "#E5ECF2"],
    arch: true,
    figs: [
      { o: fig("kurta", "#F1E7D3", "plain", 5), x: 840, y: -20, s: 0.76 },
      { o: fig("kurta", "#E8B4B8", "mirror", 9), x: 1260, y: 10, s: 0.72 },
    ],
  },
  {
    file: "hero-5",
    w: 1920,
    h: 1080,
    bg: ["#F1ECE2", "#DCEAF5"],
    arch: true,
    figs: [
      { o: fig("bottom", "#D8C7A8", "plain", 2), x: 820, y: -10, s: 0.74 },
      { o: fig("bottom", "#1F6B4A", "plain", 7), x: 1240, y: -10, s: 0.74 },
    ],
  },
  {
    file: "hero-6",
    w: 1920,
    h: 1080,
    bg: ["#2a3f57", "#193A56"],
    frame: true,
    sun: "#C5A46D",
    figs: [
      { o: fig("salwar", "#762F3A", "sequin", 7), x: 800, y: -40, s: 0.76 },
      { o: fig("anarkali", "#D4A62A", "zari", 4), x: 1240, y: -10, s: 0.74 },
    ],
  },
  // Category tiles (4:5)
  ...[
    ["3-piece-suit-sets", fig("kurta", "#B5CFE4", "floral", 1), ["#F1ECE2", "#DCEAF5"]],
    ["2-piece-suit-sets", fig("kurta", "#2F4E7A", "print", 0), ["#E9D9C2", "#DCEAF5"]],
    ["ethnic-coord-sets", fig("coord", "#CDB78F", "border", 2), ["#F1ECE2", "#D6E3EE"]],
    ["kurtis-tunics", fig("kurta", "#F1E7D3", "plain", 5), ["#F1ECE2", "#E5ECF2"]],
    ["bottom-wear", fig("bottom", "#D8C7A8", "plain", 2), ["#F1ECE2", "#DCEAF5"]],
    ["festive-occasion-wear", fig("salwar", "#762F3A", "sequin", 7), ["#2a3f57", "#193A56"]],
  ].map(([n, o, bg]) => ({
    file: `cat-${n}`,
    w: 800,
    h: 1000,
    bg: bg as [string, string],
    arch: true,
    figs: single(o as FigureOpts, 800, 1000),
  })),
  // Occasion tiles (4:5)
  ...[
    ["wedding-guest", fig("anarkali", "#1F3A5C", "zari", 3), ["#DCEAF5", "#B9D0E4"]],
    ["festive", fig("salwar", "#D4A62A", "mirror", 7), ["#2a3f57", "#193A56"]],
    ["everyday", fig("kurta", "#B5CFE4", "floral", 5), ["#F6F1E6", "#E5ECF2"]],
    ["party", fig("dress", "#762F3A", "resham", 9), ["#1c2b40", "#315B82"]],
    ["wedding", fig("anarkali", "#8E1B2C", "zari", 4), ["#F0E2CA", "#D8B98F"]],
  ].map(([n, o, bg]) => ({
    file: `occasion-${n}`,
    w: 800,
    h: 1000,
    bg: bg as [string, string],
    frame: true,
    figs: single(o as FigureOpts, 800, 1000),
  })),
  // Editorial campaign and brand story
  {
    file: "campaign",
    w: 1800,
    h: 1100,
    bg: ["#315B82", "#193A56"],
    frame: true,
    sun: "#C5A46D",
    figs: [
      { o: fig("dress", "#C5A46D", "brocade", 6), x: 150, y: -60, s: 0.78 },
      { o: fig("anarkali", "#DCEAF5", "zari", 3, "back"), x: 560, y: -10, s: 0.74 },
    ],
  },
  {
    file: "story",
    w: 1000,
    h: 1250,
    bg: ["#F6F1E6", "#DCEAF5"],
    arch: true,
    frame: true,
    figs: single(fig("dress", "#315B82", "border", 6), 1000, 1250),
  },
  // Social gallery (square)
  ...[
    ["a", fig("bottom", "#8E1B2C", "border", 6), ["#DCEAF5", "#B9D0E4"]],
    ["b", fig("coord", "#9FBCD6", "plain", 2), ["#F6F1E6", "#E9DFC9"]],
    ["c", fig("salwar", "#1F6B4A", "resham", 4), ["#F0E2CA", "#D8B98F"]],
    ["d", fig("kurta", "#E8B4B8", "floral", 5), ["#DCEAF5", "#F6F1E6"]],
    ["e", fig("dress", "#315B82", "zari", 9), ["#2a3f57", "#193A56"]],
    ["f", fig("anarkali", "#C5A46D", "sequin", 3, "back"), ["#F6F1E6", "#DCEAF5"]],
  ].map(([n, o, bg]) => ({
    file: `social-${n}`,
    w: 1000,
    h: 1000,
    bg: bg as [string, string],
    figs: [{ o: o as FigureOpts, x: 130, y: -40, s: 0.72 }],
  })),
];

async function main() {
  for (const j of jobs) {
    const svg = sceneSvg(j.w, j.h, { from: j.bg[0], to: j.bg[1] }, j.figs, {
      arch: j.arch,
      frame: j.frame,
      sun: j.sun,
    });
    await sharp(Buffer.from(svg))
      .jpeg({ quality: 80, mozjpeg: true })
      .toFile(path.join(OUT, `${j.file}.jpg`));
    console.log("wrote", j.file);
  }
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
