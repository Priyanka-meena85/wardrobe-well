/**
 * Stylised fashion illustrations (no external services): garment silhouette, colour, motif and hem trim
 * follow each product's data. Used for the demonstration catalogue and the homepage editorial banners.
 * Real photography replaces these through /admin/products; nothing here claims to be a photograph.
 */
import sharp from "sharp";
import type { CatalogProduct, Motif, Silhouette } from "./catalog-data";

const GOLD = "#C5A46D";
const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
const rgb = (h: string) =>
  [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
const mix = (a: string, b: string, t: number) => {
  const [r, g, bl] = rgb(a),
    [r2, g2, b2] = rgb(b);
  return (
    "#" +
    [r + (r2 - r) * t, g + (g2 - g) * t, bl + (b2 - bl) * t]
      .map((v) => clamp(v).toString(16).padStart(2, "0"))
      .join("")
  );
};
export const light = (h: string, a: number) => mix(h, "#ffffff", a);
export const dark = (h: string, a: number) => mix(h, "#000000", a);
const luminance = (h: string) => {
  const [r, g, b] = rgb(h);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
const hash = (s: string) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};
const SKINS = ["#C99A7A", "#B9856A", "#D6A98A"];

/** Repeating motif drawn on a 40x40 tile. `c` is the fabric colour. */
function motifTile(m: Motif, c: string): string {
  const lightFab = luminance(c) > 0.62;
  const g = lightFab ? dark(GOLD, 0.15) : GOLD;
  const ink = lightFab ? dark(c, 0.35) : light(c, 0.5);
  const M: Record<Motif, string> = {
    zari: `<path d="M20 4 L26 20 L20 36 L14 20Z" fill="none" stroke="${g}" stroke-width="2"/><circle cx="20" cy="20" r="3" fill="${g}"/>`,
    brocade: `<path d="M20 2 C30 12 30 28 20 38 C10 28 10 12 20 2Z" fill="none" stroke="${g}" stroke-width="2.5"/><path d="M2 20 H38" stroke="${g}" stroke-width="1.2"/>`,
    border: `<path d="M0 20 Q10 6 20 20 T40 20" fill="none" stroke="${ink}" stroke-width="2"/>`,
    resham: `<g stroke="${g}" stroke-width="2" fill="none"><circle cx="20" cy="20" r="9"/><circle cx="20" cy="20" r="3" fill="${g}"/><path d="M20 4V11M20 29V36M4 20H11M29 20H36"/></g>`,
    floral: `<g fill="${ink}" opacity=".85"><circle cx="20" cy="11" r="5"/><circle cx="29" cy="20" r="5"/><circle cx="20" cy="29" r="5"/><circle cx="11" cy="20" r="5"/></g><circle cx="20" cy="20" r="3.5" fill="${g}"/>`,
    chikankari: `<g stroke="${lightFab ? dark(c, 0.22) : light(c, 0.7)}" stroke-width="1.6" fill="none"><path d="M20 6 L26 20 L20 34 L14 20Z"/><path d="M6 20 H34"/><circle cx="20" cy="20" r="2.5"/><path d="M4 4 l5 5 M36 4 l-5 5 M4 36 l5 -5 M36 36 l-5 -5"/></g>`,
    print: `<g fill="${ink}" opacity=".8"><circle cx="12" cy="12" r="5"/><circle cx="28" cy="28" r="5"/></g><g fill="${dark(c, 0.3)}"><circle cx="28" cy="10" r="2.5"/><circle cx="10" cy="30" r="2.5"/></g>`,
    plain: `<path d="M0 20 H40" stroke="${light(c, 0.2)}" stroke-width="1" opacity=".5"/>`,
    mirror: `<g><circle cx="20" cy="20" r="6" fill="${light(c, 0.8)}" opacity=".9"/><circle cx="20" cy="20" r="8.5" fill="none" stroke="${g}" stroke-width="1.6"/><path d="M20 6V10M20 30V34M6 20H10M30 20H34" stroke="${g}" stroke-width="1.4"/></g>`,
    phulkari: `<g stroke="${light(c, 0.6)}" stroke-width="2" fill="none"><path d="M20 4 L30 20 L20 36 L10 20Z"/><path d="M20 12 L25 20 L20 28 L15 20Z" fill="${GOLD}" stroke="none"/><path d="M4 4 L10 10 M36 4 L30 10"/></g>`,
    sequin: `<g fill="${g}"><circle cx="8" cy="8" r="2.2"/><circle cx="24" cy="10" r="1.8"/><circle cx="14" cy="22" r="2.2"/><circle cx="32" cy="26" r="2"/><circle cx="6" cy="34" r="1.8"/><circle cx="24" cy="36" r="2.2"/></g>`,
    bandhani: `<g fill="${ink}" opacity=".9"><circle cx="10" cy="10" r="2.4"/><circle cx="20" cy="10" r="2.4"/><circle cx="30" cy="10" r="2.4"/><circle cx="15" cy="20" r="2.4"/><circle cx="25" cy="20" r="2.4"/><circle cx="10" cy="30" r="2.4"/><circle cx="20" cy="30" r="2.4"/><circle cx="30" cy="30" r="2.4"/></g>`,
  };
  return M[m];
}

const defs = (p: string, c: string, m: Motif, scale = 1) => `
<linearGradient id="${p}f" x1="0" x2="1"><stop offset="0" stop-color="${dark(c, 0.2)}"/><stop offset=".45" stop-color="${light(c, 0.08)}"/><stop offset="1" stop-color="${dark(c, 0.25)}"/></linearGradient>
<pattern id="${p}m" width="${40 * scale}" height="${40 * scale}" patternUnits="userSpaceOnUse"><g transform="scale(${scale})">${motifTile(m, c)}</g></pattern>`;

type View = "front" | "back";
export type FigureOpts = {
  type: Silhouette;
  hex: string;
  motif: Motif;
  trim?: string;
  seed?: number;
  view?: View;
};

/** One standing figure drawn in a 1200 x 1600 box (ground at y=1500). Returns defs and body markup. */
export function figure(o: FigureOpts, prefix = "a") {
  const c = o.hex,
    cx = 600,
    h = o.seed ?? 0,
    view = o.view ?? "front";
  const skin = SKINS[h % 3]!,
    hair = "#241618",
    trimC = o.trim ?? GOLD;
  const sleeveless = h % 3 === 0,
    vneck = h % 2 === 0,
    dupatta = h % 4 !== 1;
  const f = `url(#${prefix}f)`,
    m = `url(#${prefix}m)`;
  const wrap = (d: string, extra = "") =>
    `<path d="${d}" fill="${f}"/><path d="${d}" fill="${m}" opacity=".9"/>${extra}`;
  const band = (x: number, y: number, w: number, t = 16) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${t}" fill="${trimC}"/>`;
  const head =
    view === "front"
      ? `<rect x="${cx - 22}" y="396" width="44" height="64" fill="${skin}"/><ellipse cx="${cx}" cy="330" rx="62" ry="78" fill="${skin}"/><path d="M${cx - 66} 322 C${cx - 72} 226 ${cx + 72} 226 ${cx + 66} 322 C${cx + 40} 268 ${cx - 40} 268 ${cx - 66} 322Z" fill="${hair}"/><path d="M${cx - 66} 322 C${cx - 90} 420 ${cx - 70} 520 ${cx - 50} 560 L${cx - 40} 360Z" fill="${hair}"/>`
      : `<rect x="${cx - 22}" y="396" width="44" height="64" fill="${skin}"/><ellipse cx="${cx}" cy="330" rx="64" ry="80" fill="${hair}"/><path d="M${cx - 60} 360 C${cx - 70} 480 ${cx - 40} 600 ${cx} 640 C${cx + 40} 600 ${cx + 70} 480 ${cx + 60} 360Z" fill="${hair}"/>`;
  const sleeve = sleeveless ? 0 : 1;
  const arms = (y: number, len: number) =>
    `<path d="M${cx - 150} ${y} L${cx - 215} ${y + len} L${cx - 185} ${y + len + 10} L${cx - 120} ${y + 40}Z M${cx + 150} ${y} L${cx + 215} ${y + len} L${cx + 185} ${y + len + 10} L${cx + 120} ${y + 40}Z" fill="${skin}"/>` +
    (sleeve
      ? `<path d="M${cx - 150} ${y} L${cx - 182} ${y + 150} L${cx - 124} ${y + 130} L${cx - 118} ${y + 36}Z M${cx + 150} ${y} L${cx + 182} ${y + 150} L${cx + 124} ${y + 130} L${cx + 118} ${y + 36}Z" fill="${f}"/>`
      : "");
  const neck =
    view === "front"
      ? vneck
        ? `<path d="M${cx - 60} 452 L${cx} 540 L${cx + 60} 452Z" fill="${skin}"/>`
        : `<ellipse cx="${cx}" cy="458" rx="56" ry="34" fill="${skin}"/>`
      : `<path d="M${cx - 50} 452 Q${cx} 470 ${cx + 50} 452 L${cx + 40} 520 Q${cx} 540 ${cx - 40} 520Z" fill="${skin}"/><path d="M${cx - 30} 520 V600 M${cx + 30} 520 V600" stroke="${trimC}" stroke-width="5"/>`;
  const dupSwoop = (side: 1 | -1) =>
    `<path d="M${cx + side * 132} 455 C${cx + side * 330} 700 ${cx + side * 300} 1100 ${cx + side * 262} 1400" stroke="${light(c, 0.45)}" stroke-width="24" fill="none" opacity=".75"/>`;
  let body = "";
  switch (o.type) {
    case "anarkali":
      body =
        head +
        arms(470, 300) +
        wrap(
          `M${cx - 130} 450 Q${cx} 420 ${cx + 130} 450 L${cx + 110} 700 L${cx + 340} 1480 Q${cx} 1522 ${cx - 340} 1480 L${cx - 110} 700Z`,
        ) +
        neck +
        band(cx - 356, 1462, 712) +
        band(cx - 112, 690, 224) +
        (dupatta ? dupSwoop(h % 2 ? 1 : -1) : "");
      break;
    case "saree":
      body =
        head +
        arms(470, 280) +
        wrap(
          `M${cx - 120} 450 L${cx + 120} 450 L${cx + 125} 720 L${cx + 190} 1490 L${cx - 190} 1490 L${cx - 125} 720Z`,
        ) +
        neck +
        `<path d="M${cx - 125} 440 L${cx + 235} 700 L${cx + 335} 1500 L${cx + 190} 1500 L${cx + 130} 760 L${cx - 40} 560Z" fill="${dark(c, 0.12)}"/><path d="M${cx - 125} 440 L${cx + 235} 700 L${cx + 335} 1500 L${cx + 190} 1500 L${cx + 130} 760 L${cx - 40} 560Z" fill="${m}"/>` +
        band(cx - 200, 1470, 400) +
        `<path d="M${cx + 180} 1500 L${cx + 335} 1500" stroke="${trimC}" stroke-width="22"/>` +
        `<rect x="${cx - 120}" y="650" width="240" height="14" fill="${trimC}" opacity=".9"/>`;
      break;
    case "lehenga":
      body =
        head +
        arms(470, 260) +
        wrap(
          `M${cx - 125} 450 Q${cx} 425 ${cx + 125} 450 L${cx + 110} 640 L${cx - 110} 640Z`,
        ) +
        neck +
        wrap(
          `M${cx - 115} 640 L${cx + 115} 640 L${cx + 372} 1490 Q${cx} 1532 ${cx - 372} 1490Z`,
        ) +
        band(cx - 115, 626, 230) +
        band(cx - 384, 1470, 768, 20) +
        band(cx - 250, 1090, 500, 12) +
        `<path d="M${cx + 130} 452 C${cx + 290} 700 ${cx + 330} 1100 ${cx + 300} 1400" stroke="${light(c, 0.5)}" stroke-width="26" fill="none" opacity=".5"/>`;
      break;
    case "kurta":
      body =
        head +
        arms(470, 300) +
        wrap(
          `M${cx - 130} 450 Q${cx} 425 ${cx + 130} 450 L${cx + 150} 1050 L${cx - 150} 1050Z`,
        ) +
        neck +
        `<path d="M${cx - 140} 1040 H${cx - 15} L${cx - 40} 1490 H${cx - 150}Z M${cx + 15} 1040 H${cx + 140} L${cx + 150} 1490 H${cx + 40}Z" fill="${dark(c, 0.1)}"/>` +
        band(cx - 150, 1040, 300) +
        (dupatta ? dupSwoop(h % 2 ? -1 : 1) : "");
      break;
    case "salwar":
      body =
        head +
        arms(470, 300) +
        wrap(
          `M${cx - 135} 450 Q${cx} 425 ${cx + 135} 450 L${cx + 160} 1130 L${cx - 160} 1130Z`,
        ) +
        neck +
        `<path d="M${cx - 150} 1120 H${cx + 150} L${cx + 230} 1490 H${cx + 40} L${cx} 1250 L${cx - 40} 1490 H${cx - 230}Z" fill="${dark(c, 0.14)}"/><path d="M${cx - 150} 1120 H${cx + 150} L${cx + 230} 1490 H${cx + 40} L${cx} 1250 L${cx - 40} 1490 H${cx - 230}Z" fill="${m}" opacity=".5"/>` +
        band(cx - 160, 1120, 320) +
        band(cx - 236, 1470, 192, 14) +
        band(cx + 44, 1470, 192, 14) +
        dupSwoop(h % 2 ? 1 : -1);
      break;
    case "coord":
      body =
        head +
        arms(470, 300) +
        wrap(
          `M${cx - 135} 450 Q${cx} 425 ${cx + 135} 450 L${cx + 120} 820 L${cx - 120} 820Z`,
        ) +
        neck +
        `<path d="M${cx - 120} 820 H${cx + 120} L${cx + 300} 1490 H${cx + 20} L${cx} 1000 L${cx - 20} 1490 H${cx - 300}Z" fill="${f}"/><path d="M${cx - 120} 820 H${cx + 120} L${cx + 300} 1490 H${cx + 20} L${cx} 1000 L${cx - 20} 1490 H${cx - 300}Z" fill="${m}" opacity=".6"/>` +
        band(cx - 120, 812, 240);
      break;
    case "dress":
      body =
        head +
        arms(470, 280) +
        wrap(
          `M${cx - 130} 450 Q${cx} 425 ${cx + 130} 450 L${cx + 90} 800 L${cx + 200} 1480 L${cx - 120} 1480 L${cx - 90} 800Z`,
        ) +
        neck +
        band(cx - 128, 790, 256, 12) +
        `<path d="M${cx - 150} 452 L${cx - 250} 1120 L${cx - 130} 1180 L${cx - 90} 560Z M${cx + 150} 452 L${cx + 250} 1120 L${cx + 130} 1180 L${cx + 90} 560Z" fill="${dark(c, 0.28)}"/><path d="M${cx - 150} 452 L${cx - 250} 1120 L${cx - 130} 1180 L${cx - 90} 560Z M${cx + 150} 452 L${cx + 250} 1120 L${cx + 130} 1180 L${cx + 90} 560Z" fill="${m}" opacity=".8"/>`;
      break;
    case "bottom": {
      const topC = light(skin, 0.55);
      body =
        head +
        arms(470, 260) +
        `<path d="M${cx - 110} 452 Q${cx} 430 ${cx + 110} 452 L${cx + 100} 700 L${cx - 100} 700Z" fill="${topC}"/>` +
        neck +
        wrap(
          `M${cx - 100} 700 L${cx + 100} 700 L${cx + 310} 1490 Q${cx} 1522 ${cx - 310} 1490Z`,
        ) +
        band(cx - 100, 690, 200, 10);
      break;
    }
    case "dupatta":
      body =
        `<path d="M${cx - 200} 280 H${cx + 200} L${cx + 230} 1480 H${cx - 230}Z" fill="${f}"/><path d="M${cx - 200} 280 H${cx + 200} L${cx + 230} 1480 H${cx - 230}Z" fill="${m}"/>` +
        `<rect x="${cx - 200}" y="280" width="400" height="26" fill="${trimC}"/><path d="M${cx - 200} 280 L${cx - 230} 1480 M${cx + 200} 280 L${cx + 230} 1480" stroke="${trimC}" stroke-width="22"/><rect x="${cx - 230}" y="1380" width="460" height="100" fill="${dark(c, 0.15)}"/><rect x="${cx - 230}" y="1380" width="460" height="100" fill="${m}"/><rect x="${cx - 230}" y="1372" width="460" height="14" fill="${trimC}"/>` +
        Array.from(
          { length: 12 },
          (_, i) =>
            `<path d="M${cx - 214 + i * 39} 1480 v50" stroke="${trimC}" stroke-width="5"/>`,
        ).join("") +
        `<rect x="${cx - 260}" y="250" width="520" height="30" rx="15" fill="#8a6f3f"/>`;
      break;
  }
  return { defs: defs(prefix, c, o.motif), body };
}

const bgFor = (c: string) => mix("#F4F6F8", c, 0.09);
const SHADOW = `<radialGradient id="sh"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>`;

function studio(
  c: string,
  inner: string,
  innerDefs: string,
  w = 1200,
  h = 1500,
  vb = "0 110 1200 1500",
) {
  const b = bgFor(c);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}"><defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${light(b, 0.55)}"/><stop offset="1" stop-color="${mix(b, c, 0.14)}"/></linearGradient>${SHADOW}${innerDefs}</defs>
<rect x="0" y="0" width="1200" height="1700" fill="url(#bg)"/><rect x="0" y="1490" width="1200" height="220" fill="${mix(b, c, 0.18)}" opacity=".6"/>
<ellipse cx="600" cy="1512" rx="430" ry="34" fill="url(#sh)"/>${inner}</svg>`;
}

/** 4:5 product views: front, back, detail (fabric and work close-up). */
export function productSvgs(p: CatalogProduct): string[] {
  const hex = p.colors[0]![1],
    seed = hash(p.slug);
  const trim = luminance(hex) > 0.7 ? dark(GOLD, 0.1) : GOLD;
  const mk = (view: View) => {
    const f = figure({ type: p.silhouette, hex, motif: p.motif, seed, view, trim }, "a");
    return studio(hex, f.body, f.defs);
  };
  const d = defs("d", hex, p.motif, 3.2);
  const detail = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500" viewBox="0 0 1200 1500"><defs>${d}
<pattern id="weave" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 3H6" stroke="#000" stroke-opacity=".07"/><path d="M3 0V6" stroke="#fff" stroke-opacity=".06"/></pattern></defs>
<rect width="1200" height="1500" fill="url(#df)"/><rect width="1200" height="1500" fill="url(#dm)"/><rect width="1200" height="1500" fill="url(#weave)"/>
<rect y="1090" width="1200" height="44" fill="${GOLD}"/><rect y="1146" width="1200" height="10" fill="${light(GOLD, 0.4)}"/><rect y="1164" width="1200" height="340" fill="${dark(hex, 0.12)}" opacity=".35"/>
<path d="M0 0 H1200 V160 Q600 230 0 160Z" fill="#000" opacity=".12"/></svg>`;
  return [mk("front"), mk("back"), detail];
}

export async function renderProductImages(p: CatalogProduct): Promise<Buffer[]> {
  return Promise.all(
    productSvgs(p).map((svg) =>
      sharp(Buffer.from(svg)).jpeg({ quality: 82, mozjpeg: true }).toBuffer(),
    ),
  );
}

/* ---------------- Editorial scenes for the homepage ---------------- */
type Fig = { o: FigureOpts; x: number; y: number; s: number };

export function sceneSvg(
  w: number,
  h: number,
  bg: { from: string; to: string },
  figs: Fig[],
  opts: { arch?: boolean; frame?: boolean; sun?: string } = {},
) {
  const parts = figs.map((f, i) => {
    const fg = figure(f.o, `s${i}`);
    return {
      defs: fg.defs,
      body: `<g transform="translate(${f.x} ${f.y}) scale(${f.s})">${fg.body}</g>`,
    };
  });
  const archW = Math.min(w * 0.5, 900);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg.from}"/><stop offset="1" stop-color="${bg.to}"/></linearGradient>${SHADOW}${parts.map((p) => p.defs).join("")}</defs>
<rect width="${w}" height="${h}" fill="url(#g)"/>
${opts.sun ? `<circle cx="${w * 0.72}" cy="${h * 0.3}" r="${h * 0.22}" fill="${opts.sun}" opacity=".35"/>` : ""}
${opts.arch ? `<path d="M${w / 2 - archW / 2} ${h} V${h * 0.35} A${archW / 2} ${archW / 2} 0 0 1 ${w / 2 + archW / 2} ${h * 0.35} V${h}Z" fill="#fff" opacity=".18" stroke="${GOLD}" stroke-opacity=".7" stroke-width="3"/>` : ""}
<rect y="${h * 0.93}" width="${w}" height="${h * 0.07}" fill="#000" opacity=".08"/>
${parts.map((p) => p.body).join("")}
${opts.frame ? `<rect x="${w * 0.03}" y="${h * 0.04}" width="${w * 0.94}" height="${h * 0.92}" fill="none" stroke="${GOLD}" stroke-opacity=".8" stroke-width="2"/>` : ""}</svg>`;
}
