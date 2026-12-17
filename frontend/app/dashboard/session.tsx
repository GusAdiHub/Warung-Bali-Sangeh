"use client";

import { useState, type FormEvent } from "react";
import { LogOut } from "lucide-react";
import { Brand } from "../illustrations";

const offline = "Layanan masuk belum tersedia. Coba lagi.";

export function Login({
  expired,
  unavailable,
}: {
  expired?: boolean;
  unavailable?: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(
    unavailable
      ? offline
      : expired
        ? "Sesi berakhir. Silakan masuk kembali."
        : "",
  );
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(data)),
      });
      if (response.ok) {
        window.location.reload();
        return;
      }
      setError(
        response.status === 429
          ? "Terlalu banyak percobaan. Coba lagi dalam satu menit."
          : response.status === 401
            ? "Nama pengguna atau kata sandi salah."
            : offline,
      );
    } catch {
      setError(offline);
    }
    setPending(false);
  }
  return (
    <main className="staff-login">
      <form method="post" action="/api/v1/auth/login" onSubmit={submit}>
        <Brand />
        <h1>Masuk staf</h1>
        <label>
          Nama pengguna
          <input
            name="username"
            required
            maxLength={128}
            autoComplete="username"
          />
        </label>
        <label>
          Kata sandi
          <input
            type="password"
            name="password"
            required
            maxLength={1024}
            autoComplete="current-password"
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={pending}>
          {pending ? "Memeriksa…" : "Masuk"}
        </button>
      </form>
    </main>
  );
}

export function Logout({ csrf }: { csrf: string }) {
  const [failed, setFailed] = useState(false);
  async function logout() {
    try {
      const response = await fetch("/api/v1/auth/logout", {
        method: "POST",
        headers: { "X-CSRF-Token": csrf },
      });
      if (response.ok || response.status === 401) {
        window.location.replace("/dashboard");
        return;
      }
    } catch {
      /* Tampilkan kegagalan agar pengguna tahu sesi bisa masih aktif. */
    }
    setFailed(true);
  }
  return (
    <>
      <button
        type="button"
        className="square"
        aria-label="Keluar"
        title="Keluar"
        onClick={logout}
      >
        <LogOut />
      </button>
      {failed && <p role="alert">Gagal keluar. Coba lagi.</p>}
    </>
  );
}
