import { type Browser, type Page, expect, test } from "@playwright/test";

const password = "comanda-demo";
const sessions = new Map<string, Awaited<ReturnType<Awaited<ReturnType<Browser["newContext"]>>["storageState"]>>>();

/** Signs in once per account and reuses the cookie, because production limits login attempts. */
async function as(browser: Browser, email: string): Promise<Page> {
  let storageState = sessions.get(email);
  if (!storageState) {
    const context = await browser.newContext();
    const response = await context.request.post("/api/auth/sign-in/email", {
      data: { email, password },
      headers: { origin: "http://localhost:3000" },
    });
    expect(response.ok()).toBe(true);
    storageState = await context.storageState();
    sessions.set(email, storageState);
    await context.close();
  }
  return (await browser.newContext({ storageState })).newPage();
}

async function addClassic(page: Page) {
  await page.goto("/loja/brasa-burger");
  await page.getByRole("button", { name: /Clássico da Brasa/ }).first().click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("radio").first().check();
  await sheet.getByRole("button", { name: /Adicionar|Anotar/ }).click();
  await expect(sheet).toBeHidden();
}

async function identify(page: Page, phone: string) {
  await page.getByLabel(/nome/i).first().fill("Cliente E2E");
  await page.getByLabel(/telefone|celular|whatsapp/i).first().fill(phone);
}

test("a guest orders delivery with a coupon and the store moves it forward", async ({ page, browser }) => {
  await addClassic(page);
  await page.goto("/loja/brasa-burger/finalizar");
  await identify(page, "14900000901");
  const zone = page.getByLabel(/bairro/i);
  await zone.selectOption({ index: 1 });
  await page.getByLabel(/rua|endereço/i).first().fill("Rua dos Testes, 100");
  await page.getByLabel("Cupom").fill("BEMVINDO");
  await page.getByRole("button", { name: "Aplicar" }).click();
  await expect(page.getByText("Cupom BEMVINDO aplicado")).toBeVisible();
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/pedido\/[0-9a-f]{32}$/);
  await expect(page.getByText("BEMVINDO")).toBeVisible();

  const panel = await as(browser, "demo@comanda.test");
  await panel.goto("/painel");
  const ticket = panel.getByRole("article", { name: /Cliente E2E/ }).first();
  await expect(ticket).toBeVisible();
  await ticket.getByRole("button", { name: "Aceitar e preparar" }).click();
  await expect(page.getByText(/no fogo|em preparo/i).first()).toBeVisible({ timeout: 20_000 });
});

test("a price change in the panel reaches the cached store at once", async ({ page, browser }) => {
  await page.goto("/loja/brasa-burger");
  await expect(page.getByText("Smash Cheddar").first()).toBeVisible();

  const panel = await as(browser, "demo@comanda.test");
  await panel.goto("/painel/cardapio");
  const row = panel.getByRole("listitem").filter({ hasText: "Smash Cheddar" }).last();
  const toggle = row.getByRole("switch");
  await toggle.click({ force: true });
  await expect(toggle).not.toBeChecked();
  await expect(async () => {
    await page.reload();
    await expect(page.getByText("Esgotado").first()).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 15_000 });

  await toggle.click({ force: true });
  await expect(toggle).toBeChecked();
  await expect(async () => {
    await page.reload();
    await expect(page.getByText("Smash Cheddar").first()).toBeVisible();
    await expect(page.getByText("Esgotado")).toHaveCount(0, { timeout: 2_000 });
  }).toPass({ timeout: 15_000 });
});

test("a table QR code opens the store in table mode", async ({ page }) => {
  await page.goto("/loja/brasa-burger?mesa=3");
  await expect(page.getByText(/Mesa 3/).first()).toBeVisible();
});

test("the operator can suspend a store, which stops its orders, and bring it back", async ({ page, browser }) => {
  const operator = await as(browser, "operacao@comanda.test");
  await operator.goto("/operacao");
  const card = operator.locator("li, article").filter({ hasText: "/loja/brasa-burger" }).last();
  await card.getByLabel("Situação").selectOption("suspensa");
  const confirm = operator.getByRole("dialog").getByRole("button", { name: /Suspender/ });
  await confirm.click();
  await expect(card.getByText("Assinatura suspensa")).toBeVisible();

  await page.goto("/loja/brasa-burger");
  await expect(page.getByText("Sem receber pedidos agora")).toBeVisible();

  await card.getByLabel("Situação").selectOption("ativa");
  await expect(card.getByText("Assinatura ativa")).toBeVisible();
});

test("private areas are closed to the wrong people", async ({ page, browser }) => {
  for (const route of ["/painel", "/painel/cardapio", "/operacao", "/conta"]) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/entrar/);
  }
  expect((await page.request.get("/api/painel/pedidos")).status()).toBe(401);
  const merchant = await as(browser, "demo@comanda.test");
  await merchant.goto("/operacao");
  await expect(merchant).toHaveURL("http://localhost:3000/");
});

test("a new merchant signs up and gets a store", async ({ page }) => {
  await page.goto("/criar-conta");
  await page.getByLabel("Seu nome").fill("Nova Dona");
  await page.getByLabel("E-mail").fill(`nova-${Date.now()}@comanda.test`);
  await page.getByLabel("Senha", { exact: true }).fill("senha-de-teste-123");
  await page.getByRole("button", { name: "Criar minha conta" }).click();
  await page.waitForURL(/\/comecar/);
  await page.getByLabel(/nome da loja/i).fill(`Loja E2E ${Date.now() % 100000}`);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/painel\/cardapio/);
});

for (const route of ["/", "/loja/brasa-burger", "/loja/forno-da-vila", "/loja/tigela-clara", "/entrar"]) {
  test(`${route} fits a 360px screen without errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(route);
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}
