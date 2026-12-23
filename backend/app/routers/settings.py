from decimal import Decimal
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from ..auth import get_current_user, require_roles
from ..database import get_db
from ..models import AppSetting, User

router = APIRouter(prefix="/api/settings", tags=["settings"])


class SettingsUpdateRequest(BaseModel):
    shop_name: str = Field(min_length=1, max_length=150)
    receipt_header: str = ""
    receipt_footer: str = ""
    rate_thb_to_lak: Decimal = Field(gt=0)
    rate_usd_to_lak: Decimal = Field(gt=0)
    sweetness_options: str = "0%,25%,50%,75%,100%,120%"
    topping_options: str = "Shot,Pearl,Jelly,Oat Milk"


def _split_csv(val: str | None) -> list[str]:
    if not val:
        return []
    return [x.strip() for x in val.split(",") if x.strip()]


def _get_or_create_settings(db: Session) -> AppSetting:
    row = db.query(AppSetting).order_by(AppSetting.id.asc()).first()
    if not row:
        row = AppSetting()
        db.add(row)
        db.commit()
        db.refresh(row)
    return row


def _serialize(row: AppSetting) -> dict:
    return {
        "id": row.id,
        "shop_name": row.shop_name,
        "receipt_header": row.receipt_header,
        "receipt_footer": row.receipt_footer,
        "rates": {
            "LAK_TO_LAK": 1.0,
            "THB_TO_LAK": float(row.rate_thb_to_lak),
            "USD_TO_LAK": float(row.rate_usd_to_lak),
        },
        "sweetness_options_raw": row.sweetness_options,
        "topping_options_raw": row.topping_options,
        "sweetness_options": _split_csv(row.sweetness_options),
        "topping_options": _split_csv(row.topping_options),
        "updated_at": row.updated_at.isoformat() if row.updated_at else None,
    }


@router.get("")
def get_settings(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    return _serialize(_get_or_create_settings(db))


@router.put("")
def update_settings(
    payload: SettingsUpdateRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("admin")),
):
    row = _get_or_create_settings(db)
    row.shop_name = payload.shop_name.strip()
    row.receipt_header = payload.receipt_header.strip()
    row.receipt_footer = payload.receipt_footer.strip()
    row.rate_thb_to_lak = payload.rate_thb_to_lak
    row.rate_usd_to_lak = payload.rate_usd_to_lak
    row.sweetness_options = payload.sweetness_options.strip()
    row.topping_options = payload.topping_options.strip()
    db.commit()
    db.refresh(row)
    return _serialize(row)
