import { redirect } from "next/navigation";
import Accounts from "./pengaturan/accounts";
import Cms from "./cms/cms";
import { cookies } from "next/headers";
import { Login } from "./session";
import Dashboard from "./overview";
import "./dashboard.css";
import Board from "./pesanan/board";
import Summary from "./summary";
import Calendar from "./kalender/calendar";
import { localTime, displayTime } from "./pesanan/model";
import type { components } from "@/lib/schema";

export default async function StaffPage({
  accounts = false,
  cms = false,
  calendar,
  bazaar = false,
  board = false,
  create = false,
}: {
  accounts?: boolean;
  cms?: boolean;
  calendar?: "kalender" | "aula";
  bazaar?: boolean;
  board?: boolean;
  create?: boolean;
}) {
  const session = (await cookies()).get("__Host-wbs");
  if (!session) return <Login />;
  const origin = process.env.API_ORIGIN ?? "http://127.0.0.1:8000";
  const response = await fetch(origin + "/api/v1/auth/me", {
    headers: { Cookie: `__Host-wbs=${encodeURIComponent(session.value)}` },
    cache: "no-store",
    redirect: "error",
  }).catch(() => null);
  if (response?.status === 401) return <Login expired />;
  if (!response?.ok) return <Login unavailable />;
  const staff: components["schemas"]["SessionInfo"] = await response.json();
  if ((cms || accounts) && staff.role !== "owner") redirect("/dashboard");
  const now = new Date().toISOString();
  const today = localTime(now).slice(0, 10);
  return (
    <Dashboard
      name={staff.display_name}
      owner={staff.role === "owner"}
      csrf={staff.csrf_token}
      active={
        accounts
          ? "pengaturan"
          : cms
            ? "cms"
            : bazaar
              ? "bazar"
              : (calendar ?? (board ? "pesanan" : "ringkasan"))
      }
      timestamp={displayTime(now)}
    >
      {accounts ? (
        <Accounts csrf={staff.csrf_token} />
      ) : cms ? (
        <Cms csrf={staff.csrf_token} />
      ) : calendar ? (
        <Calendar
          today={today}
          hall={calendar === "aula"}
          owner={staff.role === "owner"}
          actor={staff.id}
          csrf={staff.csrf_token}
        />
      ) : board ? (
        <Board
          owner={staff.role === "owner"}
          actor={staff.id}
          csrf={staff.csrf_token}
          bazaar={bazaar}
          create={create}
        />
      ) : (
        <Summary
          today={today}
          owner={staff.role === "owner"}
          actor={staff.id}
          csrf={staff.csrf_token}
        />
      )}
    </Dashboard>
  );
}
