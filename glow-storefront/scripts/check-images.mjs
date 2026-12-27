/**
 * Build-time image check.
 *
 * Runs the same rules the app runs at load (it imports the real module rather
 * than a copy of the rules, so the two cannot drift), and adds the one check a
 * browser cannot do: that the declared files exist on disk, and that no file on
 * disk is undeclared.
 *
 * Wired as `prebuild`, so a repeated photograph fails `npm run build`.
 */
import * as esbuild from "esbuild";
import { readdirSync } from "node:fs";

const bundle = await esbuild.build({
    entryPoints: ["src/design/images.ts"],
    bundle: true,
    format: "esm",
    write: false,
    platform: "neutral",
    loader: { ".json": "json" },
});

let mod;
try {
    mod = await import(
        "data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64")
    );
} catch (error) {
    console.error(`\n✖ ${error.message}\n`);
    process.exit(1);
}

const onDisk = readdirSync("public/images").filter((name) => !name.startsWith("."));
const declared = new Set(mod.assets.map((asset) => asset.file));
const problems = [];

onDisk.filter((file) => !declared.has(file)).forEach((file) => problems.push(`on disk but not declared: ${file}`));
[...declared].filter((file) => !onDisk.includes(file)).forEach((file) => problems.push(`declared but missing on disk: ${file}`));

if (problems.length > 0) {
    console.error(`\n✖ image manifest\n- ${problems.join("\n- ")}\n`);
    process.exit(1);
}

const slots = Object.values(mod.pages).reduce((total, list) => total + list.length, 0);
console.log(
    `✓ images: ${mod.assets.length} assets, ${slots} page slots, ` +
        `${Object.keys(mod.categories).length} category tiles, ` +
        `${Object.keys(mod.products).length} product galleries, no slot repeats`
);
