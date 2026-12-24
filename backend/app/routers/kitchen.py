import asyncio
from ..realtime.ws_manager import barista_ws_manager
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.auth import require_roles
from app.database import get_db
from app.models import Order, OrderStatus, User, UserRole
from app.schemas import OrderOut, OrderStatusUpdate

router = APIRouter(prefix="/api/kitchen", tags=["kitchen"])


@router.get("/queue", response_model=list[OrderOut])
def get_kitchen_queue(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.admin, UserRole.barista)),
):
    return (
        db.query(Order)
        .filter(Order.status.in_([OrderStatus.pending, OrderStatus.preparing, OrderStatus.ready]))
        .order_by(Order.queue_no.asc(), Order.id.asc())
        .all()
    )


@router.patch("/orders/{order_id}/status", response_model=OrderOut)
def update_order_status(
    order_id: int,
    payload: OrderStatusUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.admin, UserRole.barista)),
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    order.status = payload.status
    db.commit()
    try:
        loop = asyncio.get_running_loop()
        loop.create_task(barista_ws_manager.broadcast({"event": "queue_updated"}))
    except RuntimeError:
        pass
    db.refresh(order)
    return order
