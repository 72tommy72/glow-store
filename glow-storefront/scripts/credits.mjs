/**
 * Writes CREDITS.md from the image manifest, so the credits cannot drift from
 * what the storefront actually shows: if a photograph is in the manifest, it is
 * credited here, and if it leaves the manifest it leaves this file.
 */
import { readFileSync, writeFileSync } from "node:fs";

const M = JSON.parse(readFileSync("src/design/image-manifest.json", "utf8"));

const usage = new Map();
const add = (file, where) => {
    if (!usage.has(file)) usage.set(file, []);
    usage.get(file).push(where);
};

Object.entries(M.pages).forEach(([page, slots]) => slots.forEach((slot) => add(slot.file, `${page} · ${slot.slot}`)));
Object.entries(M.categories).forEach(([slug, file]) => add(file, `category tile · ${slug}`));
Object.entries(M.products).forEach(([id, entry]) =>
    entry.gallery.forEach((file, index) => add(file, `product ${id}${index === 0 ? " (main)" : ""}`))
);

const byPhotographer = new Map();
M.assets.forEach((asset) => {
    if (!byPhotographer.has(asset.photographer)) byPhotographer.set(asset.photographer, []);
    byPhotographer.get(asset.photographer).push(asset);
});

const rows = M.assets
    .slice()
    .sort((a, b) => a.file.localeCompare(b.file))
    .map((asset) => {
        const used = usage.get(asset.file) ?? [];
        const where = used.length > 3 ? `${used.slice(0, 3).join(", ")} +${used.length - 3}` : used.join(", ");
        const credit = asset.pexels
            ? `[${asset.pexels}](https://www.pexels.com/photo/${asset.pexels}/)`
            : "built in-house";
        return `| \`${asset.file}\` | ${asset.kind} | ${credit} | ${asset.photographer} | ${asset.subject} | ${where || "—"} |`;
    });

const kinds = M.assets.reduce((counts, asset) => {
    counts[asset.kind] = (counts[asset.kind] ?? 0) + 1;
    return counts;
}, {});

const out = `# Image credits

Every photograph in \`public/images/\` is declared once in
\`src/design/image-manifest.json\` and used under the
[Pexels License](https://www.pexels.com/license/): free for commercial use, no
attribution required, modification permitted. Attribution is given anyway,
because a credits file is only worth having if it names the people who made the
work.

This file is generated from that manifest (\`npm run credits\`), so it lists
exactly what the storefront shows and nothing it does not.

${M.assets.length} assets: ${Object.entries(kinds).map(([kind, count]) => `${count} ${kind}`).join(", ")}.
All stored locally; nothing is hotlinked and no request leaves the page for an
image. Each file was cropped to the aspect ratio its slot needs and resized
locally, which the licence allows.

Source URL for each id follows the pattern
\`https://images.pexels.com/photos/<id>/pexels-photo-<id>.jpeg\`; the page is
\`https://www.pexels.com/photo/<id>/\`. Downloaded 17 December 2026.

## Files

| Local file | Kind | Pexels id | Photographer | Subject | Used in |
| --- | --- | --- | --- | --- | --- |
${rows.join("\n")}

## These are placeholders, and they should not ship

Stock photography was the right call for a prototype: it let the layout, the
tokens and the RTL behaviour be judged on real photographic weight instead of
grey boxes. It is not a catalogue. The people, products and colours in these
files have nothing to do with what Glow actually sells, so a launch on these
images would misrepresent inventory.

A real product shoot needs to replace all ${M.assets.length} files, and specifically:

- **One shot per SKU per colourway**, at 4:5, on the same seamless backdrop and
  the same lighting setup, so the listing grid reads as one catalogue.
- **On-model shots for apparel and bags**, front and back, in the sizes sold.
  Customers size from how a garment sits on a body.
- **Size-reference shots**: the product held, worn, or laid next to a known
  object, especially for sandals and bags where scale is the whole question.
- **Texture close-ups**: stitching, weave, hardware, the actual leather grain.
- **Editorial category photography** with people in frame, one per category,
  shot as a set with the product photography rather than borrowed from it. That
  is what the four \`category-*.jpg\` files are standing in for.
- **Packaging and label shots with the real Arabic copy**, because the label is
  part of what the customer receives.
- **Swatch-accurate colour**: the coral and sand in these files were not matched
  to the brand palette, and the teal accent appears in none of them.
- **A model release on file** for every person in every frame, which the Pexels
  licence does not give you.

## Photographers

${[...byPhotographer.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([name, list]) => `- **${name}** — ${list.map((asset) => asset.pexels || "built in-house").join(", ")}`)
    .join("\n")}
`;

writeFileSync("CREDITS.md", out);
console.log(`✓ CREDITS.md: ${M.assets.length} assets, ${byPhotographer.size} photographers`);
