import { expect, test } from "@playwright/test";

test("halaman dan API dapat diakses dari origin yang sama", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: "Warung Bali Sangeh",
      level: 1,
      exact: true,
    }),
  ).toBeVisible();
  const response = await page.request.get("/api/v1/health");
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
});
