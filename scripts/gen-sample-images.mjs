// Renders stylised product illustrations for the sample catalogue (no external services).
// Each image matches its product's garment type, colour and work. Output: scripts/sample-images/<slug>-{1,2}.jpg
// Usage: node scripts/gen-sample-images.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const OUT = new URL("./sample-images/", import.meta.url);
mkdirSync(OUT, { recursive: true });

export const PRODUCTS = {
  "sample-royal-zari-anarkali": {
    type: "anarkali",
    hex: "#762F3A",
    work: "zari",
    name: "Royal Zari Anarkali",
  },
  "sample-banarasi-silk-saree": {
    type: "saree",
    hex: "#1F6B4A",
    work: "brocade",
    name: "Banarasi Silk Saree",
  },
  "sample-georgette-saree": {
    type: "saree",
    hex: "#D9A21B",
    work: "border",
    name: "Georgette Drape Saree",
  },
  "sample-bridal-lehenga": {
    type: "lehenga",
    hex: "#762F3A",
    work: "resham",
    name: "Embroidered Bridal Lehenga",
  },
  "sample-mehendi-lehenga": {
    type: "lehenga",
    hex: "#8A9A5B",
    work: "floral",
    name: "Mehendi Green Lehenga",
  },
  "sample-chikankari-kurta-set": {
    type: "kurta",
    hex: "#F3EBDD",
    work: "chikankari",
    name: "Chikankari Kurta Set",
  },
  "sample-silk-blend-coord": {
    type: "coord",
    hex: "#B3935A",
    work: "plain",
    name: "Silk-blend Co-ord Set",
  },
  "sample-printed-anarkali": {
    type: "anarkali",
    hex: "#E8871E",
    work: "print",
    name: "Printed Day Anarkali",
  },
};

const W = 1200,
  H = 1600,
  GOLD = "#B3935A",
  SKIN = "#C99A7A",
  HAIR = "#2a1a1d";
const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (h, t, amt) => {
  const [r, g, b] = rgb(h),
    [r2, g2, b2] = rgb(t);
  return (
    "#" +
    [r + (r2 - r) * amt, g + (g2 - g) * amt, b + (b2 - b) * amt]
      .map((v) => clamp(v).toString(16).padStart(2, "0"))
      .join("")
  );
};
const light = (h, a) => mix(h, "#ffffff", a);
const dark = (h, a) => mix(h, "#000000", a);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

/** Repeating motif for the "work": returns an SVG <pattern> id and def. */
function pattern(work, c) {
  const trim = light(c, 0.55),
    g = GOLD;
  const motifs = {
    zari: `<path d="M20 4 L26 20 L20 36 L14 20Z" fill="none" stroke="${g}" stroke-width="2"/><circle cx="20" cy="20" r="3" fill="${g}"/>`,
    brocade: `<path d="M20 2 C30 12 30 28 20 38 C10 28 10 12 20 2Z" fill="none" stroke="${g}" stroke-width="2.5"/><path d="M2 20 H38" stroke="${g}" stroke-width="1.2"/>`,
    border: `<path d="M0 20 Q10 6 20 20 T40 20" fill="none" stroke="${light(c, 0.6)}" stroke-width="2.5"/>`,
    resham: `<g stroke="${g}" stroke-width="2" fill="none"><circle cx="20" cy="20" r="9"/><circle cx="20" cy="20" r="3" fill="${g}"/><path d="M20 4V11M20 29V36M4 20H11M29 20H36"/></g>`,
    floral: `<g fill="${light(c, 0.65)}"><circle cx="20" cy="11" r="5"/><circle cx="29" cy="20" r="5"/><circle cx="20" cy="29" r="5"/><circle cx="11" cy="20" r="5"/></g><circle cx="20" cy="20" r="3.5" fill="${g}"/>`,
    chikankari: `<g stroke="${dark(c, 0.25)}" stroke-width="1.6" fill="none"><path d="M20 6 L26 20 L20 34 L14 20Z"/><path d="M6 20 H34"/><circle cx="20" cy="20" r="2.5"/></g>`,
    print: `<g fill="${light(c, 0.5)}"><circle cx="12" cy="12" r="5"/><circle cx="28" cy="28" r="5"/></g><g fill="${dark(c, 0.3)}"><circle cx="28" cy="10" r="2.5"/><circle cx="10" cy="30" r="2.5"/></g>`,
    plain: `<path d="M0 20 H40" stroke="${light(c, 0.25)}" stroke-width="1"/>`,
  };
  return `<pattern id="m" width="40" height="40" patternUnits="userSpaceOnUse">${motifs[work]}</pattern>`;
}

/** Fabric fill: base colour + the motif at partial strength, with a soft vertical sheen. */
const fabric = (id, c) =>
  `<linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="${dark(c, 0.18)}"/><stop offset=".45" stop-color="${light(c, 0.1)}"/><stop offset="1" stop-color="${dark(c, 0.22)}"/></linearGradient>`;

function figure(type, c, work) {
  const cx = 600;
  const head = `<ellipse cx="${cx}" cy="330" rx="62" ry="78" fill="${SKIN}"/><path d="M${cx - 66} 320 C${cx - 70} 230 ${cx + 70} 230 ${cx + 66} 320 C${cx + 40} 270 ${cx - 40} 270 ${cx - 66} 320Z" fill="${HAIR}"/><rect x="${cx - 22}" y="396" width="44" height="60" fill="${SKIN}"/>`;
  const arms = (y, len) =>
    `<path d="M${cx - 150} ${y} L${cx - 215} ${y + len} L${cx - 185} ${y + len + 10} L${cx - 120} ${y + 40}Z M${cx + 150} ${y} L${cx + 215} ${y + len} L${cx + 185} ${y + len + 10} L${cx + 120} ${y + 40}Z" fill="${SKIN}"/>`;
  const wrap = (d) =>
    `<path d="${d}" fill="url(#f)"/><path d="${d}" fill="url(#m)" opacity=".85"/>`;
  const trimBand = (x, y, w) =>
    `<rect x="${x}" y="${y}" width="${w}" height="16" fill="${GOLD}"/>`;
  switch (type) {
    case "anarkali":
      return (
        head +
        arms(470, 300) +
        wrap(
          `M${cx - 130} 450 Q${cx} 420 ${cx + 130} 450 L${cx + 110} 700 L${cx + 330} 1480 Q${cx} 1520 ${cx - 330} 1480 L${cx - 110} 700Z`,
        ) +
        trimBand(cx - 345, 1462, 690) +
        trimBand(cx - 112, 690, 224) +
        `<path d="M${cx - 135} 455 C${cx - 330} 700 ${cx - 300} 1100 ${cx - 260} 1400" stroke="${light(c, 0.4)}" stroke-width="22" fill="none" opacity=".8"/>`
      );
    case "saree":
      return (
        head +
        arms(470, 280) +
        wrap(
          `M${cx - 120} 450 L${cx + 120} 450 L${cx + 125} 720 L${cx + 190} 1490 L${cx - 190} 1490 L${cx - 125} 720Z`,
        ) +
        `<path d="M${cx - 125} 440 L${cx + 230} 700 L${cx + 330} 1500 L${cx + 190} 1500 L${cx + 130} 760 L${cx - 40} 560Z" fill="${dark(c, 0.15)}"/><path d="M${cx - 125} 440 L${cx + 230} 700 L${cx + 330} 1500 L${cx + 190} 1500 L${cx + 130} 760 L${cx - 40} 560Z" fill="url(#m)" opacity="1"/>` +
        trimBand(cx - 200, 1470, 400) +
        `<rect x="${cx - 120}" y="640" width="240" height="14" fill="${GOLD}" opacity=".9"/>`
      );
    case "lehenga":
      return (
        head +
        arms(470, 260) +
        wrap(
          `M${cx - 125} 450 Q${cx} 425 ${cx + 125} 450 L${cx + 110} 640 L${cx - 110} 640Z`,
        ) +
        wrap(
          `M${cx - 115} 640 L${cx + 115} 640 L${cx + 360} 1490 Q${cx} 1530 ${cx - 360} 1490Z`,
        ) +
        trimBand(cx - 115, 626, 230) +
        trimBand(cx - 372, 1470, 744) +
        trimBand(cx - 240, 1090, 480) +
        `<path d="M${cx - 130} 450 C${cx - 280} 700 ${cx - 320} 1100 ${cx - 300} 1400" stroke="${light(c, 0.5)}" stroke-width="26" fill="none" opacity=".55"/>`
      );
    case "kurta":
      return (
        head +
        arms(470, 300) +
        wrap(
          `M${cx - 130} 450 Q${cx} 425 ${cx + 130} 450 L${cx + 150} 1050 L${cx - 150} 1050Z`,
        ) +
        `<path d="M${cx - 140} 1040 H${cx - 15} L${cx - 40} 1490 H${cx - 150}Z M${cx + 15} 1040 H${cx + 140} L${cx + 150} 1490 H${cx + 40}Z" fill="${dark(c, 0.12)}"/>` +
        trimBand(cx - 150, 1040, 300) +
        `<path d="M${cx} 450 V560" stroke="${GOLD}" stroke-width="4"/>` +
        `<path d="M${cx - 130} 455 C${cx - 220} 800 ${cx - 200} 1100 ${cx - 180} 1300" stroke="${light(c, 0.3)}" stroke-width="18" fill="none" opacity=".6"/>`
      );
    case "coord":
      return (
        head +
        arms(470, 300) +
        wrap(
          `M${cx - 135} 450 Q${cx} 425 ${cx + 135} 450 L${cx + 120} 820 L${cx - 120} 820Z`,
        ) +
        `<path d="M${cx - 120} 820 H${cx + 120} L${cx + 300} 1490 H${cx + 20} L${cx} 1000 L${cx - 20} 1490 H${cx - 300}Z" fill="url(#f)"/>` +
        trimBand(cx - 120, 812, 240) +
        `<path d="M${cx - 80} 450 L${cx} 520 L${cx + 80} 450" stroke="${dark(c, 0.3)}" stroke-width="6" fill="none"/>`
      );
  }
}

function hero(p) {
  const c = p.hex;
  const bg = mix("#F4F8FC", c, 0.1);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${light(bg, 0.5)}"/><stop offset="1" stop-color="${mix(bg, c, 0.12)}"/></linearGradient>
${fabric("f", c)}${pattern(p.work, c)}<radialGradient id="sh"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<ellipse cx="600" cy="1510" rx="420" ry="36" fill="url(#sh)"/>
${figure(p.type, c, p.work)}
<text x="600" y="1570" text-anchor="middle" font-family="Georgia, serif" font-size="40" fill="${dark(c, 0.45)}">${esc(p.name)}</text>
</svg>`;
}

function detail(p) {
  const c = p.hex;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>${fabric("f", c)}${pattern(p.work, c)
    .replace('width="40" height="40"', 'width="120" height="120"')
    .replace("<pattern", "<pattern")
    .replace(/(<pattern[^>]*>)/, '$1<g transform="scale(3)">')
    .replace("</pattern>", "</g></pattern>")}</defs>
<rect width="${W}" height="${H}" fill="url(#f)"/><rect width="${W}" height="${H}" fill="url(#m)"/>
<rect y="1300" width="${W}" height="30" fill="${GOLD}"/><rect y="1340" width="${W}" height="8" fill="${light(GOLD, 0.4)}"/>
<text x="600" y="1480" text-anchor="middle" font-family="Georgia, serif" font-size="44" fill="${light(c, 0.85)}">${esc(p.work === "plain" ? "Silk-blend weave" : p.work + " detail")}</text>
</svg>`;
}

for (const [slug, p] of Object.entries(PRODUCTS)) {
  for (const [n, svg] of [
    [1, hero(p)],
    [2, detail(p)],
  ]) {
    const buf = await sharp(Buffer.from(svg))
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
    writeFileSync(new URL(`${slug}-${n}.jpg`, OUT), buf);
  }
  console.log("rendered", slug);
}
