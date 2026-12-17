import { useId, useRef, useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import type { components } from "@/lib/schema";
import {
  base,
  detail,
  channels,
  kinds,
  localTime,
  outsideHours,
  currency,
  variantOf,
  type Kind,
  type Order,
  type Staff,
} from "./model";
import { read } from "./resource";
import { AgreementFields, readAgreement } from "./bazaar";
import { VariantFields, readVariant } from "./rayunan";
import CatalogSearch, { type CatalogMatch } from "./catalog-search";

type Item = components["schemas"]["Item"];
type Line = {
  key: string;
  existing?: Item;
  catalog?: CatalogMatch;
  quantity?: string;
  price?: string;
};

function rupiah(value: string) {
  return /^\d+$/.test(value) && Number.isSafeInteger(Number(value))
    ? Number(value)
    : null;
}

function itemTotal(lines: Line[]) {
  if (!lines.length) return "";
  let sum = 0;
  for (const line of lines) {
    const quantity = rupiah(
      line.quantity ?? String(line.existing?.quantity ?? 1),
    );
    const price = line.existing
      ? line.existing.unit_price_snapshot
      : line.catalog
        ? line.catalog.price
        : rupiah(line.price ?? "");
    if (!quantity || quantity > 2147483647 || price == null) return "";
    sum += quantity * price;
    if (!Number.isSafeInteger(sum)) return "";
  }
  return String(sum);
}

type Props = {
  newKind?: Kind;
  staff: Staff;
  order?: Order;
  correcting: boolean;
  back: () => void;
  save: (request: () => Promise<Order>) => void;
  disabled: boolean;
};
const hints = {
  regular: "Contoh: goreng kering atau sambal dipisah",
  hall: "Kebutuhan ruang dan konsumsi",
  bazaar: "Nama organisasi dan rincian kesepakatan",
  rayunan: "Rincian paket untuk diambil di warung",
};

export default function OrderForm({
  newKind,
  staff,
  order,
  correcting,
  back,
  save,
  disabled,
}: Props) {
  const [kind, setKind] = useState<Kind>(order?.kind ?? newKind ?? "regular");
  const [schedule, setSchedule] = useState(
    localTime(order?.scheduled_at ?? null),
  );
  const [end, setEnd] = useState(localTime(order?.hall_end ?? null));
  const rayunan = kind === "rayunan";
  const regular = kind === "regular";
  const detailsLabel = useId();
  const [details, setDetails] = useState(order?.details ?? "");
  const [lines, setLines] = useState<Line[]>(() =>
    order?.kind === "rayunan"
      ? []
      : (order?.items.map((existing) => ({ key: existing.id, existing })) ??
        []),
  );
  const [totalOverride, setTotalOverride] = useState(
    order ? String(order.total ?? "") : undefined,
  );
  const [useDeposit, setUseDeposit] = useState(
    !order || order.dp_target !== null,
  );
  const [dpOverride, setDpOverride] = useState(order?.dp_target?.toString());
  const total = totalOverride ?? itemTotal(lines);
  const value = rupiah(total.trim());
  const odd = value !== null && value % 2 !== 0;
  const dp = dpOverride ?? (value === null || odd ? "" : String(value / 2));

  function changeLines(updated: Line[]) {
    setLines(updated);
    setTotalOverride(undefined);
    setDpOverride(undefined);
  }
  function updateLine(key: string, change: Pick<Line, "quantity" | "price">) {
    changeLines(
      lines.map((line) => (line.key === key ? { ...line, ...change } : line)),
    );
  }
  const [variants, setVariants] = useState<Line[]>(() =>
    order?.kind === "rayunan"
      ? order.items.map((existing) => ({ key: existing.id, existing }))
      : [],
  );
  const next = useRef(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  function issue(field: string) {
    return errors[field] && <small role="alert">{errors[field]}</small>;
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const text = (key: string) => String(fields.get(key) ?? "").trim();
    const problems: Record<string, string> = {};
    function amount(key: string) {
      if (!text(key)) return null;
      if (rupiah(text(key)) === null)
        problems[key] = "Masukkan rupiah bulat tanpa tanda baca.";
      return Number(text(key));
    }
    const common = {
      customer_name: text("customer"),
      contact: text("contact") || null,
      details: text("details") || null,
      notes: text("notes") || null,
    };
    if (!common.customer_name) problems.customer = "Isi nama pemesan.";
    const reason = text("reason");
    if (correcting && !reason) problems.reason = "Isi alasan koreksi.";
    const newItems: (
      components["schemas"]["ManualItem"] | components["schemas"]["CatalogItem"]
    )[] = [];
    const retained: (
      | components["schemas"]["RetainedItem"]
      | components["schemas"]["RayunanRevision"]
    )[] = [];
    if (!correcting)
      for (const { key, existing, catalog } of rayunan ? variants : lines) {
        const quantity = Number(text("qty" + key));
        const name = text("name" + key);
        const custom = rayunan && (!existing || variantOf(existing));
        if ((!existing || custom) && !catalog && !name)
          problems["name" + key] = rayunan
            ? "Isi nama varian."
            : "Isi nama item.";
        if (
          !Number.isInteger(quantity) ||
          quantity < 1 ||
          quantity > 2147483647
        )
          problems["qty" + key] = "Jumlah harus bilangan bulat positif.";
        if (custom) {
          const value = {
            name,
            quantity,
            unit_price: amount("price" + key),
            composition: readVariant(fields, key),
          };
          if (existing) retained.push({ ...value, item_id: existing.id });
          else newItems.push(value);
        } else if (existing) retained.push({ item_id: existing.id, quantity });
        else if (catalog) newItems.push({ menu_item_id: catalog.id, quantity });
        else
          newItems.push({ name, quantity, unit_price: amount("price" + key) });
      }
    const ordered = text("ordered");
    if (!correcting && !ordered) problems.ordered = "Isi waktu pemesanan.";
    if (!correcting && kind === "hall" && end && (!schedule || end <= schedule))
      problems.hallEnd = "Waktu selesai harus setelah waktu mulai.";
    const values = {
      ...(kind === "bazaar" && staff.owner && !correcting
        ? { agreement: readAgreement(fields, schedule, amount, problems) }
        : {}),
      ...(kind === "hall"
        ? {
            hall_end:
              order && end === localTime(order.hall_end)
                ? order.hall_end
                : end
                  ? end + "+08:00"
                  : null,
          }
        : {}),
      ...common,
      channel: (text("channel") || null) as Order["channel"],
      ordered_at:
        order && ordered === localTime(order.ordered_at)
          ? order.ordered_at
          : ordered + "+08:00",
      scheduled_at:
        order && schedule === localTime(order.scheduled_at)
          ? order.scheduled_at
          : schedule
            ? schedule + "+08:00"
            : null,
      total: amount("total"),
      dp_target: amount("dp"),
    };
    setErrors(problems);
    const first = Object.keys(problems)[0];
    if (first) {
      const field = form.elements.namedItem(first);
      if (field instanceof HTMLElement) field.focus();
      else if (field instanceof RadioNodeList)
        (field[0] as HTMLElement)?.focus();
      return;
    }
    const header = { "X-CSRF-Token": staff.csrf };
    if (!order) {
      save(() =>
        read(
          api.POST(base, {
            params: { header },
            body: { ...values, kind, items: newItems },
          }),
        ),
      );
      return;
    }
    const params = { header, path: { order_id: order.id } };
    if (correcting) {
      save(() =>
        read(
          api.POST("/api/v1/admin/orders/{order_id}/corrections", {
            params,
            body: { version: order.version, reason, ...common },
          }),
        ),
      );
    } else {
      save(() =>
        read(
          api.PATCH(detail, {
            params,
            body: {
              ...values,
              version: order.version,
              items: [...retained, ...newItems],
            },
          }),
        ),
      );
    }
  }
  const detailsField = (
    <label className={regular ? "order-item-notes" : undefined}>
      <span id={detailsLabel}>
        {regular ? "Catatan pesanan (opsional)" : "Rincian pesanan"}
      </span>
      <textarea
        aria-labelledby={detailsLabel}
        name="details"
        rows={2}
        placeholder={hints[kind]}
        value={details}
        onChange={(event) => setDetails(event.target.value)}
      />
    </label>
  );

  return (
    <form onSubmit={submit} noValidate>
      {!correcting && (
        <p className="form-guide">
          Nama pemesan wajib untuk draft. Waktu pemesanan sudah terisi dan bisa
          disesuaikan. Lengkapi jadwal sebelum konfirmasi.
        </p>
      )}
      <fieldset disabled={disabled}>
        <legend>Data pemesan</legend>
        <div className="fields">
          <label>
            Nama pemesan (wajib)
            <input
              name="customer"
              required
              defaultValue={order?.customer_name}
            />
            {issue("customer")}
          </label>
          <label>
            Kontak (opsional)
            <input
              name="contact"
              type="tel"
              defaultValue={order?.contact ?? ""}
            />
          </label>
          {!correcting && (
            <>
              <label>
                Asal pesanan (opsional)
                <select name="channel" defaultValue={order?.channel ?? ""}>
                  <option value="">Belum diketahui</option>
                  {Object.entries(channels).map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Jenis pesanan
                <select
                  disabled={!!order || newKind === "bazaar"}
                  value={kind}
                  onChange={(e) => setKind(e.target.value as Kind)}
                >
                  {Object.entries(kinds)
                    .filter(([id]) => staff.owner || id !== "hall")
                    .map(([id, name]) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    ))}
                </select>
              </label>
            </>
          )}
        </div>
      </fieldset>
      {!correcting && (
        <fieldset disabled={disabled}>
          <legend>Jadwal · WITA</legend>
          <div className="fields">
            <label>
              Waktu pemesanan
              <input
                name="ordered"
                type="datetime-local"
                required
                defaultValue={localTime(
                  order?.ordered_at ?? new Date().toISOString(),
                )}
              />
              {issue("ordered")}
            </label>
            <label>
              Waktu{" "}
              {kind === "hall"
                ? "mulai aula"
                : kind === "bazaar"
                  ? "penukaran"
                  : "pengambilan"}
              <input
                type="datetime-local"
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
              />
            </label>
            {kind === "hall" && (
              <label>
                Waktu selesai aula
                <input
                  name="hallEnd"
                  type="datetime-local"
                  value={end}
                  onChange={(e) => setEnd(e.target.value)}
                />
                {issue("hallEnd")}
              </label>
            )}
          </div>
          {kind === "hall" && <p>Waktu WITA. Draft belum mengunci aula.</p>}
          {(outsideHours(schedule) ||
            (kind === "hall" &&
              end &&
              (outsideHours(end) ||
                (schedule && schedule.slice(0, 10) !== end.slice(0, 10))))) && (
            <p className="warning">
              Di luar jam buka 08.00–21.00 WITA. Bicarakan dengan pemilik.
            </p>
          )}
        </fieldset>
      )}
      {!correcting && kind === "bazaar" && staff.owner && (
        <fieldset disabled={disabled}>
          <AgreementFields order={order} errors={errors} />
        </fieldset>
      )}
      <fieldset disabled={disabled}>
        <legend>
          {regular
            ? correcting
              ? "Catatan pesanan"
              : "Item pesanan"
            : "Rincian " + kinds[kind].toLowerCase()}
        </legend>
        {rayunan && (
          <p className="pickup">
            Ambil di warung saja. Tidak ada minimum khusus. Catat setiap
            kombinasi paket sebagai varian tersendiri.
          </p>
        )}
        {!regular && detailsField}
        {!correcting && (
          <>
            <fieldset hidden={!rayunan} disabled={!rayunan}>
              {variants.map(({ key, existing }, index) => (
                <VariantFields
                  key={key}
                  id={key}
                  number={index + 1}
                  item={existing}
                  errors={errors}
                  remove={() =>
                    setVariants(variants.filter((v) => v.key !== key))
                  }
                />
              ))}
              <button
                type="button"
                className="secondary add-line"
                onClick={() =>
                  setVariants([...variants, { key: String(++next.current) }])
                }
              >
                <Plus />
                Tambah varian
              </button>
            </fieldset>
            <fieldset hidden={rayunan} disabled={rayunan}>
              {!rayunan && (
                <CatalogSearch
                  add={(catalog) => {
                    const line = { key: String(++next.current), catalog };
                    changeLines([...lines, line]);
                  }}
                />
              )}
              {lines.map(({ key, existing, catalog }, index) => (
                <div
                  className={
                    "line" + (existing || catalog ? " selected-line" : "")
                  }
                  key={key}
                >
                  {existing || catalog ? (
                    <div>
                      <strong>
                        {existing?.name_snapshot ?? catalog?.name}
                      </strong>
                      {catalog?.package_contents.length ? (
                        <p>{catalog.package_contents.join(", ")}</p>
                      ) : Array.isArray(existing?.composition_snapshot) &&
                        existing.composition_snapshot.every(
                          (entry) => typeof entry === "string",
                        ) ? (
                        <p>{existing.composition_snapshot.join(", ")}</p>
                      ) : null}
                      <p className="selected-price">
                        Harga satuan ·{" "}
                        {currency(
                          existing
                            ? existing.unit_price_snapshot
                            : (catalog?.price ?? null),
                        )}
                      </p>
                    </div>
                  ) : (
                    <label>
                      Nama item
                      <input name={"name" + key} required />
                      {issue("name" + key)}
                    </label>
                  )}
                  <label>
                    Jumlah
                    <input
                      inputMode="numeric"
                      name={"qty" + key}
                      required
                      defaultValue={existing?.quantity ?? 1}
                      onChange={(e) =>
                        updateLine(key, { quantity: e.target.value })
                      }
                    />
                    {issue("qty" + key)}
                  </label>
                  {!existing && !catalog && (
                    <label>
                      Harga satuan (Rp)
                      <input
                        inputMode="numeric"
                        name={"price" + key}
                        onChange={(e) =>
                          updateLine(key, { price: e.target.value })
                        }
                      />
                      {issue("price" + key)}
                    </label>
                  )}
                  <button
                    type="button"
                    className="square"
                    aria-label={"Hapus item " + (index + 1)}
                    onClick={() =>
                      changeLines(lines.filter((l) => l.key !== key))
                    }
                  >
                    <Trash2 />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="secondary add-line"
                onClick={() =>
                  changeLines([...lines, { key: String(++next.current) }])
                }
              >
                <Plus />
                Tambah item manual
              </button>
            </fieldset>
          </>
        )}
        {regular && detailsField}
      </fieldset>
      {!correcting && (
        <fieldset disabled={disabled}>
          <legend>Harga</legend>
          {regular && (
            <label className="deposit-option">
              <input
                type="checkbox"
                checked={useDeposit}
                onChange={(event) => setUseDeposit(event.target.checked)}
              />
              Pakai DP
            </label>
          )}
          <div className="fields" key={regular ? "regular" : "other"}>
            <label>
              Total (Rp)
              <input
                name="total"
                inputMode="numeric"
                {...(regular
                  ? {
                      value: total,
                      onChange: (e) => {
                        setTotalOverride(e.target.value);
                        setDpOverride(undefined);
                      },
                    }
                  : { defaultValue: order?.total ?? "" })}
              />
              {issue("total")}
            </label>
            {(!regular || useDeposit) && (
              <label>
                Target DP (Rp)
                <input
                  name="dp"
                  inputMode="numeric"
                  {...(regular
                    ? {
                        value: dp,
                        onChange: (e) => setDpOverride(e.target.value),
                      }
                    : { defaultValue: order?.dp_target ?? "" })}
                />
                {issue("dp")}
              </label>
            )}
          </div>
          <p>
            {regular
              ? !useDeposit
                ? "Total dihitung dari item. Pesanan disimpan tanpa target DP."
                : "Total dihitung dari item. Target DP 50% dari total. Keduanya bisa disesuaikan sebelum disimpan."
              : "Kosongkan nilai yang belum diketahui. Total diisi sesuai kesepakatan."}
            {regular &&
              useDeposit &&
              odd &&
              !dp &&
              " Total ganjil. Isi target DP sesuai kesepakatan."}
          </p>
        </fieldset>
      )}
      <fieldset disabled={disabled}>
        <legend>{correcting ? "Koreksi" : "Internal"}</legend>
        <label>
          Catatan internal staf (opsional)
          <textarea rows={2} name="notes" defaultValue={order?.notes ?? ""} />
        </label>
        {correcting && (
          <label>
            Alasan koreksi
            <input name="reason" required />
            {issue("reason")}
          </label>
        )}
      </fieldset>
      <div className="controls">
        <button
          type="button"
          disabled={disabled}
          className="quiet"
          onClick={back}
        >
          Kembali
        </button>
        <button disabled={disabled} className="primary">
          {correcting
            ? "Simpan koreksi"
            : order
              ? "Simpan perubahan"
              : "Simpan draft"}
        </button>
      </div>
    </form>
  );
}
