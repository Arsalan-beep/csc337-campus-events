import { expect, test, type Page } from "@playwright/test";

async function login(page: Page, username: string) {
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill("pass1234");
  await page.getByRole("button", { name: "Log in" }).click();
}
const reserve = (page: Page) => page.getByRole("button", { name: /^Reserve/ });

test("student1 logs in, creates a booking and sees it in the list", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fdashboard/); // protected by the middleware
  await login(page, "student1");
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.getByLabel("Event").selectOption({ label: "Web Development Bootcamp" });
  await page.getByLabel("Seats", { exact: true }).fill("2");
  const saved = page.waitForResponse((r) => r.url().endsWith("/api/bookings") && r.request().method() === "POST");
  await reserve(page).click();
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
  await page.getByLabel("Seats", { exact: true }).fill("3");
  await reserve(page).click();

  await expect(page.getByRole("alert").filter({ hasText: "not reserved" })).toContainText("only 2 available");
  await expect(page.getByText("You have no reservations yet.")).toBeVisible();
});

test("reserve on the event page with the seat map, then cancel", async ({ page }) => {
  await page.goto("/resources/photography-walk");
  await page.getByRole("link", { name: "Log in to reserve" }).click();
  await login(page, "student2");
  await expect(page).toHaveURL(/\/resources\/photography-walk$/); // back where they were

  await page.locator('[data-seat="3"]').click(); // the fourth seat of an empty room
  await page.getByRole("button", { name: "Reserve 4 seats" }).click();
  await expect(page.getByText("11 of 15 seats left")).toBeVisible();

  await page.getByRole("link", { name: "See my reservations" }).click();
  await page.getByRole("button", { name: "Cancel reservation for Photography Walk" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel reservation" }).click();
  await expect(page.getByText("Photography Walk is cancelled")).toBeVisible();
  await page.getByRole("button", { name: "Past (1)" }).click();
  await expect(page.getByRole("list", { name: "My reservations" })).toContainText("cancelled");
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

test("staff create, change and delete an event", async ({ page }) => {
  await page.goto("/login");
  await login(page, "staff1");
  await page.getByRole("button", { name: "New event" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Publish event" }).click();
  await expect(dialog.getByText("Enter a name")).toBeVisible();

  await dialog.getByLabel("Name").fill("Chess Night");
  await dialog.getByLabel("Place").fill("Student Lounge");
  await dialog.getByLabel("Starts").fill("2030-05-01T18:00");
  await dialog.getByLabel("Ends").fill("2030-05-01T21:00");
  await dialog.getByLabel("Seats").fill("16");
  await dialog.getByRole("button", { name: "Publish event" }).click();
  await expect(page.getByText("Chess Night is published")).toBeVisible();

  await page.getByRole("button", { name: /^Events/ }).click();
  await page.getByRole("button", { name: "Edit Chess Night" }).click();
  await expect(dialog.getByLabel("Starts")).toHaveValue("2030-05-01T18:00");
  await dialog.getByLabel("Seats").fill("20");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  const item = page.getByRole("list", { name: "Events" }).getByRole("listitem").filter({ hasText: "Chess Night" });
  await expect(item).toContainText("20 of 20 seats left");

  await page.getByRole("button", { name: "Delete Chess Night" }).click();
  await dialog.getByRole("button", { name: "Delete event" }).click();
  await expect(item).toHaveCount(0);
});

test("search while typing, filters, dark mode, custom 404 and the footer", async ({ page }) => {
  await page.goto("/resources");
  await page.getByRole("searchbox").pressSequentially("git");
  await expect(page).toHaveURL(/\?q=git$/);
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(page.getByRole("searchbox")).toHaveValue("");
  await page.getByRole("button", { name: "Careers" }).click();
  await expect(page.getByRole("article")).toHaveCount(3);

  await page.getByRole("button", { name: "Switch between light and dark" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  const missing = await page.goto("/resources/unknown-event");
  expect(missing?.status()).toBe(404);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark"); // remembered
  await expect(page.getByRole("heading", { name: "We could not find that" })).toBeVisible();
  await expect(page.getByRole("contentinfo")).toContainText("FA23-BCS-019");
});
