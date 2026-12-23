from datetime import datetime, time
from decimal import Decimal
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth import require_roles
from app.database import get_db
from app.models import Order, OrderItem, OrderStatus, User, UserRole

router = APIRouter(prefix="/api/reports", tags=["reports"])


@router.get("/daily-summary")
def daily_summary(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.admin)),
):
    today_start = datetime.combine(datetime.utcnow().date(), time.min)
    orders = (
        db.query(Order)
        .filter(Order.created_at >= today_start, Order.status != OrderStatus.voided)
        .all()
    )
    gross_total = sum((Decimal(str(o.total)) for o in orders), Decimal("0.00"))
    discount_total = sum((Decimal(str(o.discount)) for o in orders), Decimal("0.00"))
    return {
        "date": datetime.utcnow().date().isoformat(),
        "order_count": len(orders),
        "gross_total": str(gross_total),
        "discount_total": str(discount_total),
    }


@router.get("/top-items")
def top_items(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.admin)),
):
    rows = (
        db.query(OrderItem.item_name_snapshot, OrderItem.qty)
        .join(Order, Order.id == OrderItem.order_id)
        .filter(Order.status != OrderStatus.voided)
        .all()
    )
    totals: dict[str, int] = {}
    for name, qty in rows:
        totals[name] = totals.get(name, 0) + int(qty)

    ranked = sorted(totals.items(), key=lambda x: x[1], reverse=True)[:10]
    return [{"item_name": name, "qty_sold": qty} for name, qty in ranked]
