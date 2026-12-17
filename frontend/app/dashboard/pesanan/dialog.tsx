import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { api } from "@/lib/api";
import {
  channels,
  currency,
  detail,
  displayTime,
  kinds,
  nextActions,
  variantOf,
  missingVariant,
  statuses,
  type Order,
  type Staff,
  type Status,
} from "./model";
import { read, RequestError, Resource } from "./resource";
import { BazaarDetails, RedemptionForm } from "./bazaar";
import { Payments, PaymentForm } from "./payments";
import OrderForm from "./order-form";
import { VariantDetails } from "./rayunan";

type Props = {
  newKind?: Order["kind"];
  staff: Staff;
  close: () => void;
  changed: () => void;
};
type Mode = "detail" | "edit" | "redemption" | "payment" | "cancel" | "correct";
const actions = {
  confirmed: "Konfirmasi pesanan",
  in_progress: "Mulai proses",
  ready: "Tandai siap diambil",
  completed: "Tandai selesai",
  draft: "Draft",
  cancelled: "Batalkan pesanan",
};
const auditLabels: Record<string, string> = {
  redemption_recorded: "Penukaran dicatat",
  redemption_reversed: "Batch dikoreksi",
  payment_recorded: "Pembayaran dicatat",
  payment_reversed: "Pembayaran dikoreksi",
  created: "Pesanan dibuat",
  edited: "Draft diperbarui",
  corrected: "Koreksi pemilik",
  transition: "Status berubah",
};
const fields: Record<string, string> = {
  customer_name: "nama",
  contact: "kontak",
  scheduled_at: "jadwal",
  agreement: "kesepakatan bazar",
  hall_end: "selesai aula",
  ordered_at: "waktu pemesanan",
  total: "total",
  dp_target: "target DP",
  items: "item",
  variants: "varian Rayunan",
  channel: "asal pesanan",
  details: "rincian",
  notes: "catatan",
};

function Details({
  order,
  staff,
  children,
}: {
  order: Order;
  staff: Staff;
  children: React.ReactNode;
}) {
  const actor = (id: string, name: string) =>
    id === staff.actor ? name + " (Anda)" : name;
  const info = {
    Jenis: kinds[order.kind],
    "Asal pesanan": order.channel ? channels[order.channel] : "Belum diketahui",
    Kontak: order.contact ?? "Tidak dicatat",
    Pencatat: actor(order.created_by, order.created_by_name),
    Dipesan: displayTime(order.ordered_at),
    Jadwal: displayTime(order.scheduled_at),
    ...(order.kind === "hall"
      ? { "Selesai aula": displayTime(order.hall_end) }
      : {}),
  };
  return (
    <>
      <div className="identity">
        <strong>{order.customer_name}</strong>
        <span className={"status " + order.status}>
          {statuses[order.status]}
        </span>
        {order.overdue && <b className="warning">Terlambat</b>}
      </div>
      <dl className="fields">
        {Object.entries(info).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {order.hall_conflict && (
        <p className="warning">
          Jadwal aula bertabrakan dengan reservasi aktif. Ubah waktu sebelum
          konfirmasi.
        </p>
      )}
      {order.kind === "hall" && order.status === "draft" && !order.hall_end && (
        <p className="warning">
          Lengkapi waktu mulai dan selesai aula sebelum konfirmasi.
        </p>
      )}
      {order.is_nyepi && <p className="warning">Warung tutup saat Nyepi.</p>}
      {order.outside_hours && (
        <p className="warning">
          Di luar jam buka 08.00–21.00 WITA. Bicarakan dengan pemilik.
        </p>
      )}
      <h3>
        {order.kind === "rayunan"
          ? "Rayunan · Ambil di warung"
          : order.kind === "regular"
            ? "Item pesanan"
            : "Rincian pesanan"}
      </h3>
      {order.kind !== "regular" && order.details && <p>{order.details}</p>}
      {!order.items.length && (order.kind === "regular" || !order.details) && (
        <p>Belum diisi</p>
      )}
      {order.items.map((item) =>
        order.kind === "rayunan" && variantOf(item) ? (
          <VariantDetails key={item.id} item={item} />
        ) : (
          <div className="item" key={item.id}>
            <strong>
              {item.quantity} × {item.name_snapshot}
            </strong>
            <span>{currency(item.unit_price_snapshot)} / satuan</span>
            {item.composition_snapshot && (
              <p>
                {Object.entries(item.composition_snapshot)
                  .map(([key, value]) =>
                    Array.isArray(item.composition_snapshot)
                      ? String(value)
                      : key +
                        " · " +
                        (typeof value === "object"
                          ? JSON.stringify(value)
                          : String(value)),
                  )
                  .join(", ")}
              </p>
            )}
          </div>
        ),
      )}
      {order.kind === "regular" && order.details && (
        <>
          <h3>Catatan pesanan</h3>
          <p>{order.details}</p>
        </>
      )}
      {order.notes && (
        <>
          <h3>Catatan internal staf</h3>
          <p>{order.notes}</p>
        </>
      )}
      {order.cancellation_reason && (
        <>
          <h3>Alasan pembatalan</h3>
          <p>{order.cancellation_reason}</p>
        </>
      )}
      {children}
      {staff.owner && (
        <>
          <h3>Riwayat perubahan</h3>
          <Resource
            key={order.version}
            load={(signal) =>
              read(
                api.GET("/api/v1/admin/orders/{order_id}/audit", {
                  signal,
                  params: { path: { order_id: order.id } },
                }),
              )
            }
          >
            {(events) =>
              events.length ? (
                <ol className="timeline">
                  {events.map((event) => {
                    const status = event.changes.status as
                      { to: Status } | undefined;
                    const changes = Object.keys(event.changes)
                      .map((key) => fields[key])
                      .filter(Boolean);
                    return (
                      <li key={event.id}>
                        <strong>
                          {auditLabels[event.action] ?? event.action}
                          {status && " · " + statuses[status.to]}
                        </strong>
                        <p>
                          {displayTime(event.created_at)} ·{" "}
                          {actor(event.actor_id, event.actor_name)}
                        </p>
                        {event.action !== "created" && changes.length > 0 && (
                          <p>Perubahan: {changes.join(", ")}</p>
                        )}
                        {event.reason && <p>Alasan: {event.reason}</p>}
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <p>Belum ada riwayat.</p>
              )
            }
          </Resource>
        </>
      )}
    </>
  );
}

function Panel({
  newKind,
  initial,
  staff,
  changed,
  close,
  reload,
  pending,
  setPending,
}: Props & {
  initial?: Order;
  reload: (id: string) => void;
  pending: boolean;
  setPending: (active: boolean) => void;
}) {
  const [order, setOrder] = useState(initial);
  const [mode, setMode] = useState<Mode>(initial ? "detail" : "edit");
  const [failure, setFailure] = useState<RequestError>();
  const [notice, setNotice] = useState("");
  const [batch, setBatch] = useState<Order["redemptions"][number]>();
  const [entry, setEntry] = useState<Order["payments"][number]>();
  const [reasonError, setReasonError] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const blocked = pending || failure?.status === 409;
  const writable = staff.owner || order?.kind !== "hall";
  const terminal =
    order?.status === "completed" || order?.status === "cancelled";
  function switchTo(next: Mode) {
    setFailure(undefined);
    setNotice("");
    setMode(next);
    setReasonError(false);
  }
  useEffect(() => {
    title.current?.closest("dialog")?.scrollTo(0, 0);
    title.current?.focus();
  }, [mode, order?.version]);
  async function save(request: () => Promise<Order>) {
    if (blocked) return;
    setPending(true);
    setFailure(undefined);
    setNotice("");
    try {
      const updated = await request();
      setOrder(updated);
      setMode("detail");
      setNotice("Pesanan tersimpan.");
      changed();
    } catch (err) {
      setFailure(
        err instanceof RequestError
          ? err
          : new RequestError(
              "Koneksi terputus. Periksa daftar sebelum menyimpan kembali.",
              0,
            ),
      );
    } finally {
      setPending(false);
    }
  }
  function transition(status: Status, reason?: string) {
    if (!order) return;
    save(() =>
      read(
        api.POST("/api/v1/admin/orders/{order_id}/transition", {
          params: {
            path: { order_id: order.id },
            header: { "X-CSRF-Token": staff.csrf },
          },
          body: { status, version: order.version, reason },
        }),
      ),
    );
  }
  function cancel(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const reason = String(
      new FormData(e.currentTarget).get("reason") ?? "",
    ).trim();
    if (!reason) {
      setReasonError(true);
      return;
    }
    transition("cancelled", reason);
  }
  const labels = {
    edit: order ? "Edit draft" : "Tambah pesanan",
    correct: "Koreksi pesanan",
    redemption: batch ? "Koreksi batch" : "Catat penukaran",
    payment: entry ? "Koreksi pembayaran" : "Catat pembayaran",
    cancel: "Batalkan pesanan?",
    detail: "Detail pesanan",
  };
  return (
    <>
      <h2 tabIndex={-1} ref={title} id="order-title">
        {labels[mode]}
      </h2>
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      {mode === "detail" && order && (
        <>
          <Details order={order} staff={staff}>
            {order.kind === "bazaar" && (
              <BazaarDetails
                order={order}
                owner={staff.owner}
                disabled={blocked}
                open={(r) => {
                  setBatch(r);
                  switchTo("redemption");
                }}
              />
            )}
            <Payments
              order={order}
              owner={staff.owner}
              disabled={blocked}
              open={(payment) => {
                setEntry(payment);
                switchTo("payment");
              }}
            />
          </Details>
          {nextActions(order, staff.owner).includes("completed") &&
            order.remaining !== 0 && (
              <p className="warning">
                {order.remaining === null
                  ? "Pelunasan belum dapat dipastikan."
                  : "Tagihan belum lunas."}{" "}
                Periksa pembayaran sebelum menandai selesai.
              </p>
            )}
          {order.status === "draft" &&
            (!order.scheduled_at || !(order.details || order.items.length)) && (
              <p className="warning">
                Lengkapi jadwal dan rincian sebelum konfirmasi.
              </p>
            )}
          {order.status === "draft" && missingVariant(order) && (
            <p className="warning">
              Sebelum konfirmasi, lengkapi varian dengan olahan gurame dan satu
              menu tambahan.
            </p>
          )}
          {order.status === "draft" && !staff.owner && (
            <p>Konfirmasi dilakukan pemilik.</p>
          )}
          {writable && (
            <div className="controls">
              {!terminal && (
                <button
                  disabled={blocked}
                  className="danger"
                  onClick={() => switchTo("cancel")}
                >
                  Batalkan pesanan
                </button>
              )}
              {order.status === "draft" && (
                <button
                  disabled={blocked}
                  className="secondary"
                  onClick={() => switchTo("edit")}
                >
                  Edit draft
                </button>
              )}
              {terminal && staff.owner && (
                <button
                  className="secondary"
                  onClick={() => switchTo("correct")}
                >
                  Koreksi pesanan
                </button>
              )}
              {nextActions(order, staff.owner).map((status) => (
                <button
                  key={status}
                  disabled={blocked}
                  className="primary"
                  onClick={() => transition(status)}
                >
                  {actions[status]}
                </button>
              ))}
            </div>
          )}
        </>
      )}
      {mode === "redemption" && order && (
        <RedemptionForm
          order={order}
          staff={staff}
          entry={batch}
          disabled={blocked}
          save={save}
          back={() => switchTo("detail")}
        />
      )}
      {mode === "payment" && order && (
        <PaymentForm
          order={order}
          staff={staff}
          entry={entry}
          disabled={blocked}
          back={() => switchTo("detail")}
          save={save}
        />
      )}
      {mode === "cancel" && (
        <form onSubmit={cancel} noValidate>
          <p>
            Pesanan {order?.customer_name} akan ditandai dibatalkan. Riwayat
            tetap tersimpan. Pembatalan tidak otomatis melunasi tagihan atau
            mengembalikan uang.
          </p>
          <label>
            Alasan pembatalan
            <textarea required name="reason" rows={3} />
            {reasonError && <small role="alert">Isi alasan pembatalan.</small>}
          </label>
          <div className="controls">
            <button
              type="button"
              className="quiet"
              disabled={pending}
              onClick={() => switchTo("detail")}
            >
              Kembali
            </button>
            <button className="danger" disabled={blocked}>
              Ya, batalkan pesanan
            </button>
          </div>
        </form>
      )}
      {(mode === "edit" || mode === "correct") && (
        <OrderForm
          newKind={newKind}
          order={order}
          correcting={mode === "correct"}
          staff={staff}
          save={save}
          disabled={blocked}
          back={() => (order ? switchTo("detail") : close())}
        />
      )}
      {pending && <p role="status">Menyimpan…</p>}
      {failure && (
        <div role="alert" className="feedback">
          {failure.message}
          {failure.status === 409 && order && (
            <button className="secondary" onClick={() => reload(order.id)}>
              Muat ulang pesanan
            </button>
          )}
        </div>
      )}
    </>
  );
}

export default function OrderDialog({ id, ...props }: Props & { id: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  function closeDialog() {
    ref.current?.close();
    props.close();
  }
  const panelProps = {
    ...props,
    close: closeDialog,
    pending,
    setPending,
    reload,
  };
  const [target, setTarget] = useState({ id, revision: 0 });
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  function reload(id: string) {
    setTarget({ id, revision: target.revision + 1 });
    props.changed();
  }
  return (
    <dialog
      ref={ref}
      aria-label="Pesanan"
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) closeDialog();
      }}
      className="order-dialog"
    >
      <button
        type="button"
        className="square close-order"
        disabled={pending}
        onClick={closeDialog}
        aria-label="Tutup pesanan"
      >
        <X />
      </button>
      {target.id === "new" ? (
        <Panel {...panelProps} />
      ) : (
        <Resource
          key={target.revision}
          load={(signal) =>
            read(
              api.GET(detail, {
                signal,
                params: { path: { order_id: target.id } },
              }),
            )
          }
        >
          {(order) => <Panel initial={order} {...panelProps} />}
        </Resource>
      )}
    </dialog>
  );
}
