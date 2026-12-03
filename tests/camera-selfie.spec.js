import { expect, test } from "@playwright/test";

test.use({
  launchOptions: {
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  },
});

const phaseOneUrl =
  "https://us-central1-api-skinstric-ai.cloudfunctions.net/skinstricPhaseOne";
const phaseTwoUrl =
  "https://us-central1-api-skinstric-ai.cloudfunctions.net/skinstricPhaseTwo";
const analysisResponse = {
  message: "success",
  data: {
    race: {
      White: 0.18,
      "East Asian": 0.46,
      Black: 0.21,
      "South Asian": 0.15,
    },
    age: {
      "50-59": 0.1,
      "20-29": 0.51,
      "30-39": 0.24,
      "40-49": 0.15,
    },
    gender: {
      Male: 0.39,
      Female: 0.61,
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
  await expect(page.getByRole("button", { name: "Use camera" })).toBeVisible();
}

async function installCameraStreamMonitor(page) {
  await page.addInitScript(() => {
    const mediaDevices = navigator.mediaDevices;
    const originalGetUserMedia = mediaDevices.getUserMedia.bind(mediaDevices);
    window.__testCameraStreams = [];
    mediaDevices.getUserMedia = (...args) =>
      originalGetUserMedia(...args).then((stream) => {
        window.__testCameraStreams.push(stream);
        return stream;
      });
  });
}

async function openCameraDialog(page) {
  await page.getByRole("button", { name: "Use camera" }).click();
  const dialog = page.getByRole("dialog", {
    name: "ALLOW A.I. TO ACCESS YOUR CAMERA",
  });
  await expect(dialog).toBeVisible();
  return dialog;
}

async function allowCamera(page) {
  const dialog = await openCameraDialog(page);
  await dialog.getByRole("button", { name: "Allow" }).click();
}

async function expectLiveCamera(page) {
  const video = page.locator('video[aria-label="Live camera preview"]');
  await expect(video).toBeVisible();
  return video;
}

async function captureSelfie(page) {
  await page.getByRole("button", { name: "Take picture" }).click();
  await expect(
    page.getByRole("img", { name: "Captured selfie preview" }),
  ).toBeVisible();
  await expect(page.getByText("GREAT SHOT!", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /PROCEED/ })).toBeVisible();
}

async function expectCameraTracksStopped(page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const streams = window.__testCameraStreams ?? [];
        return (
          streams.length > 0 &&
          streams.every((stream) =>
            stream.getTracks().every((track) => track.readyState === "ended"),
          )
        );
      }),
    )
    .toBe(true);
}

test("Deny closes camera permission and stays on image selection", async ({
  page,
}) => {
  await reachImageSelection(page);
  const dialog = await openCameraDialog(page);
  await dialog.getByRole("button", { name: "Deny" }).click();

  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: "Use camera" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Use gallery" })).toBeVisible();
});

test("Allow shows camera initialization and live preview; Back releases the camera", async ({
  page,
}) => {
  await installCameraStreamMonitor(page);
  await page.addInitScript(() => {
    const mediaDevices = navigator.mediaDevices;
    const originalGetUserMedia = mediaDevices.getUserMedia.bind(mediaDevices);
    window.__resolveDelayedCamera = null;
    mediaDevices.getUserMedia = (...args) =>
      new Promise((resolve, reject) => {
        window.__resolveDelayedCamera = async () => {
          try {
            resolve(await originalGetUserMedia(...args));
          } catch (error) {
            reject(error);
          }
        };
      });
  });

  await reachImageSelection(page);
  await allowCamera(page);
  await expect(page.getByRole("status")).toHaveText("SETTING UP CAMERA ...");
  await page.evaluate(() => window.__resolveDelayedCamera());
  await expectLiveCamera(page);

  await page.getByRole("button", { name: /^BACK$/i }).click();
  await expect(page.getByRole("button", { name: "Use gallery" })).toBeVisible();
  await expectCameraTracksStopped(page);
});

test("capturing releases tracks, Back restarts the camera, and live Back returns to image selection", async ({
  page,
}) => {
  await installCameraStreamMonitor(page);
  await reachImageSelection(page);
  await allowCamera(page);
  await expectLiveCamera(page);

  await captureSelfie(page);
  const firstCapturedImage = await page
    .getByRole("img", { name: "Captured selfie preview" })
    .getAttribute("src");
  expect(firstCapturedImage).toMatch(/^data:image\/jpeg;base64,/);
  await expectCameraTracksStopped(page);

  const initialStreamCount = await page.evaluate(
    () => window.__testCameraStreams.length,
  );
  await page.getByRole("button", { name: /^BACK$/i }).click();
  await expectLiveCamera(page);
  await expect
    .poll(() =>
      page.evaluate(() => window.__testCameraStreams.length),
    )
    .toBeGreaterThan(initialStreamCount);

  await captureSelfie(page);
  await expectCameraTracksStopped(page);
  await page.getByRole("button", { name: /^BACK$/i }).click();
  await expectLiveCamera(page);
  await page.getByRole("button", { name: /^BACK$/i }).click();
  await expect(page.getByRole("button", { name: "Use gallery" })).toBeVisible();
  await expectCameraTracksStopped(page);
});

test("PROCEED posts captured Base64 once and opens analysis and demographics", async ({
  page,
}) => {
  await installCameraStreamMonitor(page);
  await reachImageSelection(page);

  let releaseResponse;
  let signalRequestStarted;
  let phaseTwoRequest;
  let requestCount = 0;
  const requestStarted = new Promise((resolve) => {
    signalRequestStarted = resolve;
  });
  const responseGate = new Promise((resolve) => {
    releaseResponse = resolve;
  });

  await page.route(phaseTwoUrl, async (route) => {
    requestCount += 1;
    phaseTwoRequest = route.request();
    signalRequestStarted();
    await responseGate;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(analysisResponse),
    });
  });

  await allowCamera(page);
  await expectLiveCamera(page);
  await captureSelfie(page);
  const capturedImage = await page
    .getByRole("img", { name: "Captured selfie preview" })
    .getAttribute("src");
  expect(capturedImage).toMatch(/^data:image\/jpeg;base64,/);

  await page.getByRole("button", { name: /PROCEED/ }).evaluate((button) => {
    button.click();
    button.click();
  });
  await requestStarted;
  await expect(page.getByRole("status")).toHaveText(
    "PREPARING YOUR ANALYSIS ...",
  );
  await expect(page.getByRole("button", { name: /PROCEED/ })).toHaveCount(0);
  expect(requestCount).toBe(1);
  expect(phaseTwoRequest.url()).toBe(phaseTwoUrl);
  expect(phaseTwoRequest.method()).toBe("POST");
  expect(phaseTwoRequest.headers()["content-type"]).toBe("application/json");
  expect(phaseTwoRequest.postDataJSON()).toEqual({
    image: capturedImage.slice(capturedImage.indexOf(",") + 1),
  });

  releaseResponse();
  await expect(
    page.getByRole("button", { name: "DEMOGRAPHICS" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "DEMOGRAPHICS" }).click();
  await expect(
    page.getByRole("region", { name: "Race confidence" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /East Asian 46\.00%/ }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("failed Phase 2 submission retains the selfie and allows retry", async ({
  page,
}) => {
  await installCameraStreamMonitor(page);
  await reachImageSelection(page);

  let requestCount = 0;
  await page.route(phaseTwoUrl, async (route) => {
    requestCount += 1;
    if (requestCount === 1) {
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

  await allowCamera(page);
  await expectLiveCamera(page);
  await captureSelfie(page);
  const capturedImage = page.getByRole("img", {
    name: "Captured selfie preview",
  });
  const originalSource = await capturedImage.getAttribute("src");

  await page.getByRole("button", { name: /PROCEED/ }).click();
  await expect(page.getByRole("alert")).toHaveText(
    "The image analysis request failed. Please try again.",
  );
  await expect(capturedImage).toBeVisible();
  await expect(capturedImage).toHaveAttribute("src", originalSource);
  await expect(page.getByRole("button", { name: /PROCEED/ })).toBeVisible();

  await page.getByRole("button", { name: /PROCEED/ }).click();
  await expect(
    page.getByRole("button", { name: "DEMOGRAPHICS" }),
  ).toBeVisible();
  expect(requestCount).toBe(2);
});

test("camera access errors offer a return to image selection", async ({
  page,
}) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException("Permission denied", "NotAllowedError"));
  });
  await reachImageSelection(page);
  await allowCamera(page);

  await expect(page.getByRole("alert")).toContainText(
    "Camera access was denied.",
  );
  await page
    .getByRole("button", { name: "Return to image selection" })
    .click();
  await expect(page.getByRole("button", { name: "Use gallery" })).toBeVisible();
});
