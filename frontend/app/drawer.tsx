"use client";
import { Menu, X } from "lucide-react";
import { useRef, type ReactNode } from "react";

export function Drawer({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        className="square opener"
        aria-label="Buka navigasi"
        aria-haspopup="dialog"
        onClick={() => ref.current?.showModal()}
      >
        <Menu />
      </button>
      <dialog className="drawer" ref={ref} aria-label="Navigasi">
        <button
          type="button"
          className="square"
          aria-label="Tutup navigasi"
          onClick={() => ref.current?.close()}
        >
          <X />
        </button>
        <nav
          onClick={(event) => {
            if ((event.target as Element).closest("a")) ref.current?.close();
          }}
        >
          {children}
        </nav>
      </dialog>
    </>
  );
}
