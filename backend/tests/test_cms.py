from collections.abc import AsyncIterator
from io import BytesIO
from typing import Any

import pytest
from httpx import AsyncClient
from PIL import Image

from tests.test_auth import client
from tests.test_orders import create, login

pytestmark = pytest.mark.anyio
CMS = "/api/v1/admin/cms"
PUBLIC = "/api/v1/public/catalog"
DRAFTS = CMS + "/drafts"
MEDIA = CMS + "/media"


@pytest.fixture
async def owner(password: str) -> AsyncIterator[AsyncClient]:
    async with client() as api:
        await login(api, password)
        yield api


def picture(fmt: str) -> bytes:
    stream = BytesIO()
    exif = Image.Exif()
    exif[270] = "dummy metadata"
    Image.new("RGB", (16, 10), "green").save(stream, format=fmt, exif=exif)
    return stream.getvalue()


async def draft(api: AsyncClient, **data: Any) -> str:
    result = await api.post(DRAFTS, json=data)
    assert result.status_code == 201 and not result.json()["published"]
    return str(result.json()["id"])


async def test_menu_lifecycle_and_history(owner: AsyncClient) -> None:
    async with client() as public:
        assert (await public.get(PUBLIC)).json() == {
            "categories": [],
            "menus": [],
            "content": [],
            "media": [],
        }
        category = await draft(owner, kind="category", name="Dummy")
        menu = await draft(
            owner,
            kind="menu",
            name="Paket dummy",
            category_id=category,
            is_package=True,
            price=55000,
            available=True,
        )
        url = f"{CMS}/menu/{menu}/status"
        publish = {"action": "publish", "verified": True, "version": 1}
        assert (await owner.post(url, json=publish)).status_code == 422
        assert (
            await owner.post(f"{CMS}/category/{category}/status", json=publish)
        ).status_code == 200
        assert (
            await owner.post(url, json={**publish, "verified": False})
        ).status_code == 422
        assert (await public.get(PUBLIC)).json()["menus"] == []
        assert (await owner.post(url, json=publish)).status_code == 200
        shown = (await public.get(PUBLIC)).json()["menus"]
        assert len(shown) == 1 and shown[0]["price"] is None and shown[0]["is_package"]
        path = await create(owner, items=[{"menu_item_id": menu, "quantity": 2}])
        original = (await owner.get(path)).json()["items"]
        assert original[0]["unit_price_snapshot"] == 55000
        assert (
            await owner.post(url, json={"action": "unpublish", "version": 2})
        ).status_code == 200
        revision = {
            "kind": "menu",
            "name": "Harga baru",
            "category_id": category,
            "show_price": True,
            "price": 75000,
        }
        assert (
            await owner.put(DRAFTS + "/" + menu, json={"version": 1, "draft": revision})
        ).status_code == 409
        assert (
            await owner.put(DRAFTS + "/" + menu, json={"version": 3, "draft": revision})
        ).status_code == 200
        assert (
            await owner.post(url, json={**publish, "version": 4})
        ).status_code == 200
        assert (await public.get(PUBLIC)).json()["menus"][0]["price"] == 75000
        assert (
            await owner.post(url, json={"action": "archive", "version": 5})
        ).status_code == 200
        assert (await public.get(PUBLIC)).json()["menus"] == []
        assert (await owner.get(path)).json()["items"] == original
        assert (
            await owner.post(url, json={**publish, "version": 6})
        ).status_code == 409


@pytest.mark.parametrize("fmt", ["PNG", "JPEG", "WEBP"])
async def test_media_visibility_and_metadata(owner: AsyncClient, fmt: str) -> None:
    mime = "image/" + fmt.lower()
    response = await owner.post(
        MEDIA,
        content=picture(fmt),
        headers={"Content-Type": mime, "X-Image-Alt": "Foto%20dummy"},
    )
    assert response.status_code == 201
    media = response.json()
    assert media["alt_text"] == "Foto dummy" and "storage_key" not in media
    photo = "/api/v1/public/media/" + media["id"]
    admin = MEDIA + "/" + media["id"]
    preview = await owner.get(admin)
    assert (
        preview.headers["content-type"] == mime
        and len(preview.content) == media["size_bytes"]
    )
    with Image.open(BytesIO(preview.content)) as decoded:
        assert not decoded.getexif() and decoded.format == fmt
    item = await draft(
        owner,
        kind="content",
        section="gallery",
        title="Foto contoh",
        media_id=media["id"],
    )
    url = f"{CMS}/content/{item}/status"
    async with client() as public:
        assert (await public.get(admin)).status_code == 401
        assert (await public.get(photo)).status_code == 404
        assert (await public.get(PUBLIC)).json()["media"] == []
        assert (
            await owner.post(
                url, json={"action": "publish", "version": 1, "verified": True}
            )
        ).status_code == 200
        assert (await public.get(photo)).content == preview.content
        result = (await public.get(PUBLIC)).json()
        assert result["content"][0]["title"] == "Foto contoh" and result["media"] == [
            media
        ]
        assert (
            await owner.post(url, json={"action": "unpublish", "version": 2})
        ).status_code == 200
        assert (await public.get(photo)).status_code == 404
        assert (await public.get(PUBLIC)).json()["content"] == []


async def test_upload_limits_and_access(owner: AsyncClient, password: str) -> None:
    large = BytesIO()
    Image.new("1", (5001, 4000)).save(large, format="PNG")
    for mime, data, status in [
        ("image/png", large.getvalue(), 413),
        ("image/svg+xml", b"<svg/>", 415),
        ("text/html", b"<html>", 415),
        ("image/png", b"<html>", 422),
        ("image/jpeg", picture("PNG"), 422),
        ("image/webp", b"broken", 422),
        ("image/png", b"x" * (5 * 1024 * 1024 + 1), 413),
    ]:
        assert (
            await owner.post(MEDIA, content=data, headers={"Content-Type": mime})
        ).status_code == status
    assert (await owner.get(CMS)).json()["media"] == []
    png = picture("PNG")
    del owner.headers["X-CSRF-Token"]
    assert (
        await owner.post(MEDIA, content=png, headers={"Content-Type": "image/png"})
    ).status_code == 403
    async with client() as api:
        assert (await api.get(CMS)).status_code == 401
        await login(api, password, "cashier")
        assert (await api.get(CMS)).status_code == 403
        assert (
            await api.post(MEDIA, content=png, headers={"Content-Type": "image/png"})
        ).status_code == 403
        assert (
            await api.post(DRAFTS, json={"kind": "category", "name": "X"})
        ).status_code == 403
        assert (
            await api.post(
                CMS + "/category/00000000-0000-4000-8000-000000000003/status",
                json={"action": "publish", "verified": True, "version": 1},
            )
        ).status_code == 403


async def test_draft_gallery_requires_photo_and_verified_publication(
    owner: AsyncClient,
) -> None:
    item = await draft(owner, kind="content", section="gallery", title="Galeri dummy")
    url = f"{CMS}/content/{item}/status"
    assert (
        await owner.post(
            url, json={"action": "publish", "version": 1, "verified": True}
        )
    ).status_code == 422
    assert (
        await owner.post(url, json={"action": "archive", "version": 1})
    ).status_code == 422
    assert (await owner.get(PUBLIC)).json()["content"] == []


async def test_public_content_metadata(owner: AsyncClient) -> None:
    for metadata in (
        {"whatsapp": "https://contoh.invalid"},
        {"section": "hours", "phone": "12025550124"},
        {"service": "aula"},
    ):
        invalid = {
            "kind": "content",
            "section": "contact",
            "title": "Kontak dummy",
            **metadata,
        }
        assert (await owner.post(DRAFTS, json=invalid)).status_code == 422

    expected = (
        {"section": "contact", "whatsapp": "12025550123", "phone": "12025550124"},
        {"section": "service", "service": "aula"},
    )
    for fields in expected:
        item = await draft(owner, kind="content", title="Konten contoh", **fields)
        assert not any(
            entry["id"] == item for entry in (await owner.get(PUBLIC)).json()["content"]
        )
        assert (
            await owner.post(
                f"{CMS}/content/{item}/status",
                json={
                    "version": 1,
                    "action": "publish",
                    "verified": True,
                },
            )
        ).status_code == 200
        published = next(
            entry
            for entry in (await owner.get(PUBLIC)).json()["content"]
            if entry["id"] == item
        )
        assert all(published[key] == value for key, value in fields.items())
