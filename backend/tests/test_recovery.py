"""T16 memakai klaster sementara yang sama dengan tes integrasi lain."""

import os
from pathlib import Path
import subprocess
from io import BytesIO

import psycopg
import pytest
from PIL import Image

OPS = Path(__file__).resolve().parents[1] / "ops"


def test_encrypted_restore(
    staff_db: psycopg.Connection[tuple[object, ...]],
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    source = staff_db
    monkeypatch.delenv("BACKUP_KEY", raising=False)
    source.execute("""
        INSERT INTO payments(order_id,amount,method,purpose,recorded_by,idempotency_key)
        SELECT id,50000,'cash','dp',created_by,'dummy' FROM orders;
        INSERT INTO audit_events(actor_id,order_id,action,changes)
        SELECT recorded_by,order_id,'dummy',jsonb_build_object('payment',id) FROM payments;
    """)
    photo = BytesIO()
    Image.new("RGB", (12, 12), "green").save(photo, format="PNG")
    source.execute(
        """
        WITH upload AS (
            INSERT INTO media(storage_key,mime_type,size_bytes,image_data,uploaded_by)
            SELECT 'dummy.png','image/png',%s,%s,id FROM users WHERE role='owner' RETURNING id
        )
        UPDATE menu_items SET media_id=(SELECT id FROM upload)
    """,
        (photo.tell(), photo.getvalue()),
    )
    cert, key = tmp_path / "backup.crt", tmp_path / "backup.key"
    monkeypatch.setenv("BACKUP_CERT", str(cert))
    monkeypatch.setenv("TMPDIR", str(tmp_path))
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
            "/CN=dummy",
        ],
        check=True,
        stderr=subprocess.DEVNULL,
    )
    archive = tmp_path / "dummy.cms"

    def run(*args: str | Path) -> None:
        subprocess.run(["bash", OPS / "recovery.sh", *args], check=True)

    run("backup", archive)
    assert not archive.read_bytes().startswith(b"PGDMP")
    monkeypatch.setenv("BACKUP_KEY", str(key))
    target = "wbs_restore_dummy"
    corrupt = tmp_path / "corrupt.cms"
    data = bytearray(archive.read_bytes())
    data[len(data) // 2] ^= 1
    corrupt.write_bytes(data)
    with pytest.raises(subprocess.CalledProcessError):
        run("restore", corrupt, target)
    run("restore", archive, target)
    with pytest.raises(subprocess.CalledProcessError):
        run("restore", archive, target)
    with psycopg.connect(dbname=target) as restored:
        assert restored.info.dbname != source.info.dbname
        for table in (
            "orders",
            "order_items",
            "payments",
            "audit_events",
            "menu_items",
            "media",
        ):
            query = psycopg.sql.SQL("SELECT * FROM {} ORDER BY id").format(
                psycopg.sql.Identifier(table)
            )
            rows = source.execute(query).fetchall()
            assert rows and restored.execute(query).fetchall() == rows
        assert restored.execute("""
            SELECT p.amount, m.image_data FROM orders o
            JOIN payments p ON p.order_id=o.id
            JOIN audit_events a ON a.order_id=o.id AND a.changes->>'payment'=p.id::text
            JOIN order_items i ON i.order_id=o.id
            JOIN menu_items mi ON mi.id=i.menu_item_id JOIN media m ON m.id=mi.media_id
        """).fetchall() == [(50000, photo.getvalue())]
        sql = (OPS / "verify.sql").read_text()
        original, copy = source.execute(sql), restored.execute(sql)
        while True:
            assert original.fetchall() == copy.fetchall()
            more = original.nextset()
            assert more == copy.nextset()
            if not more:
                break
