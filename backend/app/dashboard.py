"""Ringkasan operasional dengan tanggal kalender WITA."""

from datetime import date
from uuid import UUID

from pydantic import AwareDatetime, BaseModel
from sqlalchemy import Connection, text

from app.order_models import Kind, Status


class ScheduleRow(BaseModel):
    id: UUID
    customer_name: str
    kind: Kind
    status: Status
    details: str | None
    scheduled_at: AwareDatetime | None
    overdue: bool


class UpcomingEvent(BaseModel):
    id: UUID
    customer_name: str
    kind: Kind
    day: date


class DashboardSummary(BaseModel):
    day: date
    active_count: int
    day_count: int
    unpaid_count: int
    upcoming_count: int
    schedule_count: int
    schedule: list[ScheduleRow]
    upcoming: list[UpcomingEvent]


def summary(
    db: Connection, day: date | None, kind: Kind | None, offset: int
) -> DashboardSummary:
    row = (
        db.execute(
            text("""
        WITH bounds AS (
            SELECT COALESCE(CAST(:day AS date), (now() AT TIME ZONE 'Asia/Makassar')::date) AS day
        ), selected AS (
            SELECT o.id,o.customer_name,o.kind,o.status,o.details,o.scheduled_at,o.total,
                (o.status NOT IN ('completed','cancelled')) AS active,
                (o.status NOT IN ('completed','cancelled') AND o.scheduled_at < now()) IS TRUE AS overdue,
                (cal.local_date=b.day OR EXISTS (
                    SELECT 1 FROM bazaar_dates d
                    WHERE d.order_id=o.id AND d.redemption_date=b.day
                ) OR (cal.local_date < b.day AND
                    h.ends_at > b.day::timestamp AT TIME ZONE 'Asia/Makassar')) IS TRUE AS on_day
            FROM orders o JOIN order_calendar cal ON cal.order_id=o.id
            LEFT JOIN hall_bookings h ON h.order_id=o.id
            CROSS JOIN bounds b
            WHERE (CAST(:kind AS text) IS NULL OR o.kind=:kind)
              AND o.status <> 'cancelled'
        ), schedule AS (
            SELECT id,customer_name,kind,status,details,
                   CASE WHEN overdue OR (scheduled_at AT TIME ZONE 'Asia/Makassar')::date=b.day
                        THEN scheduled_at END AS scheduled_at,
                   overdue
            FROM selected CROSS JOIN bounds b WHERE on_day OR overdue
        ), upcoming AS (
            SELECT s.id,s.customer_name,s.kind,event.day
            FROM selected s CROSS JOIN bounds b
            JOIN LATERAL (
                SELECT min(candidate.day) AS day
                FROM (
                    SELECT (s.scheduled_at AT TIME ZONE 'Asia/Makassar')::date AS day
                    UNION ALL
                    SELECT redemption_date FROM bazaar_dates WHERE order_id=s.id
                ) candidate
                WHERE candidate.day > b.day
                  AND candidate.day >= (now() AT TIME ZONE 'Asia/Makassar')::date
            ) event ON event.day IS NOT NULL
            WHERE s.kind IN ('hall','bazaar') AND s.active AND s.status<>'draft'
        ), paid AS (
            SELECT order_id, sum(CASE WHEN reversal_of IS NULL THEN amount ELSE -amount END) AS net
            FROM payments GROUP BY order_id
        )
        SELECT b.day,
            (SELECT count(*) FROM selected WHERE active) AS active_count,
            (SELECT count(*) FROM selected WHERE on_day) AS day_count,
            (SELECT count(*) FROM selected s LEFT JOIN paid p ON p.order_id=s.id
             WHERE s.total > COALESCE(p.net,0)) AS unpaid_count,
            (SELECT count(*) FROM upcoming) AS upcoming_count,
            (SELECT count(*) FROM schedule) AS schedule_count,
            ARRAY(SELECT to_jsonb(s) FROM schedule s
                  ORDER BY overdue DESC, scheduled_at NULLS LAST, id LIMIT 10 OFFSET :offset) AS schedule,
            ARRAY(SELECT to_jsonb(e) FROM upcoming e ORDER BY day,id LIMIT 5) AS upcoming
        FROM bounds b
    """),
            {"day": day, "kind": kind, "offset": offset},
        )
        .mappings()
        .one()
    )
    return DashboardSummary.model_validate(row)
