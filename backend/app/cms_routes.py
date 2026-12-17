from typing import Annotated
from uuid import UUID
from urllib.parse import unquote

from fastapi import APIRouter, Depends, HTTPException, Request, Response, Header
from sqlalchemy.exc import IntegrityError
from starlette.concurrency import run_in_threadpool

from app import cms, cms_media
from app.auth import Permission, Staff
from app.auth_routes import Database, require
from app.order_routes import Error, WRITE

router = APIRouter(
    prefix="/api/v1",
    tags=["Menu dan konten"],
    responses={
        code: {"model": Error, "description": description}
        for code, description in {
            401: "Sesi tidak valid",
            403: "Akses ditolak",
            404: "Tidak ditemukan",
            409: "Konflik data",
            413: "Foto terlalu besar",
            415: "Format tidak didukung",
            422: "Data tidak valid",
            503: "Layanan data belum tersedia",
        }.items()
    },
)
Owner = Annotated[Staff, Depends(require(Permission.CMS))]
ADMIN = "/admin/cms"


@router.get(ADMIN, summary="Daftar draft, publikasi, arsip dan foto pemilik")
def catalog(engine: Database, staff: Owner) -> cms.Catalog:
    with engine.connect() as db:
        return cms.catalog(db)


def save(
    engine: Database,
    staff: Staff,
    body: cms.Draft,
    item_id: UUID | None = None,
    version: int = 1,
) -> cms.State:
    try:
        with engine.begin() as db:
            return cms.save(db, staff, body, item_id, version)
    except IntegrityError as exc:
        if getattr(exc.orig, "sqlstate", None) == "23505":
            raise HTTPException(409, "Nama kategori sudah dipakai.") from exc
        raise HTTPException(422, "Periksa kategori atau foto yang dipilih.") from exc


@router.post(
    ADMIN + "/drafts", summary="Simpan draft baru", status_code=201, openapi_extra=WRITE
)
def create(body: cms.Draft, engine: Database, staff: Owner) -> cms.State:
    return save(engine, staff, body)


@router.put(ADMIN + "/drafts/{item_id}", summary="Perbarui draft", openapi_extra=WRITE)
def edit(
    item_id: UUID, body: cms.Revision, engine: Database, staff: Owner
) -> cms.State:
    return save(engine, staff, body.draft, item_id, body.version)


@router.post(
    ADMIN + "/{kind}/{item_id}/status",
    summary="Terbitkan, tarik publikasi atau arsipkan menu",
    openapi_extra=WRITE,
)
def change(
    kind: cms.Kind, item_id: UUID, body: cms.Change, engine: Database, staff: Owner
) -> cms.State:
    with engine.begin() as db:
        return cms.change(db, staff, kind, item_id, body)


@router.post(
    ADMIN + "/media",
    summary="Unggah foto maksimum 5 MiB dan 20 megapiksel",
    status_code=201,
    openapi_extra={
        **WRITE,
        "requestBody": {
            "required": True,
            "content": {
                mime: {"schema": {"type": "string", "format": "binary"}}
                for mime in cms_media.FORMATS
            },
        },
    },
)
async def upload(
    request: Request,
    engine: Database,
    staff: Owner,
    x_image_alt: Annotated[
        str | None, Header(description="Teks alternatif dengan pengodean URL")
    ] = None,
) -> cms.Media:
    mime = request.headers.get("content-type", "").lower()
    if mime not in cms_media.FORMATS:
        raise HTTPException(415, "Gunakan JPEG, PNG, atau WebP.")
    alt = unquote(x_image_alt or "").strip() or None
    if alt and "\x00" in alt:
        raise HTTPException(422, "Teks alternatif tidak valid.")
    buf = bytearray()
    async for chunk in request.stream():
        if len(buf) + len(chunk) > cms_media.MAX_BYTES:
            raise HTTPException(413, "Ukuran foto melebihi 5 MiB.")
        buf.extend(chunk)

    def process() -> cms.Media:
        data = cms_media.clean(bytes(buf), mime)
        with engine.begin() as db:
            return cms_media.store(db, staff, data, mime, alt)

    return await run_in_threadpool(process)


def image(engine: Database, item_id: UUID, public: bool) -> Response:
    with engine.connect() as db:
        data, mime = cms_media.load(db, item_id, public)
    return Response(
        content=data,
        media_type=mime,
        headers={"X-Content-Type-Options": "nosniff", "Cache-Control": "no-store"},
    )


@router.get(
    ADMIN + "/media/{item_id}",
    summary="Pratinjau foto pemilik",
    response_class=Response,
)
def preview(item_id: UUID, engine: Database, staff: Owner) -> Response:
    return image(engine, item_id, False)


@router.get("/public/catalog", summary="Kategori, menu dan konten terbit")
def published(engine: Database, response: Response) -> cms.PublicCatalog:
    response.headers["Cache-Control"] = "no-store"
    with engine.connect() as db:
        return cms.public_catalog(db)


@router.get(
    "/public/media/{item_id}",
    summary="Foto yang digunakan publikasi aktif",
    response_class=Response,
)
def photo(item_id: UUID, engine: Database) -> Response:
    return image(engine, item_id, True)
