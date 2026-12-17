import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";

test("Pemilik mengelola kasir dan akses pengaturan ditolak bagi kasir", async ({
  page,
  browser,
}, info) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("/dashboard");
  await page.getByLabel("Nama pengguna").fill("dummy_cms");
  await page.getByLabel("Kata sandi").fill(process.env.WBS_E2E_PASSWORD!);
  await page.getByRole("button", { name: "Masuk" }).click();
  await page.getByRole("link", { name: "Pengaturan" }).click();
  const dialog = page.getByRole("dialog");
  const save = () => dialog.getByRole("button", { name: "Simpan" }).click();
  const row = page.getByRole("listitem").filter({ hasText: "Kasir Uji" });
  const password = randomBytes(24).toString("hex");
  await page.getByRole("button", { name: "Tambah kasir" }).click();
  await dialog.getByLabel("Nama lengkap").fill("Kasir Uji");
  await dialog.getByLabel("Nama pengguna").fill("uji_staf");
  await dialog.getByLabel("Kata sandi baru").fill(password);
  await dialog.getByLabel("Konfirmasi kata sandi").fill("tidak cocok");
  await save();
  await expect(dialog.getByRole("alert")).toContainText("tidak cocok");
  await dialog.getByLabel("Konfirmasi kata sandi").fill(password);
  await save();
  await expect(row).toContainText("@uji_staf");
  await page.screenshot({ path: info.outputPath("akun-1440.png") });
  await page.setViewportSize({ width: 390, height: 844 });
  await row.getByRole("button", { name: "Edit" }).click();
  await dialog.getByLabel("Nama lengkap").fill("Kasir Uji Baru");
  await dialog.getByLabel("Nama pengguna").fill("uji_staf_baru");
  await save();
  await expect(row).toContainText("@uji_staf_baru");
  await expect(row).toContainText("Kasir Uji Baru");
  await page.screenshot({ path: info.outputPath("akun-390.png") });
  await row.getByRole("button", { name: "Atur ulang kata sandi" }).click();
  const next = randomBytes(24).toString("hex");
  await dialog.getByLabel("Kata sandi baru").fill(next);
  await dialog.getByLabel("Konfirmasi kata sandi").fill(next);
  await dialog.getByRole("button", { name: "Atur ulang kata sandi" }).click();
  await expect(page.getByText(/Kata sandi diperbarui/)).toBeVisible();
  const cashier = await browser.newPage();
  await cashier.goto("/dashboard/pengaturan");
  await cashier.getByLabel("Nama pengguna").fill("uji_staf_baru");
  await cashier.getByLabel("Kata sandi").fill(next);
  await cashier.getByRole("button", { name: "Masuk" }).click();
  await expect(cashier).toHaveURL(/\/dashboard$/);
  await expect(cashier.getByText("Pengaturan")).toHaveCount(0);
  await row.getByRole("button", { name: "Nonaktifkan" }).click();
  await dialog.getByRole("button", { name: "Nonaktifkan kasir" }).click();
  await expect(row.getByText("Nonaktif", { exact: true })).toBeVisible();
  await cashier.reload();
  await expect(cashier.getByLabel("Nama pengguna")).toBeVisible();
  await cashier.close();
  await row.getByRole("button", { name: "Aktifkan", exact: true }).click();
  await dialog.getByRole("button", { name: "Aktifkan kasir" }).click();
  await expect(row.getByText("Aktif", { exact: true })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
});
