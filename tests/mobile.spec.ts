import { test, expect, type Page } from "@playwright/test";
async function hold(page: Page) {
  const button = page.locator(".swipe");
  await expect(button).toBeVisible();
  const box = (await button.boundingBox())!;
  const x = box.x + box.width / 2,
    y = box.y + box.height - 70;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - box.height * 0.68, { steps: 5 });
  await expect(page.locator(".card")).toBeVisible();
}
const url = process.env.URL ?? "http://127.0.0.1:4175";
test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });
test("mobile and offline", async ({ page, context }) => {
  await page.goto(url);
  await page.screenshot({ path: "/tmp/mobile.png" });
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await page.reload();
  await page.getByText("Nueva partida").click();
  await expect(page.getByText("Continuar")).toBeVisible();
  await page.getByLabel("Volver").click();
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.screenshot({ path: "/tmp/desktop.png" });
});
for (const list of [true, false])
  test("reparto " + list, async ({ page }) => {
    await page.goto(url);
    const click = (s: string) =>
      page.getByText(s, { exact: true }).click({ timeout: 3000 });
    await click("Nueva partida");
    await click("Continuar");
    if (list) await page.locator("select").nth(1).selectOption("1");
    await click("Repartir roles");
    await click("Empezar reparto");
    for (let i = 1; i <= 4; i++) {
      if (list) await click("Jugador " + i);
      if (list) await click("Sí, ver mi carta");
      else await hold(page);
      await expect(page.locator(".card")).toBeVisible();
      if (i === 1)
        await page.evaluate(() => window.dispatchEvent(new Event("blur")));
      else if (list) await click("Ocultar carta");
      if (!list) await page.mouse.up();
      await expect(page.locator(".card")).toHaveCount(0);
      await click(
        i === 4
          ? "Comenzar partida"
          : list
            ? "Volver a la lista"
            : "Siguiente jugador",
      );
      if (list && i !== 4)
        await expect(
          page.getByRole("button", { name: "Jugador " + i }),
        ).toBeDisabled();
    }
    for (let j = 0; j < 3; j++) await click("Siguiente turno");
    await click("Debatir");
    await click("Votar");
    for (const n of [1, 2, 1, 2, 1, 1, 1, 1]) await click("Jugador " + n);
    if (await page.getByText("Continuar en privado").count())
      await click("Continuar en privado");
    await click("Continuar");
    await expect(page.getByText("Otra partida")).toBeVisible();
    await click("Otra partida");
    await click("Empezar reparto");
    await expect(
      page.getByText(list ? "Elige tu nombre" : "Pasa el móvil a"),
    ).toBeVisible();
  });
test("arrastre, persistencia y ancho móvil", async ({ page }) => {
  await page.goto(url);
  await page.getByText("Nueva partida").click();
  await page.waitForTimeout(450);
  const handles = page.locator(".row button:first-child");
  const a = await handles.nth(0).boundingBox(),
    b = await handles.nth(1).boundingBox();
  await page.mouse.move(a!.x + 15, a!.y + 15);
  await page.mouse.down();
  await page.mouse.move(b!.x + 15, b!.y + 24, { steps: 10 });
  await page.mouse.up();
  await page.reload();
  await page.getByText("Nueva partida").click();
  await expect(page.locator(".row").first()).toContainText("Jugador 2");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
});
test("dibujo, voto privado y abstenciones", async ({ page }) => {
  await page.goto(url);
  const click = (s: string) =>
    page.getByText(s, { exact: true }).click({ timeout: 3000 });
  await click("Nueva partida");
  await click("Continuar");
  await page.locator("select").first().selectOption("Dibujo");
  await click("Ajustes avanzados");
  await page.getByRole("switch", { name: "Voto secreto" }).click();
  await click("Repartir roles");
  await click("Empezar reparto");
  for (let i = 0; i < 4; i++) {
    await hold(page);
    await page.mouse.up();
    await click(i === 3 ? "Comenzar partida" : "Siguiente jugador");
  }
  for (let i = 0; i < 4; i++) await page.locator(".board").click();
  await click("Votar");
  for (let i = 0; i < 4; i++) {
    await click("Votar en privado");
    await click("Abstención");
  }
  await expect(page.getByText("Otra partida")).toBeVisible();
});
test("Sr. Blanco gana en privado sin revelar el rol eliminado", async ({
  page,
}) => {
  await page.goto(url);
  const click = (s: string) =>
    page.getByText(s, { exact: true }).click({ timeout: 3000 });
  await click("Nueva partida");
  await click("Continuar");
  await page.locator("select").nth(2).selectOption("0");
  await page.locator("select").nth(3).selectOption("1");
  await click("Ajustes avanzados");
  await page.getByRole("switch", { name: "Revelar eliminados" }).click();
  await click("Repartir roles");
  await click("Empezar reparto");
  let white = "",
    word = "";
  for (let i = 1; i <= 4; i++) {
    await hold(page);
    if ((await page.locator(".card h2").textContent()) === "Civil")
      word = await page.locator(".card h1").innerText();
    else white = "Jugador " + i;
    await page.mouse.up();
    await click(i === 4 ? "Comenzar partida" : "Siguiente jugador");
  }
  for (let j = 0; j < 3; j++) await click("Siguiente turno");
  await click("Debatir");
  await click("Votar");
  for (let j = 0; j < 4; j++) await click(white);
  await expect(page.getByText("Sr. Blanco")).toHaveCount(0);
  await click("Continuar en privado");
  await page.getByPlaceholder("Tu respuesta").fill(word);
  await click("Comprobar o pasar");
  await expect(page.locator("h1")).toHaveText(white);
});
test("el toque no revela la carta y bajar el dedo la oculta", async ({
  page,
}) => {
  await page.goto(url);
  for (const name of [
    "Nueva partida",
    "Continuar",
    "Repartir roles",
    "Empezar reparto",
  ])
    await page.getByText(name, { exact: true }).click();
  const button = page.locator(".swipe");
  await button.tap();
  await expect(page.locator(".card")).toHaveCount(0);
  const session = await page.context().newCDPSession(page);
  const box = (await button.boundingBox())!;
  const x = box.x + box.width / 2,
    y = box.y + box.height - 70;
  const touch = async (d: number) =>
    session.send("Input.dispatchTouchEvent", {
      type: d ? "touchMove" : "touchStart",
      touchPoints: [{ x, y: y - d }],
    });
  await touch(0);
  await touch(35);
  await expect(page.locator(".card")).toHaveCount(0);
  await touch(100);
  await expect
    .poll(async () => (await button.boundingBox())!.y)
    .toBeLessThan(box.y - 50);
  await touch(box.height * 0.68);
  const secret = await page.locator(".card").innerText();
  await expect(page.locator(".card")).toBeVisible();
  await touch(30);
  await expect(page.locator(".card")).toHaveCount(0);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  const next = page.getByText("Siguiente jugador");
  await expect(next).toBeEnabled();
  await touch(0);
  await touch(box.height * 0.68);
  await expect(page.locator(".card")).toHaveText(secret, {
    useInnerText: true,
  });
  await expect(next).toBeDisabled();
  await session.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect(page.locator(".card")).toHaveCount(0);
  await next.click();
  await expect(page.getByText("Jugador 2")).toBeVisible();
  await expect(next).toBeDisabled();
});
test("ejemplos de civil e infiltrado antes de la primera carta", async ({
  page,
}) => {
  await page.goto(url);
  const click = (name: string) => page.getByText(name, { exact: true }).click();
  for (const name of ["Nueva partida", "Continuar", "Repartir roles"])
    await click(name);
  await expect(page.locator(".examples .blue h1")).toHaveText("Mar");
  await expect(page.locator(".examples .red h1")).toHaveText("Piscina");
  await expect(page.locator(".private")).toHaveCount(0);
  await expect(page.locator(".shell")).toHaveCSS("opacity", "1");
  await page.screenshot({ path: "/tmp/intro-infiltrado.png" });
  await click("Practicar el gesto");
  for (const [role, word] of [
    ["Civil", "Mar"],
    ["Infiltrado", "Piscina"],
  ]) {
    await click(role);
    await hold(page);
    await expect(page.locator(".deck h1")).toHaveText(word);
    await page.mouse.up();
  }
  await click("Empezar reparto");
  await expect(page.getByText("Jugador 1")).toBeVisible();
  await expect(page.locator(".card")).toHaveCount(0);
});
