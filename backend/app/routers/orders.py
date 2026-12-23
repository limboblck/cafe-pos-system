from datetime import datetime, time
from decimal import Decimal
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.auth import get_current_user, require_roles
from app.database import get_db
from app.models import (
    ItemVariant,
    MenuItem,
    Order,
    OrderItem,
    OrderStatus,
    Payment,
    User,
    UserRole,
)
from app.schemas import OrderCreate, OrderOut, VoidOrderRequest

router = APIRouter(prefix="/api/orders", tags=["orders"])


@router.post("", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def create_order(
    payload: OrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.admin, UserRole.cashier)),
):
    today_start = datetime.combine(datetime.utcnow().date(), time.min)
    max_queue = (
        db.query(func.max(Order.queue_no))
        .filter(Order.created_at >= today_start)
        .scalar()
    )
    next_queue_no = (max_queue or 0) + 1

    subtotal = Decimal("0.00")
    order_items: list[OrderItem] = []

    for line in payload.items:
        item = db.query(MenuItem).filter(MenuItem.id == line.menu_item_id).first()
        if not item or not item.is_available:
            raise HTTPException(
                status_code=400,
                detail=f"Menu item {line.menu_item_id} unavailable",
            )

        variant_name = None
        variant_delta = Decimal("0.00")
        if line.variant_id is not None:
            variant = (
                db.query(ItemVariant)
                .filter(
                    ItemVariant.id == line.variant_id,
                    ItemVariant.menu_item_id == item.id,
                )
                .first()
            )
            if not variant:
                raise HTTPException(status_code=400, detail="Invalid variant for menu item")
            variant_name = variant.name
            variant_delta = Decimal(str(variant.price_delta))

        unit_price = Decimal(str(item.base_price)) + variant_delta
        subtotal += unit_price * line.qty

        order_items.append(
            OrderItem(
                menu_item_id=item.id,
                variant_id=line.variant_id,
                item_name_snapshot=item.name,
                variant_name_snapshot=variant_name,
                modifiers_snapshot=line.modifiers_json,
                qty=line.qty,
                unit_price=unit_price,
                note=line.note,
            )
        )

    total = subtotal - Decimal(str(payload.discount))
    if total < Decimal("0.00"):
        raise HTTPException(status_code=400, detail="Discount cannot exceed subtotal")

    total_received = sum((Decimal(str(p.amount_received)) for p in payload.payments), Decimal("0.00"))
    if total_received < total:
        raise HTTPException(status_code=400, detail="Insufficient payment amount")

    change_amount = total_received - total

    order = Order(
        queue_no=next_queue_no,
        status=OrderStatus.pending,
        currency=payload.currency,
        subtotal=subtotal,
        discount=Decimal(str(payload.discount)),
        total=total,
        created_by=current_user.id,
    )
    db.add(order)
    db.flush()

    for oi in order_items:
        oi.order_id = order.id
        db.add(oi)

    for idx, p in enumerate(payload.payments):
        db.add(
            Payment(
                order_id=order.id,
                method=p.method,
                currency=p.currency,
                amount_received=Decimal(str(p.amount_received)),
                change_amount=change_amount if idx == len(payload.payments) - 1 else Decimal("0.00"),
            )
        )

    db.commit()
    db.refresh(order)
    return order


@router.get("", response_model=list[OrderOut])
def list_orders(
    status_filter: Optional[OrderStatus] = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    q = db.query(Order)
    if status_filter is not None:
        q = q.filter(Order.status == status_filter)
    return q.order_by(Order.id.desc()).limit(100).all()


@router.get("/{order_id}", response_model=OrderOut)
def get_order(
    order_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@router.post("/{order_id}/void", response_model=OrderOut)
def void_order(
    order_id: int,
    payload: VoidOrderRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.admin)),
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    order.status = OrderStatus.voided
    order.void_reason = payload.reason
    db.commit()
    db.refresh(order)
    return order
