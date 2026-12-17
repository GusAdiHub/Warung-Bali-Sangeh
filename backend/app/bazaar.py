"""Kesepakatan dan penukaran kupon fisik. Tidak memproses pembayaran."""

import json
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import Connection, text

from app.auth import Permission, Staff
from app.order_models import (
    Agreement,
    BazaarSummary,
    Kind,
    Order,
    RecordRedemption,
    ReverseRedemption,
    Redemption,
)


DETAIL_SQL = """
    (SELECT (to_jsonb(a)-'order_id'-'kind') || jsonb_build_object(
        'dates', ARRAY(SELECT redemption_date FROM bazaar_dates d
                      WHERE d.order_id=o.id ORDER BY redemption_date))
     FROM bazaar_agreements a WHERE a.order_id=o.id) AS agreement,
    COALESCE((SELECT jsonb_agg((to_jsonb(r)-'idempotency_key') ||
              jsonb_build_object('recorded_by_name',staff.display_name)
              ORDER BY r.recorded_at,r.id)
              FROM bazaar_redemptions r JOIN users staff ON staff.id=r.recorded_by
              WHERE r.order_id=o.id),'[]'::jsonb) AS redemptions
"""


def summary(
    agreement: Agreement | None, entries: list[Redemption]
) -> BazaarSummary | None:
    if agreement is None:
        return None
    valid = sum(-r.quantity if r.reversal_of else r.quantity for r in entries)
    totals = BazaarSummary(
        valid_quantity=valid, organization_total=None, restaurant_total=None
    )
    if (
        agreement.coupon_price is not None
        and agreement.organization_share is not None
        and agreement.restaurant_share is not None
    ):
        totals.organization_total = valid * agreement.organization_share
        totals.restaurant_total = valid * agreement.restaurant_share
    return totals


def save_agreement(
    db: Connection,
    order_id: UUID,
    kind: Kind,
    agreement: Agreement | None,
    actor: Staff,
) -> None:
    if kind != "bazaar":
        raise HTTPException(422, "Kesepakatan kupon hanya untuk bazar.")
    if not actor.allows(Permission.CONFIRM):
        raise HTTPException(403, "Kesepakatan bazar ditetapkan pemilik.")
    db.execute(text("DELETE FROM bazaar_dates WHERE order_id=:id"), {"id": order_id})
    if agreement is None:
        db.execute(
            text("DELETE FROM bazaar_agreements WHERE order_id=:id"), {"id": order_id}
        )
        return
    db.execute(
        text("""
        INSERT INTO bazaar_agreements(order_id,organization,coupon_price,organization_share,
                                       restaurant_share,minimum_quantity,terms)
        VALUES (:id,:organization,:coupon_price,:organization_share,:restaurant_share,:minimum_quantity,:terms)
        ON CONFLICT (order_id) DO UPDATE SET organization=excluded.organization,
            coupon_price=excluded.coupon_price,organization_share=excluded.organization_share,
            restaurant_share=excluded.restaurant_share,minimum_quantity=excluded.minimum_quantity,terms=excluded.terms
    """),
        {"id": order_id, **agreement.model_dump(exclude={"dates"})},
    )
    if agreement.dates:
        db.execute(
            text(
                "INSERT INTO bazaar_dates(order_id,redemption_date) VALUES (:id,:day)"
            ),
            [{"id": order_id, "day": day} for day in agreement.dates],
        )


def validate_confirmation(db: Connection, order: Order) -> None:
    if not order.agreement or not order.agreement.dates:
        raise HTTPException(422, "Lengkapi kesepakatan dan tanggal penukaran bazar.")
    if not db.execute(
        text("""
        SELECT 1 FROM bazaar_dates d JOIN order_calendar c USING(order_id)
        WHERE d.order_id=:id AND d.redemption_date=c.local_date
    """),
        {"id": order.id},
    ).scalar():
        raise HTTPException(422, "Jadwal WITA harus sesuai tanggal penukaran bazar.")
    if db.execute(
        text("""
        SELECT 1 FROM bazaar_dates d JOIN settings s ON s.nyepi_date=d.redemption_date
        WHERE d.order_id=:id LIMIT 1
    """),
        {"id": order.id},
    ).scalar():
        raise HTTPException(422, "Tanggal penukaran bertepatan dengan Nyepi.")


def record(
    db: Connection,
    order: Order,
    body: RecordRedemption | ReverseRedemption,
    actor: Staff,
) -> None:
    # Pemanggil mengunci pesanan. Ulangi permintaan yang sama sebelum memeriksa versi.
    key = str(body.idempotency_key)
    current = db.execute(
        text("""
        SELECT recorded_by,redemption_date,quantity,physical_reference,reversal_of,reason
        FROM bazaar_redemptions WHERE order_id=:id AND idempotency_key=:key
    """),
        {"id": order.id, "key": key},
    ).one_or_none()
    if current:
        if isinstance(body, RecordRedemption):
            same = (
                current.reversal_of is None
                and current.redemption_date == body.redemption_date
                and current.quantity == body.quantity
                and current.physical_reference == body.physical_reference
            )
        else:
            same = (
                current.reversal_of == body.reversal_of
                and current.reason == body.reason
            )
        if not same or current.recorded_by != actor.id:
            raise HTTPException(
                409, "Kunci penukaran sudah digunakan untuk catatan lain."
            )
        return
    if body.version != order.version:
        raise HTTPException(409, "Pesanan sudah berubah. Muat ulang sebelum menyimpan.")
    if not order.agreement:
        raise HTTPException(422, "Kesepakatan bazar belum tersedia.")
    if isinstance(body, RecordRedemption):
        if order.status not in {"confirmed", "in_progress", "ready"}:
            raise HTTPException(409, "Penukaran memerlukan bazar aktif.")
        day = body.redemption_date
        if day not in order.agreement.dates:
            raise HTTPException(422, "Tanggal di luar kesepakatan bazar.")
        if db.execute(
            text("SELECT 1 FROM settings WHERE nyepi_date=:day"), {"day": day}
        ).scalar():
            raise HTTPException(422, "Warung tutup saat Nyepi.")
        quantity, reference = body.quantity, body.physical_reference
        original, reason = None, None
    else:
        entry = next(
            (
                r
                for r in order.redemptions
                if r.id == body.reversal_of and not r.reversal_of
            ),
            None,
        )
        if not entry:
            raise HTTPException(422, "Batch asal tidak ditemukan pada bazar ini.")
        if any(r.reversal_of == entry.id for r in order.redemptions):
            raise HTTPException(409, "Batch sudah dikoreksi.")
        day, quantity, reference = (
            entry.redemption_date,
            entry.quantity,
            entry.physical_reference,
        )
        original, reason = entry.id, body.reason
    entry_id: UUID = db.execute(
        text("""
        INSERT INTO bazaar_redemptions(order_id,redemption_date,quantity,physical_reference,
            recorded_by,recorded_at,idempotency_key,reversal_of,reason)
        VALUES (:id,:day,:quantity,:reference,:actor,clock_timestamp(),:key,:original,:reason)
        RETURNING id
    """),
        {
            "id": order.id,
            "day": day,
            "quantity": quantity,
            "reference": reference,
            "actor": actor.id,
            "key": key,
            "original": original,
            "reason": reason,
        },
    ).scalar_one()
    db.execute(
        text("UPDATE orders SET version=version+1 WHERE id=:id"), {"id": order.id}
    )
    db.execute(
        text("""
        INSERT INTO audit_events(actor_id,order_id,action,changes,reason)
        VALUES (:actor,:id,:action,CAST(:changes AS jsonb),:reason)
    """),
        {
            "actor": actor.id,
            "id": order.id,
            "action": "redemption_reversed" if original else "redemption_recorded",
            "changes": json.dumps(
                {
                    "redemption_id": str(entry_id),
                    "quantity": quantity,
                    "redemption_date": day.isoformat(),
                    "reversal_of": str(original) if original else None,
                }
            ),
            "reason": reason,
        },
    )
