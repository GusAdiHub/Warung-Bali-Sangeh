import { useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { currency, displayTime, type Order, type Staff } from "./model";
import { read } from "./resource";

type Entry = Order["payments"][number];
const methods = { cash: "Tunai", qris: "QRIS", transfer: "Transfer" };
const purposes = { dp: "DP", settlement: "Pelunasan" };

function description(entry: Entry) {
  return [
    entry.purpose ? purposes[entry.purpose] : "Pembayaran",
    currency(entry.amount),
    methods[entry.method],
  ].join(" · ");
}

export function Payments({
  order,
  owner,
  disabled,
  open,
}: {
  order: Order;
  owner: boolean;
  disabled: boolean;
  open: (entry?: Entry) => void;
}) {
  const reversed = new Set(order.payments.map((p) => p.reversal_of));
  const cancelled = order.status === "cancelled";
  return (
    <>
      <h3>Pembayaran</h3>
      <dl className="fields">
        <div>
          <dt>Total</dt>
          <dd>{currency(order.total)}</dd>
        </div>
        <div>
          <dt>Target DP</dt>
          <dd>{currency(order.dp_target)}</dd>
        </div>
        <div>
          <dt>Terbayar setelah koreksi</dt>
          <dd>{currency(order.paid)}</dd>
        </div>
        {order.remaining !== null && (
          <div>
            <dt>Sisa tagihan</dt>
            <dd>
              {currency(order.remaining)}
              {order.remaining === 0 && order.paid > 0 && " · Lunas"}
            </dd>
          </div>
        )}
      </dl>
      {cancelled ? (
        <p>
          Pesanan dibatalkan. Riwayat tetap tersimpan tanpa pengembalian uang
          otomatis.
        </p>
      ) : (
        order.total === null && (
          <p>
            Jumlah tagihan belum diketahui. Total diperlukan untuk mencatat
            pembayaran.
          </p>
        )
      )}
      {order.payments.length > 0 && (
        <ol className="timeline" aria-label="Riwayat pembayaran">
          {order.payments.map((entry, index) => (
            <li key={entry.id}>
              <strong>
                {entry.reversal_of
                  ? "Koreksi #" +
                    (order.payments.findIndex(
                      (p) => p.id === entry.reversal_of,
                    ) +
                      1)
                  : "#" + (index + 1)}{" "}
                · {description(entry)}
                {reversed.has(entry.id) && " · Dikoreksi"}
              </strong>
              <p>
                {displayTime(entry.recorded_at)} · {entry.recorded_by_name}
              </p>
              {entry.reason && <p>Alasan koreksi: {entry.reason}</p>}
              {owner && !entry.reversal_of && !reversed.has(entry.id) && (
                <button
                  className="quiet"
                  disabled={disabled}
                  onClick={() => open(entry)}
                >
                  Koreksi pembayaran #{index + 1}
                </button>
              )}
            </li>
          ))}
        </ol>
      )}
      {order.remaining !== null && order.remaining > 0 && (
        <button
          className="secondary"
          disabled={disabled}
          onClick={() => open()}
        >
          Catat pembayaran
        </button>
      )}
    </>
  );
}

export function PaymentForm({
  order,
  staff,
  entry,
  disabled,
  save,
  back,
}: {
  order: Order;
  staff: Staff;
  entry?: Entry;
  disabled: boolean;
  save: (request: () => Promise<Order>) => void;
  back: () => void;
}) {
  const [key] = useState(() => crypto.randomUUID());
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const params = {
      path: { order_id: order.id },
      header: { "X-CSRF-Token": staff.csrf },
    };
    const base = { version: order.version, idempotency_key: key };
    setError("");
    if (entry) {
      const reason = String(fields.get("reason") ?? "").trim();
      if (!reason) return setError("Isi alasan koreksi.");
      save(() =>
        read(
          api.POST("/api/v1/admin/orders/{order_id}/payments/reversals", {
            params,
            body: { ...base, reversal_of: entry.id, reason },
          }),
        ),
      );
      return;
    }
    const raw = String(fields.get("amount") ?? "").trim();
    const amount = Number(raw);
    const method = fields.get("method") as Entry["method"];
    const purpose = fields.get("purpose") as NonNullable<Entry["purpose"]>;
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(amount) || amount < 1)
      return setError("Masukkan nominal rupiah bulat lebih dari nol.");
    if (order.remaining === null || amount > order.remaining)
      return setError("Nominal melebihi sisa tagihan.");
    if (purpose === "settlement" && amount !== order.remaining)
      return setError("Nominal pelunasan harus sama dengan sisa tagihan.");
    save(() =>
      read(
        api.POST("/api/v1/admin/orders/{order_id}/payments", {
          params,
          body: { ...base, amount, method, purpose },
        }),
      ),
    );
  }
  return (
    <form onSubmit={submit}>
      <strong>{order.customer_name}</strong>
      {entry ? (
        <>
          <p>
            {description(entry)} · {displayTime(entry.recorded_at)} ·{" "}
            {entry.recorded_by_name}
          </p>
          <p>
            Koreksi mengeluarkan seluruh nominal ini dari perhitungan. Catatan
            asli disimpan dan uang tidak dikembalikan otomatis.
          </p>
          <label>
            Alasan koreksi
            <textarea name="reason" rows={3} required />
          </label>
        </>
      ) : (
        <>
          <p>
            Sisa tagihan {currency(order.remaining)}. Catat hanya uang yang
            sudah diterima.
          </p>
          <div className="fields">
            <label>
              Jenis pembayaran
              <select name="purpose" required defaultValue="">
                <option value="">Pilih jenis</option>
                {Object.entries(purposes).map(([key, name]) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Metode pembayaran
              <select name="method" required defaultValue="">
                <option value="">Pilih metode</option>
                {Object.entries(methods).map(([key, name]) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Nominal diterima (Rp)
            <input name="amount" inputMode="numeric" required />
          </label>
        </>
      )}
      {error && (
        <p className="warning" role="alert">
          {error}
        </p>
      )}
      <div className="controls">
        <button
          type="button"
          className="quiet"
          onClick={back}
          disabled={disabled}
        >
          Kembali
        </button>
        <button className={entry ? "danger" : "primary"} disabled={disabled}>
          {entry ? "Simpan koreksi pembayaran" : "Simpan pembayaran"}
        </button>
      </div>
    </form>
  );
}
