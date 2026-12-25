import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
const base = process.env.STUDYX_TEST_URL || "http://127.0.0.1:4173";
for (const engine of [chromium, webkit]) {
  const b = await engine.launch(
    engine === chromium ? { executablePath: process.env.CHROME_PATH } : {},
  );
  const p = await b.newPage({
    viewport: { width: 1180, height: 820 },
    serviceWorkers: "block",
  });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log("error", e.message);
  });
  p.setDefaultTimeout(7500);
  const loc = (selector) => p.locator(selector);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const destination = (path) =>
    p
      .locator(
        '.nx-spaces a[href="#' + path + '"],.nx-bottom a[href="#' + path + '"]',
      )
      .first()
      .click();
  const shot = async (n) => {
    if (process.env.NX_SCREEN)
      await p.screenshot({ path: "/tmp/nxt-" + n + ".png" });
  };
  try {
    await p.goto(base + "/#/professor?lesson=math-06");
    await loc(".pfSheet").waitFor();
    await p.keyboard.press("Control+k");
    await loc(".palette-scrim input").waitFor();
    assert(
      await p.evaluate(
        () =>
          !!document
            .elementFromPoint(innerWidth / 2, innerHeight / 2)
            .closest(".palette-scrim"),
      ),
    );
    await p.keyboard.press("Escape");
    await click("Créer des flashcards");
    await loc(".lr").waitFor();
    assert.match(p.url(), /pack=prof-math-06/);
    await loc(".lrChoices")
      .getByText("Cartes", { exact: true })
      .first()
      .click();
    await click("Révéler la réponse");
    await click("Bien");
    const prompt = await loc(".lrPlay h2").innerText();
    await destination("/");
    await loc(".nx-home").waitFor();
    await shot("home");
    await loc(".nx-home-extra summary").click();
    assert.match(
      await loc(".nx-widget-continue a").first().getAttribute("href"),
      /pack=prof-math-06/,
    );
    await loc(".nx-widget-continue a").first().click();
    assert.equal(
      await loc('select[aria-label="Chapitre ou paquet"]').inputValue(),
      "prof-math-06",
    );
    await loc(".nx-resume button").first().click();
    assert.equal(await loc(".lrPlay h2").innerText(), prompt);
    await destination("/nexus/apps");
    await loc(".nx-directory").waitFor();
    await p.getByRole("heading", { name: "Catégories", exact: true }).waitFor();
    await p.getByRole("button", { name: /IA et révisions/ }).click();
    await loc('.nx-directory a[href="#/ia-suite"]').waitFor();
    assert.equal(await loc('.nx-directory a[href="#/finance"]').count(), 0);
    await loc(".nx-find input").fill("powerpoint");
    await loc('section[aria-labelledby="nx-search-results"] a[href="#/ia-suite"]').waitFor();
    await click("Toutes les catégories");
    await click("Afficher toutes les apps");
    await p.getByRole("heading", { name: "Catégories", exact: true })
      .waitFor({ state: "hidden" });
    console.log(
      engine.name(),
      "modules",
      await loc(".nx-directory li").count(),
    );
    assert((await loc(".nx-directory li").count()) >= 80);
    await loc(".nx-find input").fill("professor");
    await loc(".nx-directory li button").first().click();
    assert.equal(
      await loc(".nx-directory li button").first().getAttribute("aria-pressed"),
      "true",
    );
    await destination("/nexus/reviser");
    await loc(".nx-directory h1")
      .getByText("Réviser", { exact: true })
      .or(p.getByRole("heading", { name: "Réviser", exact: true }))
      .first()
      .waitFor();
    await shot("rev");
    await click("Mode concentration");
    assert.equal(await loc(".nx-sidebar").count(), 0);
    await click("Quitter le mode concentration");
    await click("Récents");
    assert.equal(await loc('.nx-list a[href*="prof-math-06"]').count(), 1);
    await click("Fermer");
    for (const w of [320, 375, 390, 540, 600, 760, 768, 820, 1024, 1180]) {
      await p.setViewportSize({ width: w, height: w === 820 ? 1180 : 820 });
      await p.waitForTimeout(140);
      if (w === 390 || w === 820) await shot(w);
      const over = await loc(
        ".nx-topbar,.nx-bottom,.nx-bottom a,.nx-main,.nx-directory,.nx-start",
      ).evaluateAll((nodes) =>
        nodes
          .filter((n) => n.scrollWidth > n.clientWidth + 1)
          .map((n) => n.className + "+" + (n.scrollWidth - n.clientWidth)),
      );
      if (over.length) console.log(w, over);
      assert.deepEqual(over, []);
    }
    await p.setViewportSize({ width: 390, height: 844 });
    await loc(".nx-bottom").waitFor();
    await click("Ouvrir le menu");
    await loc(".nx-spaces a[aria-current]").click();
    await loc(".nx-sidebar").waitFor({ state: "hidden" });
    await destination("/nexus/planning");
    await loc('.nx-directory a[href="#/devoirs"]').click();
    await click("Retour");
    await p.waitForURL(/nexus\/planning/);
    assert.deepEqual(errors, []);
    console.log(engine.name(), "OK");
  } catch (e) {
    console.log(p.url(), (await loc("body").innerText()).slice(-400));
    throw e;
  } finally {
    await b.close();
  }
}
