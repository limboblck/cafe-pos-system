from datetime import datetime
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel, Field

from app.models import CurrencyCode, OrderStatus, PaymentMethod, UserRole


class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: UserRole
    full_name: str


class UserOut(BaseModel):
    id: int
    username: str
    full_name: str
    role: UserRole
    is_active: bool

    class Config:
        from_attributes = True


class CategoryCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)
    sort_order: int = 0


class CategoryOut(BaseModel):
    id: int
    name: str
    sort_order: int

    class Config:
        from_attributes = True


class VariantCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=60)
    price_delta: Decimal = Decimal("0.00")


class VariantOut(BaseModel):
    id: int
    name: str
    price_delta: Decimal

    class Config:
        from_attributes = True


class MenuItemCreate(BaseModel):
    category_id: int
    image_url: str | None = None
    name: str = Field(..., min_length=1, max_length=120)
    base_price: Decimal = Field(..., ge=0)
    is_available: bool = True
    variants: list[VariantCreate] = []


class MenuItemUpdate(BaseModel):
    category_id: Optional[int] = None
    image_url: str | None = None
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    base_price: Optional[Decimal] = Field(default=None, ge=0)
    is_available: Optional[bool] = None


class MenuItemOut(BaseModel):
    id: int
    image_url: str | None = None
    category_id: int
    name: str
    base_price: Decimal
    is_available: bool
    variants: list[VariantOut] = []

    class Config:
        from_attributes = True


class OrderItemInput(BaseModel):
    menu_item_id: int
    variant_id: Optional[int] = None
    modifiers_json: Optional[str] = None
    qty: int = Field(..., ge=1)
    note: Optional[str] = Field(default=None, max_length=255)


class PaymentInput(BaseModel):
    method: PaymentMethod
    currency: CurrencyCode = CurrencyCode.LAK
    amount_received: Decimal = Field(..., ge=0)


class OrderCreate(BaseModel):
    currency: CurrencyCode = CurrencyCode.LAK
    discount: Decimal = Field(default=Decimal("0.00"), ge=0)
    items: list[OrderItemInput] = Field(..., min_length=1)
    payments: list[PaymentInput] = Field(..., min_length=1)


class OrderItemOut(BaseModel):
    id: int
    menu_item_id: int
    variant_id: Optional[int]
    item_name_snapshot: str
    variant_name_snapshot: Optional[str]
    modifiers_snapshot: Optional[str]
    qty: int
    unit_price: Decimal
    note: Optional[str]

    class Config:
        from_attributes = True


class PaymentOut(BaseModel):
    id: int
    method: PaymentMethod
    currency: CurrencyCode
    amount_received: Decimal
    change_amount: Decimal
    paid_at: datetime

    class Config:
        from_attributes = True


class OrderOut(BaseModel):
    id: int
    queue_no: int
    status: OrderStatus
    currency: CurrencyCode
    subtotal: Decimal
    discount: Decimal
    total: Decimal
    void_reason: Optional[str]
    created_at: datetime
    items: list[OrderItemOut] = []
    payments: list[PaymentOut] = []

    class Config:
        from_attributes = True


class OrderStatusUpdate(BaseModel):
    status: OrderStatus


class VoidOrderRequest(BaseModel):
    reason: str = Field(..., min_length=2, max_length=255)
