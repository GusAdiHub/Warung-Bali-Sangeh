"use client";
import { useEffect, useState, type FormEvent } from "react";
import {
  Plus,
  ChevronRight,
  ChevronLeft,
  Search,
  ClipboardList,
} from "lucide-react";
import { api } from "@/lib/api";
import {
  base,
  kinds,
  statuses,
  displayTime,
  type Staff,
  type Kind,
  type Status,
} from "./model";
import { Resource, read } from "./resource";
import OrderDialog from "./dialog";

const size = 10;
type Filters = { q?: string; date?: string; kind?: Kind; status?: Status };
export default function Board({
  create,
  bazaar = false,
  ...staff
}: Staff & { create: boolean; bazaar?: boolean }) {
  const [filters, setFilters] = useState<Filters>({});
  const [offset, setOffset] = useState(0);
  const [dialog, setDialog] = useState<string | null>(create ? "new" : null);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    if (create) window.history.replaceState(null, "", "/dashboard/pesanan");
  }, [create]);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const value = (name: string) =>
      String(fields.get(name) ?? "").trim() || undefined;
    setFilters({
      q: value("q"),
      date: value("date"),
      kind: value("kind") as Kind | undefined,
      status: value("status") as Status | undefined,
    });
    setOffset(0);
    setRefresh((v) => v + 1);
  }
  const query = {
    ...filters,
    kind: bazaar ? ("bazaar" as const) : filters.kind,
    limit: size,
    offset,
  };
  return (
    <div className="order-board">
      <section>
        <div className="board-title">
          <h2>
            <ClipboardList />
            {bazaar ? "Daftar bazar" : "Daftar pesanan"}
          </h2>
          <button className="primary" onClick={() => setDialog("new")}>
            <Plus />
            {bazaar ? "Tambah bazar" : "Tambah pesanan"}
          </button>
        </div>
        <form
          className="filters"
          onSubmit={submit}
          onReset={() => {
            setFilters({});
            setOffset(0);
          }}
        >
          <label>
            Cari pemesan
            <input name="q" type="search" placeholder="Nama pemesan" />
          </label>
          <label>
            Tanggal WITA
            <input name="date" type="date" />
          </label>
          <label>
            Jenis
            <select
              name="kind"
              disabled={bazaar}
              defaultValue={bazaar ? "bazaar" : ""}
            >
              <option value="">Semua jenis</option>
              {Object.entries(kinds).map(([id, title]) => (
                <option key={id} value={id}>
                  {title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Status
            <select name="status">
              <option value="">Semua status</option>
              {Object.entries(statuses).map(([id, title]) => (
                <option key={id} value={id}>
                  {title}
                </option>
              ))}
            </select>
          </label>
          <button className="secondary">
            <Search />
            Cari
          </button>
          <button type="reset" className="quiet">
            Reset
          </button>
        </form>
        <Resource
          key={JSON.stringify([query, refresh])}
          load={(signal) => read(api.GET(base, { signal, params: { query } }))}
        >
          {({ orders, count }) => (
            <>
              {orders.length === 0 ? (
                <p className="feedback" role="status">
                  {Object.values(filters).some(Boolean)
                    ? "Tidak ada pesanan yang cocok. Coba ubah filter."
                    : "Belum ada pesanan."}
                </p>
              ) : (
                <table aria-label="Daftar pesanan">
                  <thead>
                    <tr>
                      {[
                        "Jadwal WITA",
                        "Pemesan",
                        "Jenis",
                        "Rincian",
                        "Status",
                        "Aksi",
                      ].map((title) => (
                        <th scope="col" key={title}>
                          {title}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr
                        key={order.id}
                        className={order.overdue ? "late" : ""}
                      >
                        <td>
                          <strong>
                            {displayTime(order.scheduled_at).replace(
                              " WITA",
                              "",
                            )}
                          </strong>
                          {order.overdue && <small>Terlambat</small>}
                        </td>
                        <td>
                          <strong>{order.customer_name}</strong>
                        </td>
                        <td>{kinds[order.kind]}</td>
                        <td>{order.details || "Lihat detail"}</td>
                        <td>
                          <span className={"status " + order.status}>
                            {statuses[order.status]}
                          </span>
                        </td>
                        <td>
                          <button
                            className="square"
                            aria-label={"Detail pesanan " + order.customer_name}
                            onClick={() => setDialog(order.id)}
                          >
                            <ChevronRight />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <div className="pagination">
                <span aria-live="polite">
                  {orders.length
                    ? `${offset + 1}–${offset + orders.length} dari ${count} pesanan`
                    : `${count} pesanan`}
                </span>
                <button
                  className="square"
                  aria-label="Halaman sebelumnya"
                  disabled={offset === 0}
                  onClick={() => setOffset(offset - size)}
                >
                  <ChevronLeft />
                </button>
                <button
                  className="square"
                  aria-label="Halaman berikutnya"
                  disabled={offset + size >= count}
                  onClick={() => setOffset(offset + size)}
                >
                  <ChevronRight />
                </button>
              </div>
            </>
          )}
        </Resource>
      </section>
      {dialog && (
        <OrderDialog
          id={dialog}
          newKind={bazaar ? "bazaar" : undefined}
          staff={staff}
          close={() => setDialog(null)}
          changed={() => setRefresh((n) => n + 1)}
        />
      )}
    </div>
  );
}
