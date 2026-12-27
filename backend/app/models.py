import enum
from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    func,
    Boolean,
    Column,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
)
from sqlalchemy.orm import declarative_base, relationship

Base = declarative_base()


class UserRole(str, enum.Enum):
    admin = "admin"
    cashier = "cashier"
    barista = "barista"


class OrderStatus(str, enum.Enum):
    pending = "pending"
    preparing = "preparing"
    ready = "ready"
    completed = "completed"
    voided = "voided"


class CurrencyCode(str, enum.Enum):
    LAK = "LAK"
    THB = "THB"
    USD = "USD"


class PaymentMethod(str, enum.Enum):
    cash = "cash"
    transfer = "transfer"
    split = "split"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(64), unique=True, nullable=False, index=True)
    full_name = Column(String(120), nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(Enum(UserRole), default=UserRole.cashier, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class Category(Base):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(80), unique=True, nullable=False)
    sort_order = Column(Integer, default=0, nullable=False)

    items = relationship("MenuItem", back_populates="category", cascade="all, delete-orphan")


class MenuItem(Base):
    __tablename__ = "menu_items"

    id = Column(Integer, primary_key=True, index=True)
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=False)
    name = Column(String(120), nullable=False, index=True)
    base_price = Column(Numeric(12, 2), nullable=False, default=Decimal("0.00"))
    is_available = Column(Boolean, default=True, nullable=False)
    image_url = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    category = relationship("Category", back_populates="items")
    variants = relationship("ItemVariant", back_populates="menu_item", cascade="all, delete-orphan")


class ItemVariant(Base):
    __tablename__ = "item_variants"

    id = Column(Integer, primary_key=True, index=True)
    menu_item_id = Column(Integer, ForeignKey("menu_items.id"), nullable=False)
    name = Column(String(60), nullable=False)  # e.g., Hot, Iced, Frappe
    price_delta = Column(Numeric(12, 2), nullable=False, default=Decimal("0.00"))

    menu_item = relationship("MenuItem", back_populates="variants")


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    queue_no = Column(Integer, nullable=False, index=True)
    status = Column(Enum(OrderStatus), default=OrderStatus.pending, nullable=False)
    currency = Column(Enum(CurrencyCode), default=CurrencyCode.LAK, nullable=False)
    subtotal = Column(Numeric(12, 2), nullable=False, default=Decimal("0.00"))
    discount = Column(Numeric(12, 2), nullable=False, default=Decimal("0.00"))
    total = Column(Numeric(12, 2), nullable=False, default=Decimal("0.00"))
    void_reason = Column(Text, nullable=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    payments = relationship("Payment", back_populates="order", cascade="all, delete-orphan")


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False)
    menu_item_id = Column(Integer, ForeignKey("menu_items.id"), nullable=False)
    variant_id = Column(Integer, ForeignKey("item_variants.id"), nullable=True)
    item_name_snapshot = Column(String(120), nullable=False)
    variant_name_snapshot = Column(String(60), nullable=True)
    modifiers_snapshot = Column(Text, nullable=True)  # JSON string for sweetness/toppings
    qty = Column(Integer, nullable=False, default=1)
    unit_price = Column(Numeric(12, 2), nullable=False)
    note = Column(String(255), nullable=True)

    order = relationship("Order", back_populates="items")


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False)
    method = Column(Enum(PaymentMethod), nullable=False)
    currency = Column(Enum(CurrencyCode), default=CurrencyCode.LAK, nullable=False)
    amount_received = Column(Numeric(12, 2), nullable=False)
    change_amount = Column(Numeric(12, 2), nullable=False, default=Decimal("0.00"))
    paid_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    order = relationship("Order", back_populates="payments")


class CashShift(Base):
    __tablename__ = "cash_shifts"

    id = Column(Integer, primary_key=True, index=True)
    opened_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    closed_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    status = Column(String(20), nullable=False, default="open")
    opening_lak = Column(Numeric(14, 2), nullable=False, default=0)
    opening_thb = Column(Numeric(14, 2), nullable=False, default=0)
    opening_usd = Column(Numeric(14, 2), nullable=False, default=0)
    closing_lak = Column(Numeric(14, 2), nullable=True)
    closing_thb = Column(Numeric(14, 2), nullable=True)
    closing_usd = Column(Numeric(14, 2), nullable=True)
    expected_lak = Column(Numeric(14, 2), nullable=True)
    expected_thb = Column(Numeric(14, 2), nullable=True)
    expected_usd = Column(Numeric(14, 2), nullable=True)
    variance_lak = Column(Numeric(14, 2), nullable=True)
    variance_thb = Column(Numeric(14, 2), nullable=True)
    variance_usd = Column(Numeric(14, 2), nullable=True)
    note = Column(Text, nullable=True)
    opened_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    closed_at = Column(DateTime(timezone=True), nullable=True)


class AppSetting(Base):
    __tablename__ = "app_settings"

    id = Column(Integer, primary_key=True, index=True)
    shop_name = Column(String(150), nullable=False, default="Cafe POS")
    receipt_header = Column(Text, nullable=False, default="Welcome to Cafe POS")
    receipt_footer = Column(Text, nullable=False, default="Thank you for your visit")
    rate_thb_to_lak = Column(Numeric(14, 4), nullable=False, default=650)
    rate_usd_to_lak = Column(Numeric(14, 4), nullable=False, default=21500)
    sweetness_options = Column(Text, nullable=False, default="0%,25%,50%,75%,100%,120%")
    topping_options = Column(Text, nullable=False, default="Shot,Pearl,Jelly,Oat Milk")
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
