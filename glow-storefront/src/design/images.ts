/**
 * The image manifest, and the rules that keep it honest.
 *
 * Every photograph the storefront renders is declared once in
 * `image-manifest.json`. This module reads it, exposes the slots the pages use,
 * and runs a check on load. The check throws rather than warns, because a
 * repeated photograph is not a cosmetic bug: it makes a category tile look like
 * a product, and the page reads as assembled from whatever was at hand.
 *
 * The rules, in the order the check applies them:
 *
 *   0. No asset may carry a legible third-party mark. Every asset states
 *      `brandMark`, and the check refuses to run when any of them is true. A
 *      woven label, an engraved cap or a printed bottle shoulder is a
 *      trademark problem, not a styling choice.
 *   1. No two assets point at the same file.
 *   2. No page uses the same file twice.
 *   3. A category slot must resolve to a category asset, which is editorial
 *      photography with a person in frame, never a crop of a product shot. A
 *      banner or editorial slot must not be a product photograph.
 *   4. Two products never share a main image, a gallery never contains another
 *      product's main image, and a gallery never repeats a file. A product's
 *      main image must be product photography.
 *   5. Every declared asset is used somewhere.
 *
 * A product that appears in both "new in" and "best sellers" is the one
 * legitimate repeat, and it is legitimate because the image follows the product
 * rather than the slot: the same product id renders the same photograph, and
 * the manifest allows that by binding images to products.
 *
 * `scripts/check-images.mjs` enforces the same rules at build time, plus one
 * this module cannot do in a browser: that the files exist on disk and that no
 * file on disk is undeclared.
 */
import manifest from "./image-manifest.json";

export type AssetKind = "editorial" | "category" | "product" | "detail";

export interface Asset {
    file: string;
    kind: AssetKind;
    pexels: number;
    photographer: string;
    subject: string;
    /** True when a legible third-party mark is visible at full resolution. */
    brandMark: boolean;
    note?: string;
}

export interface Slot {
    slot: string;
    file: string;
}

export interface ProductImages {
    image: string;
    gallery: string[];
}

const M = manifest as unknown as {
    assets: Asset[];
    categories: Record<string, string>;
    pages: Record<string, Slot[]>;
    products: Record<string, ProductImages>;
};

export const assets: Asset[] = M.assets;
export const categories = M.categories;
export const pages = M.pages;
export const products = M.products;

const byFile = new Map(assets.map((asset) => [asset.file, asset]));

export const assetOf = (file: string): Asset | undefined => byFile.get(file);

/** Files are stored bare in the manifest; the app needs a served URL. */
export const imageSrc = (file: string | undefined): string | undefined =>
    file ? `/images/${file}` : undefined;

/** Category tiles read from here, never from a product photograph. */
export const categoryImage = (slug: string | undefined): string | undefined =>
    imageSrc(slug ? categories[slug] : undefined);

/** A named slot on a page, e.g. pageImage("home", "hero"). */
export const pageImage = (page: string, slot: string): string | undefined =>
    imageSrc(pages[page]?.find((entry) => entry.slot === slot)?.file);

export const pageSlots = (page: string): Slot[] => pages[page] ?? [];

export const productImages = (index: number | string): ProductImages | undefined =>
    products[String(index)];

export class ManifestError extends Error {
    constructor(problems: string[]) {
        super(`image manifest: ${problems.length} problem(s)\n- ${problems.join("\n- ")}`);
        this.name = "ManifestError";
    }
}

/** Pure data check, safe in a browser. Returns the problems it finds. */
export function findManifestProblems(): string[] {
    const problems: string[] = [];
    const seen = new Set<string>();

    assets.forEach((asset) => {
        if (seen.has(asset.file)) problems.push(`asset declared twice: ${asset.file}`);
        seen.add(asset.file);
        if (asset.brandMark !== false) {
            problems.push(
                `${asset.file}: brandMark is ${String(asset.brandMark)}; a legible third-party mark cannot ship`
            );
        }
    });

    // 2 + 3: per page, one file per slot, and categories stay editorial.
    Object.entries(pages).forEach(([page, slots]) => {
        const used = new Map<string, string>();
        slots.forEach((slot) => {
            const asset = byFile.get(slot.file);
            if (!asset) {
                problems.push(`${page}: slot "${slot.slot}" points at an undeclared file ${slot.file}`);
                return;
            }
            const previous = used.get(slot.file);
            if (previous) {
                problems.push(`${page}: "${slot.slot}" and "${previous}" both use ${slot.file}`);
            }
            used.set(slot.file, slot.slot);

            if (slot.slot.startsWith("category:") && asset.kind !== "category") {
                problems.push(
                    `${page}: category slot "${slot.slot}" uses ${slot.file}, which is a ${asset.kind} asset, not category photography`
                );
            }
            if ((slot.slot === "hero" || slot.slot.startsWith("editorial")) && asset.kind === "product") {
                problems.push(
                    `${page}: editorial slot "${slot.slot}" uses ${slot.file}, which is a product photograph; banners and editorial blocks are editorial photography with no product in frame`
                );
            }
        });
    });

    // 3b: the category map itself, and its agreement with the home slots.
    Object.entries(categories).forEach(([slug, file]) => {
        const asset = byFile.get(file);
        if (!asset) {
            problems.push(`category "${slug}" points at an undeclared file ${file}`);
            return;
        }
        if (asset.kind !== "category") {
            problems.push(`category "${slug}" uses ${file}, which is a ${asset.kind} asset`);
        }
        const slot = pages.home?.find((entry) => entry.slot === `category:${slug}`);
        if (slot && slot.file !== file) {
            problems.push(`category "${slug}" is ${file} but the home slot renders ${slot.file}`);
        }
    });

    // 4: products own their images.
    const mainImages = new Map<string, string>();
    Object.entries(products).forEach(([id, entry]) => {
        const owner = mainImages.get(entry.image);
        if (owner) problems.push(`products ${owner} and ${id} share the main image ${entry.image}`);
        mainImages.set(entry.image, id);

        if (entry.gallery[0] !== entry.image) {
            problems.push(`product ${id}: gallery does not open with its own main image`);
        }
        const mainAsset = byFile.get(entry.image);
        if (mainAsset && mainAsset.kind !== "product") {
            problems.push(`product ${id}: main image ${entry.image} is a ${mainAsset.kind} asset, not product photography`);
        }
        const inGallery = new Set<string>();
        entry.gallery.forEach((file) => {
            if (inGallery.has(file)) problems.push(`product ${id}: gallery repeats ${file}`);
            inGallery.add(file);
            if (!byFile.has(file)) problems.push(`product ${id}: gallery uses undeclared file ${file}`);
        });
    });

    // A gallery may not borrow another product's main photograph.
    Object.entries(products).forEach(([id, entry]) => {
        entry.gallery.forEach((file) => {
            const owner = mainImages.get(file);
            if (owner && owner !== id) {
                problems.push(`product ${id}: gallery uses ${file}, the main image of product ${owner}`);
            }
        });
    });

    // 5: nothing sits unused.
    const referenced = new Set<string>([
        ...Object.values(pages).flatMap((slots) => slots.map((slot) => slot.file)),
        ...Object.values(categories),
        ...Object.values(products).flatMap((entry) => entry.gallery),
    ]);
    assets.forEach((asset) => {
        if (!referenced.has(asset.file)) problems.push(`asset declared but never used: ${asset.file}`);
    });

    return problems;
}

const problems = findManifestProblems();
if (problems.length > 0) throw new ManifestError(problems);
