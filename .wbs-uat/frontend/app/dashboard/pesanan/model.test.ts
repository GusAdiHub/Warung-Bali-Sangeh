import { expect, test } from "vitest";
import { currency, localTime, outsideHours } from "./model";

test("jam formulir mengikuti pergantian hari WITA", () => {
  expect(localTime("2026-12-31T16:00:00Z")).toBe("2027-01-01T00:00");
  expect(localTime(null)).toBe("");
  expect(outsideHours("2026-01-01T07:59")).toBe(true);
  expect(outsideHours("2026-01-01T08:00")).toBe(false);
  expect(outsideHours("2026-01-01T21:00")).toBe(false);
  expect(outsideHours("2026-01-01T21:01")).toBe(true);
});
test("harga yang belum diketahui dibedakan dari nol rupiah", () => {
  expect(currency(null)).toBe("Belum diketahui");
  expect(currency(0)).toMatch(/^Rp\s*0$/);
});
