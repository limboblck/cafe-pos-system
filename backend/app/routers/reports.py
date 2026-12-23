from datetime import date, datetime, time, timedelta
from decimal import Decimal
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from ..auth import require_roles
from ..database import get_db
from ..models import Order, User

router = APIRouter(prefix="/api/reports", tags=["reports"])


@router.get("/daily-summary")
def daily_summary(
    target_date: date | None = Query(default=None, alias="date"),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("admin")),
):
    d = target_date or date.today()
    start_dt = datetime.combine(d, time.min)
    end_dt = start_dt + timedelta(days=1)

    orders = (
        db.query(Order)
        .filter(Order.created_at >= start_dt, Order.created_at < end_dt)
        .all()
    )

    active_orders = [o for o in orders if o.status != "voided"]
    voided_orders = [o for o in orders if o.status == "voided"]

    gross_total = sum((Decimal(str(o.subtotal)) for o in active_orders), Decimal("0.00"))
    discount_total = sum((Decimal(str(o.discount)) for o in active_orders), Decimal("0.00"))
    net_total = sum((Decimal(str(o.total)) for o in active_orders), Decimal("0.00"))

    return {
        "date": d.isoformat(),
        "currency": "LAK",
        "order_count": len(active_orders),
        "voided_orders": len(voided_orders),
        "gross_total": f"{gross_total:.2f}",
        "discount_total": f"{discount_total:.2f}",
        "net_total": f"{net_total:.2f}",
    }
