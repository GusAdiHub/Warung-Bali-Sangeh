import { expect, test } from "@playwright/test";

test("Pemilik mengelola foto, kategori, menu dan konten terverifikasi", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("/dashboard");
  await page.getByLabel("Nama pengguna").fill("dummy_cms");
  await page.getByLabel("Kata sandi").fill(process.env.WBS_E2E_PASSWORD!);
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const click = (name: string) => button(name).click();
  const modal = page.getByRole("dialog");
  const list = page.locator(".cms-items");
  const checkWidth = async () =>
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          Array.from(document.querySelectorAll("dialog[open]")).every(
            (el) => el.scrollWidth <= el.clientWidth,
          ),
      ),
    ).toBeTruthy();
  await click("Masuk");
  await page.getByRole("link", { name: "Menu & Konten" }).click();
  await click("Media");
  await click("Unggah foto");
  const img = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 60;
    canvas.height = 40;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#33503d";
    ctx.fillRect(0, 0, 60, 40);
    ctx.fillStyle = "#e3c58d";
    ctx.fillRect(10, 10, 40, 20);
    return canvas.toDataURL().split(",")[1];
  });
  await modal.getByLabel("File foto").setInputFiles({
    name: "contoh.png",
    mimeType: "image/png",
    buffer: Buffer.from(img, "base64"),
  });
  await modal.getByLabel("Teks alternatif").fill("Gambar uji dummy");
  await click("Simpan foto");
  await expect(page.getByText("Foto tersimpan di Media.")).toBeVisible();
  await expect(page.getByAltText("Gambar uji dummy")).toHaveJSProperty(
    "naturalWidth",
    60,
  );
  await click("Kategori");
  await click("Tambah kategori");
  await modal.getByLabel("Nama kategori").fill("Paket contoh");
  await click("Simpan draft");
  await list.getByText("Paket contoh").click();
  await expect(button("Terbitkan")).toBeDisabled();
  await modal.getByRole("checkbox").check();
  await click("Terbitkan");
  await expect(list.getByText("Terbit", { exact: true })).toBeVisible();
  await click("Menu");
  await click("Tambah menu");
  await modal.getByLabel("Nama menu").fill("Paket ayam uji dummy");
  await modal.getByLabel("Kategori").selectOption({ label: "Paket contoh" });
  await modal.getByLabel("Jenis menu").selectOption("package");
  await modal.getByLabel("Isian paket 1").fill("Nasi dummy");
  await click("Tambah isian");
  await modal.getByLabel("Isian paket 2").fill("Sambal dummy");
  await click("Tambah isian");
  await click("Hapus isian 3");
  await expect(modal.getByLabel("Isian paket 3")).toHaveCount(0);
  await modal.getByLabel("Tampilkan harga").check();
  await click("Simpan draft");
  await expect(modal.getByRole("alert")).toContainText("Lengkapi harga");
  await modal.getByLabel("Harga (Rp)").fill("25000");
  await modal.getByLabel("Tersedia").check();
  await modal
    .getByRole("combobox", { name: "Foto", exact: true })
    .selectOption({ label: "Gambar uji dummy" });
  await click("Simpan draft");
  const publicPage = await page.context().newPage();
  await publicPage.goto("/");
  await expect(
    publicPage.getByRole("heading", { name: "Menu", exact: true }),
  ).toBeVisible();
  await expect(publicPage.getByText("Paket ayam uji dummy")).toHaveCount(0);
  await list.getByText("Paket ayam uji dummy").click();
  await expect(
    modal.getByText("Isi paket · Nasi dummy, Sambal dummy"),
  ).toBeVisible();
  await expect(modal.getByText(/25\.000/)).toBeVisible();
  await modal.getByRole("checkbox").check();
  await click("Terbitkan");
  await expect(list.getByText("Terbit", { exact: true })).toBeVisible();
  await checkWidth();
  await publicPage.reload();
  const card = publicPage
    .locator("#menu article")
    .filter({ hasText: "Paket ayam uji dummy" });
  await expect(card).toContainText(/25\.000/);
  await expect(card.getByAltText("Gambar uji dummy")).toHaveJSProperty(
    "naturalWidth",
    60,
  );
  const orderPage = await page.context().newPage();
  await orderPage.setViewportSize({ width: 390, height: 844 });
  await orderPage.goto("/dashboard/pesanan");
  await orderPage.getByRole("button", { name: "Tambah pesanan" }).click();
  const order = orderPage.getByRole("dialog", { name: "Pesanan", exact: true });
  await order.getByLabel("Nama pemesan").fill("Pesanan katalog dummy");
  const search = order.getByRole("combobox", {
    name: "Cari makanan atau paket",
  });
  await search.fill("tidak ada di katalog dummy");
  await expect(
    order.getByText("Menu belum ditemukan.", { exact: false }),
  ).toBeVisible();
  await search.fill("AYAM");
  const match = order.getByRole("option", { name: /Paket ayam uji dummy/ });
  await expect(match).toBeVisible();
  await expect(match).toContainText(/Rp\s*25\.000/);
  await search.press("Escape");
  await expect(order.getByRole("listbox")).toHaveCount(0);
  await expect(search).toHaveValue("AYAM");
  await search.click();
  await expect(match).toBeVisible();
  await search.press("ArrowDown");
  await expect(match).toHaveAttribute("aria-selected", "true");
  await search.press("Enter");
  await expect(search).toHaveValue("");
  await expect(search).toBeFocused();
  await expect(order.getByRole("listbox")).toHaveCount(0);
  await expect(order.getByText(/Harga satuan · Rp\s*25\.000/)).toBeVisible();
  await expect(
    order.getByText("Paket ayam uji dummy ditambahkan."),
  ).toBeVisible();
  await expect(order.getByText("Nasi dummy, Sambal dummy")).toBeVisible();
  const total = order.getByLabel("Total (Rp)");
  const dp = order.getByLabel("Target DP (Rp)");
  await expect(total).toHaveValue("25000");
  await expect(dp).toHaveValue("12500");
  await order.getByLabel("Jumlah", { exact: true }).fill("2");
  await expect(total).toHaveValue("50000");
  await expect(dp).toHaveValue("25000");
  await order.getByRole("button", { name: "Tambah item manual" }).click();
  await expect(total).toHaveValue("");
  await expect(dp).toHaveValue("");
  await order.getByLabel("Harga satuan (Rp)").fill("10001");
  await expect(total).toHaveValue("60001");
  await expect(dp).toHaveValue("");
  await total.fill("60000");
  await expect(dp).toHaveValue("30000");
  await order.getByRole("button", { name: "Hapus item 2" }).click();
  await expect(total).toHaveValue("50000");
  await expect(dp).toHaveValue("25000");
  const useDeposit = order.getByRole("checkbox", { name: "Pakai DP" });
  await useDeposit.uncheck();
  await expect(dp).toHaveCount(0);
  await expect(total).toHaveValue("50000");
  await order.getByRole("button", { name: "Simpan draft" }).click();
  await expect(order.getByText("2 × Paket ayam uji dummy")).toBeVisible();
  await expect(order.getByText("Nasi dummy, Sambal dummy")).toBeVisible();
  await order.getByRole("button", { name: "Edit draft" }).click();
  await expect(useDeposit).not.toBeChecked();
  await order.getByLabel("Jumlah", { exact: true }).fill("3");
  await expect(total).toHaveValue("75000");
  await expect(dp).toHaveCount(0);
  await useDeposit.check();
  await expect(dp).toHaveValue("37500");
  await orderPage.close();
  await page.setViewportSize({ width: 390, height: 844 });
  await checkWidth();
  await page.reload();
  await list.getByText("Paket ayam uji dummy").click();
  await checkWidth();
  await click("Arsipkan");
  await click("Ya, arsipkan");
  await expect(list.getByText("Diarsipkan")).toBeVisible();
  await publicPage.reload();
  await expect(
    publicPage.getByRole("heading", { name: "Menu", exact: true }),
  ).toBeVisible();
  await expect(card).toHaveCount(0);
  await click("Konten");
  await click("Tambah konten");
  await modal
    .getByRole("combobox", { name: "Bagian", exact: true })
    .selectOption("hours");
  await modal.getByLabel("Judul").fill("Jam contoh");
  await modal.getByLabel("Isi konten").fill("Jam operasional dummy");
  await checkWidth();
  await click("Simpan draft");
  await list.getByText("Jam contoh").click();
  await expect(modal.getByText("Jam operasional dummy")).toBeVisible();
  await modal.getByRole("checkbox").check();
  await button("Terbitkan").click();
  await publicPage.reload();
  await expect(
    publicPage.locator("footer").getByText("Jam operasional dummy"),
  ).toBeVisible();
  await list.getByText("Jam contoh").click();
  await click("Tarik publikasi");
  await expect(page.getByText(/Publikasi ditarik/)).toBeVisible();
  await publicPage.reload();
  await expect(
    publicPage.getByRole("heading", { name: "Menu", exact: true }),
  ).toBeVisible();
  await expect(publicPage.getByText("Jam operasional dummy")).toHaveCount(0);

  await click("Tambah konten");
  await modal
    .getByRole("combobox", { name: "Bagian", exact: true })
    .selectOption("contact");
  await modal.getByLabel("Judul").fill("Kontak uji");
  await modal.getByLabel("Nomor WhatsApp").fill("12025550123");
  await modal.getByLabel("Nomor telepon").fill("12025550124");
  await click("Simpan draft");
  await publicPage.reload();
  await expect(
    publicPage.getByRole("heading", { name: "Menu", exact: true }),
  ).toBeVisible();
  await expect(
    publicPage.locator('a[href="https://wa.me/12025550123"]'),
  ).toHaveCount(0);
  await list.getByText("Kontak uji").click();
  await modal.getByRole("checkbox").check();
  await click("Terbitkan");
  await expect(list.getByText("Terbit", { exact: true })).toBeVisible();
  await publicPage.reload();
  await expect(
    publicPage
      .locator("header")
      .getByRole("link", { name: "WhatsApp", exact: true }),
  ).toHaveAttribute("href", "https://wa.me/12025550123");
  await expect(
    publicPage.getByRole("link", { name: "Telepon +12025550124" }),
  ).toHaveAttribute("href", "tel:+12025550124");
  await publicPage.setViewportSize({ width: 390, height: 844 });
  expect(
    await publicPage.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
});
