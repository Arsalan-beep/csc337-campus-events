import { expect, test, type Page } from "@playwright/test";

async function login(page: Page, username: string) {
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill("pass1234");
  await page.getByRole("button", { name: "Log in" }).click();
}

test("student1 logs in, creates a booking and sees it in the list", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fdashboard/); // protected by the middleware
  await login(page, "student1");
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.getByLabel("Event").selectOption({ label: "Web Development Bootcamp" });
  await page.getByLabel("Seats").fill("2");
  const saved = page.waitForResponse((r) => r.url().endsWith("/api/bookings") && r.request().method() === "POST");
  await page.getByRole("button", { name: "Reserve seats" }).click();
  expect((await saved).status()).toBe(201);

  const row = page.getByRole("list", { name: "My reservations" }).getByRole("listitem");
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("Web Development Bootcamp");
  await expect(row).toContainText("2 seats");
  await expect(row).toContainText("pending");

  await page.reload(); // still there, so it was really stored
  await expect(row).toContainText("Web Development Bootcamp");
});

test("asking for too many seats shows the API's 409 message and rolls the list back", async ({ page }) => {
  await page.goto("/login");
  await login(page, "student2");
  await page.getByLabel("Event").selectOption({ label: "Final Year Project Clinic" });
  await page.getByLabel("Seats").fill("3");
  await page.getByRole("button", { name: "Reserve seats" }).click();

  await expect(page.getByRole("alert").filter({ hasText: "not reserved" })).toContainText("only 2 available");
  await expect(page.getByText("You have no reservations yet.")).toBeVisible();
});

test("a student cannot open /staff, staff can and confirm a booking", async ({ page }) => {
  await page.goto("/login");
  await login(page, "student1");
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto("/staff");
  await expect(page).toHaveURL(/\/forbidden$/);

  await page.getByRole("button", { name: /Log out/ }).click();
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
  await page.goto("/staff");
  await login(page, "staff1");
  await expect(page).toHaveURL(/\/staff$/);

  const row = page.getByRole("row", { name: /Student One.*Web Development Bootcamp/ });
  await row.getByRole("button", { name: "Confirm" }).click();
  await expect(row).toContainText("confirmed");
});

test("search, custom 404 and the footer", async ({ page }) => {
  await page.goto("/resources");
  await page.getByRole("searchbox").fill("git");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("link", { name: "Git and GitHub Basics" })).toBeVisible();

  const missing = await page.goto("/resources/000000000000000000000000");
  expect(missing?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "We could not find that" })).toBeVisible();
  await expect(page.getByRole("contentinfo")).toContainText("FA23-BCS-019");
});
