import { expect, test, type Page } from "@playwright/test";

async function signIn(
  page: Page,
  role: "owner" | "cashier" | "bazaar",
  path = "/dashboard/pesanan",
) {
  await page.goto(path);
  await page.getByLabel("Nama pengguna").fill("dummy_" + role);
  await page.getByLabel("Kata sandi").fill(process.env.WBS_E2E_PASSWORD!);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(
    page.getByRole("heading", {
      name: path === "/dashboard" ? "Ringkasan" : "Pesanan",
      exact: true,
    }),
  ).toBeVisible();
}

async function checkFit(page: Page) {
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth &&
        Array.from(document.querySelectorAll("dialog[open]")).every(
          (el) => el.scrollWidth <= el.clientWidth,
        ),
    ),
  ).toBeTruthy();
}

for (const width of [1440, 390]) {
  test(`pesanan manual dari formulir sampai status terminal pada ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 960 });
    const owner = width === 1440;
    await signIn(page, owner ? "owner" : "cashier", "/dashboard");
    if (owner) {
      await page.getByRole("link", { name: "Tambah pesanan" }).click();
    } else {
      await page.getByRole("button", { name: "Buka navigasi" }).click();
      await page.getByRole("link", { name: "Pesanan", exact: true }).click();
      await page.getByRole("button", { name: "Tambah pesanan" }).click();
    }
    const modal = page.getByRole("dialog", { name: "Pesanan", exact: true });
    const name = "Uji papan " + width;
    const submit = modal.getByRole("button", { name: "Simpan draft" });
    await submit.click();
    await expect(modal.getByText("Isi nama pemesan.")).toBeVisible();
    await modal.getByLabel("Nama pemesan").fill(name);
    await modal.getByLabel("Asal pesanan").selectOption("whatsapp");
    await modal.getByLabel("Waktu pengambilan").fill("2020-01-02T00:15");
    await expect(modal.getByText(/Di luar jam buka/)).toBeVisible();
    await modal.getByRole("button", { name: "Tambah item" }).click();
    await modal.getByLabel("Nama item").fill("Paket dummy");
    const notes = modal.getByRole("textbox", {
      name: "Catatan pesanan (opsional)",
      exact: true,
    });
    await notes.fill("Goreng kering");
    await expect(notes).toHaveValue("Goreng kering");
    await modal.getByLabel("Jumlah").fill("0");
    await modal.getByLabel("Total (Rp)").fill("-1");
    await submit.click();
    await expect(modal.getByText(/Jumlah harus/)).toBeVisible();
    await expect(modal.getByText(/Masukkan rupiah/)).toBeVisible();
    await modal.getByLabel("Jumlah").fill("2");
    await modal.getByLabel("Total (Rp)").clear();
    await checkFit(page);
    await submit.click();
    await expect(modal.getByText("Pesanan tersimpan.")).toBeVisible();
    await expect(modal.getByText("2 × Paket dummy")).toBeVisible();
    await expect(
      modal.getByText("Goreng kering", { exact: true }),
    ).toBeVisible();
    await expect(
      modal.getByText("Belum diketahui", { exact: true }),
    ).toHaveCount(2);
    await checkFit(page);
    await page.reload();
    await expect(modal).not.toBeVisible();
    await page.getByLabel("Cari pemesan").fill(name);
    await page.getByLabel("Tanggal WITA").fill("2020-01-02");
    await page
      .getByRole("combobox", { name: "Jenis", exact: true })
      .selectOption("regular");
    await page
      .getByRole("combobox", { name: "Status", exact: true })
      .selectOption("draft");
    await page.getByRole("button", { name: "Cari", exact: true }).click();
    await expect(page.getByText("1–1 dari 1 pesanan")).toBeVisible();
    const row = page.locator("tbody tr").filter({ hasText: name });
    await expect(row).toContainText("Terlambat");
    await expect(row).toContainText("00.15");
    await checkFit(page);
    const detailButton = row.getByRole("button");
    await detailButton.press("Enter");
    await expect(
      modal.getByRole("heading", { name: "Detail pesanan" }),
    ).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(detailButton).toBeFocused();
    await detailButton.press("Enter");
    await modal.getByRole("button", { name: "Edit draft" }).click();
    await modal.getByLabel("Jumlah").fill("3");
    await modal.getByRole("button", { name: "Simpan perubahan" }).click();
    await expect(modal.getByText("3 × Paket dummy")).toBeVisible();
    if (owner) {
      await expect(modal.getByText("Draft diperbarui")).toBeVisible();
      await expect(
        modal.getByRole("button", { name: "Tandai selesai" }),
      ).toHaveCount(0);
      for (const label of [
        "Konfirmasi pesanan",
        "Mulai proses",
        "Tandai siap diambil",
        "Tandai selesai",
      ]) {
        await modal.getByRole("button", { name: label }).click();
      }
      await expect(modal.getByText("Selesai", { exact: true })).toBeVisible();
      await expect(modal.getByText("Status berubah · Selesai")).toBeVisible();
    } else {
      await expect(modal.getByText("Riwayat perubahan")).toHaveCount(0);
      await expect(
        modal.getByRole("button", { name: "Konfirmasi pesanan" }),
      ).toHaveCount(0);
      await modal.getByRole("button", { name: "Batalkan pesanan" }).click();
      await modal.getByRole("button", { name: "Ya, batalkan pesanan" }).click();
      await expect(modal.getByText("Isi alasan pembatalan.")).toBeVisible();
      await modal.getByLabel("Alasan pembatalan").fill("Alasan dummy");
      await modal.getByRole("button", { name: "Ya, batalkan pesanan" }).click();
      await expect(modal.getByText("Alasan dummy")).toBeVisible();
    }
    await expect(modal.getByText("Terlambat")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(page.getByText(/Tidak ada pesanan yang cocok/)).toBeVisible();
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(row).toContainText(owner ? "Selesai" : "Dibatalkan");
    await expect(row).not.toContainText("Terlambat");
  });
}

test("konflik versi mempertahankan perubahan yang lebih baru", async ({
  page,
}) => {
  await signIn(page, "owner");
  const button = page.getByRole("button", {
    name: "Detail pesanan Pemesan Dummy",
  });
  await button.click();
  await page.getByRole("button", { name: "Edit draft" }).click();
  await page.getByLabel("Catatan internal staf (opsional)").fill("Draft lokal");
  const other = await page.context().newPage();
  await other.goto("/dashboard/pesanan");
  await other
    .getByRole("button", { name: "Detail pesanan Pemesan Dummy" })
    .click();
  await other.getByRole("button", { name: "Edit draft" }).click();
  await other
    .getByLabel("Catatan internal staf (opsional)")
    .fill("Catatan terbaru");
  await other.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(other.getByText("Pesanan tersimpan.")).toBeVisible();
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "sudah berubah",
  );
  await expect(page.getByLabel("Catatan internal staf (opsional)")).toHaveValue(
    "Draft lokal",
  );
  await page.getByRole("button", { name: "Muat ulang pesanan" }).click();
  await expect(page.getByText("Catatan terbaru")).toBeVisible();
});

test("daftar memuat, gagal, mencoba lagi, dan berpindah halaman", async ({
  page,
}) => {
  let resume!: () => void;
  const wait = new Promise<void>((resolve) => {
    resume = resolve;
  });
  let unavailable = true;
  await page.route("**/api/v1/admin/orders?*", async (route) => {
    if (unavailable) {
      await wait;
      return route.fulfill({ status: 503, json: { detail: "Gangguan uji" } });
    }
    const start = Number(
      new URL(route.request().url()).searchParams.get("offset"),
    );
    return route.fulfill({
      json: {
        count: 11,
        orders: Array.from({ length: start === 0 ? 10 : 1 }, (_, i) => ({
          id: String(start + i),
          customer_name: "Uji halaman " + (start + i + 1),
          kind: "regular",
          status: "draft",
          scheduled_at: null,
          overdue: false,
        })),
      },
    });
  });
  await signIn(page, "cashier");
  await expect(page.getByText("Memuat data…")).toBeVisible();
  resume();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Gangguan uji",
  );
  unavailable = false;
  await page.getByRole("button", { name: "Coba lagi" }).click();
  await expect(page.getByText("1–10 dari 11 pesanan")).toBeVisible();
  await page.getByRole("button", { name: "Halaman berikutnya" }).click();
  await expect(page.getByText("Uji halaman 11")).toBeVisible();
  await page.getByRole("button", { name: "Halaman sebelumnya" }).click();
  await expect(page.getByText("1–10 dari 11 pesanan")).toBeVisible();
});

test("Rayunan menyimpan dua varian independen dan hanya untuk pengambilan", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await signIn(page, "owner");
  await page.getByRole("button", { name: "Tambah pesanan" }).click();
  const modal = page.getByRole("dialog", { name: "Pesanan", exact: true });
  await modal.getByLabel("Nama pemesan").fill("Contoh Rayunan");
  await modal.getByLabel("Jenis pesanan").selectOption("rayunan");
  await expect(modal.getByText(/Ambil di warung saja/)).toBeVisible();
  await modal.getByLabel("Waktu pengambilan").fill("2040-01-01T10:00");
  const add = modal.getByRole("button", { name: "Tambah varian" });
  await add.click();
  const first = modal.getByRole("group", { name: "Varian 1", exact: true });
  await first.getByLabel("Nama varian").fill("Paket A");
  await first.getByLabel("Olahan gurame").selectOption("Gurame");
  await first.getByLabel("Sambal").fill("Matah");
  await first.getByLabel("Satu menu tambahan").fill("Udang");
  await first.getByLabel("Harga per paket").fill("25000");
  await first.getByLabel("Tomat").uncheck();
  await checkFit(page);
  await add.click();
  const second = modal.getByRole("group", { name: "Varian 2", exact: true });
  await second.getByLabel("Nama varian").fill("Paket B");
  await second.getByLabel("Olahan gurame").selectOption("Pepes gurame");
  await second.getByLabel("Satu menu tambahan").fill("Yuyu");
  await second.getByLabel("Sambal").fill("Terpisah");
  await second.getByLabel("Catatan varian").fill("Tanpa timun");
  await second.getByLabel("Timun").uncheck();
  await second.getByLabel("Jumlah paket").fill("0");
  await second.getByLabel("Harga per paket").fill("30000");
  const save = modal.getByRole("button", { name: "Simpan draft" });
  await save.click();
  await expect(second.getByRole("alert")).toHaveText(
    "Jumlah harus bilangan bulat positif.",
  );
  await second.getByLabel("Jumlah paket").fill("3");
  await save.click();
  await expect(modal.getByText("Pesanan tersimpan.")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  const open = page.getByRole("button", {
    name: "Detail pesanan Contoh Rayunan",
  });
  await open.click();
  const a = modal.locator(".variant-summary").filter({ hasText: "Paket A" });
  const b = modal.locator(".variant-summary").filter({ hasText: "Paket B" });
  await expect(a).toContainText("1 × Paket A");
  await expect(a).toContainText("25.000");
  await expect(a).toContainText("Olahan: Gurame · Sambal: Matah");
  await expect(a).toContainText("Tambahan: Udang");
  await expect(a).not.toContainText("Tomat");
  await expect(b).toContainText("3 × Paket B");
  await expect(b).toContainText("30.000");
  await expect(b).toContainText("Pepes gurame");
  await expect(b).toContainText("Tambahan: Yuyu");
  await expect(b).toContainText("Tanpa timun");
  await expect(b).toContainText("Tomat");
  await checkFit(page);
  await modal.getByRole("button", { name: "Edit draft" }).click();
  const editB = modal
    .locator(".variant")
    .filter({ has: page.locator('input[value="Paket B"]') });
  await editB.getByLabel("Sambal").fill("Tanpa sambal");
  await checkFit(page);
  await modal.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(b).toContainText("Tanpa sambal");
  await expect(a).toContainText("Sambal: Matah");
  await expect(modal.getByText("Perubahan: varian Rayunan")).toBeVisible();
});

test("DP, pelunasan, koreksi dan pembatalan menyimpan riwayat", async ({
  page,
}) => {
  await signIn(page, "owner");
  await page.getByRole("button", { name: "Tambah pesanan" }).click();
  const modal = page.getByRole("dialog");
  const click = (name: string) =>
    modal.getByRole("button", { name, exact: true }).click();
  await modal.getByLabel("Nama pemesan").fill("Uji ledger dummy");
  await modal.getByLabel("Total (Rp)").fill("100000");
  await modal.getByLabel("Target DP (Rp)").fill("50000");
  await click("Simpan draft");
  const balance = modal
    .locator("div")
    .filter({ has: page.locator("dt", { hasText: "Sisa tagihan" }) })
    .last();
  await click("Catat pembayaran");
  await modal.getByLabel("Jenis pembayaran").selectOption("dp");
  await modal.getByLabel("Metode pembayaran").selectOption("qris");
  await modal.getByLabel("Nominal diterima").fill("100001");
  await click("Simpan pembayaran");
  await expect(modal.getByRole("alert")).toContainText("melebihi");
  await modal.getByLabel("Nominal diterima").fill("50000");
  await click("Simpan pembayaran");
  await expect(balance).toContainText(/Rp\s*50.000/);
  const ledger = modal.getByRole("list", { name: "Riwayat pembayaran" });
  await expect(ledger).toContainText("QRIS");
  await checkFit(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await click("Catat pembayaran");
  await modal.getByLabel("Jenis pembayaran").selectOption("settlement");
  await modal.getByLabel("Metode pembayaran").selectOption("transfer");
  await modal.getByLabel("Nominal diterima").fill("50000");
  await checkFit(page);
  await click("Simpan pembayaran");
  await expect(balance).toContainText("Lunas");
  await expect(ledger).toContainText("Pelunasan");
  await click("Koreksi pembayaran #2");
  await modal.getByLabel("Alasan koreksi").fill("Keliru mencatat transfer");
  await click("Simpan koreksi pembayaran");
  await expect(balance).toContainText(/Rp\s*50.000/);
  await expect(ledger).toContainText("Keliru mencatat transfer");
  await checkFit(page);
  await click("Batalkan pesanan");
  await modal.getByLabel("Alasan pembatalan").fill("Pelanggan batal");
  await click("Ya, batalkan pesanan");
  await expect(
    modal.getByText("Pelanggan batal", { exact: true }),
  ).toBeVisible();
  await expect(ledger.getByRole("listitem")).toHaveCount(3);
  await expect(ledger).toContainText("DP");
  await expect(modal.getByText("Catat pembayaran")).toHaveCount(0);
  await expect(modal.getByText(/· Lunas/)).toHaveCount(0);
  await checkFit(page);
});

test("Bazar menyimpan kesepakatan dan menghitung penukaran bersih", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await signIn(page, "bazaar");
  await page.getByRole("link", { name: "Bazar", exact: true }).click();
  await page.getByRole("button", { name: "Tambah bazar" }).click();
  const modal = page.getByRole("dialog");
  const click = (name: string) =>
    modal.getByRole("button", { name, exact: true }).click();
  await modal.getByLabel("Nama pemesan").fill("Panitia uji bazar");
  await modal.getByLabel("Waktu penukaran").fill("2043-02-12T10:00");
  await modal.getByLabel("Rincian pesanan").fill("Paket dummy");
  await modal.getByLabel("Nama organisasi").fill("Organisasi dummy");
  await modal.getByLabel("Minimum sesuai kesepakatan").fill("300");
  await click("Tambah tanggal penukaran");
  await modal.getByLabel("Tanggal tambahan 1").fill("2043-02-13");
  await click("Simpan draft");
  await expect(modal.getByText("Belum dapat dihitung")).toHaveCount(2);
  await click("Edit draft");
  await modal.getByLabel("Harga kupon").fill("50000");
  await modal.getByLabel("Bagian organisasi per kupon").fill("22500");
  await modal.getByLabel("Bagian restoran per kupon").fill("27000");
  await click("Simpan perubahan");
  await click("Konfirmasi pesanan");
  await click("Catat penukaran");
  await modal.getByLabel("Tanggal penukaran WITA").selectOption("2043-02-13");
  await modal.getByLabel("Jumlah kupon ditukar").fill("0");
  await click("Simpan penukaran");
  await expect(modal.getByRole("alert")).toContainText("jumlah kupon");
  await modal.getByLabel("Jumlah kupon ditukar").fill("150");
  await modal.getByLabel("Referensi kupon fisik").fill("Berkas dummy");
  await click("Simpan penukaran");
  const recap = modal.locator('dl[aria-label="Rekap penukaran"]');
  await expect(recap).toContainText(/Rp\s*3\.375\.000/);
  await expect(recap).toContainText(/Rp\s*4\.050\.000/);
  await checkFit(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await page
    .getByRole("button", { name: "Detail pesanan Panitia uji bazar" })
    .click();
  await expect(recap).toContainText("150");
  await checkFit(page);
  await click("Koreksi batch #1");
  await modal.getByLabel("Alasan koreksi batch").fill("Batch keliru");
  await click("Simpan koreksi batch");
  await expect(recap).toContainText(/Rp\s*0/);
  await expect(
    modal
      .getByRole("list", { name: "Riwayat penukaran" })
      .getByRole("listitem"),
  ).toHaveCount(2);
  await checkFit(page);
});
