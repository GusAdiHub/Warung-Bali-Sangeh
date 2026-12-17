import type { components } from "@/lib/schema";

export type Order = components["schemas"]["Order"];
export type Item = components["schemas"]["Item"];
export type Rayunan = components["schemas"]["RayunanComposition"];

export function variantOf(item: Item): Rayunan | null {
  const value = item.composition_snapshot;
  if (
    !value ||
    Array.isArray(value) ||
    Object.keys(value).some(
      (key) => !["main", "sides", "sambal", "extra", "notes"].includes(key),
    ) ||
    !Array.isArray(value.sides) ||
    !value.sides.every((side) => typeof side === "string") ||
    ![null, "Gurame", "Pepes gurame"].includes(value.main as string) ||
    ![value.extra, value.sambal, value.notes].every(
      (field) => field == null || typeof field === "string",
    )
  )
    return null;
  return value as Rayunan;
}

export function missingVariant(order: Order) {
  return (
    order.kind === "rayunan" &&
    (!order.items.length ||
      order.items.some((item) => {
        const variant = variantOf(item);
        return !variant?.main || !variant.extra;
      }))
  );
}

export type Status = Order["status"];
export type Kind = Order["kind"];
export type Staff = { csrf: string; owner: boolean; actor: string };
export const kinds = {
  regular: "Reguler",
  rayunan: "Rayunan",
  hall: "Aula",
  bazaar: "Bazar",
};
export const statuses = {
  draft: "Draft",
  confirmed: "Dikonfirmasi",
  in_progress: "Diproses",
  ready: "Siap diambil",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};
export const channels = { whatsapp: "WhatsApp", phone: "Telepon" };
export const base = "/api/v1/admin/orders";
export const detail = "/api/v1/admin/orders/{order_id}";
export const currency = (n: number | null) =>
  n === null
    ? "Belum diketahui"
    : new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
      }).format(n);
const zone = "Asia/Makassar";
export function displayTime(value: string | null) {
  if (!value) return "Belum dijadwalkan";
  return (
    new Intl.DateTimeFormat("id-ID", {
      timeZone: zone,
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(new Date(value)) + " WITA"
  );
}
export function localTime(value: string | null) {
  if (!value) return "";
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .format(new Date(value))
    .replace(" ", "T");
}
export function outsideHours(value: string) {
  const t = value.slice(11, 16);
  return !!t && (t < "08:00" || t > "21:00");
}
export function nextActions(order: Order, owner: boolean): Status[] {
  if (!owner && order.kind === "hall") return [];
  switch (order.status) {
    case "draft":
      return owner &&
        order.scheduled_at &&
        (order.details || order.items.length) &&
        !missingVariant(order) &&
        (order.kind !== "bazaar" ||
          order.agreement?.dates?.includes(
            localTime(order.scheduled_at).slice(0, 10),
          )) &&
        (order.kind !== "hall" || (order.hall_end && !order.hall_conflict)) &&
        !order.is_nyepi
        ? ["confirmed"]
        : [];
    case "confirmed":
      return ["in_progress"];
    case "in_progress":
      return order.kind === "hall" || order.kind === "bazaar"
        ? ["ready", "completed"]
        : ["ready"];
    case "ready":
      return ["completed"];
    default:
      return [];
  }
}
