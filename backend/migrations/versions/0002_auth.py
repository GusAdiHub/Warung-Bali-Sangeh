"""Pembatas login bersama dan pencabutan sesi saat akses berubah."""

from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        CREATE TABLE login_limits (
            key_hash bytea PRIMARY KEY,
            attempts integer NOT NULL CHECK (attempts > 0),
            resets_at timestamptz NOT NULL
        )
    """)
    op.execute("CREATE INDEX login_limits_expiry ON login_limits (resets_at)")
    op.execute("""
        CREATE FUNCTION revoke_staff_sessions() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
            UPDATE sessions SET revoked_at=now()
            WHERE user_id=NEW.id AND revoked_at IS NULL;
            RETURN NEW;
        END $$
    """)
    op.execute("""
        CREATE TRIGGER staff_access_changed AFTER UPDATE OF active,role,password_hash ON users
        FOR EACH ROW WHEN (OLD.active IS DISTINCT FROM NEW.active OR
            OLD.role IS DISTINCT FROM NEW.role OR OLD.password_hash IS DISTINCT FROM NEW.password_hash)
        EXECUTE FUNCTION revoke_staff_sessions()
    """)


def downgrade() -> None:
    op.execute("DROP TRIGGER staff_access_changed ON users")
    op.execute("DROP FUNCTION revoke_staff_sessions()")
    op.execute("DROP TABLE login_limits")
