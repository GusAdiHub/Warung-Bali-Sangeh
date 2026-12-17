"""Pencatatan pesanan staf. Setiap mutasi dan audit memakai satu transaksi."""

import json
from collections.abc import Sequence
from datetime import date, datetime
from uuid import UUID

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import Connection, text

from app import bazaar
from app.auth import Permission, Staff
from app.order_models import (
    Agreement,
    Redemption,
    AuditEvent,
    Calendar,
    CatalogItem,
    CatalogMatch,
    Correction,
    Draft,
    Edit,
    Kind,
    ManualItem,
    Order,
    OrderPage,
    Purpose,
    RayunanComposition,
    RayunanRevision,
    RetainedItem,
    RecordPayment,
    ReversePayment,
    Status,
    Summary,
    Transition,
)

TERMINAL = {"completed", "cancelled"}
NEXT: dict[str, set[str]] = {
    "draft": {"confirmed", "cancelled"},
    "confirmed": {"in_progress", "cancelled"},
    "in_progress": {"ready", "cancelled"},
    "ready": {"completed", "cancelled"},
}

SUMMARY_SQL = """
    o.id, o.customer_name, o.kind, o.status, o.channel, o.ordered_at, o.scheduled_at,
    o.details, o.total, o.dp_target, o.version, h.ends_at AS hall_end,
    (h.order_id IS NOT NULL AND o.status='draft' AND EXISTS (
        SELECT 1 FROM hall_bookings active
        WHERE active.status IN ('confirmed','in_progress','ready')
          AND tstzrange(active.starts_at,active.ends_at,'[)') &&
              tstzrange(h.starts_at,h.ends_at,'[)')
    )) AS hall_conflict,
    CASE WHEN h.order_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM settings s WHERE s.nyepi_date BETWEEN cal.local_date
        AND ((h.ends_at - interval '1 microsecond') AT TIME ZONE 'Asia/Makassar')::date
    ) THEN true ELSE cal.is_nyepi END AS is_nyepi,
    (o.status NOT IN ('completed','cancelled') AND o.scheduled_at IS NOT NULL
        AND o.scheduled_at < now()) AS overdue,
    (o.scheduled_at IS NOT NULL AND
        (o.scheduled_at AT TIME ZONE 'Asia/Makassar')::time
        NOT BETWEEN TIME '08:00' AND TIME '21:00'
        OR (h.ends_at IS NOT NULL AND
            (h.ends_at AT TIME ZONE 'Asia/Makassar') > cal.local_date + TIME '21:00')) AS outside_hours
"""
SOURCE = " FROM orders o JOIN order_calendar cal ON cal.order_id=o.id LEFT JOIN hall_bookings h ON h.order_id=o.id "


def calendar(db: Connection, year: int, month: int, hall: bool) -> Calendar:
    rows = db.execute(
        text(f"""
        WITH bounds AS (
            SELECT make_date(:year,:month,1)::timestamp AS start_local
        )
        SELECT {SUMMARY_SQL} {SOURCE} CROSS JOIN bounds
        WHERE (NOT :hall OR o.kind='hall')
          AND o.scheduled_at < (start_local + interval '1 month') AT TIME ZONE 'Asia/Makassar'
          AND (o.scheduled_at >= start_local AT TIME ZONE 'Asia/Makassar'
               OR h.ends_at > start_local AT TIME ZONE 'Asia/Makassar')
        ORDER BY o.scheduled_at,o.id
    """),
        {"year": year, "month": month, "hall": hall},
    ).mappings()
    orders = [Summary.model_validate(row) for row in rows]
    nyepi = db.execute(
        text("SELECT nyepi_date FROM settings WHERE year=:year"), {"year": year}
    ).scalar_one_or_none()
    return Calendar(nyepi_date=nyepi, orders=orders)


def set_nyepi(db: Connection, day: date, actor: Staff) -> None:
    db.execute(
        text("""
        INSERT INTO settings(year,nyepi_date,updated_by) VALUES (:year,:day,:actor)
        ON CONFLICT (year) DO UPDATE SET nyepi_date=excluded.nyepi_date,
        updated_by=excluded.updated_by,updated_at=now()
    """),
        {"year": day.year, "day": day, "actor": actor.id},
    )
    db.execute(
        text("""
        INSERT INTO audit_events(actor_id,action,changes)
        VALUES (:actor,'nyepi_set',CAST(:changes AS jsonb))
    """),
        {"actor": actor.id, "changes": json.dumps({"nyepi_date": day.isoformat()})},
    )


def search_catalog(db: Connection, query: str) -> list[CatalogMatch]:
    query = query.strip()
    if not query:
        return []
    rows = db.execute(
        text("""
            SELECT m.id,m.name,c.name AS category,m.price,m.package_contents
            FROM menu_items m JOIN categories c ON c.id=m.category_id
            WHERE m.archived_at IS NULL AND m.available
              AND strpos(lower(m.name),lower(:query)) > 0
            ORDER BY lower(m.name),m.id
            LIMIT 12
        """),
        {"query": query},
    ).mappings()
    return [CatalogMatch.model_validate(row) for row in rows]


def search(
    db: Connection,
    q: str | None,
    day: date | None,
    kind: Kind | None,
    status: Status | None,
    limit: int,
    offset: int,
) -> OrderPage:
    filters = []
    params: dict[str, object] = {"limit": limit, "offset": offset}
    if q:
        filters.append("strpos(lower(o.customer_name),lower(:q))>0")
        params["q"] = q.strip()
    if day:
        filters.append("""((o.scheduled_at >= CAST(:day AS date)::timestamp AT TIME ZONE 'Asia/Makassar'
                        AND o.scheduled_at < (CAST(:day AS date)+1)::timestamp AT TIME ZONE 'Asia/Makassar')
                        OR EXISTS (SELECT 1 FROM bazaar_dates d
                                   WHERE d.order_id=o.id AND d.redemption_date=:day))""")
        params["day"] = day
    if kind:
        filters.append("o.kind=:kind")
        params["kind"] = kind
    if status:
        filters.append("o.status=:status")
        params["status"] = status
    where = " WHERE " + " AND ".join(filters) if filters else ""
    rows = (
        db.execute(
            text(f"""
        WITH matches AS (SELECT {SUMMARY_SQL} {SOURCE} {where})
        SELECT totals.count, page.* FROM (SELECT count(*) AS count FROM matches) totals
        LEFT JOIN LATERAL (
            SELECT * FROM matches ORDER BY overdue DESC, scheduled_at NULLS LAST, id
            LIMIT :limit OFFSET :offset
        ) page ON true
        ORDER BY page.overdue DESC,page.scheduled_at NULLS LAST,page.id
    """),
            params,
        )
        .mappings()
        .all()
    )
    return OrderPage(
        count=rows[0]["count"],
        orders=[Summary.model_validate(r) for r in rows if r["id"]],
    )


def get(db: Connection, order_id: UUID) -> Order:
    row = (
        db.execute(
            text(f"""
        SELECT {SUMMARY_SQL},o.contact,o.notes,o.cancellation_reason,o.created_at,o.created_by,
            u.display_name AS created_by_name,
            COALESCE((SELECT jsonb_agg(i ORDER BY i.id) FROM order_items i
                      WHERE i.order_id=o.id),'[]'::jsonb) AS items,
            COALESCE((SELECT jsonb_agg((to_jsonb(p)-'idempotency_key') ||
                        jsonb_build_object('recorded_by_name',staff.display_name)
                        ORDER BY p.recorded_at,p.id)
                      FROM payments p JOIN users staff ON staff.id=p.recorded_by
                      WHERE p.order_id=o.id),'[]'::jsonb) AS payments, {bazaar.DETAIL_SQL}
        {SOURCE} JOIN users u ON u.id=o.created_by WHERE o.id=:id
    """),
            {"id": order_id},
        )
        .mappings()
        .one_or_none()
    )
    if row is None:
        raise HTTPException(404, "Pesanan tidak ditemukan.")
    paid = sum(
        -p["amount"] if p["reversal_of"] else p["amount"] for p in row["payments"]
    )
    remaining = (
        None
        if row["total"] is None or row["status"] == "cancelled"
        else row["total"] - paid
    )
    agreement = Agreement.model_validate(row["agreement"]) if row["agreement"] else None
    entries = [Redemption.model_validate(r) for r in row["redemptions"]]
    return Order.model_validate(
        {
            **row,
            "paid": paid,
            "remaining": remaining,
            "agreement": agreement,
            "redemptions": entries,
            "bazaar_summary": bazaar.summary(agreement, entries),
        }
    )


def lock(db: Connection, order_id: UUID, version: int | None) -> Order:
    current = db.execute(
        text("SELECT version FROM orders WHERE id=:id FOR UPDATE"), {"id": order_id}
    ).scalar_one_or_none()
    if current is None:
        raise HTTPException(404, "Pesanan tidak ditemukan.")
    if version is not None and current != version:
        raise HTTPException(409, "Pesanan sudah berubah. Muat ulang sebelum menyimpan.")
    return get(db, order_id)


def rayunan_composition(value: object) -> RayunanComposition:
    try:
        return RayunanComposition.model_validate(value)
    except ValidationError as exc:
        raise HTTPException(422, "Lengkapi komposisi tiap varian Rayunan.") from exc


def set_items(
    db: Connection,
    order_id: UUID,
    kind: Kind,
    items: Sequence[CatalogItem | ManualItem | RetainedItem],
) -> None:
    retained = [item.item_id for item in items if isinstance(item, RetainedItem)]
    if len(set(retained)) != len(retained):
        raise HTTPException(422, "Item lama tidak boleh disertakan dua kali.")
    db.execute(
        text("""DELETE FROM order_items WHERE order_id=:id
                       AND NOT (id=ANY(CAST(:keep AS uuid[])))"""),
        {"id": order_id, "keep": retained},
    )
    for item in items:
        if isinstance(item, RetainedItem):
            params: dict[str, object] = {
                "id": order_id,
                "item_id": item.item_id,
                "quantity": item.quantity,
            }
            if isinstance(item, RayunanRevision):
                if kind != "rayunan":
                    raise HTTPException(422, "Perubahan varian hanya untuk Rayunan.")
                statement = text("""
                    UPDATE order_items SET quantity=:quantity,
                        name_snapshot=:name,unit_price_snapshot=:price,
                        composition_snapshot=CAST(:composition AS jsonb)
                    WHERE order_id=:id AND id=:item_id RETURNING id
                """)
                params.update(
                    name=item.name,
                    price=item.unit_price,
                    composition=item.composition.model_dump_json(),
                )
            else:
                statement = text("""UPDATE order_items SET quantity=:quantity
                    WHERE order_id=:id AND id=:item_id RETURNING id""")
            updated = db.execute(statement, params).scalar_one_or_none()
            if updated is None:
                raise HTTPException(422, "Item tidak ditemukan pada pesanan ini.")
            continue
        composition = (
            rayunan_composition(item.composition).model_dump()
            if kind == "rayunan"
            else item.composition
        )
        menu_id = None
        if isinstance(item, CatalogItem):
            menu_id = item.menu_item_id
            menu = db.execute(
                text("""SELECT name,price,package_contents FROM menu_items WHERE id=:id
                                AND archived_at IS NULL FOR SHARE"""),
                {"id": menu_id},
            ).one_or_none()
            if menu is None:
                raise HTTPException(422, "Menu tidak ditemukan atau telah diarsipkan.")
            name, price, contents = menu
            if isinstance(contents, list) and contents and composition is None:
                composition = contents
        else:
            name, price = item.name, item.unit_price
        db.execute(
            text("""
            INSERT INTO order_items(order_id,menu_item_id,name_snapshot,unit_price_snapshot,
                                    composition_snapshot,quantity)
            VALUES (:id,:menu,:name,:price,CAST(:composition AS jsonb),:qty)
        """),
            {
                "id": order_id,
                "menu": menu_id,
                "name": name,
                "price": price,
                "composition": json.dumps(composition)
                if composition is not None
                else None,
                "qty": item.quantity,
            },
        )


def audit(
    db: Connection,
    actor: Staff,
    action: str,
    after: Order,
    before: Order | None = None,
    reason: str | None = None,
) -> Order:
    # Catat bidang teks yang berubah tanpa menyalin data pribadi ke riwayat.
    hidden = {
        "agreement",
        "customer_name",
        "contact",
        "notes",
        "details",
        "cancellation_reason",
    }
    excluded = {
        "redemptions",
        "bazaar_summary",
        "payments",
        "remaining",
        "paid",
        "hall_conflict",
        "outside_hours",
        "is_nyepi",
        "overdue",
        "created_at",
        "created_by",
        "id",
    }
    old = before.model_dump(mode="json", exclude=excluded) if before else {}
    new = after.model_dump(mode="json", exclude=excluded)
    if before and after.kind == "rayunan":
        old_variants = {
            i.id: (i.name_snapshot, i.composition_snapshot) for i in before.items
        }
        modified = [
            str(i.id)
            for i in after.items
            if i.id in old_variants
            and old_variants[i.id] != (i.name_snapshot, i.composition_snapshot)
        ]
        if modified:
            new["variants"] = modified
    for state in (old, new):
        if "items" in state:
            state["items"] = [
                {
                    k: item[k]
                    for k in ("id", "menu_item_id", "quantity", "unit_price_snapshot")
                }
                for item in state["items"]
            ]
    changes: dict[str, object] = {}
    for key, value in new.items():
        if old.get(key) == value:
            continue
        if key in hidden:
            changes[key] = {"changed": True}
        else:
            changes[key] = {"from": old.get(key), "to": value}
    db.execute(
        text("""
        INSERT INTO audit_events(actor_id,order_id,action,changes,reason)
        VALUES (:actor,:id,:action,CAST(:changes AS jsonb),:reason)
    """),
        {
            "actor": actor.id,
            "id": after.id,
            "action": action,
            "changes": json.dumps(changes),
            "reason": reason,
        },
    )
    return after


def history(db: Connection, order_id: UUID) -> list[AuditEvent]:
    get(db, order_id)
    rows = db.execute(
        text("""SELECT e.id,e.order_id,e.actor_id,u.display_name AS actor_name,
                       e.action,e.changes,e.reason,e.created_at
                FROM audit_events e JOIN users u ON u.id=e.actor_id
                WHERE e.order_id=:id ORDER BY e.created_at,e.id"""),
        {"id": order_id},
    ).mappings()
    return [AuditEvent.model_validate(row) for row in rows]


def set_hall(
    db: Connection,
    order_id: UUID,
    kind: Kind,
    start: datetime | None,
    end: datetime | None,
) -> None:
    if end is None:
        return
    if kind != "hall" or start is None or end <= start:
        raise HTTPException(422, "Waktu selesai aula harus setelah waktu mulai.")
    db.execute(
        text("""
        INSERT INTO hall_bookings(order_id,status,starts_at,ends_at)
        VALUES (:id,'draft',:start,:end)
    """),
        {"id": order_id, "start": start, "end": end},
    )


def create(db: Connection, body: Draft, actor: Staff) -> Order:
    if body.kind == "hall" and not actor.allows(Permission.CONFIRM):
        raise HTTPException(403, "Pemesanan aula ditangani pemilik.")
    order_id: UUID = db.execute(
        text("""
        INSERT INTO orders(customer_name,kind,channel,contact,ordered_at,scheduled_at,
                           details,notes,total,dp_target,created_by)
        VALUES (:customer_name,:kind,:channel,:contact,COALESCE(:ordered_at,now()),:scheduled_at,
                :details,:notes,:total,:dp_target,:actor) RETURNING id
    """),
        {**body.model_dump(exclude={"items"}), "actor": actor.id},
    ).scalar_one()
    if body.agreement is not None:
        bazaar.save_agreement(db, order_id, body.kind, body.agreement, actor)
    set_hall(db, order_id, body.kind, body.scheduled_at, body.hall_end)
    set_items(db, order_id, body.kind, body.items)
    return audit(db, actor, "created", get(db, order_id))


def edit(
    db: Connection, order_id: UUID, body: Edit | Correction, actor: Staff
) -> Order:
    previous = lock(db, order_id, body.version)
    if previous.kind == "hall" and not actor.allows(Permission.CONFIRM):
        raise HTTPException(403, "Pemesanan aula ditangani pemilik.")
    correcting = isinstance(body, Correction)
    if correcting:
        if previous.status not in TERMINAL:
            raise HTTPException(409, "Koreksi khusus pesanan selesai atau dibatalkan.")
    elif previous.status != "draft":
        raise HTTPException(409, "Hanya draft yang dapat diedit.")
    values = body.model_dump(
        exclude_unset=True,
        exclude={"version", "items", "reason", "hall_end", "agreement"},
    )
    if (
        isinstance(body, Edit)
        and "total" in values
        and previous.paid
        and (body.total is None or body.total < previous.paid)
    ):
        raise HTTPException(
            422, "Total tidak boleh kosong atau kurang dari pembayaran tercatat."
        )
    interval: tuple[datetime | None, datetime | None] | None = None
    if isinstance(body, Edit) and {"scheduled_at", "hall_end"} & body.model_fields_set:
        start = (
            body.scheduled_at
            if "scheduled_at" in body.model_fields_set
            else previous.scheduled_at
        )
        end = (
            body.hall_end if "hall_end" in body.model_fields_set else previous.hall_end
        )
        if previous.kind == "hall":
            interval = (start, end)
            # Lepas interval draft sebelum FK mengubah waktu mulai secara cascade.
            db.execute(
                text("DELETE FROM hall_bookings WHERE order_id=:id"), {"id": order_id}
            )
        elif end is not None:
            raise HTTPException(422, "Waktu selesai hanya untuk aula.")
    # Nama kolom hanya berasal dari model input tertutup, nilai tetap terikat.
    sets = [f"{key}=:{key}" for key in values] + ["version=version+1"]
    db.execute(
        text(f"UPDATE orders SET {', '.join(sets)} WHERE id=:id"),
        {"id": order_id, **values},
    )
    if isinstance(body, Edit) and "agreement" in body.model_fields_set:
        bazaar.save_agreement(db, order_id, previous.kind, body.agreement, actor)
    if interval is not None:
        set_hall(db, order_id, previous.kind, *interval)
    if isinstance(body, Edit) and body.items is not None:
        set_items(db, order_id, previous.kind, body.items)
    return audit(
        db,
        actor,
        "corrected" if correcting else "edited",
        get(db, order_id),
        previous,
        body.reason if isinstance(body, Correction) else None,
    )


def transition(db: Connection, order_id: UUID, body: Transition, actor: Staff) -> Order:
    previous = lock(db, order_id, body.version)
    if (previous.kind == "hall" or body.status == "confirmed") and not actor.allows(
        Permission.CONFIRM
    ):
        raise HTTPException(403, "Tindakan ini memerlukan pemilik.")
    allowed = NEXT.get(previous.status, set()).copy()
    if previous.kind in {"hall", "bazaar"} and previous.status == "in_progress":
        allowed.add("completed")
    if body.status not in allowed:
        raise HTTPException(409, "Perubahan status tidak diizinkan.")
    if body.status == "confirmed":
        if not previous.scheduled_at or not (previous.details or previous.items):
            raise HTTPException(422, "Lengkapi jadwal dan rincian pesanan.")
        if previous.kind == "rayunan":
            variants = [
                rayunan_composition(i.composition_snapshot) for i in previous.items
            ]
            if not variants or any(not v.main or not v.extra for v in variants):
                raise HTTPException(
                    422, "Pilih olahan gurame dan satu menu tambahan tiap varian."
                )
        if previous.is_nyepi:
            raise HTTPException(422, "Warung tutup saat Nyepi.")
        if previous.kind == "hall" and previous.hall_end is None:
            raise HTTPException(422, "Interval aula belum tersedia.")
        if previous.kind == "bazaar":
            bazaar.validate_confirmation(db, previous)
    db.execute(
        text("""UPDATE orders SET status=:status,version=version+1,
                   cancellation_reason=:cancel WHERE id=:id"""),
        {
            "id": order_id,
            "status": body.status,
            "cancel": body.reason if body.status == "cancelled" else None,
        },
    )
    return audit(db, actor, "transition", get(db, order_id), previous, body.reason)


def post_payment(
    db: Connection, order_id: UUID, body: RecordPayment | ReversePayment, actor: Staff
) -> Order:
    # Periksa pengulangan sebelum versi agar respons yang hilang aman dicoba lagi.
    order = lock(db, order_id, None)
    key = str(body.idempotency_key)
    existing = db.execute(
        text("""
        SELECT amount,method,purpose,reversal_of,reason,recorded_by FROM payments
        WHERE order_id=:id AND idempotency_key=:key
    """),
        {"id": order_id, "key": key},
    ).one_or_none()
    if existing:
        if isinstance(body, RecordPayment):
            same = (
                existing.reversal_of is None
                and existing.amount == body.amount
                and existing.method == body.method
                and existing.purpose == body.purpose
            )
        else:
            same = (
                existing.reversal_of == body.reversal_of
                and existing.reason == body.reason
            )
        if not same or existing.recorded_by != actor.id:
            raise HTTPException(
                409, "Kunci pembayaran sudah digunakan untuk catatan lain."
            )
        return order
    if order.version != body.version:
        raise HTTPException(409, "Pesanan sudah berubah. Muat ulang sebelum menyimpan.")

    purpose: Purpose | None
    if isinstance(body, RecordPayment):
        if order.status == "cancelled":
            raise HTTPException(409, "Pesanan sudah dibatalkan.")
        if order.remaining is None:
            raise HTTPException(422, "Total diperlukan untuk memeriksa sisa tagihan.")
        if body.amount > order.remaining:
            raise HTTPException(422, "Nominal melebihi sisa tagihan.")
        if body.purpose == "settlement" and body.amount != order.remaining:
            raise HTTPException(
                422, "Nominal pelunasan harus sama dengan sisa tagihan."
            )
        amount, method, purpose = body.amount, body.method, body.purpose
        original, reason = None, None
    else:
        entry = next(
            (
                p
                for p in order.payments
                if p.id == body.reversal_of and not p.reversal_of
            ),
            None,
        )
        if not entry:
            raise HTTPException(
                422, "Pembayaran asal tidak ditemukan pada pesanan ini."
            )
        if any(p.reversal_of == entry.id for p in order.payments):
            raise HTTPException(409, "Pembayaran sudah dikoreksi.")
        amount, method, purpose = entry.amount, entry.method, entry.purpose
        original, reason = entry.id, body.reason

    payment_id: UUID = db.execute(
        text("""
        INSERT INTO payments(order_id,amount,method,purpose,recorded_by,idempotency_key,
                             reversal_of,reason,recorded_at)
        VALUES (:id,:amount,:method,:purpose,:actor,:key,:original,:reason,clock_timestamp())
        RETURNING id
    """),
        {
            "id": order_id,
            "amount": amount,
            "method": method,
            "purpose": purpose,
            "actor": actor.id,
            "key": key,
            "original": original,
            "reason": reason,
        },
    ).scalar_one()
    db.execute(
        text("UPDATE orders SET version=version+1 WHERE id=:id"), {"id": order_id}
    )
    db.execute(
        text("""
        INSERT INTO audit_events(actor_id,order_id,action,changes,reason)
        VALUES (:actor,:id,:action,CAST(:changes AS jsonb),:reason)
    """),
        {
            "actor": actor.id,
            "id": order_id,
            "action": "payment_reversed" if original else "payment_recorded",
            "changes": json.dumps(
                {
                    "payment_id": str(payment_id),
                    "amount": amount,
                    "method": method,
                    "purpose": purpose,
                    "reversal_of": str(original) if original else None,
                }
            ),
            "reason": reason,
        },
    )
    return get(db, order_id)
