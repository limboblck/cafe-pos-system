import asyncio
from ..realtime.ws_manager import barista_ws_manager
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session
from ..auth import get_current_user, require_roles
from ..database import get_db
from ..models import ItemVariant, MenuItem, Order, OrderItem, Payment, User
from ..schemas import OrderCreate, OrderOut

router = APIRouter(prefix="/api/orders", tags=["orders"])


@router.post("", response_model=OrderOut, status_code=201)
def create_order(
    payload: OrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "cashier")),
):
    if not payload.items:
        raise HTTPException(status_code=400, detail="Order must contain at least one item")

    subtotal = Decimal("0.00")
    order_items: list[OrderItem] = []

    for line in payload.items:
        item = db.query(MenuItem).filter(MenuItem.id == line.menu_item_id).first()
        if not item or not item.is_available:
            raise HTTPException(status_code=400, detail=f"Menu item {line.menu_item_id} unavailable")

        variant = None
        variant_delta = Decimal("0.00")
        if line.variant_id is not None:
            variant = (
                db.query(ItemVariant)
                .filter(ItemVariant.id == line.variant_id, ItemVariant.menu_item_id == item.id)
                .first()
            )
            if not variant:
                raise HTTPException(status_code=400, detail="Invalid variant for menu item")
            variant_delta = Decimal(str(variant.price_delta))

        unit_price = Decimal(str(item.base_price)) + variant_delta
        line_total = unit_price * line.qty
        subtotal += line_total

        order_items.append(
            OrderItem(
                menu_item_id=item.id,
                variant_id=variant.id if variant else None,
                item_name_snapshot=item.name,
                variant_name_snapshot=variant.name if variant else None,
                unit_price_snapshot=unit_price,
                qty=line.qty,
                modifiers_json=line.modifiers_json,
                line_total=line_total,
                note=line.note,
            )
        )

    discount = Decimal(str(payload.discount))
    total = max(Decimal("0.00"), subtotal - discount)

    max_queue = db.query(func.max(Order.queue_no)).scalar() or 0
    order = Order(
        queue_no=int(max_queue) + 1,
        cashier_id=current_user.id,
        status="pending",
        currency=payload.currency,
        subtotal=subtotal,
        discount=discount,
        total=total,
        items=order_items,
    )

    paid_sum = Decimal("0.00")
    for p in payload.payments:
        amt = Decimal(str(p.amount_received))
        paid_sum += amt
        order.payments.append(
            Payment(
                method=p.method,
                currency=p.currency,
                amount_received=amt,
                change_given=max(Decimal("0.00"), amt - total),
            )
        )

    if paid_sum < total:
        raise HTTPException(status_code=400, detail="Insufficient payment amount")

    db.add(order)
    db.commit()
    try:
        loop = asyncio.get_running_loop()
        loop.create_task(barista_ws_manager.broadcast({"event": "queue_updated"}))
    except RuntimeError:
        pass
    db.refresh(order)
    return order


@router.get("", response_model=list[OrderOut])
def list_orders(
    limit: int = 30,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    return db.query(Order).order_by(Order.id.desc()).limit(limit).all()


@router.post("/{order_id}/void", response_model=OrderOut)
def void_order(
    order_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("admin")),
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.status == "voided":
        raise HTTPException(status_code=400, detail="Order is already voided")

    order.status = "voided"
    db.commit()
    db.refresh(order)
    return order
