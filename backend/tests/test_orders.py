import asyncio
from collections.abc import AsyncIterator
from typing import Any
from uuid import uuid4

import psycopg
import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app
from tests.conftest import ORIGIN

pytestmark = pytest.mark.anyio
DB = psycopg.Connection[tuple[object, ...]]
BASE = "/api/v1/admin/orders"
DRAFT = {
    "customer_name": "Contoh WA",
    "kind": "regular",
    "channel": "whatsapp",
    "details": "Dua paket dummy",
    "scheduled_at": "2020-02-01T16:00:00Z",
}


async def login(api: AsyncClient, password: str, role: str = "owner") -> str:
    response = await api.post(
        "/api/v1/auth/login", json={"username": "dummy_" + role, "password": password}
    )
    assert response.status_code == 200
    api.headers["X-CSRF-Token"] = response.json()["csrf_token"]
    return str(response.json()["id"])


@pytest.fixture
async def api(password: str) -> AsyncIterator[AsyncClient]:
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url=ORIGIN, headers={"Origin": ORIGIN}
    ) as client:
        await login(client, password)
        yield client


async def create(api: AsyncClient, **fields: Any) -> str:
    response = await api.post(BASE, json={**DRAFT, **fields})
    assert response.status_code == 201, response.text
    return BASE + "/" + str(response.json()["id"])


async def test_manual_search_and_null_amounts(api: AsyncClient, password: str) -> None:
    actor = await login(api, password, "cashier")
    path = await create(api, contact="dummy", notes="Tes")
    order = (await api.get(path)).json()
    assert order["created_by_name"] == "Kasir Dummy"
    assert order["channel"] == "whatsapp" and order["created_by"] == actor
    assert order["total"] is None and order["dp_target"] is None
    assert order["overdue"] and order["outside_hours"] and order["status"] == "draft"
    filters = {"q": "toH w", "date": "2020-02-02", "kind": "regular", "status": "draft"}
    page = (await api.get(BASE, params=filters)).json()
    assert page["count"] == 1 and page["orders"][0]["id"] == order["id"]
    assert page["orders"][0]["total"] is None
    assert (await api.get(BASE, params={**filters, "date": "2020-02-01"})).json()[
        "count"
    ] == 0
    assert (await api.get(BASE, params={**filters, "offset": 1})).json() == {
        "orders": [],
        "count": 1,
    }
    assert (await api.get(BASE, params={"limit": 1})).json()["orders"][0]["overdue"]
    edited = await api.patch(path, json={"version": 1, "total": 0, "notes": None})
    assert edited.json()["total"] == 0 and edited.json()["notes"] is None
    assert edited.json()["dp_target"] is None and edited.json()["contact"] == "dummy"


async def test_status_permissions_and_audit(api: AsyncClient, password: str) -> None:
    actor = await login(api, password, "cashier")
    path = await create(api, contact="Kontak pribadi dummy")
    action = path + "/transition"
    assert (await api.get(path + "/audit")).status_code == 403
    assert (
        await api.post(action, json={"status": "confirmed", "version": 1})
    ).status_code == 403
    assert (await api.post(BASE, json={**DRAFT, "kind": "hall"})).status_code == 403
    await login(api, password)
    assert (
        await api.post(action, json={"status": "completed", "version": 1})
    ).status_code == 409
    for version, status in enumerate(
        ["confirmed", "in_progress", "ready", "completed"], 1
    ):
        response = await api.post(action, json={"version": version, "status": status})
        assert response.status_code == 200
        assert response.json()["overdue"] == (status != "completed")
    assert (
        await api.patch(path, json={"version": 5, "notes": "Contoh"})
    ).status_code == 409
    assert (
        await api.post(action, json={"status": "draft", "version": 5})
    ).status_code == 409
    assert (await api.delete(path)).status_code == 405
    assert (
        await api.post(
            path + "/corrections",
            json={"version": 5, "reason": "Salah ketik", "details": "Koreksi dummy"},
        )
    ).status_code == 200
    history = await api.get(path + "/audit")
    assert "Kontak pribadi dummy" not in history.text
    events = history.json()
    assert events[0]["actor_name"] == "Kasir Dummy"
    assert len(events) == 6 and events[0]["actor_id"] == actor
    assert events[1]["changes"]["status"] == {"from": "draft", "to": "confirmed"}
    assert events[-1]["reason"] == "Salah ketik" and events[-1]["action"] == "corrected"


async def test_validation_and_cancel(api: AsyncClient) -> None:
    invalid_cases: list[dict[str, object]] = [
        {"status": "confirmed"},
        {"total": -1},
        {"total": 1.5},
        {"scheduled_at": "2026-01-01T12:00:00"},
        {"items": [{"name": "Contoh", "quantity": 0}]},
        {"customer_name": "  "},
    ]
    for invalid in invalid_cases:
        assert (await api.post(BASE, json={**DRAFT, **invalid})).status_code == 422
    path = await create(api, scheduled_at=None, details=None)
    action = path + "/transition"
    confirm = {"version": 1, "status": "confirmed"}
    assert (await api.post(action, json=confirm)).status_code == 422
    assert (
        await api.patch(
            path, json={"version": 1, "scheduled_at": DRAFT["scheduled_at"]}
        )
    ).status_code == 200
    assert (await api.post(action, json={**confirm, "version": 2})).status_code == 422
    cancel = {"version": 2, "status": "cancelled"}
    assert (await api.post(action, json={**cancel, "reason": " "})).status_code == 422
    response = await api.post(action, json={**cancel, "reason": "Dibatalkan dummy"})
    assert not response.json()["overdue"]
    assert (await api.get(path)).json()["cancellation_reason"] == "Dibatalkan dummy"


async def test_snapshot_and_atomic_rollback(api: AsyncClient, staff_db: DB) -> None:
    menu = str(
        staff_db.execute("UPDATE menu_items SET price=25000 RETURNING id").fetchall()[
            0
        ][0]
    )
    path = await create(
        api,
        items=[
            {"menu_item_id": menu, "quantity": 1, "composition": {"varian": "dummy"}}
        ],
    )
    item = (await api.get(path)).json()["items"][0]
    assert item["unit_price_snapshot"] == 25000
    staff_db.execute(
        "UPDATE menu_items SET name='Revisi',price=30000,archived_at=now()"
    )
    assert (await api.get(path)).json()["items"] == [item]
    failed = await api.patch(
        path,
        json={
            "version": 1,
            "customer_name": "Tidak disimpan",
            "items": [{"menu_item_id": menu, "quantity": 1}],
        },
    )
    assert failed.status_code == 422
    order = (await api.get(path)).json()
    assert (
        order["version"] == 1
        and order["customer_name"] == DRAFT["customer_name"]
        and order["items"] == [item]
    )
    assert len((await api.get(path + "/audit")).json()) == 1
    update = {"version": 1, "items": [{"item_id": item["id"], "quantity": 3}]}
    other = await create(api)
    assert (await api.patch(other, json=update)).status_code == 422
    response = await api.patch(path, json=update)
    assert response.json()["items"] == [{**item, "quantity": 3}]


async def test_concurrent_save(api: AsyncClient) -> None:
    path = await create(api)
    results = await asyncio.gather(
        *(api.patch(path, json={"version": 1, "total": n}) for n in [1, 2])
    )
    assert sorted(r.status_code for r in results) == [200, 409]
    assert (await api.get(path)).json()["version"] == 2
    assert (
        await api.post(path + "/transition", json={"version": 1, "status": "confirmed"})
    ).status_code == 409
    assert len((await api.get(path + "/audit")).json()) == 2


async def test_no_anonymous_orders(api: AsyncClient) -> None:
    assert (await api.get(BASE + "/" + str(uuid4()))).status_code == 404
    del api.headers["X-CSRF-Token"]
    assert (await api.post(BASE, json=DRAFT)).status_code == 403
    api.cookies.clear()
    assert (await api.get(BASE)).status_code == 401
    assert (await api.post(BASE, json=DRAFT)).status_code == 401
    assert (await api.post("/api/v1/orders", json=DRAFT)).status_code == 404


async def test_confirmation_requirements(api: AsyncClient, staff_db: DB) -> None:
    for kind in ("hall", "bazaar"):
        path = await create(api, kind=kind)
        result = await api.post(
            path + "/transition", json={"version": 1, "status": "confirmed"}
        )
        assert result.status_code == 422
    staff_db.execute("""INSERT INTO settings (year,nyepi_date,updated_by)
        SELECT 2042,DATE '2042-01-01',id FROM users WHERE role='owner'""")
    path = await create(api, scheduled_at="2041-12-31T16:00:00Z")
    assert (await api.get(path)).json()["is_nyepi"]
    assert (
        await api.post(path + "/transition", json={"version": 1, "status": "confirmed"})
    ).status_code == 422


async def test_openapi_contract(api: AsyncClient) -> None:
    contract = (await api.get("/openapi.json")).json()
    paths = contract["paths"]
    assert not any("orders" in route and not route.startswith(BASE) for route in paths)
    assert "delete" not in paths[BASE + "/{order_id}"]
    for route in (
        BASE,
        BASE + "/{order_id}",
        BASE + "/{order_id}/transition",
        BASE + "/{order_id}/corrections",
        BASE + "/{order_id}/audit",
    ):
        for method, operation in paths[route].items():
            assert operation["security"]
            if method != "get":
                assert any(
                    h["name"] == "X-CSRF-Token" and h["required"]
                    for h in operation["parameters"]
                )
                assert "409" in operation["responses"]


async def test_rayunan_two_snapshots_and_revision(
    api: AsyncClient, staff_db: DB
) -> None:
    menu_id = str(
        staff_db.execute("UPDATE menu_items SET price=25000 RETURNING id").fetchall()[
            0
        ][0]
    )
    base = {
        "main": "Gurame",
        "sides": ["Nasi", "Timun"],
        "sambal": "Matah",
        "extra": "Udang",
        "notes": None,
    }
    custom = {
        "main": "Pepes gurame",
        "sides": ["Nasi", "Tomat"],
        "sambal": "Terpisah",
        "extra": "Yuyu",
        "notes": "Contoh khusus",
    }
    path = await create(
        api,
        kind="rayunan",
        items=[
            {"menu_item_id": menu_id, "quantity": 1, "composition": base},
            {
                "name": "Paket kedua",
                "quantity": 4,
                "composition": custom,
                "unit_price": 27000,
            },
        ],
    )
    staff_db.execute(
        "UPDATE menu_items SET name='Revisi dummy',price=90000,archived_at=now()"
    )
    saved = (await api.get(path)).json()
    assert saved["total"] is None
    by_name = {item["name_snapshot"]: item for item in saved["items"]}
    first, second = by_name["Menu Dummy"], by_name["Paket kedua"]
    assert (
        first["composition_snapshot"],
        first["unit_price_snapshot"],
        first["quantity"],
    ) == (base, 25000, 1)
    assert (
        second["composition_snapshot"],
        second["unit_price_snapshot"],
        second["quantity"],
    ) == (custom, 27000, 4)
    revision = {
        "item_id": second["id"],
        "name": second["name_snapshot"],
        "quantity": 3,
        "unit_price": 28000,
        "composition": {**custom, "extra": "Udang"},
    }
    keep = {"item_id": first["id"], "quantity": 1}
    edited = await api.patch(path, json={"version": 1, "items": [keep, revision]})
    assert edited.status_code == 200, edited.text
    result = (await api.get(path)).json()
    assert first in result["items"]
    assert {
        **second,
        "unit_price_snapshot": 28000,
        "quantity": 3,
        "composition_snapshot": revision["composition"],
    } in result["items"]
    audit = (await api.get(path + "/audit")).json()[-1]
    assert audit["changes"]["variants"]["to"] == [second["id"]]
    assert "Contoh khusus" not in str(audit)
    confirmed = await api.post(
        path + "/transition", json={"version": 2, "status": "confirmed"}
    )
    assert confirmed.status_code == 200
    assert confirmed.json()["items"] == result["items"]


async def test_rayunan_validation_and_drafts(api: AsyncClient) -> None:
    composition = {"main": "Gurame", "sides": ["Nasi"], "extra": None}
    item = {"name": "Rayunan uji", "quantity": 1, "composition": composition}
    body = {**DRAFT, "kind": "rayunan", "items": [item]}
    for quantity in (0, -1, 1.5, True, "2"):
        assert (
            await api.post(
                BASE, json={**body, "items": [{**item, "quantity": quantity}]}
            )
        ).status_code == 422
    for invalid in (
        {"extra": ["A", "B"]},
        {"main": "Tidak dikenal"},
        {"delivery": True},
        {"sides": [" "]},
    ):
        assert (
            await api.post(
                BASE,
                json={
                    **body,
                    "items": [{**item, "composition": {**composition, **invalid}}],
                },
            )
        ).status_code == 422
    path = await create(api, kind="rayunan", items=[item])
    assert (await api.get(path)).json()["items"][0]["unit_price_snapshot"] is None
    assert (
        await api.post(path + "/transition", json={"version": 1, "status": "confirmed"})
    ).status_code == 422
    assert (
        await api.patch(path, json={"version": 1, "items": [{**item, "quantity": 0}]})
    ).status_code == 422
    assert (await api.get(path)).json()["version"] == 1
    simple = await create(
        api,
        kind="rayunan",
        items=[{**item, "composition": {**composition, "extra": "Udang"}}],
    )
    assert (
        await api.post(
            simple + "/transition", json={"version": 1, "status": "confirmed"}
        )
    ).status_code == 200


def payment(
    version: int = 1, amount: int = 50000, purpose: str = "dp"
) -> dict[str, Any]:
    return {
        "version": version,
        "idempotency_key": str(uuid4()),
        "amount": amount,
        "method": "qris",
        "purpose": purpose,
    }


async def test_payments_retry_and_balance(api: AsyncClient, password: str) -> None:
    actor = await login(api, password, "cashier")
    path = await create(api, total=100000, dp_target=50000)
    url = path + "/payments"
    body = payment()
    first, retry = await asyncio.gather(
        api.post(url, json=body), api.post(url, json=body)
    )
    assert first.status_code == retry.status_code == 200
    data = first.json()
    assert data == retry.json() and data["version"] == 2
    assert data["remaining"] == data["paid"] == 50000 and data["status"] == "draft"
    assert len(data["payments"]) == 1 and data["payments"][0]["recorded_by"] == actor
    assert (await api.post(url, json={**body, "amount": 30000})).status_code == 409
    for total in (None, 49999):
        assert (
            await api.patch(path, json={"version": 2, "total": total})
        ).status_code == 422
    for val in (49999, 50001):
        assert (
            await api.post(url, json=payment(2, val, "settlement"))
        ).status_code == 422
    results = await asyncio.gather(
        *(api.post(url, json=payment(2, 50000, "settlement")) for _ in range(2))
    )
    assert sorted(r.status_code for r in results) == [200, 409]
    final = (await api.get(path)).json()
    assert (
        final["remaining"] == 0
        and final["paid"] == 100000
        and len(final["payments"]) == 2
    )
    assert (await api.post(url, json=payment(3, 1))).status_code == 422
    assert (await api.post(url, json=body)).json() == final


async def test_cancel_preserves_payment(api: AsyncClient) -> None:
    path = await create(api, total=100000, dp_target=50000)
    data = (await api.post(path + "/payments", json=payment())).json()
    cancelled = (
        await api.post(
            path + "/transition",
            json={"status": "cancelled", "version": 2, "reason": "Pelanggan batal"},
        )
    ).json()
    assert cancelled["cancellation_reason"] == "Pelanggan batal"
    assert cancelled["payments"] == data["payments"] and cancelled["paid"] == 50000
    assert cancelled["remaining"] is None
    assert (await api.post(path + "/payments", json=payment(3))).status_code == 409
    assert (await api.get(path)).json() == cancelled


async def test_payment_reversal_and_audit(api: AsyncClient, password: str) -> None:
    path = await create(api, total=100000)
    url = path + "/payments"
    data = (await api.post(url, json=payment())).json()
    assert data["dp_target"] is None
    original = data["payments"][0]
    reverse = url + "/reversals"
    body = {
        "version": 2,
        "reversal_of": original["id"],
        "idempotency_key": str(uuid4()),
        "reason": "Salah catat",
    }
    assert (await api.post(reverse, json={**body, "reason": "  "})).status_code == 422
    other = await create(api, total=100000)
    assert (
        await api.post(other + "/payments/reversals", json={**body, "version": 1})
    ).status_code == 422
    await login(api, password, "cashier")
    assert (await api.post(reverse, json=body)).status_code == 403
    await login(api, password)
    fixed = (await api.post(reverse, json=body)).json()
    assert fixed["paid"] == 0 and fixed["remaining"] == 100000
    old, correction = fixed["payments"]
    assert old == original and correction["reversal_of"] == old["id"]
    assert (
        correction["reason"] == body["reason"] and correction["amount"] == old["amount"]
    )
    assert (await api.post(reverse, json=body)).json() == fixed
    again = {**body, "version": 3, "idempotency_key": str(uuid4())}
    assert (await api.post(reverse, json=again)).status_code == 409
    assert (
        await api.post(reverse, json={**again, "reversal_of": correction["id"]})
    ).status_code == 422
    audit = (await api.get(path + "/audit")).json()
    assert [e["action"] for e in audit] == [
        "created",
        "payment_recorded",
        "payment_reversed",
    ]
    assert (
        audit[-1]["reason"] == body["reason"]
        and audit[-1]["changes"]["reversal_of"] == original["id"]
    )


async def test_payment_unknown_total_and_invalid_input(api: AsyncClient) -> None:
    path = await create(api)
    url = path + "/payments"
    assert (await api.post(url, json=payment())).status_code == 422
    data = (await api.get(path)).json()
    assert data["total"] is data["remaining"] is data["dp_target"] is None
    path = await create(api, total=100000)
    url = path + "/payments"
    for val in (True, 0, -1, 1.5, "10"):
        assert (
            await api.post(url, json={**payment(), "amount": val})
        ).status_code == 422
    del api.headers["X-CSRF-Token"]
    assert (await api.post(url, json=payment())).status_code == 403
    assert (await api.get(path)).json()["payments"] == []


CALENDAR = BASE + "/calendar"
CONFIRM = {"version": 1, "status": "confirmed"}


async def test_hall_concurrent_confirmation(api: AsyncClient) -> None:
    fields = {
        "kind": "hall",
        "scheduled_at": "2040-01-01T10:00:00+08:00",
        "hall_end": "2040-01-01T12:00:00+08:00",
    }
    paths = [await create(api, **fields) for _ in range(2)]
    results = await asyncio.gather(
        *(api.post(path + "/transition", json=CONFIRM) for path in paths)
    )
    codes = [r.status_code for r in results]
    assert sorted(codes) == [200, 409]
    winner = paths[codes.index(200)]
    loser = paths[codes.index(409)]
    draft = (await api.get(loser)).json()
    assert (
        draft["hall_conflict"] and draft["status"] == "draft" and draft["version"] == 1
    )
    assert len((await api.get(loser + "/audit")).json()) == 1
    adjacent = await create(
        api,
        kind="hall",
        scheduled_at=fields["hall_end"],
        hall_end="2040-01-01T13:00:00+08:00",
    )
    assert (await api.post(adjacent + "/transition", json=CONFIRM)).status_code == 200
    assert (
        await api.post(
            winner + "/transition",
            json={"status": "cancelled", "version": 2, "reason": "Batal dummy"},
        )
    ).status_code == 200
    assert (await api.post(loser + "/transition", json=CONFIRM)).status_code == 200


async def test_hall_edit_and_access(api: AsyncClient, password: str) -> None:
    path = await create(api, kind="hall")
    assert (
        await api.patch(path, json={"version": 1, "hall_end": DRAFT["scheduled_at"]})
    ).status_code == 422
    for version, day in enumerate(("01", "02"), 1):
        result = await api.patch(
            path,
            json={
                "version": version,
                "scheduled_at": f"2040-01-{day}T17:00:00+08:00",
                "hall_end": f"2040-01-{day}T22:00:00+08:00",
            },
        )
        assert result.status_code == 200 and result.json()["outside_hours"]
    assert (
        await api.post(path + "/transition", json={"version": 3, "status": "confirmed"})
    ).status_code == 200
    await login(api, password, "cashier")
    assert (
        await api.get(CALENDAR, params={"month": 1, "year": 2040, "hall": True})
    ).status_code == 200
    assert (
        await api.patch(path, json={"version": 4, "hall_end": None})
    ).status_code == 403
    assert (
        await api.put(CALENDAR + "/nyepi", json={"nyepi_date": "2040-01-02"})
    ).status_code == 403


async def test_calendar_wita_and_nyepi(api: AsyncClient) -> None:
    jan = CALENDAR + "?year=2041&month=1"
    assert (await api.get(jan)).json() == {"orders": [], "nyepi_date": None}
    midnight = "2040-12-31T16:00:00Z"
    before = "2040-12-31T15:00:00Z"
    await create(api, scheduled_at=before)
    regular = await create(api, scheduled_at=midnight)
    hall = await create(
        api, kind="hall", scheduled_at=before, hall_end="2040-12-31T17:00:00Z"
    )
    adjacent = await create(api, kind="hall", scheduled_at=before, hall_end=midnight)
    assert (
        await api.put(CALENDAR + "/nyepi", json={"nyepi_date": "2041-01-01"})
    ).status_code == 200
    page = (await api.get(jan)).json()
    assert page["nyepi_date"] == "2041-01-01"
    assert [BASE + "/" + o["id"] for o in page["orders"]] == [hall, regular]
    assert all(o["is_nyepi"] for o in page["orders"])
    assert len((await api.get(jan + "&hall=true")).json()["orders"]) == 1
    for path in (regular, hall):
        assert (await api.post(path + "/transition", json=CONFIRM)).status_code == 422
    assert (await api.post(adjacent + "/transition", json=CONFIRM)).status_code == 200


AGREEMENT = {
    "organization": "Panitia Dummy",
    "minimum_quantity": 300,
    "coupon_price": 50000,
    "organization_share": 22500,
    "restaurant_share": 27000,
    "dates": ["2020-02-02", "2020-02-03"],
    "terms": "Contoh kesepakatan",
}


def batch(version: int, quantity: int, day: str = "2020-02-02") -> dict[str, Any]:
    return {
        "version": version,
        "quantity": quantity,
        "redemption_date": day,
        "idempotency_key": str(uuid4()),
    }


async def test_bazaar_net_and_concurrent_reversal(
    api: AsyncClient, password: str
) -> None:
    path = await create(api, kind="bazaar", agreement=AGREEMENT)
    found = (
        await api.get(BASE, params={"kind": "bazaar", "date": "2020-02-03"})
    ).json()
    assert found["count"] == 1 and BASE + "/" + found["orders"][0]["id"] == path
    url = path + "/redemptions"
    assert (await api.post(url, json=batch(1, 150))).status_code == 409
    assert (await api.post(path + "/transition", json=CONFIRM)).status_code == 200
    await login(api, password, "cashier")
    body = {**batch(2, 150), "physical_reference": "Kertas dummy"}
    first, retry = await asyncio.gather(
        api.post(url, json=body), api.post(url, json=body)
    )
    assert (
        first.status_code == retry.status_code == 200 and first.json() == retry.json()
    )
    data = first.json()
    assert len(data["redemptions"]) == 1 and data["version"] == 3
    expected = {
        "valid_quantity": 150,
        "organization_total": 3375000,
        "restaurant_total": 4050000,
    }
    assert (
        data["bazaar_summary"] == expected
        and data["paid"] == 0
        and data["total"] is None
    )
    assert (await api.post(url, json={**body, "quantity": 1})).status_code == 409
    assert (await api.post(url, json=batch(3, 2, "2020-02-01"))).status_code == 422
    for invalid in (0, -1, True, 1.5, "2"):
        assert (
            await api.post(url, json={**batch(3, 1), "quantity": invalid})
        ).status_code == 422
    second = (await api.post(url, json=batch(3, 10, "2020-02-03"))).json()
    assert second["bazaar_summary"]["valid_quantity"] == 160
    original = second["redemptions"][-1]["id"]
    reverse = url + "/reversals"
    correction = {
        "version": 4,
        "reversal_of": original,
        "reason": "Jumlah keliru",
        "idempotency_key": str(uuid4()),
    }
    assert (await api.post(reverse, json=correction)).status_code == 403
    await login(api, password)
    assert (
        await api.post(reverse, json={**correction, "reason": " "})
    ).status_code == 422
    requests = [correction, {**correction, "idempotency_key": str(uuid4())}]
    responses = await asyncio.gather(*(api.post(reverse, json=r) for r in requests))
    codes = [r.status_code for r in responses]
    assert sorted(codes) == [200, 409]
    final = (await api.get(path)).json()
    assert final["bazaar_summary"] == expected and final["version"] == 5
    assert (await api.post(reverse, json=requests[codes.index(200)])).json() == final
    assert final["redemptions"][:2] == second["redemptions"]
    assert final["redemptions"][2]["reversal_of"] == original
    audit = (await api.get(path + "/audit")).json()
    assert [e["action"] for e in audit[-3:]] == [
        "redemption_recorded",
        "redemption_recorded",
        "redemption_reversed",
    ]
    assert (
        audit[-1]["reason"] == "Jumlah keliru"
        and audit[-1]["changes"]["reversal_of"] == original
    )
    assert "Kertas dummy" not in str(audit)


async def test_bazaar_draft_dates_and_nullable_shares(
    api: AsyncClient, password: str
) -> None:
    path = await create(api, kind="bazaar")
    assert (await api.get(path)).json()["bazaar_summary"] is None
    assert (
        await api.post(BASE, json={**DRAFT, "agreement": AGREEMENT})
    ).status_code == 422
    fields = {"version": 1, "agreement": {**AGREEMENT, "dates": ["2020-02-01"]}}
    await login(api, password, "cashier")
    assert (await api.patch(path, json=fields)).status_code == 403
    await login(api, password)
    assert (await api.patch(path, json=fields)).status_code == 200
    assert (
        await api.post(path + "/transition", json={**CONFIRM, "version": 2})
    ).status_code == 422
    agreement = {**AGREEMENT, "restaurant_share": None}
    edited = await api.patch(path, json={"version": 2, "agreement": agreement})
    assert edited.json()["agreement"] == agreement
    assert (
        await api.post(path + "/transition", json={**CONFIRM, "version": 3})
    ).status_code == 200
    result = await api.post(path + "/redemptions", json=batch(4, 50))
    assert result.json()["bazaar_summary"] == {
        "valid_quantity": 50,
        "organization_total": None,
        "restaurant_total": None,
    }
    assert (
        await api.patch(path, json={"version": 5, "agreement": None})
    ).status_code == 409


async def test_dashboard_summary_wita_and_roles(
    api: AsyncClient, password: str
) -> None:
    today = await create(api, scheduled_at="2020-02-01T16:00:00Z", total=100000)
    earlier = await create(api, scheduled_at="2020-02-01T15:59:59Z")
    cancelled = await create(api, scheduled_at="2020-02-01T17:00:00Z", total=600)
    assert (
        await api.post(
            cancelled + "/transition",
            json={
                "version": 1,
                "status": "cancelled",
                "reason": "Batal dummy",
            },
        )
    ).status_code == 200
    hall = await create(
        api,
        kind="hall",
        scheduled_at="2043-03-02T02:00:00Z",
        hall_end="2043-03-02T04:00:00Z",
        total=0,
    )
    assert (
        await api.post(hall + "/transition", json={"version": 1, "status": "confirmed"})
    ).status_code == 200
    url = BASE + "/summary"
    query = {"date": "2020-02-02", "kind": "regular"}
    await login(api, password, "cashier")
    assert (
        await api.post(today + "/payments", json=payment(1, 100000, "settlement"))
    ).status_code == 200
    response = await api.get(url, params=query)
    assert response.status_code == 200, response.text
    data = response.json()
    assert (
        data["active_count"],
        data["day_count"],
        data["unpaid_count"],
        data["schedule_count"],
        data["upcoming_count"],
    ) == (2, 1, 0, 2, 0)
    assert [BASE + "/" + o["id"] for o in data["schedule"]] == [earlier, today]
    assert all(o["overdue"] for o in data["schedule"])
    assert (await api.get(url, params={**query, "offset": 10})).json()["schedule"] == []
    events = (await api.get(url, params={**query, "kind": "hall"})).json()
    assert (
        events["upcoming_count"] == 1
        and BASE + "/" + events["upcoming"][0]["id"] == hall
    )
    assert (await api.get("/api/v1/admin/cms")).status_code == 403
    assert (await api.get(today + "/audit")).status_code == 403
    api.cookies.clear()
    assert (await api.get(url, params=query)).status_code == 401


async def test_admin_endpoints_require_session_and_owner(
    api: AsyncClient, password: str
) -> None:
    path = await create(api)
    cms = "/api/v1/admin/cms"
    category = cms + "/category/00000000-0000-4000-8000-000000000003/status"
    reads = [
        BASE,
        BASE + "/summary",
        BASE + "/calendar?year=2042&month=1",
        path,
        path + "/audit",
        cms,
    ]
    writes = [
        ("POST", category, {"action": "publish", "version": 1, "verified": True}),
        ("PUT", BASE + "/calendar/nyepi", {"nyepi_date": "2042-01-01"}),
        (
            "POST",
            path + "/corrections",
            {"version": 1, "reason": "Koreksi dummy", "notes": "Uji"},
        ),
    ]
    api.cookies.clear()
    for url in reads:
        assert (await api.get(url)).status_code == 401
    for method, url, body in writes:
        assert (await api.request(method, url, json=body)).status_code == 401

    await login(api, password, "cashier")
    for url in reads[:4]:
        assert (await api.get(url)).status_code == 200
    for url in reads[4:]:
        assert (await api.get(url)).status_code == 403
    for method, url, body in writes:
        assert (await api.request(method, url, json=body)).status_code == 403
    assert not (await api.get(path)).json()["notes"]
    assert (await api.get("/api/v1/public/catalog")).json()["categories"] == []


async def test_staff_catalog_search_and_snapshot(
    api: AsyncClient, password: str, staff_db: DB
) -> None:
    staff_db.execute("""
        INSERT INTO menu_items(category_id,name,price,available,archived_at)
        SELECT c.id, m.name, m.price, m.available, m.archived
        FROM categories c CROSS JOIN (VALUES
            ('Dummy Ayam Bakar', 22000, true, NULL::timestamptz),
            ('Dummy Sate Ayam', NULL, true, NULL),
            ('Dummy Ayam Arsip', 10000, true, now()),
            ('Dummy Ayam Habis', 10000, false, NULL),
            ('Dummy Gurame', 30000, true, NULL)
        ) m(name,price,available,archived)
        WHERE c.name='Kategori Dummy'
    """)
    staff_db.execute("""UPDATE menu_items SET is_package=true,
        package_contents=ARRAY['Nasi dummy','Sambal dummy'] WHERE name='Dummy Ayam Bakar'""")
    route = BASE + "/catalog"
    await login(api, password, "cashier")
    result = (await api.get(route, params={"q": " AyAm "})).json()
    assert [item["name"] for item in result] == ["Dummy Ayam Bakar", "Dummy Sate Ayam"]
    assert result[0]["package_contents"] == ["Nasi dummy", "Sambal dummy"]
    assert result[0]["price"] == 22000 and result[1]["price"] is None
    assert (await api.get(route, params={"q": "%"})).json() == []
    path = await create(api, items=[{"menu_item_id": result[0]["id"], "quantity": 2}])
    staff_db.execute(
        "UPDATE menu_items SET price=24000,package_contents=ARRAY['Baru'] WHERE id=%s",
        (result[0]["id"],),
    )
    item = (await api.get(path)).json()["items"][0]
    assert (
        item["name_snapshot"] == "Dummy Ayam Bakar"
        and item["unit_price_snapshot"] == 22000
        and item["composition_snapshot"] == ["Nasi dummy", "Sambal dummy"]
    )
    api.cookies.clear()
    assert (await api.get(route, params={"q": "ayam"})).status_code == 401
