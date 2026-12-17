from io import BytesIO
from uuid import UUID, uuid4

from fastapi import HTTPException
from PIL import Image, ImageOps
from sqlalchemy import Connection, text

from app import cms
from app.auth import Staff

MAX_BYTES = 5 * 1024 * 1024
MAX_PIXELS = 20_000_000
FORMATS = {"image/jpeg": "JPEG", "image/png": "PNG", "image/webp": "WEBP"}


def clean(data: bytes, mime: str) -> bytes:
    if mime not in FORMATS:
        raise HTTPException(415, "Gunakan JPEG, PNG, atau WebP.")
    fmt = FORMATS[mime]
    try:
        with Image.open(BytesIO(data), formats=[fmt]) as src:
            if src.width * src.height > MAX_PIXELS:
                raise HTTPException(413, "Foto melebihi 20 megapiksel.")
            src.verify()
        with Image.open(BytesIO(data), formats=[fmt]) as src:
            src.load()
            oriented = ImageOps.exif_transpose(src)
            mode = "RGBA" if fmt != "JPEG" and oriented.has_transparency_data else "RGB"
            pixels = oriented.convert(mode)
            pixels.info.clear()
            out = BytesIO()
            pixels.save(out, format=fmt)
    except (
        OSError,
        ValueError,
        SyntaxError,
        Image.DecompressionBombError,
        OverflowError,
    ) as exc:
        raise HTTPException(
            422, "Berkas rusak atau tidak sesuai jenis gambar."
        ) from exc
    if out.tell() > MAX_BYTES:
        raise HTTPException(413, "Ukuran foto setelah diproses melebihi 5 MiB.")
    return out.getvalue()


def store(
    db: Connection, actor: Staff, data: bytes, mime: str, alt: str | None
) -> cms.Media:
    key = f"{uuid4().hex}.{FORMATS[mime].lower()}"
    row = (
        db.execute(
            text("""INSERT INTO media(storage_key,mime_type,size_bytes,alt_text,uploaded_by,image_data)
        VALUES (:key,:mime,:size,:alt,:actor,:data) RETURNING id,alt_text,mime_type,size_bytes"""),
            {
                "key": key,
                "mime": mime,
                "size": len(data),
                "alt": alt,
                "actor": actor.id,
                "data": data,
            },
        )
        .mappings()
        .one()
    )
    result = cms.Media.model_validate(row)
    cms.audit(db, actor, "upload", "media", result.id)
    return result


def load(db: Connection, item_id: UUID, public: bool) -> tuple[bytes, str]:
    query = (
        "SELECT image_data,mime_type FROM media WHERE id=:id AND image_data IS NOT NULL"
    )
    if public:
        query = cms.VISIBLE + query + " AND id IN (SELECT media_id FROM visible_media)"
    row = db.execute(text(query), {"id": item_id}).one_or_none()
    if not row:
        raise HTTPException(404, "Foto tidak ditemukan.")
    return bytes(row.image_data), row.mime_type
