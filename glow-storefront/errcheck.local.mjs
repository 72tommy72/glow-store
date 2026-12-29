import { chromium } from "playwright-core";
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 950 } });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
await page.goto("http://localhost:4173/products", { waitUntil: "networkidle" });
await page.waitForSelector("article");
for (const label of ["القسم", "السعر", "الترتيب"]) {
  await page.getByRole("button", { name: label }).click();
  await page.waitForTimeout(250);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(150);
}
await page.getByRole("button", { name: "السعر" }).focus();
await page.keyboard.press("Enter");
await page.waitForTimeout(200);
await page.keyboard.press("ArrowDown");
await page.keyboard.press("Enter");
await page.waitForTimeout(1200);
console.log(JSON.stringify({ errors, url: page.url(), cards: await page.locator("article").count() }));
await browser.close();
