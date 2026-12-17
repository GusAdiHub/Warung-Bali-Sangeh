"use client";
import Link from "next/link";
import { type ReactNode } from "react";
import {
  LayoutDashboard,
  ClipboardList,
  CalendarDays,
  Landmark,
  Handshake,
  Utensils,
  BookOpen,
  Settings,
} from "lucide-react";
import { Drawer } from "../drawer";
import { Brand } from "../illustrations";
import { Logout } from "./session";

const navigation = [
  { label: "Ringkasan", Icon: LayoutDashboard, id: "ringkasan" },
  { label: "Pesanan", Icon: ClipboardList, id: "pesanan" },
  { label: "Kalender", Icon: CalendarDays, id: "kalender" },
  { label: "Aula", Icon: Landmark, id: "aula" },
  { label: "Bazar", Icon: Handshake, id: "bazar" },
  { label: "Rayunan", Icon: Utensils },
  { label: "Menu & Konten", id: "cms", Icon: BookOpen, ownerOnly: true },
  { label: "Pengaturan", id: "pengaturan", Icon: Settings, ownerOnly: true },
];
function linksFor(owner: boolean, active: string) {
  return navigation
    .filter(({ ownerOnly }) => owner || !ownerOnly)
    .map(({ label, Icon, id }) =>
      id ? (
        <Link
          key={label}
          aria-current={id === active ? "page" : undefined}
          href={id === "ringkasan" ? "/dashboard" : "/dashboard/" + id}
        >
          <Icon />
          {label}
        </Link>
      ) : (
        <span key={label} aria-disabled="true">
          <Icon />
          {label}
        </span>
      ),
    );
}

export default function Dashboard({
  name,
  owner,
  csrf,
  children,
  active,
  timestamp,
}: {
  name: string;
  owner: boolean;
  csrf: string;
  children: ReactNode;
  active: string;
  timestamp: string;
}) {
  const links = linksFor(owner, active);
  return (
    <div className="dashboard" id="ringkasan">
      <a href="#jadwal" className="skip">
        Lewati navigasi
      </a>
      <aside>
        <Brand />
        <nav aria-label="Navigasi staf">{links}</nav>
      </aside>
      <main id="jadwal" tabIndex={-1}>
        <header>
          <Drawer>{links}</Drawer>
          <div>
            <h1>{navigation.find((n) => n.id === active)?.label}</h1>
            <p>{timestamp}</p>
          </div>
          <div className="user">
            <span aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
            <div>
              {name}
              <small>{owner ? "Pemilik" : "Kasir"}</small>
            </div>
            <Logout csrf={csrf} />
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
