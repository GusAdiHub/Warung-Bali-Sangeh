import os

from alembic import context
from sqlalchemy import create_engine
from sqlalchemy.pool import NullPool

# Gunakan konfigurasi libpq yang sama dengan Compose, tanpa URL berisi sandi.
if not os.environ.get("PGDATABASE"):
    raise RuntimeError("Atur PGDATABASE secara eksplisit sebelum migrasi.")

engine = create_engine("postgresql+psycopg://", poolclass=NullPool)
with engine.connect() as connection:
    context.configure(connection=connection)
    with context.begin_transaction():
        context.run_migrations()
