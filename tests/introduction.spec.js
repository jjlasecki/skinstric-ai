import { expect, test } from "@playwright/test";

async function openIntroduction(page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Take Test" }).click();
  await expect(
    page.getByRole("textbox", { name: "Introduce Yourself" }),
  ).toBeVisible();
}

test("landing page displays the main heading", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: /Sophisticated\s+skincare/i }),
  ).toBeVisible();
});

test("Take Test opens the introduction page", async ({ page }) => {
  await openIntroduction(page);
});

test("a valid name advances to the location input", async ({ page }) => {
  await openIntroduction(page);

  const nameInput = page.getByRole("textbox", {
    name: "Introduce Yourself",
  });
  await nameInput.fill("Nora Patel");
  await nameInput.press("Enter");

  await expect(
    page.getByRole("textbox", { name: "Where are you from?" }),
  ).toBeVisible();
});

test("empty and numeric names and locations are rejected", async ({ page }) => {
  await openIntroduction(page);

  const nameInput = page.getByRole("textbox", {
    name: "Introduce Yourself",
  });
  const validationMessage =
    "Please enter a valid name without numbers or special characters";

  await nameInput.press("Enter");
  await expect(page.getByRole("alert")).toHaveText(validationMessage);
  await expect(nameInput).toHaveValue("");

  await nameInput.fill("Nora7");
  await nameInput.press("Enter");
  await expect(page.getByRole("alert")).toHaveText(validationMessage);
  await expect(nameInput).toHaveValue("");

  await nameInput.fill("Nora Patel");
  await nameInput.press("Enter");

  const locationInput = page.getByRole("textbox", {
    name: "Where are you from?",
  });
  const cityValidationMessage =
    "Please enter a valid city without numbers or special characters";
  await locationInput.press("Enter");
  await expect(page.getByRole("alert")).toHaveText(cityValidationMessage);
  await expect(locationInput).toHaveValue("");

  await locationInput.fill("Cedar9 Falls");
  await locationInput.press("Enter");
  await expect(page.getByRole("alert")).toHaveText(cityValidationMessage);
  await expect(locationInput).toHaveValue("");
});

test("a valid location completes the introduction", async ({ page }) => {
  await openIntroduction(page);

  const nameInput = page.getByRole("textbox", {
    name: "Introduce Yourself",
  });
  await nameInput.fill("Nora Patel");
  await nameInput.press("Enter");

  const locationInput = page.getByRole("textbox", {
    name: "Where are you from?",
  });
  await locationInput.fill("Cedar Falls");
  await locationInput.press("Enter");

  await expect(page.getByText("Cedar Falls", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Proceed" })).toBeVisible();
});

test("Back returns to the landing page", async ({ page }) => {
  await openIntroduction(page);
  await page.getByRole("button", { name: "Back" }).click();

  await expect(
    page.getByRole("heading", { name: /Sophisticated\s+skincare/i }),
  ).toBeVisible();
});

test("Phase 1 submission sends the introduction and opens image selection", async ({
  page,
}) => {
  await openIntroduction(page);

  await page.getByRole("textbox", { name: "Introduce Yourself" }).fill(
    "Morgan Reyes",
  );
  await page.getByRole("textbox", { name: "Introduce Yourself" }).press("Enter");

  await page.getByRole("textbox", { name: "Where are you from?" }).fill(
    "Cedar Hollow",
  );
  await page.getByRole("textbox", { name: "Where are you from?" }).press("Enter");

  await page.route("**/skinstricPhaseOne", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ message: "ok" }),
    }),
  );

  const requestPromise = page.waitForRequest("**/skinstricPhaseOne");
  await page.getByRole("button", { name: "Proceed" }).click();
  const request = await requestPromise;

  expect(request.method()).toBe("POST");
  expect(request.headers()["content-type"]).toBe("application/json");
  expect(request.postDataJSON()).toEqual({
    name: "Morgan Reyes",
    location: "Cedar Hollow",
  });
  await expect(page.getByText("TO START ANALYSIS", { exact: true })).toBeVisible();
});
