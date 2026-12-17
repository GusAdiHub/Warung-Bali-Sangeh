import { expect, test } from "@playwright/test";
import type { components } from "../lib/schema";

test("staf mencatat pesanan WA, memuat ulang dan mencari jadwal WITA", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await page.getByLabel("Nama pengguna").fill("dummy_cashier");
  await page.getByLabel("Kata sandi").fill(process.env.WBS_E2E_PASSWORD!);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page.getByRole("heading", { name: "Ringkasan" })).toBeVisible();
  const draft: components["schemas"]["Draft"] = {
    customer_name: "Dummy E2E",
    kind: "regular",
    channel: "whatsapp",
    scheduled_at: "2020-01-01T16:00:00Z",
    items: [{ name: "Menu dummy", quantity: 2 }],
  };
  const id = await page.evaluate(async (body) => {
    const me = await fetch("/api/v1/auth/me");
    const session: components["schemas"]["SessionInfo"] = await me.json();
    const response = await fetch("/api/v1/admin/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": session.csrf_token,
      },
      body: JSON.stringify(body),
    });
    if (response.status !== 201) throw new Error("Gagal mencatat pesanan");
    const order: components["schemas"]["Order"] = await response.json();
    return order.id;
  }, draft);
  await page.reload();
  const response = await page.request.get("/api/v1/admin/orders", {
    params: { q: "dummy e2e", date: "2020-01-02" },
  });
  expect(response.status()).toBe(200);
  const result: components["schemas"]["OrderPage"] = await response.json();
  expect(result.orders).toContainEqual(
    expect.objectContaining({
      id,
      overdue: true,
      total: null,
      dp_target: null,
    }),
  );
});
