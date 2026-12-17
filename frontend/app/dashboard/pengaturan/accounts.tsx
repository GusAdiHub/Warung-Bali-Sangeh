"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { UserPlus, Users, X } from "lucide-react";
import { api } from "@/lib/api";
import type { components } from "@/lib/schema";
import { read, RequestError, Resource } from "../pesanan/resource";

type Account = components["schemas"]["Account"];
type Editor =
  | { action: "create"; account?: never }
  | { action: "edit" | "reset" | "activate" | "deactivate"; account: Account };
const root = "/api/v1/admin/users";
const titles = {
  create: "Tambah kasir",
  edit: "Edit kasir",
  reset: "Atur ulang kata sandi",
  activate: "Aktifkan kasir",
  deactivate: "Nonaktifkan kasir",
};
const messages = {
  create: "Akun kasir ditambahkan.",
  edit: "Data kasir diperbarui.",
  reset: "Kata sandi diperbarui. Sesi lama sudah ditutup.",
  activate: "Akun kasir diaktifkan.",
  deactivate: "Akun kasir dinonaktifkan.",
};

function AccountDialog({
  editor,
  csrf,
  close,
}: {
  editor: Editor;
  csrf: string;
  close: (message?: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const { action, account } = editor;
  const profile = action === "create" || action === "edit";
  const credentials = action === "create" || action === "reset";
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "");
    const identity = {
      display_name: text("name").trim(),
      username: text("username").trim(),
    };
    const password = text("password");
    if (profile && (!identity.display_name || !identity.username))
      return setError("Isi nama dan nama pengguna.");
    if (credentials && !password.trim()) return setError("Isi kata sandi.");
    if (credentials && password !== text("confirm"))
      return setError("Konfirmasi kata sandi tidak cocok.");
    const header = { "X-CSRF-Token": csrf };
    setPending(true);
    setError("");
    try {
      if (action === "create") {
        await read(
          api.POST(root, {
            params: { header },
            body: { ...identity, password },
          }),
        );
      } else {
        const version = account.version;
        await read(
          api.PATCH("/api/v1/admin/users/{user_id}", {
            params: { header, path: { user_id: account.id } },
            body:
              action === "edit"
                ? { action, version, ...identity }
                : action === "reset"
                  ? { action, version, password }
                  : { action, version },
          }),
        );
      }
      close(messages[action]);
    } catch (err) {
      setError(
        err instanceof RequestError
          ? err.message
          : "Tidak dapat menyimpan. Periksa koneksi.",
      );
      setPending(false);
    }
  }
  return (
    <dialog
      className="order-dialog account-dialog"
      ref={dialog}
      aria-labelledby="account-title"
      onCancel={(event) => {
        if (pending) event.preventDefault();
        else close();
      }}
    >
      <button
        type="button"
        className="square close-order"
        aria-label="Tutup"
        disabled={pending}
        onClick={() => close()}
      >
        <X />
      </button>
      <h2 id="account-title">{titles[action]}</h2>
      <form method="post" onSubmit={save}>
        <fieldset disabled={pending}>
          {account && !profile && (
            <p>
              <strong>{account.display_name}</strong> · @{account.username}
            </p>
          )}
          {action === "deactivate" && (
            <p>
              Kasir akan keluar dari semua perangkat dan tidak bisa masuk sampai
              akunnya diaktifkan kembali.
            </p>
          )}
          {action === "activate" && (
            <p>Kasir dapat masuk kembali dengan kata sandi terakhir.</p>
          )}
          {action === "reset" && (
            <p>Semua sesi kasir ini akan ditutup setelah kata sandi diganti.</p>
          )}
          {profile && (
            <>
              <label>
                Nama lengkap
                <input
                  required
                  name="name"
                  defaultValue={account?.display_name}
                  autoComplete="off"
                />
              </label>
              <label>
                Nama pengguna
                <input
                  required
                  name="username"
                  defaultValue={account?.username}
                  autoCapitalize="none"
                  autoComplete="off"
                  maxLength={128}
                />
              </label>
            </>
          )}
          {credentials && (
            <>
              <label>
                Kata sandi baru
                <input
                  required
                  type="password"
                  name="password"
                  autoComplete="new-password"
                  maxLength={1024}
                />
              </label>
              <label>
                Konfirmasi kata sandi
                <input
                  required
                  type="password"
                  name="confirm"
                  autoComplete="new-password"
                  maxLength={1024}
                />
              </label>
            </>
          )}
        </fieldset>
        {error && (
          <p className="warning" role="alert">
            {error}
          </p>
        )}
        <div className="controls">
          <button
            type="button"
            className="quiet"
            disabled={pending}
            onClick={() => close()}
          >
            Batal
          </button>
          <button
            className={action === "deactivate" ? "danger" : "primary"}
            disabled={pending}
          >
            {pending ? "Menyimpan…" : profile ? "Simpan" : titles[action]}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export default function Accounts({ csrf }: { csrf: string }) {
  const [editor, open] = useState<Editor | null>(null);
  const [notice, setNotice] = useState("");
  const [revision, refresh] = useState(0);
  return (
    <div className="order-board accounts">
      <section>
        <div className="board-title">
          <h2>
            <Users size={20} />
            Manajemen akun
          </h2>
          <button
            className="primary"
            onClick={() => open({ action: "create" })}
          >
            <UserPlus size={18} />
            Tambah kasir
          </button>
        </div>
        {notice && <p role="status">{notice}</p>}
        <Resource
          key={revision}
          load={(signal) => read(api.GET(root, { signal }))}
        >
          {(staff) => (
            <ul aria-label="Daftar staf">
              {staff.map((account) => (
                <li key={account.id}>
                  <div className="account-identity">
                    <strong>{account.display_name}</strong>
                    <small>
                      @{account.username} ·{" "}
                      {account.role === "owner" ? "Pemilik" : "Kasir"}
                    </small>
                  </div>
                  <span className={account.active ? "enabled" : "disabled"}>
                    {account.active ? "Aktif" : "Nonaktif"}
                  </span>
                  {account.role === "cashier" && (
                    <div className="account-actions">
                      <button
                        className="quiet"
                        onClick={() => open({ action: "edit", account })}
                      >
                        Edit
                      </button>
                      <button
                        className="quiet"
                        onClick={() => open({ action: "reset", account })}
                      >
                        Atur ulang kata sandi
                      </button>
                      <button
                        className={account.active ? "danger" : "secondary"}
                        onClick={() =>
                          open({
                            action: account.active ? "deactivate" : "activate",
                            account,
                          })
                        }
                      >
                        {account.active ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Resource>
      </section>
      {editor && (
        <AccountDialog
          csrf={csrf}
          editor={editor}
          close={(message) => {
            open(null);
            if (message) {
              setNotice(message);
              refresh((value) => value + 1);
            }
          }}
        />
      )}
    </div>
  );
}
