"""Isian manual menu paket."""

from alembic import op

revision = "0007"
down_revision = "0006"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""ALTER TABLE menu_items
        ADD COLUMN package_contents text[] NOT NULL DEFAULT '{}'
        CHECK (is_package OR cardinality(package_contents) = 0)
    """)


def downgrade() -> None:
    op.drop_column("menu_items", "package_contents")
