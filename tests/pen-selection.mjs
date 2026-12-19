import { webkit, chromium, devices } from "playwright";
import assert from "node:assert/strict";
const url =
  (process.env.STUDYX_TEST_URL || "http://127.0.0.1:4173") +
  "/#/professor?lesson=math-06";
for (const browser of [chromium, webkit]) {
  const b = await browser.launch(
    browser === chromium ? { executablePath: process.env.CHROME_PATH } : {},
  );
  try {
    const p = await b.newPage({
      ...devices["iPad Pro 11"],
      viewport: { width: 1180, height: 820 },
      serviceWorkers: "block",
    });
    p.setDefaultTimeout(25000);

    p.on("pageerror", (e) => console.log(e.message.slice(0, 160)));
    await p.goto(url, { waitUntil: "commit" });
    const layer = p.locator(".pfSheet .pfInkSurface");
    await layer.waitFor();
    const draw = async (target, x, y) => {
      const ok = await p.evaluate(
        ([x, y]) => {
          const el = document.elementFromPoint(x, y);
          if (!el?.matches(".pfInkSurface")) return false;
          for (const name of [
            "selectstart",
            "dragstart",
            "contextmenu",
            "touchstart",
            "touchmove",
          ]) {
            if (
              el.dispatchEvent(
                new Event(name, { cancelable: true, bubbles: true }),
              )
            )
              return false;
          }
          el.dispatchEvent(
            new PointerEvent("pointerdown", {
              clientX: x,
              clientY: y,
              pointerId: 41,
              pointerType: "pen",
              button: 0,
              bubbles: true,
              cancelable: true,
            }),
          );
          return true;
        },
        [x, y],
      );
      assert(ok);
      await p.waitForTimeout(720);
      await target.evaluate(
        (el, [x, y]) => {
          for (const type of ["pointermove", "pointerup"])
            el.dispatchEvent(
              new PointerEvent(type, {
                clientX: x + 47,
                clientY: y + 42,
                pointerId: 41,
                pointerType: "pen",
                bubbles: true,
                cancelable: true,
              }),
            );
        },
        [x, y],
      );
      assert.equal(await p.evaluate(() => getSelection().toString()), "");
    };
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    const text = await p.locator(".pfSheet text").last().boundingBox();
    await draw(layer, text.x + text.width / 2, text.y + text.height / 2);
    assert.equal(
      await p.locator('.pfSheet g[pointer-events="none"] path').count(),
      1,
    );
    await click("Brouillon");
    await draw(layer, text.x + 10, text.y + 10);
    await click("Brouillon");
    await click("Étape 4");
    await click("Écrire au stylet");
    const digit = p.locator(".pfDigitCell .pfInkSurface").first(),
      box = await digit.boundingBox();
    await draw(digit, box.x + 12, box.y + 13);
    assert.equal(await p.locator(".pfPads polyline").count(), 1);
    await click("Fermer");
    const input = p.getByLabel("Réponse", { exact: true });
    await input.fill("123");
    assert.equal(
      await input.evaluate((el) => {
        el.select();
        return el.selectionEnd - el.selectionStart;
      }),
      3,
    );
    console.log(browser.name(), b.version(), "OK");
  } finally {
    await b.close();
  }
}
