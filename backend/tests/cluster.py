from collections.abc import Iterator
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

import psycopg
import pytest
from contextlib import contextmanager

BACKEND = Path(__file__).resolve().parents[1]


@contextmanager
def temporary_db() -> Iterator[str]:
    """Klaster sekali pakai tanpa TCP. Tidak menggunakan server dari env lokal."""
    bindir = Path(subprocess.check_output(["pg_config", "--bindir"], text=True).strip())
    with (
        TemporaryDirectory(prefix="wbs-") as tmp,
        pytest.MonkeyPatch.context() as patch,
    ):
        # PGHOSTADDR dan PGSERVICE bisa mengalihkan koneksi libpq meski host diisi.
        for key in list(os.environ):
            if key.startswith("PG"):
                patch.delenv(key)
        data = Path(tmp) / "data"
        env = os.environ.copy()
        env.update(
            APP_ENV="test",
            PGHOST=tmp,
            PGUSER="wbs_test",
            PGDATABASE="wbs_test",
            PGPORT="5432",
            PGTZ="UTC",
        )

        def run(*args: str | Path) -> None:
            subprocess.run(args, cwd=BACKEND, env=env, check=True)

        run(
            bindir / "initdb",
            "-D",
            data,
            "-U",
            "wbs_test",
            "-A",
            "trust",
            "--no-locale",
            "-E",
            "UTF8",
        )
        with (data / "postgresql.conf").open("a") as config:
            config.write(
                f"\nlisten_addresses = ''\nunix_socket_directories = '{tmp}'\n"
            )
        ctl = (bindir / "pg_ctl", "-D", data, "-w")
        run(*ctl, "-l", Path(tmp) / "postgres.log", "start")
        try:
            run(bindir / "createdb", "wbs_test")
            run(sys.executable, "-m", "alembic", "upgrade", "head")
            run(sys.executable, "-m", "alembic", "upgrade", "head")
            run(sys.executable, "-m", "app.seed")
            run(sys.executable, "-m", "app.seed")
            for key in ("APP_ENV", "PGHOST", "PGUSER", "PGDATABASE", "PGPORT", "PGTZ"):
                patch.setenv(key, env[key])
            yield psycopg.conninfo.make_conninfo(
                host=tmp,
                user="wbs_test",
                port=5432,
                dbname="wbs_test",
                options="-c timezone=UTC",
            )
        finally:
            run(*ctl, "-m", "fast", "stop")
