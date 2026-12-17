"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { ChevronRight, Plus, X, ImageIcon } from "lucide-react";
import { api } from "@/lib/api";
import type { components } from "@/lib/schema";
import { currency } from "../pesanan/model";
import { read, Resource, RequestError } from "../pesanan/resource";

type S = components["schemas"];
type Draft = S["Revision"]["draft"];
type Catalog = S["Catalog"];
type Item = S["Category"] | S["Menu"] | S["Content"];
type Action = S["Change"]["action"];
const labels = {
  category: "Kategori",
  menu: "Menu",
  content: "Konten",
  media: "Media",
};
type Tab = keyof typeof labels;
const sections = {
  profile: "Profil",
  service: "Layanan",
  contact: "Kontak",
  hours: "Jam operasional",
  gallery: "Galeri",
};
const root = "/api/v1/admin/cms";
const title = (item: Item) => ("title" in item ? item.title : item.name);
const archived = (item: Item) => "archived_at" in item && !!item.archived_at;
const state = (item: Item) =>
  archived(item) ? "Diarsipkan" : item.published ? "Terbit" : "Draft";
function description(item: Item, data: Catalog) {
  if ("category_id" in item)
    return [
      data.categories.find((c) => c.id === item.category_id)?.name,
      item.is_package ? "Paket" : "Satuan",
      item.available ? "Tersedia" : "Tidak tersedia",
      item.show_price ? currency(item.price) : "Harga disembunyikan",
    ].join(" · ");
  if ("section" in item)
    return item.section ? sections[item.section] : "Bagian belum dipilih";
  return "Kategori menu";
}
function Photo({ media }: { media: S["Media"] }) {
  return (
    <Image
      unoptimized
      src={root + "/media/" + media.id}
      width={240}
      height={160}
      alt={media.alt_text ?? "Foto unggahan"}
    />
  );
}
function MediaPicker({
  data,
  initial,
}: {
  data: Catalog;
  initial?: string | null;
}) {
  const [id, setId] = useState(initial ?? "");
  const selected = data.media.find((m) => m.id === id);
  return (
    <>
      <label>
        Foto
        <select name="media" value={id} onChange={(e) => setId(e.target.value)}>
          <option value="">Tanpa foto</option>
          {data.media.map((m, i) => (
            <option key={m.id} value={m.id}>
              {m.alt_text ?? "Foto " + (data.media.length - i)}
            </option>
          ))}
        </select>
      </label>
      {selected ? (
        <Photo media={selected} />
      ) : (
        <p>Unggah foto melalui bagian Media sebelum memilihnya.</p>
      )}
    </>
  );
}

function Fields({ data, tab, item }: { data: Catalog; tab: Tab; item?: Item }) {
  const menu = item && "category_id" in item ? item : undefined;
  const content = item && "title" in item ? item : undefined;
  const [isPackage, setPackage] = useState(menu?.is_package ?? false);
  const [contents, setContents] = useState(() =>
    (menu?.package_contents.length ? menu.package_contents : [""]).map(
      (value, id) => ({ id, value }),
    ),
  );
  const nextId = useRef(contents.length);
  const [section, setSection] = useState(content?.section ?? "");
  if (tab === "media")
    return (
      <>
        <p>
          JPEG, PNG atau WebP hingga 5 MiB dan 20 megapiksel. Foto baru hanya
          terlihat oleh pemilik sampai digunakan dalam publikasi.
        </p>
        <label>
          File foto
          <input
            name="file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
          />
        </label>
        <label>
          Teks alternatif
          <input name="alt" placeholder="Jelaskan isi foto secara singkat" />
        </label>
      </>
    );
  if (tab === "content")
    return (
      <>
        <label>
          Bagian
          <select
            required
            name="section"
            value={section}
            onChange={(e) => setSection(e.target.value as typeof section)}
          >
            <option value="">Pilih bagian</option>
            {Object.entries(sections).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {section === "service" && (
          <label>
            Layanan
            <select name="service" defaultValue={content?.service ?? ""}>
              <option value="">Layanan umum</option>
              <option value="aula">Aula</option>
              <option value="bazar">Bazar</option>
              <option value="rayunan">Rayunan</option>
            </select>
          </label>
        )}
        {section === "contact" && (
          <div className="fields">
            <label>
              Nomor WhatsApp
              <input
                name="whatsapp"
                inputMode="tel"
                pattern="[1-9][0-9]{6,14}"
                defaultValue={content?.whatsapp ?? ""}
              />
            </label>
            <label>
              Nomor telepon
              <input
                name="phone"
                inputMode="tel"
                pattern="[1-9][0-9]{6,14}"
                defaultValue={content?.phone ?? ""}
              />
            </label>
            <p>
              Masukkan kode negara dan nomor dalam digit, tanpa tanda tambah
              atau spasi.
            </p>
          </div>
        )}
        <label>
          Judul
          <input required name="title" defaultValue={content?.title} />
        </label>
        <label>
          Isi konten
          <textarea rows={5} name="body" defaultValue={content?.body ?? ""} />
        </label>
        <MediaPicker data={data} initial={content?.media_id} />
      </>
    );
  if (tab === "category")
    return (
      <label>
        Nama kategori
        <input required name="name" defaultValue={item && title(item)} />
      </label>
    );
  return (
    <>
      <label>
        Nama menu
        <input required name="name" defaultValue={menu?.name} />
      </label>
      <div className="fields">
        <label>
          Kategori
          <select
            name="category"
            required
            defaultValue={menu?.category_id ?? ""}
          >
            <option value="">Pilih kategori</option>
            {data.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {!c.published && " (draft)"}
              </option>
            ))}
          </select>
        </label>
        <label>
          Jenis menu
          <select
            name="unit"
            value={isPackage ? "package" : "single"}
            onChange={(e) => setPackage(e.target.value === "package")}
          >
            <option value="single">Satuan</option>
            <option value="package">Paket</option>
          </select>
        </label>
      </div>
      {isPackage && (
        <div className="package-contents">
          <strong>Isi paket (opsional)</strong>
          {contents.map(({ id, value }, index) => (
            <div key={id}>
              <input
                aria-label={"Isian paket " + (index + 1)}
                name="packageContent"
                placeholder="Contoh: plecing kangkung"
                value={value}
                onChange={(e) =>
                  setContents(
                    contents.map((row) =>
                      row.id === id ? { ...row, value: e.target.value } : row,
                    ),
                  )
                }
              />
              <button
                type="button"
                className="square"
                aria-label={"Hapus isian " + (index + 1)}
                onClick={() =>
                  setContents(contents.filter((row) => row.id !== id))
                }
              >
                <X />
              </button>
            </div>
          ))}
          <button
            type="button"
            className="secondary"
            onClick={() =>
              setContents([...contents, { id: nextId.current++, value: "" }])
            }
          >
            <Plus /> Tambah isian
          </button>
        </div>
      )}
      <label>
        Deskripsi
        <textarea
          name="description"
          rows={2}
          defaultValue={menu?.description ?? ""}
        />
      </label>
      <label>
        Harga (Rp)
        <input
          inputMode="numeric"
          name="price"
          placeholder="Belum diketahui"
          defaultValue={menu?.price ?? ""}
        />
      </label>
      <div className="fields">
        <label className="tick">
          <input
            type="checkbox"
            name="show"
            defaultChecked={menu?.show_price}
          />
          Tampilkan harga
        </label>
        <label className="tick">
          <input
            type="checkbox"
            name="available"
            defaultChecked={menu?.available}
          />
          Tersedia
        </label>
      </div>
      <MediaPicker data={data} initial={menu?.media_id} />
    </>
  );
}

function toDraft(tab: Tab, fields: FormData): Draft {
  const value = (name: string) => String(fields.get(name) ?? "").trim();
  const name = value("name");
  const media_id = value("media") || null;
  if (tab === "category") return { kind: tab, name };
  if (tab === "content")
    return {
      kind: tab,
      section: value("section") as S["ContentDraft"]["section"],
      title: value("title"),
      body: value("body") || null,
      service: (value("service") || null) as S["ContentDraft"]["service"],
      whatsapp: value("whatsapp") || null,
      phone: value("phone") || null,
      media_id,
    };
  const raw = value("price");
  if (raw && (!/^\d+$/.test(raw) || !Number.isSafeInteger(Number(raw))))
    throw new RequestError(
      "Masukkan harga rupiah bulat tanpa tanda baca.",
      422,
    );
  if (!raw && fields.has("show"))
    throw new RequestError(
      "Lengkapi harga atau nonaktifkan tampilan harga.",
      422,
    );
  return {
    kind: "menu",
    name,
    category_id: value("category"),
    description: value("description") || null,
    price: raw ? Number(raw) : null,
    show_price: fields.has("show"),
    available: fields.has("available"),
    is_package: value("unit") === "package",
    package_contents: fields
      .getAll("packageContent")
      .map((entry) => String(entry).trim())
      .filter(Boolean),
    media_id,
  };
}

type EditorProps = {
  tab: Tab;
  data: Catalog;
  item?: Item;
  csrf: string;
  close: (notice?: string) => void;
};
function Editor({ tab, data, item, csrf, close }: EditorProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [edit, setEdit] = useState(!item);
  const [confirmArchive, setArchive] = useState(false);
  const [pending, busy] = useState(false);
  const [error, fail] = useState("");
  const [verified, verify] = useState(false);
  const header = { "X-CSRF-Token": csrf };
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  async function run(request: () => Promise<unknown>, message: string) {
    if (pending) return;
    busy(true);
    fail("");
    try {
      await request();
      close(message);
    } catch (e) {
      fail(
        e instanceof RequestError
          ? e.message
          : "Gagal menyimpan. Periksa koneksi dan muat ulang daftar.",
      );
      busy(false);
    }
  }
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    if (tab === "media") {
      const file = fields.get("file");
      if (!(file instanceof File) || !file.size)
        return fail("Pilih foto yang dapat dibaca.");
      if (file.size > 5 * 1024 * 1024)
        return fail("Ukuran foto melebihi 5 MiB.");
      const alt = encodeURIComponent(String(fields.get("alt") ?? "").trim());
      void run(
        () =>
          read(
            api.POST("/api/v1/admin/cms/media", {
              params: { header: { ...header, "x-image-alt": alt } },
              headers: { "Content-Type": file.type },
              body: file.name,
              bodySerializer: () => file,
            }),
          ),
        "Foto tersimpan di Media.",
      );
      return;
    }
    void run(() => {
      const draft = toDraft(tab, fields);
      return item
        ? read(
            api.PUT("/api/v1/admin/cms/drafts/{item_id}", {
              params: { header, path: { item_id: item.id } },
              body: { draft, version: item.version },
            }),
          )
        : read(
            api.POST("/api/v1/admin/cms/drafts", {
              params: { header },
              body: draft,
            }),
          );
    }, "Draft tersimpan.");
  }
  function change(action: Action) {
    if (!item || tab === "media") return;
    const message = {
      publish: "Publikasi tersimpan.",
      unpublish: "Publikasi ditarik. Data kembali menjadi draft.",
      archive: "Menu diarsipkan.",
    };
    void run(
      () =>
        read(
          api.POST("/api/v1/admin/cms/{kind}/{item_id}/status", {
            params: { header, path: { kind: tab, item_id: item.id } },
            body: { version: item.version, action, verified },
          }),
        ),
      message[action],
    );
  }
  const photo =
    item && "media_id" in item
      ? data.media.find((m) => m.id === item.media_id)
      : undefined;
  return (
    <dialog
      className="order-dialog cms-editor"
      aria-labelledby="cms-title"
      ref={ref}
      onCancel={(e) => {
        if (pending) e.preventDefault();
        else close();
      }}
    >
      <button
        className="square close-order"
        disabled={pending}
        onClick={() => close()}
        aria-label="Tutup editor"
      >
        <X />
      </button>
      <h2 id="cms-title">
        {tab === "media"
          ? "Unggah foto"
          : (edit ? (item ? "Edit " : "Tambah ") : "Pratinjau ") +
            labels[tab].toLowerCase()}
      </h2>
      {edit ? (
        <form onSubmit={save}>
          <fieldset disabled={pending}>
            <Fields data={data} item={item} tab={tab} />
          </fieldset>
          <div className="controls">
            <button
              type="button"
              disabled={pending}
              className="quiet"
              onClick={() => close()}
            >
              Batal
            </button>
            <button className="primary" disabled={pending}>
              {tab === "media" ? "Simpan foto" : "Simpan draft"}
            </button>
          </div>
        </form>
      ) : (
        item && (
          <>
            <div className="cms-preview">
              {photo && <Photo media={photo} />}
              <h3>{title(item)}</h3>
              <p>{description(item, data)}</p>
              {"body" in item && (
                <>
                  <p>{item.body}</p>
                  {item.service && <p>Layanan · {item.service}</p>}
                  {item.whatsapp && <p>WhatsApp · +{item.whatsapp}</p>}
                  {item.phone && <p>Telepon · +{item.phone}</p>}
                </>
              )}
              {"package_contents" in item &&
                item.package_contents.length > 0 && (
                  <p>Isi paket · {item.package_contents.join(", ")}</p>
                )}
              {"description" in item && <p>{item.description}</p>}
            </div>
            {"price" in item && !item.show_price && (
              <p>Harga internal · {currency(item.price)}</p>
            )}
            {confirmArchive ? (
              <>
                <p>
                  Arsipkan menu ini? Menu akan hilang dari katalog. Riwayat
                  pesanan tetap tersimpan.
                </p>
                <div className="controls">
                  <button
                    className="quiet"
                    onClick={() => setArchive(false)}
                    disabled={pending}
                  >
                    Batal
                  </button>
                  <button
                    className="danger"
                    disabled={pending}
                    onClick={() => change("archive")}
                  >
                    Ya, arsipkan
                  </button>
                </div>
              </>
            ) : (
              !archived(item) && (
                <>
                  {!item.published ? (
                    <label className="tick">
                      <input
                        type="checkbox"
                        checked={verified}
                        onChange={(e) => verify(e.target.checked)}
                      />
                      Saya sudah memverifikasi data dan foto untuk publikasi.
                    </label>
                  ) : (
                    <p>
                      Tarik publikasi untuk mengedit.{" "}
                      {tab === "category" &&
                        "Menu di kategori ini juga akan tersembunyi."}
                    </p>
                  )}
                  <div className="controls">
                    {tab === "menu" && (
                      <button
                        disabled={pending}
                        className="danger"
                        onClick={() => setArchive(true)}
                      >
                        Arsipkan
                      </button>
                    )}
                    {item.published ? (
                      <button
                        disabled={pending}
                        className="secondary"
                        onClick={() => change("unpublish")}
                      >
                        Tarik publikasi
                      </button>
                    ) : (
                      <>
                        <button
                          disabled={pending}
                          className="secondary"
                          onClick={() => {
                            setEdit(true);
                            fail("");
                          }}
                        >
                          Edit draft
                        </button>
                        <button
                          disabled={pending || !verified}
                          className="primary"
                          onClick={() => change("publish")}
                        >
                          Terbitkan
                        </button>
                      </>
                    )}
                  </div>
                </>
              )
            )}
          </>
        )
      )}
      {pending && <p role="status">Menyimpan…</p>}
      {error && (
        <p className="warning" role="alert">
          {error}
        </p>
      )}
    </dialog>
  );
}

export default function Cms({ csrf }: { csrf: string }) {
  const [tab, choose] = useState<Tab>("menu");
  const [editor, open] = useState<{ item?: Item } | null>(null);
  const [notice, setNotice] = useState("");
  const [revision, refresh] = useState(0);
  function close(message?: string) {
    open(null);
    setNotice(message ?? "");
    refresh((n) => n + 1);
  }
  return (
    <div className="order-board cms">
      <section>
        <Resource
          key={revision}
          load={(signal) => read(api.GET(root, { signal }))}
        >
          {(data) => {
            const items = {
              menu: data.menus,
              category: data.categories,
              content: data.content,
              media: [],
            }[tab];
            return (
              <>
                <div className="cms-bar">
                  <div role="group" aria-label="Bagian CMS">
                    {(Object.keys(labels) as Tab[]).map((id) => (
                      <button
                        key={id}
                        className="quiet"
                        aria-pressed={tab === id}
                        onClick={() => {
                          choose(id);
                          setNotice("");
                        }}
                      >
                        {labels[id]}
                      </button>
                    ))}
                  </div>
                  <button className="primary" onClick={() => open({})}>
                    <Plus />
                    {tab === "media"
                      ? "Unggah foto"
                      : "Tambah " + labels[tab].toLowerCase()}
                  </button>
                </div>
                {notice && (
                  <p role="status" className="notice">
                    {notice}
                  </p>
                )}
                {tab === "media" ? (
                  data.media.length ? (
                    <div className="cms-photos">
                      {data.media.map((m, i) => (
                        <figure key={m.id}>
                          <Photo media={m} />
                          <figcaption>
                            {m.alt_text ?? "Foto " + (data.media.length - i)}
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                  ) : (
                    <p className="feedback">Belum ada foto.</p>
                  )
                ) : items.length ? (
                  <ul className="cms-items">
                    {items.map((item) => {
                      const photo =
                        "media_id" in item
                          ? data.media.find((m) => m.id === item.media_id)
                          : undefined;
                      return (
                        <li key={item.id}>
                          <button onClick={() => open({ item })}>
                            {tab !== "category" &&
                              (photo ? (
                                <Photo media={photo} />
                              ) : (
                                <span className="cms-placeholder">
                                  <ImageIcon />
                                </span>
                              ))}
                            <span className="cms-name">
                              {title(item)}
                              <small>{description(item, data)}</small>
                            </span>
                            <span
                              className={
                                "status " +
                                (item.published ? "confirmed" : "draft")
                              }
                            >
                              {state(item)}
                            </span>
                            <ChevronRight />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="feedback">
                    Belum ada {labels[tab].toLowerCase()}.
                  </p>
                )}
                {editor && (
                  <Editor
                    tab={tab}
                    item={editor.item}
                    data={data}
                    csrf={csrf}
                    close={close}
                  />
                )}
              </>
            );
          }}
        </Resource>
      </section>
    </div>
  );
}
