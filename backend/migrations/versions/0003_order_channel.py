"""Asal pesanan manual, tetap kosong untuk riwayat yang tidak diketahui."""

from alembic import op

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        ALTER TABLE orders ADD COLUMN channel text
        CHECK (channel IN ('whatsapp','phone'))
    """)


def downgrade() -> None:
    op.drop_column("orders", "channel")
