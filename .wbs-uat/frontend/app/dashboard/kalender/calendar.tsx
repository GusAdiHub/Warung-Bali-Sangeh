"use client";

import { useState, type FormEvent } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { api } from "@/lib/api";
import type { components } from "@/lib/schema";
import OrderDialog from "../pesanan/dialog";
import { displayTime, kinds, statuses, type Staff } from "../pesanan/model";
import { read, Resource, RequestError } from "../pesanan/resource";

type Month = components["schemas"]["Calendar"];
const pad = (n: number) => String(n).padStart(2, "0");
const formatted = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("id-ID", { ...options, timeZone: "UTC" }).format(
    new Date(date + "T00:00:00Z"),
  );

function Nyepi({
  year,
  day,
  csrf,
  refresh,
}: {
  year: number;
  day: string | null;
  csrf: string;
  refresh: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const date = String(new FormData(event.currentTarget).get("date"));
    setPending(true);
    setError("");
    try {
      await read(
        api.PUT("/api/v1/admin/orders/calendar/nyepi", {
          params: { header: { "X-CSRF-Token": csrf } },
          body: { nyepi_date: date },
        }),
      );
      refresh();
    } catch (e) {
      setError(
        e instanceof RequestError
          ? e.message
          : "Gagal menyimpan tanggal Nyepi.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <details>
      <summary>{day ? "Ubah" : "Atur"} tanggal Nyepi</summary>
      <form onSubmit={submit}>
        <label>
          Tanggal sesuai sumber resmi
          <input
            type="date"
            name="date"
            min={year + "-01-01"}
            max={year + "-12-31"}
            required
            defaultValue={day ?? ""}
          />
        </label>
        <button className="secondary" disabled={pending}>
          Simpan tanggal
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
    </details>
  );
}

function agendas(orders: Month["orders"], first: string, count: number) {
  const days = Array.from({ length: count }, (): Month["orders"] => []);
  const midnight = Date.parse(first + "T00:00:00+08:00");
  const dayIndex = (time: string) => (Date.parse(time) - midnight) / 86400000;
  for (const order of orders) {
    if (!order.scheduled_at) continue;
    const start = Math.floor(dayIndex(order.scheduled_at));
    // Akhir tepat tengah malam tidak termasuk agenda hari berikutnya.
    const limit = order.hall_end
      ? Math.ceil(dayIndex(order.hall_end))
      : start + 1;
    for (let i = Math.max(0, start); i < Math.min(limit, count); i++)
      days[i].push(order);
  }
  return days;
}

export default function Calendar({
  today,
  hall,
  ...staff
}: Staff & { today: string; hall: boolean }) {
  const [selected, select] = useState(today);
  const [dialog, open] = useState<string | null>(null);
  const [revision, update] = useState(0);
  const refresh = () => update((n) => n + 1);
  const [year, month] = selected.split("-").map(Number);
  const first = selected.slice(0, 8) + "01";
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const offset = (new Date(first).getUTCDay() + 6) % 7;
  function move(step: number) {
    select(
      new Date(Date.UTC(year, month - 1 + step, 1)).toISOString().slice(0, 10),
    );
  }
  return (
    <div id="kalender" className="order-board">
      <section className="month-bar">
        <div className="month-nav">
          <button
            className="quiet"
            aria-label="Bulan sebelumnya"
            onClick={() => move(-1)}
          >
            <ChevronLeft />
          </button>
          <h2 aria-live="polite">
            {formatted(first, { month: "long", year: "numeric" })}
          </h2>
          <button
            className="quiet"
            aria-label="Bulan berikutnya"
            onClick={() => move(1)}
          >
            <ChevronRight />
          </button>
        </div>
        <button className="secondary" onClick={() => select(today)}>
          Hari ini
        </button>
        {hall && staff.owner && (
          <button className="primary" onClick={() => open("new")}>
            <Plus />
            Tambah reservasi aula
          </button>
        )}
      </section>
      <Resource
        key={first + revision}
        load={(signal) =>
          read(
            api.GET("/api/v1/admin/orders/calendar", {
              signal,
              params: { query: { year, month, hall } },
            }),
          )
        }
      >
        {(data) => {
          const days = agendas(data.orders, first, count);
          const agenda = days[Number(selected.slice(-2)) - 1];
          return (
            <div className="month-layout">
              <section className="month-sheet">
                <div className="month-grid">
                  {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map(
                    (day) => (
                      <span key={day}>{day}</span>
                    ),
                  )}
                  {Array.from({ length: count }, (_, i) => {
                    const date = first.slice(0, 8) + pad(i + 1);
                    const total = days[i].length;
                    const closed = data.nyepi_date === date;
                    return (
                      <button
                        key={date}
                        style={
                          i === 0 ? { gridColumnStart: offset + 1 } : undefined
                        }
                        aria-label={
                          formatted(date, { dateStyle: "long" }) +
                          ", " +
                          total +
                          " agenda" +
                          (closed ? ", Nyepi" : "")
                        }
                        aria-pressed={selected === date}
                        aria-current={date === today ? "date" : undefined}
                        className={closed ? "closed" : ""}
                        onClick={() => select(date)}
                      >
                        {i + 1}
                        <small>{closed ? "Nyepi" : total || ""}</small>
                      </button>
                    );
                  })}
                </div>
                <p>
                  Angka kecil menunjukkan jumlah agenda, termasuk draft dan
                  riwayat.
                </p>
                <p>
                  Nyepi {year} ·{" "}
                  {data.nyepi_date
                    ? formatted(data.nyepi_date, { dateStyle: "long" })
                    : "Belum diatur"}
                </p>
                {staff.owner && !hall && (
                  <Nyepi
                    year={year}
                    day={data.nyepi_date}
                    csrf={staff.csrf}
                    refresh={refresh}
                  />
                )}
              </section>
              <section className="day-agenda">
                <h2>
                  <CalendarDays />
                  {formatted(selected, { dateStyle: "full" })}
                </h2>
                <p>{hall ? "Agenda aula" : "Agenda"} · WITA</p>
                {data.nyepi_date === selected && (
                  <p className="warning">Warung tutup saat Nyepi.</p>
                )}
                {!agenda.length && <p>Belum ada agenda pada tanggal ini.</p>}
                {agenda.map((o) => (
                  <button key={o.id} onClick={() => open(o.id)}>
                    <strong>{o.customer_name}</strong>
                    <span>
                      {kinds[o.kind]} · {statuses[o.status]}
                    </span>
                    <span>
                      {displayTime(o.scheduled_at)}
                      {o.hall_end && " – " + displayTime(o.hall_end)}
                    </span>
                    {o.overdue && <b className="warning">Terlambat</b>}
                    {o.hall_conflict && (
                      <b className="warning">Jadwal aula bertabrakan</b>
                    )}
                    {o.kind === "hall" && o.status === "draft" && (
                      <small>Draft belum mengunci aula.</small>
                    )}
                  </button>
                ))}
              </section>
            </div>
          );
        }}
      </Resource>
      {dialog && (
        <OrderDialog
          id={dialog}
          staff={staff}
          newKind={hall ? "hall" : undefined}
          close={() => open(null)}
          changed={refresh}
        />
      )}
    </div>
  );
}
