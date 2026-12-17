"""Versi editor, jenis konten dan berkas media persisten."""

from alembic import op

revision = "0005"
down_revision = "0004"
branch_labels = None
depends_on = None


def upgrade() -> None:
    for table in ("categories", "menu_items", "content"):
        op.execute(
            f"ALTER TABLE {table} ADD COLUMN version bigint NOT NULL DEFAULT 1 CHECK (version > 0)"
        )
    op.execute("""ALTER TABLE content ADD COLUMN section text
        CHECK (section IN ('profile','service','contact','hours','gallery'))""")
    op.execute("""ALTER TABLE media ADD COLUMN image_data bytea
        CHECK (octet_length(image_data)=size_bytes)""")


def downgrade() -> None:
    op.drop_column("media", "image_data")
    op.drop_column("content", "section")
    for table in ("categories", "menu_items", "content"):
        op.drop_column(table, "version")
