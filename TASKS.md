# Backlog implementasi
Task aktif WBS-001 (BLOCKED). Task lainnya TODO. Baca PRD bagian terkait untuk setiap task; DESIGN hanya untuk UI (002,006,007,009–014 sesuai kebutuhan); TECH bagian terkait untuk setup/backend/test/deploy. Baca gambar hanya saat review visual. Jangan mark DONE tanpa bukti. P0 saja untuk MVP.

| ID | Task | Dependensi | Acceptance |
|---|---|---|---|
| WBS-001 | **BLOCKED** — Bootstrap monorepo, lockfiles, env, Compose dev, CI/linter/test harness | — | make check tersedia dan CI smoke lulus |
| WBS-002 | Prototype visual publik dan dashboard dummy | 001 | screenshot 1440/390; sesuai DESIGN; tidak ada checkout; review pengguna wajib |
| WBS-003 | Schema + migrations + seed dummy | 001 | migrate fresh DB, constraints, T14 |
| WBS-004 | Auth/session/RBAC | 003 | T01,T13 auth |
| WBS-005 | Kontrak OpenAPI + order CRUD/status/audit | 003,004 | T02,T03,T05,T11,T17 |
| WBS-006 | UI papan pesanan, detail, form, filter | 002 approved,005 | T02,T03,T11,T15 |
| WBS-007 | Rayunan custom | 005,006 | T04,T05 |
| WBS-008 | Ledger DP/pelunasan dan pembatalan | 005,006 | T06,T07,T17; aturan DP yang belum pasti tidak dipaksakan |
| WBS-009 | Kalender dan aula | 005,006 | T08,T14 |
| WBS-010 | Bazar agreement + redemption + recap | 005,006 | T09,T10; settlement belum pasti tidak diotomasi |
| WBS-011 | CMS menu/konten/media | 004,003 | T12,T13 upload |
| WBS-012 | Integrasi website publik dengan CMS | 002 approved,011 | T12,T15; konten belum resmi unpublished |
| WBS-013 | Dashboard ringkasan dan hak akses final | 006–010 | angka berdasarkan query nyata, filter dan RBAC |
| WBS-014 | E2E, keamanan, aksesibilitas, UAT | 007–013 | T01–T15,T17 lulus; owner/cashier review |
| WBS-015 | Staging, backup/restore, runbook | 014 | T16; approval sebelum produksi |

Status format: TODO / IN_PROGRESS / BLOCKED / DONE. Tambahkan bukti PR/command, keputusan, blocker di bawah ketika dikerjakan. WBS-002 adalah gate visual, bukan izin menambah scope. Deployment produksi di luar eksekusi otomatis.

## WBS-001 — BLOCKED (14 Desember 2026)

- Pengguna menyetujui stack dan gate TECH.md. Monorepo, lockfile, contoh env, Compose dev, Makefile dan GitHub Actions untuk PR sudah dibuat. Build memakai Webpack karena sandbox melarang port internal Turbopack.
- `make check` lulus di proyek utama dan di salinan bersih setelah `make install` (macOS, Node 22.24.0, Python 3.12, CI=true). ESLint, Prettier, tsc, Ruff, mypy, build, Vitest (1), Pytest (1) dan Playwright (1) lulus.
- `pip check` dan `docker-compose --env-file .env.example config --quiet` lulus dengan Compose standalone v5.8.1. Kontainer tidak dijalankan.
- Sisa blocker hanya bukti smoke di GitHub Actions. Folder belum berupa repo Git. Verifikasi job `smoke` pada PR atau workflow_dispatch sebelum menandai DONE dan melanjutkan WBS-002.
