from datetime import date, datetime, timedelta
from fastapi import APIRouter, Depends, Query
from sqlalchemy import cast, func, String
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Order, OrderItem, OrderStatus, User
from app.auth import get_current_user, require_roles

router = APIRouter(prefix="/api/reports", tags=["reports"])


def _period_bounds(period: str, anchor: date):
    if period == "week":
        start = anchor - timedelta(days=anchor.weekday())
        end = start + timedelta(days=7)
        prev_start = start - timedelta(days=7)
        prev_end = start
        bucket = "day"
        label = f"{start.isoformat()} -> {(end - timedelta(days=1)).isoformat()}"
    elif period == "month":
        start = anchor.replace(day=1)
        end = (
            start.replace(year=start.year + 1, month=1, day=1)
            if start.month == 12
            else start.replace(month=start.month + 1, day=1)
        )
        prev_end = start
        prev_start = (
            start.replace(year=start.year - 1, month=12, day=1)
            if start.month == 1
            else start.replace(month=start.month - 1, day=1)
        )
        bucket = "day"
        label = start.strftime("%Y-%m")
    elif period == "year":
        start = anchor.replace(month=1, day=1)
        end = anchor.replace(year=anchor.year + 1, month=1, day=1)
        prev_start = anchor.replace(year=anchor.year - 1, month=1, day=1)
        prev_end = start
        bucket = "month"
        label = str(anchor.year)
    else:
        start = anchor
        end = anchor + timedelta(days=1)
        prev_start = anchor - timedelta(days=1)
        prev_end = start
        bucket = "hour"
        label = anchor.isoformat()
    return start, end, prev_start, prev_end, bucket, label


def _status_str(order: Order) -> str:
    val = order.status.value if hasattr(order.status, "value") else str(order.status or "")
    return val.lower()


@router.get("/summary")
def report_summary(
    period: str = Query("day", pattern="^(day|week|month|year)$"),
    date_str: str | None = Query(None, alias="date"),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("admin")),
):
    anchor = date.fromisoformat(date_str) if date_str else date.today()
    start_d, end_d, prev_start_d, prev_end_d, bucket, label = _period_bounds(period, anchor)

    start_dt = datetime.combine(start_d, datetime.min.time())
    end_dt = datetime.combine(end_d, datetime.min.time())
    prev_start_dt = datetime.combine(prev_start_d, datetime.min.time())
    prev_end_dt = datetime.combine(prev_end_d, datetime.min.time())

    orders = (
        db.query(Order)
        .filter(Order.created_at >= start_dt, Order.created_at < end_dt)
        .order_by(Order.created_at.desc())
        .all()
    )

    valid_orders = [o for o in orders if _status_str(o) != "voided"]
    voided_orders = [o for o in orders if _status_str(o) == "voided"]

    gross_lak = sum(float(o.subtotal or 0) for o in valid_orders)
    discount_lak = sum(float(o.discount or 0) for o in valid_orders)
    net_lak = sum(float(o.total or 0) for o in valid_orders)
    orders_count = len(valid_orders)
    avg_ticket_lak = round(net_lak / orders_count) if orders_count else 0

    prev_net = (
        db.query(func.coalesce(func.sum(Order.total), 0))
        .filter(
            Order.created_at >= prev_start_dt,
            Order.created_at < prev_end_dt,
            func.lower(cast(Order.status, String)) != "voided",
        )
        .scalar()
        or 0
    )
    delta_pct = round(((net_lak - float(prev_net)) / float(prev_net)) * 100, 1) if prev_net else None

    series_map: dict[str, float] = {}
    for o in valid_orders:
        dt = o.created_at or start_dt
        if bucket == "hour":
            key = dt.strftime("%H:00")
        elif bucket == "month":
            key = dt.strftime("%Y-%m")
        else:
            key = dt.strftime("%m-%d")
        series_map[key] = series_map.get(key, 0.0) + float(o.total or 0)

    series = [{"label": k, "net_lak": v} for k, v in sorted(series_map.items())]

    top_rows = (
        db.query(
            OrderItem.menu_item_id,
            OrderItem.item_name_snapshot,
            func.coalesce(func.sum(OrderItem.qty), 0).label("qty"),
            func.coalesce(func.sum(OrderItem.qty * OrderItem.unit_price), 0).label("revenue_lak"),
        )
        .join(Order, Order.id == OrderItem.order_id)
        .filter(
            Order.created_at >= start_dt,
            Order.created_at < end_dt,
            func.lower(cast(Order.status, String)) != "voided",
        )
        .group_by(OrderItem.menu_item_id, OrderItem.item_name_snapshot)
        .order_by(func.sum(OrderItem.qty).desc())
        .limit(6)
        .all()
    )
    top_items = [
        {
            "id": r.menu_item_id,
            "name": r.item_name_snapshot,
            "qty": int(r.qty or 0),
            "revenue_lak": float(r.revenue_lak or 0),
        }
        for r in top_rows
    ]

    order_rows = [
        {
            "id": o.id,
            "queue_number": o.queue_no,
            "status": _status_str(o),
            "currency": o.currency.value if hasattr(o.currency, "value") else str(o.currency),
            "total_lak": float(o.total or 0),
        }
        for o in orders[:100]
    ]

    return {
        "period": period,
        "range_label": label,
        "kpis": {
            "orders": orders_count,
            "voided_orders": len(voided_orders),
            "gross_lak": gross_lak,
            "discount_lak": discount_lak,
            "net_lak": net_lak,
            "avg_ticket_lak": avg_ticket_lak,
            "delta_pct": delta_pct,
        },
        "series": series,
        "top_items": top_items,
        "orders": order_rows,
    }
