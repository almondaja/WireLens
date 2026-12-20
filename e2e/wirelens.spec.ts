import { expect, test } from "@playwright/test";

test.describe("WireLens workspace", () => {
  test("parses HEX and shows analysis output", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "WireLens" }).or(page.getByText("WireLens").first())).toBeVisible();
    const input = page.getByLabel("Raw HEX data");
    await input.fill("7B 7B 7B 01");
    await expect(page.getByText("4 bytes parsed")).toBeVisible();
    await expect(page.getByText("Total bytes")).toBeVisible();
  });

  test("rejects invalid HEX with a clear error", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Raw HEX data").fill("7B ZZ");
    await expect(page.getByText(/Invalid character/i)).toBeVisible();
  });

  test("computes CRC-16/MODBUS test vector", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Raw HEX data").fill("31 32 33 34 35 36 37 38 39");
    await expect(page.getByText("0x4B37")).toBeVisible();
    await expect(page.getByText("0x29B1")).toBeVisible();
    await expect(page.getByText("0xCBF43926")).toBeVisible();
  });

  test("navigates every workspace tab", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Raw HEX data").fill("AA 55 01 10 00 1E 00 2D 7E");

    await page.getByRole("tab", { name: "Byte Inspector" }).click();
    await expect(page.getByText(/Byte Inspector — 9 bytes/)).toBeVisible();

    await page.getByRole("tab", { name: "Pattern Detection" }).click();
    await expect(page.getByText("Entropy Analysis")).toBeVisible();

    await page.getByRole("tab", { name: "Stream Visualizer" }).click();
    await expect(page.getByText(/Stream Visualizer — 9 bytes/)).toBeVisible();

    await page.getByRole("tab", { name: "Comparison" }).click();
    await expect(page.getByText("Capture A")).toBeVisible();

    await page.getByRole("tab", { name: "Decoder" }).click();
    await expect(page.getByText("Data Decoder — configuration")).toBeVisible();

    await page.getByRole("tab", { name: "Samples" }).click();
    await expect(page.getByRole("heading", { name: "Sample Laboratory" })).toBeVisible();
  });

  test("compares the sample capture pair", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "Comparison" }).click();
    await page.getByRole("button", { name: /Load sample pair/ }).click();
    await expect(page.getByText("Similarity", { exact: true })).toBeVisible();
    await expect(page.getByText("changed").first()).toBeVisible();
    await expect(page.getByText(/Total differences/)).toBeVisible();
  });

  test("loads a sample into the analyzer", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "Samples" }).click();
    await page.getByRole("button", { name: "Load in Analyzer" }).first().click();
    await expect(page.getByLabel("Raw HEX data")).toHaveValue(/7B 7B 7B 7B/);
    await expect(page.getByText("8 bytes parsed")).toBeVisible();
  });

  test("exports the capture as a TXT download", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Raw HEX data").fill("48 69");
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "TXT" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("wirelens-capture.txt");
  });
});
