"""Pengelolaan kasir oleh pemilik. Data autentikasi tidak masuk respons atau audit."""

from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, SecretStr, StringConstraints, field_validator
from sqlalchemy import Connection, text
from sqlalchemy.exc import IntegrityError

from app.auth import Permission, Staff, hasher
from app.auth_routes import Database, require
from app.order_models import Input, Text
from app.order_routes import Error, WRITE

router = APIRouter(
    prefix="/api/v1/admin/users",
    tags=["Manajemen akun"],
    responses={
        code: {"model": Error, "description": label}
        for code, label in {
            401: "Sesi tidak valid",
            403: "Akses ditolak",
            404: "Kasir tidak ditemukan",
            409: "Konflik data",
            422: "Data tidak valid",
            503: "Layanan data belum tersedia",
        }.items()
    },
)
Owner = Annotated[Staff, Depends(require(Permission.ACCOUNTS))]
Username = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True, min_length=1, max_length=128, pattern=r"^[^\x00]+$"
    ),
]


class Account(BaseModel):
    id: UUID
    display_name: str
    username: str
    role: Literal["owner", "cashier"]
    active: bool
    version: str


class Profile(Input):
    username: Username
    display_name: Text


class Password(Input):
    password: SecretStr = Field(min_length=1, max_length=1024)

    @field_validator("password")
    @classmethod
    def not_blank(cls, value: SecretStr) -> SecretStr:
        if not value.get_secret_value().strip():
            raise ValueError("Isi kata sandi.")
        return value


class CreateCashier(Profile, Password):
    pass


class EditCashier(Profile):
    version: str
    action: Literal["edit"]


class ResetPassword(Password):
    version: str
    action: Literal["reset"]


class SetAccess(Input):
    version: str
    action: Literal["activate", "deactivate"]


Change = EditCashier | ResetPassword | SetAccess
# xmin berubah pada setiap UPDATE, dipakai hanya untuk mendeteksi formulir usang.
COLUMNS = "id,display_name,username,role,active,xmin::text AS version"


@router.get("", summary="Daftar akun staf")
def accounts(engine: Database, staff: Owner) -> list[Account]:
    with engine.connect() as db:
        rows = db.execute(
            text(
                f"SELECT {COLUMNS} FROM users ORDER BY role DESC, lower(display_name),id"
            )
        ).mappings()
        return [Account.model_validate(row) for row in rows]


def save(
    db: Connection,
    actor: Staff,
    body: CreateCashier | Change,
    user_id: UUID | None = None,
) -> Account:
    params: dict[str, object] = {"id": user_id}
    if isinstance(body, Profile):
        params.update(username=body.username, name=body.display_name)
    if isinstance(body, Password):
        params["hashed"] = hasher.hash(body.password.get_secret_value())
    if isinstance(body, CreateCashier):
        action = "create"
        query = """INSERT INTO users(username,display_name,password_hash,active,role)
                   VALUES (:username,:name,:hashed,true,'cashier')"""
    else:
        current = db.execute(
            text("""SELECT xmin::text AS version,password_hash IS NOT NULL AS ready
          FROM users WHERE id=:id AND role='cashier' FOR UPDATE"""),
            params,
        ).one_or_none()
        if current is None:
            raise HTTPException(404, "Akun kasir tidak ditemukan.")
        if current.version != body.version:
            raise HTTPException(409, "Akun sudah berubah. Muat ulang halaman.")
        action = body.action
        if isinstance(body, EditCashier):
            assignment = "username=:username,display_name=:name"
        elif isinstance(body, ResetPassword):
            assignment = "password_hash=:hashed"
        else:
            if action == "activate" and not current.ready:
                raise HTTPException(
                    409, "Atur ulang kata sandi sebelum mengaktifkan akun."
                )
            assignment = "active=:active"
            params["active"] = action == "activate"
        query = f"UPDATE users SET {assignment} WHERE id=:id AND role='cashier'"
    try:
        row = db.execute(text(query + " RETURNING " + COLUMNS), params).mappings().one()
    except IntegrityError as exc:
        if getattr(exc.orig, "sqlstate", None) == "23505":
            raise HTTPException(409, "Nama pengguna sudah digunakan.") from exc
        raise
    account = Account.model_validate(row)
    db.execute(
        text("""INSERT INTO audit_events(actor_id,action,changes)
      VALUES (:actor,:action,jsonb_build_object('user_id',CAST(:target AS uuid)))"""),
        {"actor": actor.id, "action": "cashier." + action, "target": account.id},
    )
    return account


@router.post("", status_code=201, summary="Tambah kasir", openapi_extra=WRITE)
def create_cashier(body: CreateCashier, engine: Database, staff: Owner) -> Account:
    with engine.begin() as db:
        return save(db, staff, body)


@router.patch("/{user_id}", summary="Ubah akun kasir", openapi_extra=WRITE)
def update_cashier(
    user_id: UUID, body: Change, engine: Database, staff: Owner
) -> Account:
    with engine.begin() as db:
        return save(db, staff, body, user_id)
