"""Autentikasi staf. Hanya hash token yang disimpan di PostgreSQL."""

from enum import StrEnum
from functools import lru_cache
from hashlib import sha256
import os
import secrets
from uuid import UUID

from argon2 import PasswordHasher, Type
from argon2.exceptions import InvalidHashError, VerificationError
from pydantic import BaseModel, ConfigDict, Field, SecretStr
from sqlalchemy import Engine, create_engine, text


class Permission(StrEnum):
    ORDERS = "orders"
    SCHEDULE = "schedule"
    RECORD_PAYMENT = "record_payment"
    RECORD_REDEMPTION = "record_redemption"
    CONFIRM = "confirm"
    CORRECT = "correct"
    CMS = "cms"
    ACCOUNTS = "accounts"
    AUDIT = "audit"
    SETTINGS = "settings"


STAFF = {
    Permission.ORDERS,
    Permission.SCHEDULE,
    Permission.RECORD_PAYMENT,
    Permission.RECORD_REDEMPTION,
}
GRANTS = {
    "cashier": STAFF,
    "owner": STAFF
    | {
        Permission.CONFIRM,
        Permission.CORRECT,
        Permission.CMS,
        Permission.ACCOUNTS,
        Permission.AUDIT,
        Permission.SETTINGS,
    },
}


class Credentials(BaseModel):
    model_config = ConfigDict(extra="forbid")
    username: str = Field(min_length=1, max_length=128, pattern=r"^[^\x00]+$")
    password: SecretStr = Field(min_length=1, max_length=1024)


class Staff(BaseModel):
    id: UUID
    display_name: str
    role: str

    def allows(self, permission: Permission) -> bool:
        return permission in GRANTS.get(self.role, set())


class SessionInfo(Staff):
    csrf_token: str


class DatabaseNotConfigured(Exception):
    pass


class Limited(Exception):
    pass


hasher = PasswordHasher(type=Type.ID)
SESSION_SECONDS = 8 * 60 * 60


@lru_cache
def database() -> Engine:
    if not os.environ.get("PGDATABASE"):
        raise DatabaseNotConfigured
    return create_engine(
        "postgresql+psycopg://", pool_pre_ping=True, hide_parameters=True
    )


@lru_cache
def _dummy_hash() -> str:
    return hasher.hash(secrets.token_urlsafe(32))


def digest(value: str) -> bytes:
    return sha256(value.encode()).digest()


def csrf(token: str) -> str:
    return sha256(b"csrf:" + token.encode()).hexdigest()


def check_limit(engine: Engine, username: str, client: str) -> None:
    # Transaksi terpisah agar percobaan gagal tetap terhitung di semua worker.
    with engine.begin() as db:
        db.execute(text("DELETE FROM login_limits WHERE resets_at <= now()"))
        for key, limit in (("ip:" + client, 60), ("user:" + username.lower(), 5)):
            attempt = db.execute(
                text("""
                INSERT INTO login_limits AS l (key_hash, attempts, resets_at)
                VALUES (:key, 1, now() + interval '1 minute')
                ON CONFLICT (key_hash) DO UPDATE SET attempts = l.attempts + 1
                WHERE l.attempts < :limit
                RETURNING attempts
            """),
                {"key": digest(key), "limit": limit},
            ).scalar_one_or_none()
            if attempt is None:
                break
        else:
            return
    raise Limited


def login(
    engine: Engine, credentials: Credentials, client: str, previous: str
) -> tuple[Staff, str] | None:
    username = credentials.username.strip()
    check_limit(engine, username, client)
    fallback = _dummy_hash()
    with engine.begin() as db:
        user = (
            db.execute(
                text("""
            SELECT id, display_name, role, password_hash FROM users
            WHERE lower(username)=lower(:username) AND active FOR SHARE
        """),
                {"username": username},
            )
            .mappings()
            .one_or_none()
        )
        encoded = user["password_hash"] if user else fallback
        try:
            hasher.verify(encoded, credentials.password.get_secret_value())
        except (InvalidHashError, VerificationError):
            return None
        if (
            not user
            or not encoded.startswith("$argon2id$")
            or user["role"] not in GRANTS
        ):
            return None
        if previous:
            db.execute(
                text("""UPDATE sessions SET revoked_at=now()
                WHERE token_hash=:hashed AND revoked_at IS NULL"""),
                {"hashed": digest(previous)},
            )
        token = secrets.token_urlsafe(32)
        db.execute(
            text("""
            INSERT INTO sessions(user_id,token_hash,expires_at)
            VALUES (:id,:hashed,now()+make_interval(secs => :ttl))
        """),
            {"id": user["id"], "hashed": digest(token), "ttl": SESSION_SECONDS},
        )
        return Staff.model_validate(user), token


def identify(engine: Engine, token: str) -> Staff | None:
    with engine.connect() as db:
        row = (
            db.execute(
                text("""
            SELECT u.id,u.display_name,u.role FROM sessions s JOIN users u ON s.user_id=u.id
            WHERE s.token_hash=:hashed AND s.revoked_at IS NULL AND s.expires_at>now()
              AND u.active
        """),
                {"hashed": digest(token)},
            )
            .mappings()
            .one_or_none()
        )
        return Staff.model_validate(row) if row and row["role"] in GRANTS else None


def revoke(engine: Engine, token: str) -> None:
    with engine.begin() as db:
        db.execute(
            text("""UPDATE sessions SET revoked_at=now()
            WHERE token_hash=:hashed AND revoked_at IS NULL"""),
            {"hashed": digest(token)},
        )
