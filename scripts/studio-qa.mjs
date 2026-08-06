import { chromium } from "playwright";

const url = process.argv[2] || "http://127.0.0.1:8080/";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});

await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(500);

// Open studio
await page.getByRole("button", { name: /Open Studio/i }).click();
await page.waitForTimeout(300);

// Voice bay
await page.getByRole("button", { name: /Voice Center|VCC/i }).first().click();
await page.waitForTimeout(400);
await page.getByRole("button", { name: /Cast Voice Take/i }).click();
await page.waitForTimeout(2500);
await page.screenshot({ path: "/workspace/screenshots/studio-voice.png", fullPage: true });

// Image bay
await page.getByRole("button", { name: /Image Engine|CIE/i }).first().click();
await page.waitForTimeout(400);
await page.getByRole("button", { name: /Generate Image/i }).click();
await page.waitForTimeout(3500);
await page.screenshot({ path: "/workspace/screenshots/studio-image.png", fullPage: true });

// Pipeline
await page.getByRole("button", { name: /Pipeline|PIPE/i }).first().click();
await page.waitForTimeout(300);
await page.getByRole("button", { name: /Run Full Pipeline/i }).click();
await page.waitForTimeout(5000);
await page.screenshot({ path: "/workspace/screenshots/studio-pipeline.png", fullPage: true });

// Library
await page.getByRole("button", { name: /Library|LIB/i }).first().click();
await page.waitForTimeout(500);
await page.screenshot({ path: "/workspace/screenshots/studio-library.png", fullPage: true });

// Mobile
await page.setViewportSize({ width: 390, height: 844 });
await page.getByRole("button", { name: /CMD|Command/i }).first().click();
await page.waitForTimeout(400);
await page.screenshot({ path: "/workspace/screenshots/studio-mobile.png", fullPage: true });

const body = await page.locator("body").innerText();
console.log(JSON.stringify({
  errors,
  bodySnippet: body.slice(0, 400),
  hasProductionStudio: body.includes("Production Studio") || body.includes("Ultimate Production"),
}, null, 2));

await browser.close();
if (errors.length) process.exit(1);
