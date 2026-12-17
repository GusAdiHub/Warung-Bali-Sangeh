"""Smoke HTTPS untuk build staging dengan klaster dan akun sekali pakai."""

from contextlib import contextmanager
from collections.abc import Iterator
import os
from pathlib import Path
import secrets
import socket
import ssl
import subprocess
import sys
from tempfile import TemporaryDirectory
import time

import httpx
import psycopg

from app.auth import hasher
from tests.cluster import BACKEND, temporary_db

ORIGIN = "https://127.0.0.1:3443"


@contextmanager
def service(cwd: Path, command: list[str], **env: str) -> Iterator[None]:
    process = subprocess.Popen(command, cwd=cwd, env={**os.environ, **env})
    try:
        yield
    finally:
        process.terminate()
        process.wait(timeout=15)


def smoke() -> None:
    for port in (8120, 3443):
        with socket.socket() as listener:
            listener.bind(("127.0.0.1", port))
    with TemporaryDirectory() as tmp, temporary_db() as dsn:
        cert, key = Path(tmp) / "tls.crt", Path(tmp) / "tls.key"
        subprocess.run(
            [
                os.getenv("OPENSSL_BIN", "openssl"),
                "req",
                "-x509",
                "-newkey",
                "rsa:2048",
                "-nodes",
                "-keyout",
                key,
                "-out",
                cert,
                "-subj",
                "/CN=localhost",
                "-addext",
                "subjectAltName=IP:127.0.0.1",
            ],
            check=True,
            stderr=subprocess.DEVNULL,
        )
        password = secrets.token_urlsafe()
        with psycopg.connect(dsn) as db:
            db.execute(
                "UPDATE users SET active=true,password_hash=%s WHERE username='dummy_owner'",
                (hasher.hash(password),),
            )
        with (
            service(
                BACKEND,
                [
                    sys.executable,
                    "-m",
                    "uvicorn",
                    "app.main:app",
                    "--host",
                    "127.0.0.1",
                    "--port",
                    "8120",
                    "--no-access-log",
                ],
                APP_ORIGIN=ORIGIN,
                APP_ENV="staging",
            ),
            service(
                BACKEND.parent / "frontend",
                ["node", "scripts/staging.mjs"],
                TLS_CERT=str(cert),
                TLS_KEY=str(key),
                NODE_ENV="production",
                API_ORIGIN="http://127.0.0.1:8120",
            ),
            httpx.Client(
                base_url=ORIGIN,
                headers={"Origin": ORIGIN},
                verify=ssl.create_default_context(cafile=str(cert)),
                trust_env=False,
            ) as client,
        ):
            for _ in range(100):
                try:
                    if client.get("/api/v1/health").status_code == 200:
                        break
                except httpx.ConnectError:
                    pass
                time.sleep(0.2)
            else:
                raise RuntimeError("Staging tidak siap.")
            client.get("/").raise_for_status()
            client.get("/api/v1/public/catalog").raise_for_status()
            session = client.post(
                "/api/v1/auth/login",
                json={"username": "dummy_owner", "password": password},
            ).raise_for_status()
            client.headers["X-CSRF-Token"] = session.json()["csrf_token"]
            orders = "/api/v1/admin/orders"
            draft = (
                client.post(
                    orders,
                    json={"customer_name": "Uji staging dummy", "kind": "regular"},
                )
                .raise_for_status()
                .json()
            )
            saved = client.get(orders + "/" + draft["id"]).raise_for_status().json()
            if saved["customer_name"] != "Uji staging dummy":
                raise RuntimeError("Draft tidak sesuai.")
            client.post("/api/v1/auth/logout").raise_for_status()
            print(
                "HTTPS, kesehatan, publik, login, simpan dan baca draft serta logout lulus."
            )


if __name__ == "__main__":
    smoke()
