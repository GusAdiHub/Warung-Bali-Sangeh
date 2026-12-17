from datetime import date
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.exc import IntegrityError

from app import orders, bazaar, dashboard
from app.auth import Permission, Staff
from app.auth_routes import Database, require
from app.order_models import (
    AuditEvent,
    Calendar,
    CatalogMatch,
    Nyepi,
    Correction,
    Draft,
    Edit,
    Kind,
    Order,
    OrderPage,
    RecordPayment,
    RecordRedemption,
    ReverseRedemption,
    ReversePayment,
    Status,
    Transition,
)


class Error(BaseModel):
    detail: str


router = APIRouter(
    prefix="/api/v1/admin/orders",
    tags=["Pesanan staf"],
    responses={
        code: {"description": msg, "model": Error}
        for code, msg in {
            401: "Sesi tidak valid",
            403: "Akses ditolak atau CSRF tidak valid",
            404: "Pesanan tidak ditemukan",
            409: "Versi, status, atau jadwal bertentangan",
            422: "Data tidak valid",
            503: "Layanan data belum tersedia",
        }.items()
    },
)
Operator = Annotated[Staff, Depends(require(Permission.ORDERS))]
WRITE = {
    "parameters": [
        {
            "in": "header",
            "name": "X-CSRF-Token",
            "required": True,
            "schema": {"type": "string"},
            "description": "Token sesi dari login atau /auth/me",
        }
    ]
}


@router.get("", summary="Cari pesanan berdasarkan nama dan tanggal jadwal WITA")
def list_orders(
    engine: Database,
    staff: Operator,
    q: Annotated[str | None, Query(pattern=r"^[^\x00]*$")] = None,
    day: Annotated[date | None, Query(alias="date")] = None,
    kind: Kind | None = None,
    status: Status | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 25,
    offset: Annotated[int, Query(ge=0, le=2**63 - 1)] = 0,
) -> OrderPage:
    with engine.connect() as db:
        return orders.search(db, q, day, kind, status, limit, offset)


@router.post(
    "", status_code=201, summary="Catat draft pesanan manual", openapi_extra=WRITE
)
def create_order(body: Draft, engine: Database, staff: Operator) -> Order:
    with engine.begin() as db:
        return orders.create(db, body, staff)


@router.get("/catalog", summary="Cari nama menu tersedia untuk pesanan staf")
def search_catalog(
    engine: Database,
    staff: Operator,
    q: Annotated[str, Query(min_length=1, max_length=100, pattern=r"^[^\x00]+$")],
) -> list[CatalogMatch]:
    with engine.connect() as db:
        return orders.search_catalog(db, q)


@router.get("/summary", summary="Ringkasan operasional dan jadwal WITA")
def dashboard_summary(
    engine: Database,
    staff: Annotated[Staff, Depends(require(Permission.SCHEDULE))],
    day: Annotated[date | None, Query(alias="date")] = None,
    kind: Kind | None = None,
    offset: Annotated[int, Query(ge=0, le=2**63 - 1)] = 0,
) -> dashboard.DashboardSummary:
    with engine.connect() as db:
        return dashboard.summary(db, day, kind, offset)


@router.get("/calendar", summary="Agenda bulanan WITA termasuk acara lintas bulan")
def calendar(
    engine: Database,
    staff: Annotated[Staff, Depends(require(Permission.SCHEDULE))],
    year: Annotated[int, Query(ge=1, le=9999)],
    month: Annotated[int, Query(ge=1, le=12)],
    hall: bool = False,
) -> Calendar:
    with engine.connect() as db:
        return orders.calendar(db, year, month, hall)


@router.put(
    "/calendar/nyepi",
    summary="Tetapkan tanggal Nyepi berdasarkan sumber resmi",
    openapi_extra=WRITE,
)
def set_nyepi(
    body: Nyepi,
    engine: Database,
    staff: Annotated[Staff, Depends(require(Permission.SETTINGS))],
) -> Nyepi:
    with engine.begin() as db:
        orders.set_nyepi(db, body.nyepi_date, staff)
    return body


@router.get("/{order_id}", summary="Lihat pesanan beserta snapshot rincian")
def read_order(order_id: UUID, engine: Database, staff: Operator) -> Order:
    with engine.connect() as db:
        return orders.get(db, order_id)


@router.patch(
    "/{order_id}", summary="Edit draft dengan versi terakhir", openapi_extra=WRITE
)
def edit_order(order_id: UUID, body: Edit, engine: Database, staff: Operator) -> Order:
    with engine.begin() as db:
        return orders.edit(db, order_id, body, staff)


@router.post(
    "/{order_id}/transition",
    summary="Ubah status atau batalkan dengan alasan",
    openapi_extra=WRITE,
)
def transition_order(
    order_id: UUID, body: Transition, engine: Database, staff: Operator
) -> Order:
    try:
        with engine.begin() as db:
            return orders.transition(db, order_id, body, staff)
    except IntegrityError as exc:
        if getattr(exc.orig, "sqlstate", None) == "23P01":
            raise HTTPException(409, "Jadwal aula bertabrakan.") from exc
        raise


@router.post(
    "/{order_id}/corrections",
    summary="Koreksi administratif pemilik untuk pesanan terminal",
    openapi_extra=WRITE,
)
def correct_order(
    order_id: UUID,
    body: Correction,
    engine: Database,
    staff: Annotated[Staff, Depends(require(Permission.CORRECT))],
) -> Order:
    with engine.begin() as db:
        return orders.edit(db, order_id, body, staff)


@router.get("/{order_id}/audit", summary="Lihat riwayat perubahan sebagai pemilik")
def read_audit(
    order_id: UUID,
    engine: Database,
    staff: Annotated[Staff, Depends(require(Permission.AUDIT))],
) -> list[AuditEvent]:
    with engine.connect() as db:
        return orders.history(db, order_id)


@router.post(
    "/{order_id}/payments",
    summary="Catat DP atau pelunasan aktual",
    openapi_extra=WRITE,
)
def record_payment(
    order_id: UUID,
    body: RecordPayment,
    engine: Database,
    staff: Annotated[Staff, Depends(require(Permission.RECORD_PAYMENT))],
) -> Order:
    with engine.begin() as db:
        return orders.post_payment(db, order_id, body, staff)


@router.post(
    "/{order_id}/payments/reversals",
    summary="Koreksi penuh catatan pembayaran tanpa refund",
    openapi_extra=WRITE,
)
def reverse_payment(
    order_id: UUID,
    body: ReversePayment,
    engine: Database,
    staff: Annotated[Staff, Depends(require(Permission.CORRECT))],
) -> Order:
    with engine.begin() as db:
        return orders.post_payment(db, order_id, body, staff)


@router.post(
    "/{order_id}/redemptions",
    summary="Catat batch penukaran dan lihat rekap bazar",
    openapi_extra=WRITE,
)
def redeem(
    order_id: UUID,
    body: RecordRedemption,
    engine: Database,
    staff: Annotated[Staff, Depends(require(Permission.RECORD_REDEMPTION))],
) -> Order:
    with engine.begin() as db:
        bazaar.record(db, orders.lock(db, order_id, None), body, staff)
        return orders.get(db, order_id)


@router.post(
    "/{order_id}/redemptions/reversals",
    summary="Koreksi batch penukaran dengan alasan",
    openapi_extra=WRITE,
)
def reverse_redemption(
    order_id: UUID,
    body: ReverseRedemption,
    engine: Database,
    staff: Annotated[Staff, Depends(require(Permission.CORRECT))],
) -> Order:
    with engine.begin() as db:
        bazaar.record(db, orders.lock(db, order_id, None), body, staff)
        return orders.get(db, order_id)
