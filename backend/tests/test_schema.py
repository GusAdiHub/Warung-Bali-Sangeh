from concurrent.futures import ThreadPoolExecutor
from time import monotonic, sleep

import psycopg
import pytest

from app.seed import main

DB = psycopg.Connection[tuple[object, ...]]


def test_seed(db: DB) -> None:
    assert db.execute("SELECT version_num FROM alembic_version").fetchall() == [
        ("0007",)
    ]
    assert (
        db.execute("SELECT active,password_hash FROM users").fetchall()
        == [(False, None)] * 2
    )
    assert db.execute("SELECT status,total,dp_target FROM orders").fetchall() == [
        ("draft", None, None)
    ]
    assert db.execute("SELECT price,published FROM menu_items").fetchall() == [
        (None, False)
    ]
    assert db.execute("SELECT published FROM categories").fetchall() == [(False,)]
    assert db.execute("SELECT published FROM content").fetchall() == [(False,)]


def test_seed_rejects_other_db(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("PGDATABASE", "bukan_database_uji")
    with pytest.raises(RuntimeError):
        main()


def test_wita_calendar_nyepi(db: DB) -> None:
    # Tanggal sintetis untuk menyeberangi batas tahun, bukan tanggal hari raya resmi.
    db.execute("""
        INSERT INTO settings (year, nyepi_date, updated_by)
        SELECT 2041, DATE '2041-01-01', id FROM users WHERE role='owner';
        INSERT INTO orders (kind, customer_name, scheduled_at, created_by)
        SELECT 'regular', 'Dummy', instant, id FROM users
        CROSS JOIN (VALUES
            (TIMESTAMPTZ '2040-12-31 15:59:59+00'),
            (TIMESTAMPTZ '2040-12-31 16:00:00+00'),
            (TIMESTAMPTZ '2041-01-01 16:00:00+00')
        ) AS times(instant) WHERE role='owner';
        SET LOCAL TIME ZONE 'America/New_York';
    """)
    assert db.execute("""
        SELECT to_char(local_date, 'YYYY-MM-DD'), is_nyepi
        FROM order_calendar WHERE scheduled_at IS NOT NULL ORDER BY scheduled_at
    """).fetchall() == [
        ("2040-12-31", None),
        ("2041-01-01", True),
        ("2041-01-02", False),
    ]
    db.execute("UPDATE settings SET nyepi_date='2041-01-02'")
    assert db.execute(
        "SELECT count(*) FROM order_calendar WHERE local_date='2041-01-02' AND is_nyepi"
    ).fetchall() == [(1,)]
    with pytest.raises(psycopg.errors.CheckViolation):
        db.execute("UPDATE settings SET nyepi_date='2042-01-01'")


def test_snapshot(db: DB) -> None:
    db.execute("""
        UPDATE menu_items SET name='Nama baru dummy',price=100,archived_at=now()
    """)
    assert db.execute("""
        SELECT name_snapshot,unit_price_snapshot,composition_snapshot,quantity FROM order_items
    """).fetchall() == [("Menu Dummy", None, {"varian": "Contoh Dummy"}, 1)]


@pytest.mark.parametrize(
    "statement",
    [
        "UPDATE order_items SET quantity=0",
        "UPDATE order_items SET unit_price_snapshot=-1",
        "UPDATE orders SET total=-1",
        "UPDATE orders SET version=0",
        "UPDATE orders SET status='unknown'",
        "UPDATE orders SET status='confirmed'",
        "UPDATE orders SET status='cancelled',cancellation_reason=' '",
        "DELETE FROM orders",
        "UPDATE users SET active=true",
        "UPDATE menu_items SET show_price=true",
    ],
)
def test_invalid_data(db: DB, statement: str) -> None:
    with pytest.raises(psycopg.errors.CheckViolation):
        db.execute(statement)


def test_hall_intervals(db: DB) -> None:
    db.execute("""
        INSERT INTO orders (kind,customer_name,scheduled_at,created_by)
        SELECT 'hall',label,instant,id FROM users CROSS JOIN
        (VALUES ('A',TIMESTAMPTZ '2041-03-01 10:00+08'),
                ('B',TIMESTAMPTZ '2041-03-01 11:00+08'),
                ('C',TIMESTAMPTZ '2041-03-01 10:30+08'))
        AS fixtures(label,instant) WHERE role='owner';
        INSERT INTO hall_bookings (order_id,status,starts_at,ends_at)
        SELECT id,status,scheduled_at,scheduled_at+interval '1 hour'
        FROM orders WHERE kind='hall';
        UPDATE orders SET status='confirmed' WHERE customer_name IN ('A','B');
        SET CONSTRAINTS ALL IMMEDIATE
    """)
    with pytest.raises(psycopg.errors.ExclusionViolation), db.transaction():
        db.execute("UPDATE orders SET status='confirmed' WHERE customer_name='C'")
    with pytest.raises(psycopg.errors.CheckViolation), db.transaction():
        db.execute("UPDATE hall_bookings SET ends_at=starts_at")
    with pytest.raises(psycopg.errors.ForeignKeyViolation), db.transaction():
        db.execute("DELETE FROM hall_bookings WHERE status='confirmed'")
    db.execute("""
        UPDATE orders SET status='cancelled', cancellation_reason='Dummy'
        WHERE customer_name IN ('A','B');
        UPDATE orders SET status='confirmed' WHERE customer_name='C'
    """)
    assert db.execute(
        "SELECT status FROM hall_bookings ORDER BY status"
    ).fetchall() == [("cancelled",), ("cancelled",), ("confirmed",)]


def test_payment_history(db: DB) -> None:
    db.execute("""
        INSERT INTO payments (order_id,amount,method,recorded_by,idempotency_key)
        SELECT id,100,'cash',created_by,'dummy' FROM orders
    """)
    with pytest.raises(psycopg.errors.UniqueViolation), db.transaction():
        db.execute("""INSERT INTO payments (order_id,amount,method,recorded_by,idempotency_key)
                      SELECT order_id,amount,method,recorded_by,idempotency_key FROM payments""")
    with pytest.raises(psycopg.errors.CheckViolation), db.transaction():
        db.execute("UPDATE payments SET amount=200")
    with pytest.raises(psycopg.errors.CheckViolation), db.transaction():
        db.execute("DELETE FROM payments")
    reversal = """
        INSERT INTO payments (order_id,amount,method,recorded_by,idempotency_key,reversal_of,reason)
        SELECT order_id,amount,method,recorded_by,%s,id,%s FROM payments WHERE idempotency_key=%s
    """
    with pytest.raises(psycopg.errors.CheckViolation), db.transaction():
        db.execute(reversal, ("r1", None, "dummy"))
    db.execute(reversal, ("r1", "Dummy", "dummy"))
    with pytest.raises(psycopg.errors.UniqueViolation), db.transaction():
        db.execute(reversal, ("r2", "Dummy", "dummy"))
    with pytest.raises(psycopg.errors.CheckViolation), db.transaction():
        db.execute(reversal, ("r3", "Dummy", "r1"))


def test_bazaar_dates(db: DB) -> None:
    db.execute("""
        INSERT INTO orders (kind,customer_name,created_by)
        SELECT 'bazaar','Panitia Dummy',id FROM users WHERE role='owner';
        INSERT INTO bazaar_agreements (order_id,organization)
        SELECT id,customer_name FROM orders WHERE kind='bazaar';
        INSERT INTO bazaar_dates SELECT order_id,DATE '2041-06-01' FROM bazaar_agreements
    """)
    assert db.execute(
        "SELECT organization_share,restaurant_share FROM bazaar_agreements"
    ).fetchall() == [(None, None)]
    insert = """
        INSERT INTO bazaar_redemptions (order_id,redemption_date,quantity,recorded_by,idempotency_key)
        SELECT id,%s,%s,created_by,'contoh' FROM orders WHERE kind='bazaar'
    """
    with pytest.raises(psycopg.errors.ForeignKeyViolation), db.transaction():
        db.execute(insert, ("2041-06-02", 5))
    with pytest.raises(psycopg.errors.CheckViolation), db.transaction():
        db.execute(insert, ("2041-06-01", 0))
    db.execute(insert, ("2041-06-01", 5))
    with pytest.raises(psycopg.errors.CheckViolation), db.transaction():
        db.execute("UPDATE bazaar_redemptions SET quantity=6")


def test_concurrent_hall_confirmation(postgres: str) -> None:
    # Salinan khusus agar commit transaksi tidak mengubah fixture tes lain.
    with psycopg.connect(postgres, autocommit=True) as admin:
        admin.execute("CREATE DATABASE hall_test TEMPLATE wbs_test")
    dsn = psycopg.conninfo.make_conninfo(postgres, dbname="hall_test")
    with psycopg.connect(dsn) as setup:
        setup.execute("""
            INSERT INTO orders (kind,customer_name,scheduled_at,created_by)
            SELECT 'hall',label,'2041-03-01 10:00+08',id FROM users CROSS JOIN
                (VALUES ('A'),('B')) AS names(label) WHERE role='owner';
            INSERT INTO hall_bookings (order_id,status,starts_at,ends_at)
            SELECT id,status,scheduled_at,scheduled_at+interval '1 hour'
            FROM orders WHERE kind='hall'
        """)

    def confirm_second() -> None:
        with psycopg.connect(dsn) as second:
            second.execute("SET LOCAL statement_timeout='10s'")
            second.execute(
                "UPDATE orders SET status='confirmed' WHERE customer_name='B'"
            )

    with ThreadPoolExecutor(max_workers=1) as pool, psycopg.connect(dsn) as first:
        first.execute("UPDATE orders SET status='confirmed' WHERE customer_name='A'")
        future = pool.submit(confirm_second)
        deadline = monotonic() + 5
        while not first.execute("""
            SELECT 1 FROM pg_locks WHERE NOT granted
            AND pg_backend_pid() = ANY(pg_blocking_pids(pid))
        """).fetchall():
            assert monotonic() < deadline, "Transaksi kedua tidak menunggu konflik"
            sleep(0.02)
        first.commit()
        with pytest.raises(psycopg.errors.ExclusionViolation):
            future.result(timeout=10)
        assert first.execute("""
            SELECT o.status,b.status FROM orders o JOIN hall_bookings b ON b.order_id=o.id
            ORDER BY o.customer_name
        """).fetchall() == [("confirmed", "confirmed"), ("draft", "draft")]


def test_audit_immutable(db: DB) -> None:
    db.execute("""
        INSERT INTO audit_events (actor_id,order_id,action,changes)
        SELECT created_by,id,'draft','{"status":"draft"}' FROM orders
    """)
    with pytest.raises(psycopg.errors.CheckViolation), db.transaction():
        db.execute("UPDATE audit_events SET changes='{}'")
    with pytest.raises(psycopg.errors.CheckViolation), db.transaction():
        db.execute("DELETE FROM audit_events")
