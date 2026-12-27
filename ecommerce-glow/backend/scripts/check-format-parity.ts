/**
 * Fails when the invoice's formatters and the storefront's formatters disagree.
 *
 * Why two files exist at all: the storefront and this API deploy as separate
 * builds (Netlify and a Node host), so neither can import the other's source at
 * runtime. `src/shared/lib/format.ts` is therefore a mirror of
 * `glow-storefront/src/lib/format.ts` and `glow-storefront/src/lib/orders.ts`.
 * Do not "simplify" them back into one file - the deploy breaks - and do not
 * change a style on one side without the other.
 *
 * What keeps them honest is `scripts/format-golden.json`, checked in and
 * produced from the storefront's own code. Every build compares the invoice's
 * output against it, so a drift on the invoice side fails the build even on a
 * host that has no copy of the storefront. When the storefront is checked out
 * beside this project, the check also compares the storefront itself against
 * the golden file, which catches a change made only on that side.
 *
 *   npm run check:format            # verify (runs before every build)
 *   npm run check:format -- --update  # rewrite the golden file from the storefront
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { formatDate, formatNumber, formatPrice } from "../src/shared/lib/format.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const goldenPath = path.join(here, "format-golden.json");
const storefrontLib = path.resolve(here, "../../../glow-storefront/src/lib");

const AMOUNTS = [
    0, 1, 9, 60, 99, 100, 149, 999, 1000, 1200, 1250, 1234.4, 1234.6, 4999, 12345,
    999999, 1000000, 0.4, 0.5, 2.5,
];
const DATES = [
    "2026-12-17T12:00:31.664Z",
    "2026-01-01T00:00:00.000Z",
    "2026-06-30T21:15:00.000Z",
    "2027-03-09T08:05:00.000Z",
];

interface Golden {
    prices: string[];
    numbers: string[];
    dates: string[];
}

const fromInvoice = (): Golden => ({
    prices: AMOUNTS.map((value) => formatPrice(value)),
    numbers: AMOUNTS.map((value) => formatNumber(value)),
    dates: DATES.map((iso) => formatDate(new Date(iso))),
});

const fromStorefront = async (): Promise<Golden> => {
    const format = await import(pathToFileURL(path.join(storefrontLib, "format.ts")).href);
    const orders = await import(pathToFileURL(path.join(storefrontLib, "orders.ts")).href);
    return {
        prices: AMOUNTS.map((value: number) => format.formatPrice(value, "ar")),
        numbers: AMOUNTS.map((value: number) => format.formatNumber(value, "ar")),
        dates: DATES.map((iso: string) => orders.formatDate(iso, "ar")),
    };
};

const differences = (a: Golden, b: Golden): string[] => {
    const out: string[] = [];
    (["prices", "numbers", "dates"] as const).forEach((key) => {
        a[key].forEach((value, index) => {
            if (value !== b[key][index]) {
                out.push(`  ${key}[${index}]: ${JSON.stringify(value)} vs ${JSON.stringify(b[key][index])}`);
            }
        });
    });
    return out;
};

const storefrontAvailable = fs.existsSync(path.join(storefrontLib, "format.ts"));

if (process.argv.includes("--update")) {
    if (!storefrontAvailable) {
        console.error("❌ the storefront is not checked out beside this project, so there is nothing to copy from");
        process.exit(1);
    }
    fs.writeFileSync(goldenPath, `${JSON.stringify(await fromStorefront(), null, 4)}\n`);
    console.log(`✅ wrote ${path.relative(process.cwd(), goldenPath)} from the storefront's formatters`);
    process.exit(0);
}

const golden = JSON.parse(fs.readFileSync(goldenPath, "utf8")) as Golden;
const invoice = fromInvoice();

const invoiceDrift = differences(invoice, golden);
if (invoiceDrift.length) {
    console.error("❌ the invoice formatters no longer match the storefront's:");
    invoiceDrift.forEach((line) => console.error(line));
    console.error("   src/shared/lib/format.ts must print what glow-storefront/src/lib/format.ts prints.");
    process.exit(1);
}

if (storefrontAvailable) {
    const storefront = await fromStorefront();
    const storefrontDrift = differences(storefront, golden);
    if (storefrontDrift.length) {
        console.error("❌ the storefront's formatters changed and the invoice did not follow:");
        storefrontDrift.forEach((line) => console.error(line));
        console.error("   Update src/shared/lib/format.ts, then run: npm run check:format -- --update");
        process.exit(1);
    }
}

console.log(
    `✅ invoice and storefront agree on ${AMOUNTS.length} prices, ${AMOUNTS.length} numbers and ${DATES.length} dates` +
        (storefrontAvailable ? " (storefront checked directly)" : " (golden file only: no storefront beside this project)")
);
