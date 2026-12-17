"""Buat pemilik pertama di database pengembangan melalui terminal lokal."""

from getpass import getpass
import os

import psycopg

from app.auth import hasher


def main() -> None:
    if os.getenv("APP_ENV") != "development" or os.getenv("PGDATABASE") != "wbs_dev":
        raise SystemExit("Hanya tersedia untuk development dengan database wbs_dev.")
    username = input("Nama pengguna pemilik: ").strip()
    if not 1 <= len(username) <= 128:
        raise SystemExit("Nama pengguna harus berisi 1–128 karakter.")
    password = getpass("Kata sandi: ")
    if (
        not password.strip()
        or len(password) > 1024
        or password != getpass("Ulangi kata sandi: ")
    ):
        raise SystemExit("Kata sandi tidak valid atau tidak cocok.")
    encoded = hasher.hash(password)
    with psycopg.connect() as db:
        db.execute("LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE")
        if db.execute("SELECT 1 FROM users WHERE role='owner' AND active").fetchone():
            raise SystemExit("Pemilik aktif sudah ada.")
        result = db.execute(
            """
            INSERT INTO users (username,display_name,role,password_hash,active)
            VALUES (%s,%s,'owner',%s,true) ON CONFLICT DO NOTHING RETURNING id
        """,
            (username, username, encoded),
        )
        if not result.fetchone():
            raise SystemExit("Nama pengguna sudah digunakan.")
    print("Akun pemilik pengembangan dibuat.")


if __name__ == "__main__":
    main()
