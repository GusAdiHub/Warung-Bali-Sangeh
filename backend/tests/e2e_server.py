"""API Playwright dengan akun sekali pakai di PostgreSQL terisolasi."""

import os

import psycopg
import uvicorn

from app.auth import hasher
from tests.cluster import temporary_db


def run() -> None:
    password = os.environ.pop("WBS_E2E_PASSWORD")
    with temporary_db() as dsn:
        with psycopg.connect(dsn) as db:
            db.execute(
                """UPDATE users SET active=true,password_hash=%s
                          WHERE username IN ('dummy_owner','dummy_cashier')""",
                (hasher.hash(password),),
            )
            # Akun terpisah agar skenario bazar dan CMS tidak memakai kuota login pemilik lain.
            db.execute("""INSERT INTO users(username,display_name,role,password_hash,active)
                          SELECT 'dummy_bazaar','Pemilik Bazar Dummy',role,password_hash,true
                          FROM users WHERE username='dummy_owner'""")
            db.execute("""INSERT INTO users(username,display_name,role,password_hash,active)
                          SELECT 'dummy_cms','Pemilik CMS Dummy',role,password_hash,true
                          FROM users WHERE username='dummy_owner'""")
        uvicorn.run("app.main:app", host="127.0.0.1", port=8100)


if __name__ == "__main__":
    run()
