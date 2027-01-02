from datetime import datetime, timezone
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from ..auth import get_current_user, require_roles
from ..database import get_db
from ..models import CashShift, Order, Payment, User

router = APIRouter(prefix="/api/shifts", tags=["shifts"])


class ShiftOpenRequest(BaseModel):
    opening_lak: Decimal = Field(default=Decimal("0"), ge=0)
    opening_thb: Decimal = Field(default=Decimal("0"), ge=0)
    opening_usd: Decimal = Field(default=Decimal("0"), ge=0)
    note: str | None = None


class ShiftCloseRequest(BaseModel):
    closing_lak: Decimal = Field(default=Decimal("0"), ge=0)
    closing_thb: Decimal = Field(default=Decimal("0"), ge=0)
    closing_usd: Decimal = Field(default=Decimal("0"), ge=0)
    note: str | None = None


def _cash_sales_since(db: Session, start_dt) -> dict[str, Decimal]:
    totals = {"LAK": Decimal("0"), "THB": Decimal("0"), "USD": Decimal("0")}
    rows = (
        db.query(Payment, Order)
        .join(Order, Payment.order_id == Order.id)
        .filter(
            Order.status != "voided",
            Order.created_at >= start_dt,
            Payment.method == "cash",
        )
        .all()
    )
    for payment, _order in rows:
        cur = (payment.currency or "LAK").upper()
        amt = Decimal(str(payment.amount_received or 0))
        if cur in totals:
            totals[cur] += amt
    return totals


def _serialize_shift(db: Session, s: CashShift, include_live: bool = False) -> dict:
    opened_user = db.query(User).filter(User.id == s.opened_by_id).first()
    closed_user = db.query(User).filter(User.id == s.closed_by_id).first() if s.closed_by_id else None

    opening = {
        "LAK": float(s.opening_lak or 0),
        "THB": float(s.opening_thb or 0),
        "USD": float(s.opening_usd or 0),
    }

    if s.status == "open" and include_live:
        sales = _cash_sales_since(db, s.opened_at)
        expected = {
            "LAK": float(Decimal(str(s.opening_lak or 0)) + sales["LAK"]),
            "THB": float(Decimal(str(s.opening_thb or 0)) + sales["THB"]),
            "USD": float(Decimal(str(s.opening_usd or 0)) + sales["USD"]),
        }
        closing = None
        variance = None
    else:
        sales = None
        expected = {
            "LAK": float(s.expected_lak or 0),
            "THB": float(s.expected_thb or 0),
            "USD": float(s.expected_usd or 0),
        }
        closing = (
            {
                "LAK": float(s.closing_lak or 0),
                "THB": float(s.closing_thb or 0),
                "USD": float(s.closing_usd or 0),
            }
            if s.closed_at
            else None
        )
        variance = (
            {
                "LAK": float(s.variance_lak or 0),
                "THB": float(s.variance_thb or 0),
                "USD": float(s.variance_usd or 0),
            }
            if s.closed_at
            else None
        )

    return {
        "id": s.id,
        "status": s.status,
        "opened_by": opened_user.full_name if opened_user else f"User #{s.opened_by_id}",
        "closed_by": closed_user.full_name if closed_user else None,
        "opening": opening,
        "cash_sales": {k: float(v) for k, v in sales.items()} if sales is not None else None,
        "expected": expected,
        "closing": closing,
        "variance": variance,
        "note": s.note,
        "opened_at": s.opened_at.isoformat() if s.opened_at else None,
        "closed_at": s.closed_at.isoformat() if s.closed_at else None,
    }


@router.get("/current")
def get_current_shift(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    s = db.query(CashShift).filter(CashShift.status == "open").order_by(CashShift.id.desc()).first()
    if not s:
        return {"shift": None}
    return {"shift": _serialize_shift(db, s, include_live=True)}


@router.get("")
def list_shifts(
    limit: int = Query(default=30, ge=1, le=200),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    rows = db.query(CashShift).order_by(CashShift.id.desc()).limit(limit).all()
    return [_serialize_shift(db, s, include_live=(s.status == "open")) for s in rows]


@router.post("/open", status_code=201)
def open_shift(
    payload: ShiftOpenRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "cashier")),
):
    existing = db.query(CashShift).filter(CashShift.status == "open").first()
    if existing:
        raise HTTPException(status_code=409, detail="An open shift already exists")

    shift = CashShift(
        opened_by_id=current_user.id,
        status="open",
        opening_lak=payload.opening_lak,
        opening_thb=payload.opening_thb,
        opening_usd=payload.opening_usd,
        note=payload.note.strip() if payload.note else None,
    )
    db.add(shift)
    db.commit()
    db.refresh(shift)
    return _serialize_shift(db, shift, include_live=True)


@router.post("/{shift_id}/close")
def close_shift(
    shift_id: int,
    payload: ShiftCloseRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "cashier")),
):
    shift = db.query(CashShift).filter(CashShift.id == shift_id).first()
    if not shift:
        raise HTTPException(status_code=404, detail="Shift not found")
    if shift.status != "open":
        raise HTTPException(status_code=400, detail="Shift is already closed")

    sales = _cash_sales_since(db, shift.opened_at)

    expected_lak = Decimal(str(shift.opening_lak or 0)) + sales["LAK"]
    expected_thb = Decimal(str(shift.opening_thb or 0)) + sales["THB"]
    expected_usd = Decimal(str(shift.opening_usd or 0)) + sales["USD"]

    shift.closing_lak = payload.closing_lak
    shift.closing_thb = payload.closing_thb
    shift.closing_usd = payload.closing_usd
    shift.expected_lak = expected_lak
    shift.expected_thb = expected_thb
    shift.expected_usd = expected_usd
    shift.variance_lak = payload.closing_lak - expected_lak
    shift.variance_thb = payload.closing_thb - expected_thb
    shift.variance_usd = payload.closing_usd - expected_usd
    shift.closed_by_id = current_user.id
    shift.status = "closed"
    shift.closed_at = datetime.now(timezone.utc)
    if payload.note is not None:
        shift.note = payload.note.strip() or shift.note

    db.commit()
    db.refresh(shift)
    return _serialize_shift(db, shift, include_live=False)
