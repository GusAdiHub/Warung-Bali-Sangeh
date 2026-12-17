"use client";

export function ReloadCatalog() {
  return (
    <button
      type="button"
      className="catalog-retry"
      onClick={() => window.location.reload()}
    >
      Muat ulang halaman
    </button>
  );
}
