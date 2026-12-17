import secrets

import psycopg
import pytest
from httpx import AsyncClient

from tests.test_auth import client, LOGIN, ME

pytestmark = pytest.mark.anyio
ROOT = "/api/v1/admin/users"


async def login(api: AsyncClient, username: str, password: str) -> str:
    result = await api.post(LOGIN, json={"username": username, "password": password})
    assert result.status_code == 200
    return str(result.json()["csrf_token"])


async def test_owner_access_only(password: str) -> None:
    data = {"username": "Dummy", "display_name": "Uji", "password": password}
    async with client() as api:
        assert (await api.get(ROOT)).status_code == 401
        assert (await api.post(ROOT, json=data)).status_code == 401
        token = await login(api, "dummy_owner", password)
        assert (await api.post(ROOT, json=data)).status_code == 403
        api.headers["X-CSRF-Token"] = token
        listing = await api.get(ROOT)
        assert "password" not in listing.text and "token" not in listing.text
        owner, cashier = listing.json()
        body = {"action": "deactivate", "version": owner["version"]}
        assert (await api.patch(ROOT + "/" + owner["id"], json=body)).status_code == 404
        for invalid in ({"role": "owner"}, {"password": " "}, {"username": "  "}):
            result = await api.post(ROOT, json={**data, **invalid})
            assert result.status_code == 422 and password not in result.text
        api.headers["X-CSRF-Token"] = await login(api, "dummy_cashier", password)
        assert (await api.get(ROOT)).status_code == 403
        assert (await api.post(ROOT, json=data)).status_code == 403
        assert (
            await api.patch(
                ROOT + "/" + cashier["id"], json={**body, "version": cashier["version"]}
            )
        ).status_code == 403


async def test_cashier_lifecycle(
    password: str, staff_db: psycopg.Connection[tuple[object, ...]]
) -> None:
    async with client() as owner, client() as cashier:
        owner.headers["X-CSRF-Token"] = await login(owner, "dummy_owner", password)
        data = {
            "username": "Kasir_A",
            "display_name": "Nama Dummy",
            "password": password,
        }
        created = await owner.post(ROOT, json=data)
        assert created.status_code == 201 and "password" not in created.text
        account = created.json()
        assert account["role"] == "cashier" and account["active"]
        path = ROOT + "/" + account["id"]
        assert (
            await owner.post(ROOT, json={**data, "username": "kasir_a"})
        ).status_code == 409
        await login(cashier, "kasir_a", password)
        change = {
            "action": "edit",
            "version": account["version"],
            "display_name": "Nama Baru",
            "username": "kasir_b",
        }
        assert (
            await owner.patch(path, json={**change, "username": "dummy_OWNER"})
        ).status_code == 409
        edited = (await owner.patch(path, json=change)).json()
        assert edited["display_name"] == "Nama Baru" and edited["username"] == "kasir_b"
        assert (await owner.patch(path, json=change)).status_code == 409
        new = secrets.token_urlsafe()
        reset = (
            await owner.patch(
                path,
                json={"action": "reset", "password": new, "version": edited["version"]},
            )
        ).json()
        assert (await cashier.get(ME)).status_code == 401
        assert (
            await cashier.post(
                LOGIN, json={"username": "kasir_b", "password": password}
            )
        ).status_code == 401
        await login(cashier, "kasir_b", new)
        disabled = (
            await owner.patch(
                path, json={"action": "deactivate", "version": reset["version"]}
            )
        ).json()
        assert not disabled["active"] and (await cashier.get(ME)).status_code == 401
        assert (
            await cashier.post(LOGIN, json={"username": "kasir_b", "password": new})
        ).status_code == 401
        enabled = await owner.patch(
            path, json={"action": "activate", "version": disabled["version"]}
        )
        assert enabled.json()["active"] and (await cashier.get(ME)).status_code == 401
        await login(cashier, "kasir_b", new)
        events = staff_db.execute(
            "SELECT action,changes FROM audit_events ORDER BY created_at"
        ).fetchall()
        assert [action for action, _ in events] == [
            "cashier." + a
            for a in ("create", "edit", "reset", "deactivate", "activate")
        ]
        assert all(changes == {"user_id": account["id"]} for _, changes in events)
