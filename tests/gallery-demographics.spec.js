import { expect, test } from "@playwright/test";

const phaseOneUrl =
  "https://us-central1-api-skinstric-ai.cloudfunctions.net/skinstricPhaseOne";
const phaseTwoUrl =
  "https://us-central1-api-skinstric-ai.cloudfunctions.net/skinstricPhaseTwo";
const demographicsStorageKey = "skinstric-ai-demographic-selections";
const syntheticImage = {
  name: "synthetic.svg",
  mimeType: "image/svg+xml",
  buffer: Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"><rect width="2" height="2" fill="#1A1B1C"/></svg>',
  ),
};
const analysisResponse = {
  message: "success",
  data: {
    race: {
      White: 0.14,
      "East Asian": 0.41,
      Black: 0.23,
      "South Asian": 0.32,
    },
    age: {
      "50-59": 0.05,
      "20-29": 0.47,
      "30-39": 0.3,
      "40-49": 0.18,
    },
    gender: {
      Male: 0.38,
      Female: 0.62,
    },
  },
};
const replacementAnalysisResponse = {
  message: "success",
  data: {
    race: {
      "East Asian": 0.2,
      White: 0.6,
      Black: 0.1,
      "South Asian": 0.1,
    },
    age: {
      "20-29": 0.2,
      "50-59": 0.5,
      "30-39": 0.2,
      "40-49": 0.1,
    },
    gender: {
      Female: 0.35,
      Male: 0.65,
    },
  },
};

async function reachImageSelection(page) {
  await page.route(phaseOneUrl, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ message: "success" }),
    }),
  );

  await page.goto("/");
  await page.getByRole("button", { name: "Take Test" }).click();
  await page.getByRole("textbox", { name: "Introduce Yourself" }).fill(
    "Avery Morgan",
  );
  await page.getByRole("textbox", { name: "Introduce Yourself" }).press("Enter");
  await page.getByRole("textbox", { name: "Where are you from?" }).fill(
    "Cedar Falls",
  );
  await page.getByRole("textbox", { name: "Where are you from?" }).press("Enter");
  await page.getByRole("button", { name: "Proceed" }).click();
  await expect(page.getByRole("button", { name: "Use gallery" })).toBeVisible();
}

async function chooseGalleryFile(page, file) {
  const chooserPromise = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Use gallery" }).click();
  const chooser = await chooserPromise;
  await chooser.setFiles(file);
}

async function openDemographics(page) {
  await page.getByRole("button", { name: "DEMOGRAPHICS" }).click();
  await expect(
    page.getByRole("heading", { name: "DEMOGRAPHICS" }),
  ).toBeVisible();
}

async function expectPredictionOrder(confidenceRegion, expectedRows) {
  const rows = confidenceRegion.getByRole("button");
  const displayedRows = (await rows.allInnerTexts()).map((text) =>
    text.replace(/\s+/g, " ").trim(),
  );
  expect(displayedRows).toEqual(expectedRows);
  return rows;
}

async function expectStoredSelections(page, expectedSelections) {
  await expect
    .poll(async () => {
      const serializedSelections = await page.evaluate(
        (key) => window.localStorage.getItem(key),
        demographicsStorageKey,
      );
      return serializedSelections ? JSON.parse(serializedSelections) : null;
    })
    .toEqual(expectedSelections);
}

test("gallery upload sends raw Base64 to Phase 2 and opens analysis selection", async ({
  page,
}) => {
  await reachImageSelection(page);

  let phaseTwoRequest;
  await page.route(phaseTwoUrl, async (route) => {
    phaseTwoRequest = route.request();
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(analysisResponse),
    });
  });

  await chooseGalleryFile(page, syntheticImage);
  await expect(
    page.getByRole("button", { name: "DEMOGRAPHICS" }),
  ).toBeVisible();

  expect(phaseTwoRequest).toBeDefined();
  expect(phaseTwoRequest.url()).toBe(phaseTwoUrl);
  expect(phaseTwoRequest.method()).toBe("POST");
  expect(phaseTwoRequest.headers()["content-type"]).toBe("application/json");
  expect(phaseTwoRequest.postDataJSON()).toEqual({
    image: syntheticImage.buffer.toString("base64"),
  });
});

test("gallery rejects a non-image file without submitting it", async ({
  page,
}) => {
  await reachImageSelection(page);

  let phaseTwoRequestCount = 0;
  await page.route(phaseTwoUrl, async (route) => {
    phaseTwoRequestCount += 1;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(analysisResponse),
    });
  });

  await chooseGalleryFile(page, {
    name: "not-an-image.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("This is not an image."),
  });

  await expect(page.getByRole("alert")).toHaveText(
    "Please select a valid image file.",
  );
  expect(phaseTwoRequestCount).toBe(0);
  await expect(page.getByRole("button", { name: "Use gallery" })).toBeVisible();
});

test("Phase 2 failures show an error and allow retrying the image", async ({
  page,
}) => {
  await reachImageSelection(page);

  let phaseTwoRequestCount = 0;
  await page.route(phaseTwoUrl, async (route) => {
    phaseTwoRequestCount += 1;
    if (phaseTwoRequestCount === 1) {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ message: "request failed" }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(analysisResponse),
    });
  });

  await chooseGalleryFile(page, syntheticImage);
  await expect(page.getByRole("alert")).toHaveText(
    "The image analysis request failed. Please try again.",
  );
  await expect(page.getByRole("button", { name: "Use gallery" })).toBeVisible();

  await chooseGalleryFile(page, syntheticImage);
  await expect(
    page.getByRole("button", { name: "DEMOGRAPHICS" }),
  ).toBeVisible();
  expect(phaseTwoRequestCount).toBe(2);
});

test("demographics sort predictions, select defaults, and retain selections by category", async ({
  page,
}) => {
  await reachImageSelection(page);
  await page.route(phaseTwoUrl, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(analysisResponse),
    }),
  );
  await chooseGalleryFile(page, syntheticImage);
  await openDemographics(page);

  const raceCategory = page.getByRole("button", { name: /RACE/ });
  const ageCategory = page.getByRole("button", { name: /AGE/ });
  const sexCategory = page.getByRole("button", { name: /SEX/ });
  const raceConfidence = page.getByRole("region", {
    name: "Race confidence",
  });

  await expect(raceCategory).toHaveAttribute("aria-pressed", "true");
  const raceRows = await expectPredictionOrder(raceConfidence, [
    "East Asian 41.00%",
    "South Asian 32.00%",
    "Black 23.00%",
    "White 14.00%",
  ]);
  await expect(raceRows.nth(0)).toHaveAttribute("aria-pressed", "true");

  await raceConfidence.getByRole("button", { name: /Black 23\.00%/ }).click();
  await expect(raceCategory).toContainText("Black");
  await expect(
    page.getByRole("region", { name: "Race prediction" }),
  ).toContainText("Black");
  await expect(
    page.getByRole("img", { name: "Confidence 23.00%" }),
  ).toBeVisible();

  await ageCategory.click();
  await expect(ageCategory).toHaveAttribute("aria-pressed", "true");
  const ageConfidence = page.getByRole("region", {
    name: "Age confidence",
  });
  const ageRows = await expectPredictionOrder(ageConfidence, [
    "20-29 47.00%",
    "30-39 30.00%",
    "40-49 18.00%",
    "50-59 5.00%",
  ]);
  await expect(ageRows.nth(0)).toHaveAttribute("aria-pressed", "true");
  await ageConfidence.getByRole("button", { name: /40-49 18\.00%/ }).click();
  await expect(ageCategory).toContainText("40-49");
  await expect(
    page.getByRole("img", { name: "Confidence 18.00%" }),
  ).toBeVisible();

  await sexCategory.click();
  await expect(sexCategory).toHaveAttribute("aria-pressed", "true");
  const sexConfidence = page.getByRole("region", {
    name: "Sex confidence",
  });
  const sexRows = await expectPredictionOrder(sexConfidence, [
    "Female 62.00%",
    "Male 38.00%",
  ]);
  await expect(sexRows.nth(0)).toHaveAttribute("aria-pressed", "true");

  await ageCategory.click();
  await expect(ageCategory).toContainText("40-49");
  await expect(
    ageConfidence.getByRole("button", { name: /40-49 18\.00%/ }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("region", { name: "Age prediction" }),
  ).toContainText("40-49");
  await expect(
    page.getByRole("img", { name: "Confidence 18.00%" }),
  ).toBeVisible();

  await raceCategory.click();
  await expect(raceCategory).toContainText("Black");
  await expect(
    raceConfidence.getByRole("button", { name: /Black 23\.00%/ }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("region", { name: "Race prediction" }),
  ).toContainText("Black");
  await expect(
    page.getByRole("img", { name: "Confidence 23.00%" }),
  ).toBeVisible();
});

test("demographic selections are stored, updated, and reset for a new analysis", async ({
  page,
}) => {
  await reachImageSelection(page);

  let phaseTwoRequestCount = 0;
  await page.route(phaseTwoUrl, async (route) => {
    phaseTwoRequestCount += 1;
    const response =
      phaseTwoRequestCount === 1
        ? analysisResponse
        : replacementAnalysisResponse;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(response),
    });
  });

  await chooseGalleryFile(page, syntheticImage);
  await openDemographics(page);
  await expectStoredSelections(page, {
    race: "East Asian",
    age: "20-29",
    sex: "Female",
  });

  await page
    .getByRole("region", { name: "Race confidence" })
    .getByRole("button", { name: /Black 23\.00%/ })
    .click();
  await expectStoredSelections(page, {
    race: "Black",
    age: "20-29",
    sex: "Female",
  });

  await page.getByRole("button", { name: /AGE/ }).click();
  await page
    .getByRole("region", { name: "Age confidence" })
    .getByRole("button", { name: /40-49 18\.00%/ })
    .click();

  await page.getByRole("button", { name: /SEX/ }).click();
  await page
    .getByRole("region", { name: "Sex confidence" })
    .getByRole("button", { name: /Male 38\.00%/ })
    .click();
  await expectStoredSelections(page, {
    race: "Black",
    age: "40-49",
    sex: "Male",
  });

  await page.getByRole("button", { name: "Back" }).click();
  await expect(
    page.getByRole("button", { name: "DEMOGRAPHICS" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("button", { name: "Use gallery" })).toBeVisible();

  await chooseGalleryFile(page, syntheticImage);
  await expect(
    page.getByRole("button", { name: "DEMOGRAPHICS" }),
  ).toBeVisible();
  await openDemographics(page);
  await expectStoredSelections(page, {
    race: "White",
    age: "50-59",
    sex: "Male",
  });
  await expect(page.getByRole("button", { name: /RACE/ })).toContainText("White");
  await expect(page.getByRole("button", { name: /AGE/ })).toContainText("50-59");
  await expect(page.getByRole("button", { name: /SEX/ })).toContainText("Male");
  expect(phaseTwoRequestCount).toBe(2);
});
