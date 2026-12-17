"""Tujuan konten layanan dan nomor kontak publik opsional."""

from alembic import op

revision = "0006"
down_revision = "0005"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""ALTER TABLE content
        ADD COLUMN service text CHECK (service IS NULL OR (service IN ('aula','bazar','rayunan') AND section IS NOT DISTINCT FROM 'service')),
        ADD COLUMN whatsapp text CHECK (whatsapp IS NULL OR (whatsapp ~ '^[1-9][0-9]{6,14}$' AND section IS NOT DISTINCT FROM 'contact')),
        ADD COLUMN phone text CHECK (phone IS NULL OR (phone ~ '^[1-9][0-9]{6,14}$' AND section IS NOT DISTINCT FROM 'contact'))
    """)


def downgrade() -> None:
    for column in ("service", "whatsapp", "phone"):
        op.drop_column("content", column)
