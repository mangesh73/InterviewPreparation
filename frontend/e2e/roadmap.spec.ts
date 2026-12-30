import { test, expect } from "@playwright/test";

test("study OOP and company tracks, then save a draft for later", async ({
  page,
}) => {
  const url = process.env["HUB_URL"];
  if (!url) throw Error("Set HUB_URL to a disposable practice instance");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true }).first();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // Only override the dev proxy when a separate verification server is specified.
  const api = process.env["HUB_TEST_API"];
  if (api)
    await page.route("**/api/v1/**", (route) => {
      const u = new URL(route.request().url());
      return route
        .fetch({ url: api + u.pathname + u.search })
        .then((response) => route.fulfill({ response }));
    });
  await page.goto(url + "/#/learning-roadmap");
  await button("OOP").click();
  const check = page
    .getByRole("checkbox", {
      name: "Complete topic: Polymorphism",
      exact: true,
    })
    .first();
  await expect(check).toBeVisible();
  await check.check();
  await expect(
    page.locator(".lesson").filter({ hasText: "Polymorphism" }).first(),
  ).toContainText(/1 \/ 1 completed/);
  await page.reload();
  await button("OOP").click();
  await expect(check).toBeChecked();
  await check.uncheck();
  await expect(
    page.locator(".lesson").filter({ hasText: "Polymorphism" }).first(),
  ).toContainText(/0 \/ 1 completed/);
  await expect(check).not.toBeChecked();

  await button("OOP").click();
  await expect(
    page.locator(".lesson-main").filter({ hasText: "Static methods" }).first(),
  ).toBeVisible();
  await page
    .locator(".lesson-main")
    .filter({ hasText: "Encapsulation" })
    .first()
    .click();
  await expect(page.getByText(/Why can a getter/).first()).toBeVisible();
  await button("Back to roadmap").click();
  for (const name of ["HLD", "LLD", "Atlassian", "Google"]) {
    await button(name).click();
    await expect(page.locator(".lesson-main").first()).toBeVisible();
  }
  await button("OOP").click();
  await page
    .getByRole("button", {
      name: "Paste LinkedIn questions for Encapsulation",
      exact: true,
    })
    .first()
    .click();
  await expect(
    page.getByText(/Core Java \/ OOP \/ Encapsulation/).first(),
  ).toBeVisible();
  const paste = page.getByRole("textbox", { name: "Paste LinkedIn post" });
  const stamp = Date.now();
  await page
    .getByLabel("Post category", { exact: true })
    .first()
    .selectOption({ label: "Java Backend" });
  await paste.fill(
    "1. How does a proxy " +
      stamp +
      " work?\n2. How do you test proxy " +
      stamp +
      "?",
  );
  await button("Add").click();
  await expect(paste).toHaveValue("");
  await page.reload();
  await page.getByLabel("Search saved posts").fill(String(stamp));
  const saved = page.locator("details.saved-post");
  await expect(saved).toHaveCount(1);
  const category = page.getByLabel("Filter saved posts by category");
  await expect(saved.locator(".category-label")).toHaveText("Java Backend");
  await category.selectOption({ label: "System Design" });
  await expect(saved).toHaveCount(0);
  await category.selectOption({ label: "Java Backend" });
  await expect(saved).toHaveCount(1);
  await saved.locator("summary").first().click();
  const answer = saved.locator("details.post-answers");
  const original =
    "1. How does a proxy " +
    stamp +
    " work?\n2. How do you test proxy " +
    stamp +
    "?";
  await expect(saved.locator(".post-source")).toHaveText(original);
  await expect(answer).toHaveCount(1);
  await answer.locator("summary").click();
  const text =
    "1. Keep state private\n   Validate all updates\n\n2. Use a test double";
  await answer.getByRole("textbox").fill(text);
  await answer.getByRole("button", { name: "Save answers" }).click();
  await expect(answer.locator(".answer-text")).toHaveJSProperty(
    "textContent",
    text,
  );
  await page.reload();
  await page.getByLabel("Search saved posts").fill(String(stamp));
  await saved.locator("summary").first().click();
  await expect(answer.locator(".answer-text")).not.toBeVisible();
  await answer.locator("summary").click();
  await expect(answer.locator(".answer-text")).toBeVisible();
  await expect(answer.locator(".answer-text")).toHaveJSProperty(
    "textContent",
    text,
  );
  await expect(
    page.getByRole("button", {
      name: /Add row|Check duplicates|Split for Question Bank|Review and import/,
    }),
  ).toHaveCount(0);
  await expect(page.locator("textarea:visible")).toHaveCount(1);
  await saved.getByRole("button", { name: "Add to Question Bank" }).click();
  await expect(saved.locator("summary").first()).toContainText("Imported");
  await expect(saved.locator(".post-source")).toHaveCount(1);
  await expect(saved.locator(".answer-text")).toHaveCount(1);
  await answer.getByRole("button", { name: "Edit answers" }).click();
  await answer.getByRole("textbox").fill(text + "\nCheck the failure path");
  await answer.getByRole("button", { name: "Save answers" }).click();
  await expect(answer.locator(".answer-text")).toContainText(
    "Check the failure path",
  );
  await saved
    .first()
    .getByLabel("Post category", { exact: true })
    .selectOption({ label: "System Design" });
  await saved.first().getByRole("button", { name: "Save category" }).click();
  await expect(saved.first().locator(".category-label")).toHaveText(
    "System Design",
  );
  await saved.first().getByRole("button", { name: "+ New category" }).click();
  const custom = "Cloud systems " + stamp;
  await saved.first().getByLabel("New category name").fill(custom);
  await saved.first().getByRole("button", { name: "Save category" }).click();
  await expect(saved.first().locator(".category-label")).toHaveText(custom);
  await page.reload();
  await category.selectOption({ label: custom });
  await expect(saved).toHaveCount(1);
  await saved.locator("summary").first().click();
  await answer.first().locator("summary").click();
  await expect(answer.locator(".answer-text")).toContainText(
    "Check the failure path",
  );
  expect(errors).toEqual([]);
});
