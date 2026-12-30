import { test, expect } from "@playwright/test";
test("import, review, write, resume, submit, download and evaluate", async ({
  page,
  request,
}) => {
  const url = process.env["HUB_URL"] || "http://127.0.0.1:4200";
  const errors: string[] = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  page.on("response", (r) => {
    if (r.status() >= 400) console.log(r.status(), r.url());
  });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true }).first();
  const click = (name: string) => {
    console.log(name);
    return button(name).click({ timeout: 7000 });
  };
  await page.goto(url);
  await click("Excel Import / Export");
  await page
    .locator("input[type=file]")
    .setInputFiles("../question-bank/sample-data/Example.xlsx");
  await click("Confirm import");
  await expect(
    page.getByRole("button", { name: "Confirm import" }),
  ).toHaveCount(0);
  await click("Question Bank");
  await click("What does a database index do?");
  await click("Reveal answer · Space");
  await expect(page.getByText(/An index helps/)).toBeVisible();
  await page.locator("article select").first().selectOption("IN_PROGRESS");
  const saved = page.waitForResponse(
    (r) => r.url().includes("/questions/") && r.request().method() === "PUT",
  );
  await click("Save progress");
  await saved;
  await expect(page.locator(".toast")).toBeVisible();
  await click("LinkedIn Inbox");
  await expect(
    page.getByRole("heading", { name: "LinkedIn Inbox" }),
  ).toBeVisible();
  await page
    .locator("textarea[rows]")
    .fill("1. What is a proxy?\n2. How does AOP work?");
  await expect(page.locator("textarea")).toHaveValue(/proxy/);
  await click("Add");
  const entry = page.locator("details.saved-post").first();
  await expect(entry.locator(".post-source")).toContainText(
    "2. How does AOP work?",
  );
  await expect(entry.locator(".post-answers")).toHaveCount(1);
  await entry.getByRole("button", { name: "Add to Question Bank" }).click();
  await expect(entry.locator("summary").first()).toContainText("Imported");
  await click("Take Test");
  await page.getByLabel("Question count").fill("1");
  await click("Create test");
  await click("Start test");
  await page
    .locator("textarea")
    .fill("I would measure the query execution plan.");
  await page.waitForResponse((r) => r.url().includes("/answers/") && r.ok(), {
    timeout: 5000,
  });
  await page.reload();
  await expect(page.locator("textarea")).toHaveValue(
    "I would measure the query execution plan.",
  );
  page.once("dialog", (d) => d.accept());
  await click("Submit test");
  const download = page.waitForEvent("download");
  await page.getByText("Download PDF").click();
  expect((await download).suggestedFilename()).toMatch(/pdf$/);
  const data = await (await request.get(url + "/api/v1/tests")).json();
  const t = await (
    await request.get(url + "/api/v1/tests/" + data[0].id)
  ).json();
  const assessment = {
    schemaVersion: 1,
    testId: "TEST-" + t.id,
    overallFeedback: "Practice",
    results: [
      {
        testQuestionId: t.questions[0].testQuestionId,
        score: 7,
        maxScore: 10,
        feedback: "Add detail",
        missingConcepts: [],
        idealAnswer: "Example",
        followUpQuestions: [],
        revisionRequired: true,
      },
    ],
  };
  await click("Import evaluation");
  await page.locator("textarea").fill(JSON.stringify(assessment));
  await click("Validate & preview");
  await click("Confirm import");
  await expect(page.getByText(/70%/).first()).toBeVisible();
  await click("Revision Planner");
  await click("Upcoming");
  await expect(page.getByText(/Add detail/)).toBeVisible();
  expect(errors).toEqual([]);
});
