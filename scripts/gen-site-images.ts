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
  // Hero slides (16:9). The left third stays empty for the headline.
  {
    file: "hero-1",
    w: 1920,
    h: 1080,
    bg: ["#193A56", "#315B82"],
    arch: true,
    frame: true,
    sun: "#C5A46D",
    figs: [
      { o: fig("lehenga", "#8E1B2C", "zari", 4), x: 760, y: -40, s: 0.74 },
      { o: fig("saree", "#1F6B4A", "brocade", 6), x: 1080, y: 10, s: 0.7 },
      { o: fig("anarkali", "#C5A46D", "resham", 3), x: 1360, y: -10, s: 0.72 },
    ],
  },
  {
    file: "hero-2",
    w: 1920,
    h: 1080,
    bg: ["#DCEAF5", "#F6F1E6"],
    arch: true,
    figs: [
      { o: fig("kurta", "#F3EBDD", "chikankari", 5), x: 820, y: -20, s: 0.74 },
      { o: fig("coord", "#9FBCD6", "border", 2), x: 1180, y: -20, s: 0.74 },
      { o: fig("salwar", "#E8B4B8", "floral", 7), x: 1480, y: 20, s: 0.68 },
    ],
  },
  {
    file: "hero-3",
    w: 1920,
    h: 1080,
    bg: ["#2a1f33", "#315B82"],
    frame: true,
    sun: "#C5A46D",
    figs: [
      { o: fig("lehenga", "#B8336A", "resham", 8), x: 840, y: -40, s: 0.76 },
      { o: fig("dress", "#1B2A44", "zari", 9), x: 1260, y: -10, s: 0.74 },
    ],
  },
  // Category tiles (4:5)
  ...[
    ["sarees", fig("saree", "#1F6B4A", "brocade", 6), ["#DCEAF5", "#B9D0E4"]],
    ["kurta-sets", fig("kurta", "#F3EBDD", "chikankari", 5), ["#F1ECE2", "#DCEAF5"]],
    ["lehengas", fig("lehenga", "#8E1B2C", "zari", 4), ["#E9D9C2", "#C9A98F"]],
    ["anarkalis", fig("anarkali", "#762F3A", "zari", 3), ["#DCEAF5", "#9FBCD6"]],
    ["co-ord-sets", fig("coord", "#CDB78F", "border", 2), ["#F1ECE2", "#D6E3EE"]],
    ["festive-wear", fig("salwar", "#B8336A", "sequin", 7), ["#2a3f57", "#193A56"]],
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
    ["wedding", fig("lehenga", "#8E1B2C", "zari", 4), ["#F0E2CA", "#D8B98F"]],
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
      { o: fig("saree", "#C5A46D", "brocade", 6), x: 150, y: -60, s: 0.78 },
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
    figs: single(fig("saree", "#315B82", "border", 6), 1000, 1250),
  },
  // Social gallery (square)
  ...[
    ["a", fig("saree", "#8E1B2C", "zari", 6), ["#DCEAF5", "#B9D0E4"]],
    ["b", fig("coord", "#9FBCD6", "plain", 2), ["#F6F1E6", "#E9DFC9"]],
    ["c", fig("lehenga", "#1F6B4A", "resham", 4), ["#F0E2CA", "#D8B98F"]],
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
