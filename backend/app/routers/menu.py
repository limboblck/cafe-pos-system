"""Cafe POS menu and category API routes."""
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth import get_current_user, require_roles
from app.database import get_db
from app.models import Category, ItemVariant, MenuItem, User, UserRole
from app.schemas import (
    CategoryCreate,
    CategoryOut,
    MenuItemCreate,
    MenuItemOut,
    MenuItemUpdate,
)

router = APIRouter(prefix="/api", tags=["menu"])


# Both paths share the same implementation for compatibility with older clients.
@router.get("/categories", response_model=list[CategoryOut], include_in_schema=False)
@router.get("/menu/categories", response_model=list[CategoryOut])
def list_categories(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    return db.query(Category).order_by(Category.sort_order.asc(), Category.id.asc()).all()


@router.post("/categories", response_model=CategoryOut, status_code=status.HTTP_201_CREATED, include_in_schema=False)
@router.post("/menu/categories", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def create_category(
    payload: CategoryCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.admin)),
):
    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Category name is required")
    existing = db.query(Category).filter(Category.name.ilike(name)).first()
    if existing:
        raise HTTPException(status_code=400, detail="Category already exists")
    cat = Category(name=name, sort_order=payload.sort_order)
    db.add(cat)
    try:
        db.commit()
        db.refresh(cat)
    except Exception:
        db.rollback()
        raise
    return cat


@router.get("/menu", response_model=list[MenuItemOut])
def list_menu_items(
    category_id: Optional[int] = Query(default=None),
    available: Optional[bool] = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    q = db.query(MenuItem)
    if category_id is not None:
        q = q.filter(MenuItem.category_id == category_id)
    if available is not None:
        q = q.filter(MenuItem.is_available.is_(available))
    return q.order_by(MenuItem.id.asc()).all()


@router.post("/menu", response_model=MenuItemOut, status_code=status.HTTP_201_CREATED)
def create_menu_item(
    payload: MenuItemCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.admin)),
):
    category = db.query(Category).filter(Category.id == payload.category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")

    item = MenuItem(
        category_id=payload.category_id,
        name=payload.name,
        base_price=payload.base_price,
        is_available=payload.is_available,
        image_url=getattr(payload, "image_url", None),
    )
    try:
        db.add(item)
        db.flush()
        for v in payload.variants:
            db.add(ItemVariant(menu_item_id=item.id, name=v.name, price_delta=v.price_delta))
        db.commit()
        db.refresh(item)
    except Exception:
        db.rollback()
        raise
    return item


@router.put("/menu/{item_id}", response_model=MenuItemOut)
def update_menu_item(
    item_id: int,
    payload: MenuItemUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.admin)),
):
    item = db.query(MenuItem).filter(MenuItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Menu item not found")

    if payload.category_id is not None:
        cat = db.query(Category).filter(Category.id == payload.category_id).first()
        if not cat:
            raise HTTPException(status_code=404, detail="Category not found")
        item.category_id = payload.category_id
    if payload.name is not None:
        item.name = payload.name
    if payload.base_price is not None:
        item.base_price = payload.base_price
    if payload.is_available is not None:
        item.is_available = payload.is_available
    if hasattr(payload, "image_url"):
        item.image_url = payload.image_url

    try:
        db.commit()
        db.refresh(item)
    except Exception:
        db.rollback()
        raise
    return item


@router.get("/modifiers")
def list_modifiers(_: User = Depends(get_current_user)):
    return {
        "sweetness_levels": [
            {"code": "0", "label": "0% (ບໍ່ຫວານ)"},
            {"code": "25", "label": "25%"},
            {"code": "50", "label": "50%"},
            {"code": "75", "label": "75%"},
            {"code": "100", "label": "100% (ປົກກະຕິ)"},
        ],
        "toppings": [
            {"id": "extra_shot", "name": "ຊັອດກາເຟເພີ່ມ", "price_delta": 5000},
            {"id": "pearls", "name": "ໄຂ່ມຸກນ້ຳຕານດຳ", "price_delta": 4000},
            {"id": "oat_milk", "name": "ນົມໂອດເພີ່ມ", "price_delta": 6000},
        ],
    }


@router.patch("/menu/categories/{cat_id}", response_model=CategoryOut)
def update_category(
    cat_id: int,
    payload: CategoryCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.admin)),
):
    cat = db.query(Category).filter(Category.id == cat_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Category name is required")
    dup = (
        db.query(Category)
        .filter(Category.name.ilike(name), Category.id != cat_id)
        .first()
    )
    if dup:
        raise HTTPException(status_code=400, detail="Category already exists")
    cat.name = name
    cat.sort_order = payload.sort_order
    db.commit()
    db.refresh(cat)
    return cat


@router.delete("/menu/categories/{cat_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(
    cat_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.admin)),
):
    cat = db.query(Category).filter(Category.id == cat_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    in_use = db.query(MenuItem).filter(MenuItem.category_id == cat_id).first()
    if in_use:
        raise HTTPException(
            status_code=409,
            detail="Category has menu items; reassign or delete items first",
        )
    db.delete(cat)
    db.commit()


@router.delete("/menu/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_menu_item(
    item_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.admin)),
):
    item = db.query(MenuItem).filter(MenuItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Menu item not found")
    db.delete(item)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Menu item is referenced by existing orders; mark as sold out instead",
        )


@router.patch("/menu/{item_id}/archive", response_model=MenuItemOut)
def archive_menu_item(
    item_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.admin)),
):
    item = db.query(MenuItem).filter(MenuItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Menu item not found")
    item.is_available = False
    db.commit()
    db.refresh(item)
    return item
