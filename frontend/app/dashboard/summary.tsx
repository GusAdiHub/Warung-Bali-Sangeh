"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import {
  CalendarClock,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  Clock3,
  Plus,
  Wallet,
} from "lucide-react";
import { api } from "@/lib/api";
import {
  displayTime,
  kinds,
  statuses,
  type Kind,
  type Staff,
} from "./pesanan/model";
import { read, Resource } from "./pesanan/resource";
import OrderDialog from "./pesanan/dialog";

const pageSize = 10;
const dayLabel = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "long",
  timeZone: "UTC",
});

export default function Summary({
  today,
  ...staff
}: Staff & { today: string }) {
  const [query, setQuery] = useState<{
    date: string;
    kind?: Kind;
    offset: number;
  }>({ date: today, offset: 0 });
  const [revision, refresh] = useState(0);
  const [dialog, open] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const filterButton = useRef<HTMLButtonElement>(null);
  function showOrder(id: string, button: HTMLButtonElement) {
    trigger.current = button;
    open(id);
  }
  function closeOrder() {
    open(null);
    requestAnimationFrame(() => {
      if (trigger.current?.isConnected) trigger.current.focus();
      else filterButton.current?.focus();
    });
  }
  function filter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setQuery({
      date: String(data.get("date")),
      kind: (data.get("kind") || undefined) as Kind | undefined,
      offset: 0,
    });
  }
  return (
    <div className="order-board live-summary">
      <section>
        <form className="summary-filters" onSubmit={filter}>
          <label>
            Tanggal WITA
            <input name="date" type="date" required defaultValue={today} />
          </label>
          <label>
            Jenis pesanan
            <select name="kind">
              <option value="">Semua jenis</option>
              {Object.entries(kinds).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button ref={filterButton} className="secondary">
            Terapkan filter
          </button>
        </form>
      </section>
      <Resource
        key={JSON.stringify([query, revision])}
        load={(signal) =>
          read(
            api.GET("/api/v1/admin/orders/summary", {
              signal,
              params: { query },
            }),
          )
        }
      >
        {(data) => {
          const date = dayLabel.format(new Date(data.day));
          const metric = [
            {
              label: "Pesanan aktif",
              value: data.active_count,
              Icon: ClipboardList,
            },
            {
              label:
                query.date === today
                  ? "Pesanan hari ini"
                  : "Pesanan pada tanggal pilihan",
              value: data.day_count,
              Icon: CalendarDays,
            },
            { label: "Belum lunas", value: data.unpaid_count, Icon: Wallet },
            {
              label: "Acara mendatang",
              value: data.upcoming_count,
              Icon: CalendarClock,
            },
          ];
          return (
            <>
              <div className="metrics">
                {metric.map(({ label, value, Icon }) => (
                  <section key={label}>
                    <div>
                      <Icon />
                    </div>
                    <h2>{label}</h2>
                    <strong>{value}</strong>
                  </section>
                ))}
              </div>
              <p className="summary-note">
                Pesanan aktif dan belum lunas dihitung untuk semua tanggal pada
                jenis yang dipilih. Belum lunas mencakup tagihan dengan total
                yang diketahui.
              </p>
              <section>
                <div className="schedule">
                  <h2>
                    <Clock3 />
                    {data.day === today ? "Jadwal hari ini" : "Jadwal " + date}
                  </h2>
                  <Link href="/dashboard/pesanan?baru=1">
                    <Plus />
                    Tambah pesanan
                  </Link>
                </div>
                <p className="summary-note">
                  Termasuk pesanan terlambat yang masih aktif.
                </p>
                {data.schedule.length === 0 ? (
                  <p className="feedback" role="status">
                    Belum ada jadwal untuk filter ini.
                  </p>
                ) : (
                  <table aria-label="Jadwal pesanan">
                    <thead>
                      <tr>
                        {[
                          "Waktu WITA",
                          "Pemesan",
                          "Jenis",
                          "Rincian",
                          "Status",
                          "Aksi",
                        ].map((label) => (
                          <th key={label} scope="col">
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.schedule.map((order) => (
                        <tr
                          key={order.id}
                          className={order.overdue ? "late" : undefined}
                        >
                          <td>
                            <strong>
                              {order.scheduled_at
                                ? displayTime(order.scheduled_at)
                                : date}
                            </strong>
                            {order.overdue && <small>Terlambat</small>}
                          </td>
                          <td>
                            <strong>{order.customer_name}</strong>
                          </td>
                          <td>{kinds[order.kind]}</td>
                          <td>{order.details ?? "—"}</td>
                          <td>
                            <span className={"status " + order.status}>
                              {statuses[order.status]}
                            </span>
                          </td>
                          <td>
                            <button
                              className="square"
                              aria-label={
                                "Detail pesanan " + order.customer_name
                              }
                              onClick={(event) =>
                                showOrder(order.id, event.currentTarget)
                              }
                            >
                              <ChevronRight />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {data.schedule_count > pageSize && (
                  <div className="pagination">
                    <span>
                      {query.offset + 1}–{query.offset + data.schedule.length}{" "}
                      dari {data.schedule_count}
                    </span>
                    <div>
                      <button
                        className="secondary"
                        disabled={!query.offset}
                        onClick={() =>
                          setQuery({
                            ...query,
                            offset: query.offset - pageSize,
                          })
                        }
                      >
                        Sebelumnya
                      </button>
                      <button
                        className="secondary"
                        disabled={
                          query.offset + pageSize >= data.schedule_count
                        }
                        onClick={() =>
                          setQuery({
                            ...query,
                            offset: query.offset + pageSize,
                          })
                        }
                      >
                        Berikutnya
                      </button>
                    </div>
                  </div>
                )}
              </section>
              <section className="agenda summary-agenda">
                <h2>
                  <CalendarClock />
                  Agenda mendatang
                </h2>
                {data.upcoming.length ? (
                  data.upcoming.map((event) => (
                    <div key={event.id}>
                      <button
                        className="secondary"
                        onClick={(click) =>
                          showOrder(event.id, click.currentTarget)
                        }
                      >
                        {dayLabel.format(new Date(event.day))} ·{" "}
                        {kinds[event.kind]} · {event.customer_name}
                      </button>
                    </div>
                  ))
                ) : (
                  <p>Belum ada agenda aula atau bazar setelah {date}.</p>
                )}
                <Link className="summary-calendar" href="/dashboard/kalender">
                  Buka kalender <ChevronRight />
                </Link>
              </section>
            </>
          );
        }}
      </Resource>
      {dialog && (
        <OrderDialog
          id={dialog}
          staff={staff}
          close={closeOrder}
          changed={() => {
            setQuery((current) => ({ ...current, offset: 0 }));
            refresh((n) => n + 1);
          }}
        />
      )}
    </div>
  );
}
