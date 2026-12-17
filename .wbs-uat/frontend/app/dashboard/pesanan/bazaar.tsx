import { useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import {
  currency,
  displayTime,
  localTime,
  type Order,
  type Staff,
} from "./model";
import { read } from "./resource";

type Agreement = NonNullable<Order["agreement"]>;
type Entry = Order["redemptions"][number];
const dateLabel = (day: string) =>
  new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(day));

export function readAgreement(
  fields: FormData,
  schedule: string,
  amount: (key: string) => number | null,
  problems: Record<string, string>,
): Agreement | null {
  const organization = String(fields.get("organization") ?? "").trim();
  const terms = String(fields.get("terms") ?? "").trim() || null;
  const minimum_quantity = amount("minimum_quantity");
  if (
    minimum_quantity !== null &&
    (minimum_quantity > 2147483647 || problems.minimum_quantity)
  )
    problems.minimum_quantity =
      "Masukkan jumlah bulat dari 0 hingga 2.147.483.647.";
  const rates = {
    coupon_price: amount("coupon_price"),
    organization_share: amount("organization_share"),
    restaurant_share: amount("restaurant_share"),
  };
  const extra = fields.getAll("extraDate").map(String).filter(Boolean);
  if (
    !organization &&
    !terms &&
    !extra.length &&
    minimum_quantity === null &&
    Object.values(rates).every((v) => v === null)
  )
    return null;
  if (!organization)
    problems.organization = "Isi nama organisasi untuk menyimpan kesepakatan.";
  const dates = [schedule.slice(0, 10), ...extra].filter(Boolean);
  if (new Set(dates).size !== dates.length)
    problems.extraDate = "Tanggal penukaran tidak boleh berulang.";
  return { organization, terms, minimum_quantity, ...rates, dates };
}

const labels = {
  coupon_price: "Harga kupon (Rp)",
  organization_share: "Bagian organisasi per kupon (Rp)",
  restaurant_share: "Bagian restoran per kupon (Rp)",
  minimum_quantity: "Minimum sesuai kesepakatan",
};

export function AgreementFields({
  order,
  errors,
}: {
  order?: Order;
  errors: Record<string, string>;
}) {
  const agreement = order?.agreement;
  const other =
    agreement?.dates?.filter(
      (day) => day !== localTime(order?.scheduled_at ?? null).slice(0, 10),
    ) ?? [];
  const [count, setCount] = useState(other.length);
  const issue = (key: string) =>
    errors[key] && <small role="alert">{errors[key]}</small>;
  return (
    <fieldset>
      <legend>Kesepakatan bazar</legend>
      <p>
        Tanggal pada waktu penukaran termasuk dalam kesepakatan. Kosongkan nilai
        yang belum disepakati.
      </p>
      <div className="fields">
        <label>
          Nama organisasi
          <input name="organization" defaultValue={agreement?.organization} />
          {issue("organization")}
        </label>
        {Object.entries(labels).map(([key, label]) => (
          <label key={key}>
            {label}
            <input
              name={key}
              inputMode="numeric"
              defaultValue={agreement?.[key as keyof typeof labels] ?? ""}
            />
            {issue(key)}
          </label>
        ))}
      </div>
      <label>
        Ketentuan lain
        <textarea name="terms" rows={2} defaultValue={agreement?.terms ?? ""} />
      </label>
      {Array.from({ length: count }, (_, i) => (
        <label key={i}>
          Tanggal tambahan {i + 1}
          <input type="date" name="extraDate" defaultValue={other[i]} />
        </label>
      ))}
      {issue("extraDate")}
      <button
        type="button"
        className="secondary add-line"
        onClick={() => setCount(count + 1)}
      >
        Tambah tanggal penukaran
      </button>
    </fieldset>
  );
}

export function BazaarDetails({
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
  const { agreement: a, bazaar_summary: s, redemptions: entries } = order;
  if (!a || !s)
    return (
      <p className="warning">Kesepakatan bazar belum diisi oleh pemilik.</p>
    );
  const reversed = new Set(entries.map((r) => r.reversal_of));
  const money = (value: number | null) =>
    value === null ? "Belum dapat dihitung" : currency(value);
  return (
    <>
      <h3>Kesepakatan bazar</h3>
      <dl className="fields">
        <div>
          <dt>Organisasi</dt>
          <dd>{a.organization}</dd>
        </div>
        <div>
          <dt>Tanggal penukaran WITA</dt>
          <dd>{a.dates?.map(dateLabel).join(", ") || "Belum ditentukan"}</dd>
        </div>
        {Object.entries(labels).map(([key, label]) => {
          const value = a[key as keyof typeof labels];
          return (
            <div key={key}>
              <dt>{label.replace(" (Rp)", "")}</dt>
              <dd>
                {value == null
                  ? "Belum disepakati"
                  : key === "minimum_quantity"
                    ? value
                    : currency(value)}
              </dd>
            </div>
          );
        })}
      </dl>
      {a.terms && <p>{a.terms}</p>}
      <h3>Rekap penukaran</h3>
      <p>
        Kupon valid dihitung setelah koreksi. Pembagian hasil diselesaikan
        secara manual.
      </p>
      <dl className="fields bazaar-recap" aria-label="Rekap penukaran">
        <div>
          <dt>Kupon valid</dt>
          <dd>{s.valid_quantity}</dd>
        </div>
        <div>
          <dt>Bagian organisasi</dt>
          <dd>{money(s.organization_total)}</dd>
        </div>
        <div>
          <dt>Bagian restoran</dt>
          <dd>{money(s.restaurant_total)}</dd>
        </div>
      </dl>
      {entries.length > 0 && (
        <ol className="timeline" aria-label="Riwayat penukaran">
          {entries.map((r, i) => (
            <li key={r.id}>
              <strong>
                {r.reversal_of
                  ? "Koreksi batch #" +
                    (entries.findIndex((e) => e.id === r.reversal_of) + 1)
                  : "Batch #" + (i + 1)}{" "}
                · {r.quantity} kupon · {dateLabel(r.redemption_date)}
                {reversed.has(r.id) && " · Dikoreksi"}
              </strong>
              {r.physical_reference && (
                <p>Referensi fisik · {r.physical_reference}</p>
              )}
              <p>
                {r.recorded_by_name} · {displayTime(r.recorded_at)}
              </p>
              {r.reason && <p>Alasan · {r.reason}</p>}
              {owner && !r.reversal_of && !reversed.has(r.id) && (
                <button
                  className="quiet"
                  disabled={disabled}
                  onClick={() => open(r)}
                >
                  Koreksi batch #{i + 1}
                </button>
              )}
            </li>
          ))}
        </ol>
      )}
      {["confirmed", "in_progress", "ready"].includes(order.status) && (
        <button
          disabled={disabled}
          className="secondary"
          onClick={() => open()}
        >
          Catat penukaran
        </button>
      )}
    </>
  );
}

export function RedemptionForm({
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
    const text = (field: string) => String(fields.get(field) ?? "").trim();
    const params = {
      path: { order_id: order.id },
      header: { "X-CSRF-Token": staff.csrf },
    };
    const base = { version: order.version, idempotency_key: key };
    setError("");
    if (entry) {
      const reason = text("reason");
      if (!reason) return setError("Isi alasan koreksi batch.");
      save(() =>
        read(
          api.POST("/api/v1/admin/orders/{order_id}/redemptions/reversals", {
            params,
            body: { ...base, reversal_of: entry.id, reason },
          }),
        ),
      );
      return;
    }
    const quantity = Number(text("quantity"));
    if (
      !/^\d+$/.test(text("quantity")) ||
      quantity < 1 ||
      quantity > 2147483647
    )
      return setError(
        "Masukkan jumlah kupon bulat dari 1 hingga 2.147.483.647.",
      );
    save(() =>
      read(
        api.POST("/api/v1/admin/orders/{order_id}/redemptions", {
          params,
          body: {
            ...base,
            quantity,
            redemption_date: text("date"),
            physical_reference: text("reference") || null,
          },
        }),
      ),
    );
  }
  const dates = order.agreement?.dates ?? [];
  return (
    <form onSubmit={submit}>
      <strong>{order.agreement?.organization}</strong>
      {entry ? (
        <>
          <p>
            Keluarkan seluruh batch berisi {entry.quantity} kupon pada{" "}
            {dateLabel(entry.redemption_date)} dari rekap. Catatan awal tetap
            tersimpan.
          </p>
          <label>
            Alasan koreksi batch
            <textarea required name="reason" rows={3} />
          </label>
        </>
      ) : (
        <>
          <p>
            Catat hanya kupon yang benar-benar ditukarkan pada tanggal yang
            disepakati.
          </p>
          <label>
            Tanggal penukaran WITA
            <select
              name="date"
              required
              defaultValue={dates.length === 1 ? dates[0] : ""}
            >
              <option value="">Pilih tanggal</option>
              {dates.map((day) => (
                <option key={day} value={day}>
                  {dateLabel(day)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Jumlah kupon ditukar
            <input name="quantity" required inputMode="numeric" />
          </label>
          <label>
            Referensi kupon fisik (opsional)
            <input name="reference" />
          </label>
        </>
      )}
      {error && (
        <p role="alert" className="warning">
          {error}
        </p>
      )}
      <div className="controls">
        <button
          type="button"
          disabled={disabled}
          className="quiet"
          onClick={back}
        >
          Kembali
        </button>
        <button disabled={disabled} className={entry ? "danger" : "primary"}>
          {entry ? "Simpan koreksi batch" : "Simpan penukaran"}
        </button>
      </div>
    </form>
  );
}
