"""Bedakan DP dan pelunasan tanpa menebak jenis catatan lama."""

from alembic import op

revision = "0004"
down_revision = "0003"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        ALTER TABLE payments ADD COLUMN purpose text
        CHECK (purpose IN ('dp','settlement'))
    """)


def downgrade() -> None:
    op.drop_column("payments", "purpose")
