"""Data CMS pemilik dan proyeksi katalog untuk pengunjung."""

import json
from datetime import datetime
from typing import Annotated, Literal, Self
from uuid import UUID, uuid4

from fastapi import HTTPException
from pydantic import BaseModel, Field, StrictBool, StringConstraints, model_validator
from sqlalchemy import Connection, text

from app.auth import Staff
from app.order_models import Input, Rupiah, Text, Version

Kind = Literal["category", "menu", "content"]
Section = Literal["profile", "service", "contact", "hours", "gallery"]
Service = Literal["aula", "bazar", "rayunan"]
PhoneNumber = Annotated[str, StringConstraints(pattern=r"^[1-9][0-9]{6,14}$")]
TABLES = {"category": "categories", "menu": "menu_items", "content": "content"}


class CategoryDraft(Input):
    kind: Literal["category"]
    name: Text


class MenuDraft(Input):
    kind: Literal["menu"]
    category_id: UUID
    name: Text
    description: Text | None = None
    price: Rupiah | None = None
    is_package: StrictBool = False
    package_contents: list[Text] = Field(default_factory=list)
    available: StrictBool = False
    show_price: StrictBool = False
    media_id: UUID | None = None

    @model_validator(mode="after")
    def check_package(self) -> Self:
        if self.package_contents and not self.is_package:
            raise ValueError("Isian hanya untuk menu paket.")
        return self


class ContentDraft(Input):
    kind: Literal["content"]
    section: Section
    title: Text
    body: Text | None = None
    media_id: UUID | None = None
    service: Service | None = None
    whatsapp: PhoneNumber | None = None
    phone: PhoneNumber | None = None

    @model_validator(mode="after")
    def metadata_matches_section(self) -> Self:
        if self.service and self.section != "service":
            raise ValueError("Tujuan layanan hanya untuk konten layanan.")
        if (self.whatsapp or self.phone) and self.section != "contact":
            raise ValueError("Nomor hanya untuk konten kontak.")
        return self


Draft = CategoryDraft | MenuDraft | ContentDraft


class Revision(Input):
    version: Version
    draft: Draft


class Change(Input):
    version: Version
    action: Literal["publish", "unpublish", "archive"]
    verified: StrictBool = False


class State(BaseModel):
    id: UUID
    version: int
    published: bool


class Category(State):
    name: str


class Menu(State):
    category_id: UUID
    name: str
    description: str | None
    price: int | None
    is_package: bool
    package_contents: list[str]
    available: bool
    show_price: bool
    media_id: UUID | None
    archived_at: datetime | None


class Content(State):
    section: Section | None
    title: str
    body: str | None
    media_id: UUID | None
    service: Service | None = None
    whatsapp: PhoneNumber | None = None
    phone: PhoneNumber | None = None


class Media(BaseModel):
    id: UUID
    alt_text: str | None
    mime_type: str
    size_bytes: int


class Catalog(BaseModel):
    categories: list[Category]
    menus: list[Menu]
    content: list[Content]
    media: list[Media]


class PublicCategory(BaseModel):
    id: UUID
    name: str


class PublicMenu(PublicCategory):
    category_id: UUID
    description: str | None
    price: int | None
    is_package: bool
    available: bool
    media_id: UUID | None


class PublicContent(BaseModel):
    id: UUID
    section: Section
    title: str
    body: str | None
    media_id: UUID | None
    service: Service | None = None
    whatsapp: PhoneNumber | None = None
    phone: PhoneNumber | None = None


class PublicCatalog(BaseModel):
    categories: list[PublicCategory]
    menus: list[PublicMenu]
    content: list[PublicContent]
    media: list[Media]


def catalog(db: Connection) -> Catalog:
    return Catalog(
        categories=[
            Category.model_validate(row)
            for row in db.execute(
                text("SELECT * FROM categories ORDER BY name")
            ).mappings()
        ],
        menus=[
            Menu.model_validate(row)
            for row in db.execute(
                text("SELECT * FROM menu_items ORDER BY name,id")
            ).mappings()
        ],
        content=[
            Content.model_validate(row)
            for row in db.execute(
                text("SELECT * FROM content ORDER BY title,id")
            ).mappings()
        ],
        media=[
            Media.model_validate(row)
            for row in db.execute(
                text(
                    "SELECT id,alt_text,mime_type,size_bytes FROM media WHERE image_data IS NOT NULL ORDER BY created_at DESC"
                )
            ).mappings()
        ],
    )


VISIBLE = """
    WITH visible_menus AS (
        SELECT m.id,m.name,m.description,m.category_id,m.is_package,m.available,m.media_id,
               CASE WHEN m.show_price THEN m.price END AS price
        FROM menu_items m JOIN categories c ON c.id=m.category_id
        WHERE c.published AND m.published AND m.archived_at IS NULL
    ), visible_content AS (
        SELECT id,section,title,body,media_id,service,whatsapp,phone FROM content WHERE published AND section IS NOT NULL
    ), visible_media AS (
        SELECT media_id FROM visible_menus UNION SELECT media_id FROM visible_content
    )
"""


def public_catalog(db: Connection) -> PublicCatalog:
    row = (
        db.execute(
            text(
                VISIBLE
                + """
        SELECT
        ARRAY(SELECT jsonb_build_object('id',id,'name',name) FROM categories WHERE published ORDER BY name) AS categories,
        ARRAY(SELECT to_jsonb(m) FROM visible_menus m ORDER BY name,id) AS menus,
        ARRAY(SELECT to_jsonb(c) FROM visible_content c ORDER BY title,id) AS content,
        ARRAY(SELECT jsonb_build_object('id',id,'alt_text',alt_text,'mime_type',mime_type,'size_bytes',size_bytes)
              FROM media WHERE id IN (SELECT media_id FROM visible_media) AND image_data IS NOT NULL) AS media
    """
            )
        )
        .mappings()
        .one()
    )
    return PublicCatalog.model_validate(row)


def audit(
    db: Connection,
    actor: Staff,
    action: str,
    kind: str,
    item_id: UUID,
    version: int = 1,
) -> None:
    db.execute(
        text("""INSERT INTO audit_events(actor_id,action,changes)
                       VALUES (:actor,:action,CAST(:changes AS jsonb))"""),
        {
            "actor": actor.id,
            "action": "cms_" + action,
            "changes": json.dumps(
                {"kind": kind, "id": str(item_id), "version": version}
            ),
        },
    )


def lock(db: Connection, kind: Kind, item_id: UUID, version: int) -> State:
    row = (
        db.execute(
            text(f"SELECT * FROM {TABLES[kind]} WHERE id=:id FOR UPDATE"),
            {"id": item_id},
        )
        .mappings()
        .one_or_none()
    )
    if row is None:
        raise HTTPException(404, "Data CMS tidak ditemukan.")
    if row["version"] != version:
        raise HTTPException(409, "Data sudah berubah. Muat ulang daftar.")
    if row.get("archived_at"):
        raise HTTPException(409, "Menu sudah diarsipkan.")
    if kind == "menu":
        return Menu.model_validate(row)
    if kind == "content":
        return Content.model_validate(row)
    return Category.model_validate(row)


def save(
    db: Connection,
    actor: Staff,
    draft: Draft,
    item_id: UUID | None = None,
    version: int = 1,
) -> State:
    table = TABLES[draft.kind]
    if item_id is not None and lock(db, draft.kind, item_id, version).published:
        raise HTTPException(409, "Tarik publikasi sebelum mengedit draft.")
    if isinstance(draft, MenuDraft) and draft.show_price and draft.price is None:
        raise HTTPException(422, "Lengkapi harga atau nonaktifkan tampilan harga.")
    # Semua nama kolom berasal dari model input tertutup.
    values = draft.model_dump(exclude={"kind"})
    if item_id is None:
        if isinstance(draft, ContentDraft):
            values["slug"] = str(uuid4())
        columns = ",".join(values)
        binds = ",".join(":" + name for name in values)
        query = f"INSERT INTO {table} ({columns}) VALUES ({binds})"
    else:
        sets = [f"{name}=:{name}" for name in values] + ["version=version+1"]
        if isinstance(draft, ContentDraft):
            sets.append("updated_at=now()")
        query = f"UPDATE {table} SET {','.join(sets)} WHERE id=:id"
        values["id"] = item_id
    row = (
        db.execute(text(query + " RETURNING id,published,version"), values)
        .mappings()
        .one()
    )
    state = State.model_validate(row)
    audit(db, actor, "save", draft.kind, state.id, state.version)
    return state


def change(
    db: Connection, actor: Staff, kind: Kind, item_id: UUID, body: Change
) -> State:
    item = lock(db, kind, item_id, body.version)
    publish = body.action == "publish"
    if publish:
        if not body.verified:
            raise HTTPException(422, "Verifikasi data sebelum menerbitkan.")
        if (
            isinstance(item, Menu)
            and not db.execute(
                text("SELECT published FROM categories WHERE id=:id FOR SHARE"),
                {"id": item.category_id},
            ).scalar()
        ):
            raise HTTPException(422, "Terbitkan kategori terlebih dahulu.")
        if isinstance(item, Content):
            if not item.section:
                raise HTTPException(422, "Pilih bagian konten terlebih dahulu.")
            if item.section == "gallery" and not item.media_id:
                raise HTTPException(422, "Pilih foto untuk galeri.")
    archive = body.action == "archive"
    if archive and kind != "menu":
        raise HTTPException(422, "Hanya menu yang dapat diarsipkan.")
    extra = ",archived_at=now()" if archive else ""
    row = (
        db.execute(
            text(f"""UPDATE {TABLES[kind]} SET published=:publish,version=version+1{extra}
                        WHERE id=:id RETURNING id,version,published"""),
            {"id": item_id, "publish": publish},
        )
        .mappings()
        .one()
    )
    state = State.model_validate(row)
    audit(db, actor, body.action, kind, item_id, state.version)
    return state
