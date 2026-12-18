/** Writes a contact sheet of every catalogue product (front/back/detail) for a visual check. */
import sharp, { type OverlayOptions } from "sharp";
import { CATALOG } from "./catalog-data";
import { renderProductImages } from "./illustrate";
async function main() {
  const only = process.argv.slice(2);
  const items = CATALOG.filter((p) => !only.length || only.includes(p.slug));
  const cell = 200,
    rowH = 250;
  const tiles: OverlayOptions[] = [];
  let r = 0;
  for (const p of items) {
    const imgs = await renderProductImages(p);
    for (let i = 0; i < 3; i++)
      tiles.push({
        input: await sharp(imgs[i]).resize(cell, rowH).toBuffer(),
        left: (i % 3) * cell + (r % 2) * 3 * cell,
        top: Math.floor(r / 2) * rowH,
      });
    r++;
  }
  await sharp({
    create: {
      width: 6 * cell,
      height: Math.ceil(items.length / 2) * rowH,
      channels: 3,
      background: "#fff",
    },
  })
    .composite(tiles)
    .jpeg({ quality: 70 })
    .toFile(process.argv[1] && only.length ? "preview-some.jpg" : "preview-all.jpg");
  console.log("ok", items.length);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
