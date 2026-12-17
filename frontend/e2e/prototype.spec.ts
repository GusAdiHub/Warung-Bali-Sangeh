import { expect, test, type Page } from "@playwright/test";

async function checkWidth(page: Page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
}

for (const width of [1440, 390]) {
  test.describe(`Prototipe ${width}px`, () => {
    test.use({ viewport: { width, height: width === 390 ? 844 : 960 } });

    test("publik menampilkan informasi dan navigasi dengan keyboard", async ({
      page,
    }) => {
      await page.goto("/");
      await expect(
        page.getByRole("heading", { name: "Warung Bali Sangeh" }),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "Menu", exact: true }),
      ).toBeVisible();
      await checkWidth(page);
      await expect(
        page.locator(
          'form, input, a:not([href^="#"], [href^="https://wa.me/"], [href^="tel:+"])',
        ),
      ).toHaveCount(0);
      await expect(
        page.getByText(/checkout|keranjang|pesan sekarang|bayar sekarang/i),
      ).toHaveCount(0);
      await page.keyboard.press("Tab");
      await expect(
        page.getByRole("link", { name: "Lewati navigasi" }),
      ).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.locator("#utama")).toBeFocused();
      if (width === 390) {
        await page.getByRole("button", { name: "Buka navigasi" }).click();
        await expect(page.getByRole("dialog")).toBeVisible();
      }
      await page
        .getByRole("link", { name: "Menu", exact: true })
        .press("Enter");
      await expect(page).toHaveURL(/#menu$/);
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(page.locator("#menu")).toBeInViewport();
      await page.getByRole("link", { name: "Hubungi kami" }).click();
      await expect(page.locator("#kontak")).toBeInViewport();
    });

    test("jadwal nyata menonjolkan pesanan terlambat dan mendukung keyboard", async ({
      page,
    }) => {
      await page.goto("/dashboard");
      await expect(
        page.getByRole("heading", { name: "Masuk staf" }),
      ).toBeVisible();
      await expect(page.getByText("Jadwal hari ini")).toHaveCount(0);
      await checkWidth(page);
      const owner = width === 1440;
      await page
        .getByLabel("Nama pengguna")
        .fill(owner ? "dummy_owner" : "dummy_cashier");
      await page.getByLabel("Kata sandi").fill(process.env.WBS_E2E_PASSWORD!);
      await page.getByRole("button", { name: "Masuk" }).click();
      await expect(page.locator(".user")).toContainText(
        owner ? "Pemilik Dummy" : "Kasir Dummy",
      );
      const origin = new URL(page.url()).origin;
      const staff = await (await page.request.get("/api/v1/auth/me")).json();
      const name = "Jadwal uji " + width;
      const created = await page.request.post("/api/v1/admin/orders", {
        headers: { Origin: origin, "X-CSRF-Token": staff.csrf_token },
        data: {
          customer_name: name,
          kind: "regular",
          scheduled_at: "2001-02-01T16:00:00Z",
          details: "Satu paket dummy",
          total: 100000,
        },
      });
      expect(created.status()).toBe(201);
      await page.reload();
      await expect(
        page.getByRole("heading", { name: "Ringkasan" }),
      ).toBeVisible();
      await checkWidth(page);
      await expect(
        page
          .locator(".metrics section")
          .filter({ hasText: "Pesanan aktif" })
          .locator("strong"),
      ).toHaveText(/^[1-9]\d*$/);
      await page.getByLabel("Tanggal WITA").fill("2001-02-02");
      await page.getByLabel("Jenis pesanan").selectOption("regular");
      await page.getByRole("button", { name: "Terapkan filter" }).click();
      const row = page.getByRole("row").filter({ hasText: name });
      await expect(row).toContainText("Terlambat");
      await expect(
        page.getByText("Pesanan pada tanggal pilihan"),
      ).toBeVisible();
      await expect(
        page.getByRole("link", { name: "Tambah pesanan" }),
      ).toHaveAttribute("href", "/dashboard/pesanan?baru=1");
      const detail = page.getByRole("button", {
        name: "Detail pesanan " + name,
      });
      await detail.press("Enter");
      await expect(page.getByRole("dialog")).toContainText("Satu paket dummy");
      await page.keyboard.press("Escape");
      await expect(detail).toBeFocused();
      if (width === 390) {
        await page.getByRole("button", { name: "Buka navigasi" }).click();
      }
      if (owner) {
        await expect(
          page.getByText("Menu & Konten").filter({ visible: true }),
        ).toHaveCount(1);
      } else {
        await expect(page.getByText("Menu & Konten")).toHaveCount(0);
        await expect(page.getByText("Pengaturan")).toHaveCount(0);
      }
      await page.getByRole("link", { name: "Kalender", exact: true }).click();
      await expect(page).toHaveURL(/dashboard\/kalender$/);
      await expect(page.locator("#kalender")).toBeInViewport();
      await expect(
        page.locator(".month-grid button[aria-current=date]"),
      ).toBeVisible();
      await page.getByRole("button", { name: "Bulan berikutnya" }).click();
      await expect(
        page.locator(".month-grid button[aria-pressed=true]"),
      ).toHaveText(/^1/);
      await page.getByRole("button", { name: "Hari ini" }).click();
      await expect(
        page.locator(".month-grid button[aria-current=date]"),
      ).toBeVisible();
      await checkWidth(page);
      if (owner) await checkHall(page);
      else {
        await expect(page.locator("#kalender details")).toHaveCount(0);
        await page.getByRole("button", { name: "Buka navigasi" }).click();
        await page.getByRole("link", { name: "Aula", exact: true }).click();
        await expect(
          page.getByRole("heading", { name: "Aula", exact: true }),
        ).toBeVisible();
        await expect(page.getByText("Tambah reservasi aula")).toHaveCount(0);
        await checkWidth(page);
      }
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await page.getByRole("button", { name: "Keluar" }).click();
      await expect(
        page.getByRole("heading", { name: "Masuk staf" }),
      ).toBeVisible();
      expect((await page.request.get("/api/v1/auth/me")).status()).toBe(401);
    });
  });
}

async function checkHall(page: Page) {
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Makassar",
  }).format(new Date());
  const holiday = today.slice(0, 8) + (today.endsWith("01") ? "02" : "01");
  await page.getByText("Atur tanggal Nyepi", { exact: true }).click();
  await page.getByLabel("Tanggal sesuai sumber resmi").fill(holiday);
  await page.getByRole("button", { name: "Simpan tanggal" }).click();
  await page.locator(".month-grid .closed").click();
  await expect(page.getByText("Warung tutup saat Nyepi.")).toBeVisible();
  await page.getByRole("link", { name: "Aula", exact: true }).click();
  const modal = page.getByRole("dialog");
  for (const name of ["Pertemuan dummy", "Benturan dummy"]) {
    await page.getByRole("button", { name: "Tambah reservasi aula" }).click();
    await modal.getByLabel("Nama pemesan").fill(name);
    await modal.getByLabel("Waktu mulai aula").fill(today + "T10:00");
    const end = modal.getByLabel("Waktu selesai aula");
    await end.fill(today + "T09:00");
    await modal.getByLabel("Rincian pesanan").fill("Acara dan konsumsi dummy");
    await modal.getByRole("button", { name: "Simpan draft" }).click();
    await expect(modal.getByText(/Waktu selesai harus/)).toBeVisible();
    await end.fill(today + "T11:30");
    await modal.getByRole("button", { name: "Simpan draft" }).click();
    const confirm = modal.getByRole("button", { name: "Konfirmasi pesanan" });
    if (name === "Pertemuan dummy") {
      await confirm.click();
      await expect(
        modal.getByText("Dikonfirmasi", { exact: true }),
      ).toBeVisible();
    } else {
      await expect(modal.getByText(/Jadwal aula bertabrakan/)).toBeVisible();
      await expect(confirm).toHaveCount(0);
    }
    await modal.getByRole("button", { name: "Tutup pesanan" }).click();
  }
  await expect(page.locator(".day-agenda button")).toHaveCount(2);
  await checkWidth(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await checkWidth(page);
  await page.getByRole("button", { name: /Pertemuan dummy/ }).click();
  await expect(modal.getByText("Selesai aula")).toBeVisible();
  await page.keyboard.press("Escape");
}
