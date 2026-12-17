"""Contoh draft untuk pengembangan dan tes. Tidak membuat kredensial."""

import os

import psycopg

SEED = """
INSERT INTO users (id, username, display_name, role) VALUES
    ('00000000-0000-4000-8000-000000000001', 'dummy_owner', 'Pemilik Dummy', 'owner'),
    ('00000000-0000-4000-8000-000000000002', 'dummy_cashier', 'Kasir Dummy', 'cashier')
ON CONFLICT (id) DO NOTHING;
INSERT INTO categories (id, name) VALUES
    ('00000000-0000-4000-8000-000000000003', 'Kategori Dummy')
ON CONFLICT (id) DO NOTHING;
INSERT INTO menu_items (id, category_id, name) VALUES
    ('00000000-0000-4000-8000-000000000004',
     '00000000-0000-4000-8000-000000000003', 'Menu Dummy')
ON CONFLICT (id) DO NOTHING;
INSERT INTO content (id, slug, title) VALUES
    ('00000000-0000-4000-8000-000000000005', 'contoh-dummy', 'Konten Dummy')
ON CONFLICT (id) DO NOTHING;
INSERT INTO orders (id, kind, customer_name, created_by) VALUES
    ('00000000-0000-4000-8000-000000000006', 'rayunan', 'Pemesan Dummy',
     '00000000-0000-4000-8000-000000000002')
ON CONFLICT (id) DO NOTHING;
INSERT INTO order_items (id, order_id, menu_item_id, name_snapshot,
                         composition_snapshot, quantity) VALUES
    ('00000000-0000-4000-8000-000000000007',
     '00000000-0000-4000-8000-000000000006',
     '00000000-0000-4000-8000-000000000004', 'Menu Dummy',
     '{"varian":"Contoh Dummy"}', 1)
ON CONFLICT (id) DO NOTHING;
"""


def main() -> None:
    target = (os.getenv("APP_ENV"), os.getenv("PGDATABASE"))
    if target not in {("development", "wbs_dev"), ("test", "wbs_test")}:
        raise RuntimeError("Seed hanya untuk wbs_dev atau wbs_test sesuai APP_ENV.")
    with psycopg.connect() as conn:
        conn.execute(SEED)


if __name__ == "__main__":
    main()
