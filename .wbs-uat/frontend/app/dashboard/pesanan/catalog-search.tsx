import { useEffect, useId, useRef, useState } from "react";
import { Search } from "lucide-react";
import { api } from "@/lib/api";
import type { components } from "@/lib/schema";
import { currency } from "./model";
import { read, RequestError } from "./resource";

export type CatalogMatch = components["schemas"]["CatalogMatch"];

export default function CatalogSearch({
  add,
}: {
  add: (item: CatalogMatch) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [notice, setNotice] = useState("");
  const [result, setResult] = useState<{
    items: CatalogMatch[];
    error?: string;
  }>();
  const [retry, setRetry] = useState(0);
  const query = text.trim();
  const expanded = open && !!query;
  const items = result?.items ?? [];

  useEffect(() => {
    if (!expanded) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timer = window.setTimeout(async () => {
      try {
        const matches = await read(
          api.GET("/api/v1/admin/orders/catalog", {
            signal,
            params: { query: { q: query } },
          }),
        );
        if (!signal.aborted) setResult({ items: matches });
      } catch (error) {
        if (!signal.aborted)
          setResult({
            items: [],
            error:
              error instanceof RequestError
                ? error.message
                : "Tidak dapat memuat menu. Periksa koneksi.",
          });
      }
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [expanded, query, retry]);

  function close() {
    setOpen(false);
    setActive(-1);
    setResult(undefined);
  }

  function choose(item: CatalogMatch) {
    add(item);
    setNotice(item.name + " ditambahkan.");
    setText("");
    input.current?.focus();
    close();
  }

  return (
    <div
      className="catalog-search"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <label htmlFor={id}>Cari makanan atau paket</label>
      <div className="catalog-input">
        <Search size={18} aria-hidden="true" />
        <input
          id={id}
          ref={input}
          role="combobox"
          aria-expanded={expanded}
          aria-controls={expanded ? id + "-list" : undefined}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? id + "-" + active : undefined}
          type="search"
          autoComplete="off"
          value={text}
          maxLength={100}
          placeholder="Ketik nama menu, misalnya ayam"
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(event) => {
            const next = event.target.value;
            if (next.trim() !== query) setResult(undefined);
            setText(next);
            setOpen(true);
            setActive(-1);
            setNotice("");
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Escape" && expanded) {
              event.preventDefault();
              event.stopPropagation();
              close();
            } else if (event.key === "Enter") {
              event.preventDefault();
              const match = items[active < 0 ? 0 : active];
              if (match) choose(match);
            } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              setOpen(true);
              if (!items.length) return;
              const next =
                event.key === "ArrowDown"
                  ? (active + 1) % items.length
                  : active <= 0
                    ? items.length - 1
                    : active - 1;
              setActive(next);
              document
                .getElementById(id + "-" + next)
                ?.scrollIntoView({ block: "nearest" });
            }
          }}
        />
      </div>
      {expanded && (
        <div className="catalog-popup">
          <ul id={id + "-list"} role="listbox" aria-label="Saran menu">
            {items.map((item, index) => (
              <li
                key={item.id}
                id={id + "-" + index}
                role="option"
                aria-selected={active === index}
                className="catalog-result"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(item)}
              >
                <span className="catalog-result-name">
                  <strong>{item.name}</strong>
                  <small>{item.category}</small>
                </span>
                <span className="catalog-result-price">
                  {item.price === null
                    ? "Harga belum diisi"
                    : currency(item.price)}
                </span>
              </li>
            ))}
          </ul>
          {!result ? (
            <p role="status">Mencari menu…</p>
          ) : result.error ? (
            <div className="feedback" role="alert">
              {result.error}
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  input.current?.focus();
                  setResult(undefined);
                  setRetry(retry + 1);
                }}
              >
                Coba lagi
              </button>
            </div>
          ) : (
            !items.length && (
              <p role="status">
                Menu belum ditemukan. Coba kata lain atau isi item manual.
              </p>
            )
          )}
        </div>
      )}
      <span role="status">{notice}</span>
    </div>
  );
}
