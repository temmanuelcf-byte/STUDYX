import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
  headless: true,
});
const p = await browser.newPage({
  viewport: { width: 1180, height: 820 },
  serviceWorkers: "block",
});
p.setDefaultTimeout(6000);
p.on("pageerror", (e) => console.log("error", e.message));
const click = (name) => p.getByRole("button", { name, exact: true }).click();
import { PDFDocument } from "pdf-lib";
try {
  await p.addInitScript(() => {
    window.SpeechSynthesisUtterance = class {
      constructor(t) {
        this.text = t;
      }
    };
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        cancel() {},
        speak(u) {
          window.last = u;
          u.onstart();
        },
      },
    });
    window.SpeechRecognition = class {
      start() {
        this.onresult({ results: [[{ transcript: "Pourquoi ?" }]] });
        this.onend();
      }
      abort() {}
    };
  });
  p.on("dialog", (d) => d.accept());
  await p.goto(
    (process.env.STUDYX_TEST_URL || "http://127.0.0.1:4173") +
      "/#/professor?lesson=math-06",
  );
  await click("Lecture");
  await p.waitForFunction(() => window.last);
  await p.evaluate(() => window.last.onend());
  await p.getByText("3x = 12", { exact: true }).waitFor();
  await click("Pause");
  await click("Suivant");
  await p.waitForTimeout(1700);
  if (process.env.PF_SHOT) await p.screenshot({ path: "/tmp/v3.png" });
  await click("Dicter ma question");
  assert.equal(
    await p.getByLabel("Question au professeur").inputValue(),
    "Pourquoi ?",
  );
  await click("Suivant");
  await click("Écrire au stylet");
  const box = await p.locator(".pfPads svg").first().boundingBox();
  for (const [x, y] of [
    [0.1, 0.2],
    [0.4, 0.1],
    [0.8, 0.1],
    [0.9, 0.3],
    [0.1, 0.9],
    [0.9, 0.9],
  ]) {
    await p.mouse.move(box.x + x * box.width, box.y + y * box.height, {
      steps: 5,
    });
    if (x === 0.1 && y === 0.2) await p.mouse.down();
  }
  await p.mouse.up();
  await click("Reporter 2");
  await click("Vérifier");
  await p.locator(".pfGood").waitFor();
  await click("Importer un PDF");
  const pdf = await PDFDocument.create();
  pdf
    .addPage()
    .drawText("La photosynthese transforme la lumiere en energie chimique.", {
      x: 30,
      y: 500,
      size: 12,
    });
  await p
    .getByLabel("Fichier PDF")
    .setInputFiles({
      name: "test.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from(await pdf.save()),
    });
  await p.getByLabel("Mot manquant").fill("photosynthese");
  await click("Vérifier le mot");
  await p.locator(".pfDrill").getByText("Exact !").waitFor();
  console.log("V3 OK");
} catch (e) {
  console.error((await p.locator("body").innerText()).slice(-500));
  throw e;
} finally {
  await browser.close();
}
