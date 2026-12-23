from decimal import Decimal
from sqlalchemy.orm import Session

from app.auth import hash_password
from app.config import settings
from app.models import Category, ItemVariant, MenuItem, User, UserRole


def seed_initial_data(db: Session) -> None:
    admin = db.query(User).filter(User.username == settings.seed_admin_email).first()
    if not admin:
        admin = User(
            username=settings.seed_admin_email,
            full_name="Cafe Admin",
            password_hash=hash_password(settings.seed_admin_password),
            role=UserRole.admin,
            is_active=True,
        )
        db.add(admin)

    default_categories = [
        ("Coffee", 1),
        ("Tea", 2),
        ("Bakery", 3),
    ]
    cat_map = {}
    for name, order in default_categories:
        cat = db.query(Category).filter(Category.name == name).first()
        if not cat:
            cat = Category(name=name, sort_order=order)
            db.add(cat)
            db.flush()
        cat_map[name] = cat

    latte = db.query(MenuItem).filter(MenuItem.name == "Cafe Latte").first()
    if not latte:
        latte = MenuItem(
            category_id=cat_map["Coffee"].id,
            name="Cafe Latte",
            base_price=Decimal("25000.00"),
            is_available=True,
        )
        db.add(latte)
        db.flush()
        db.add_all([
            ItemVariant(menu_item_id=latte.id, name="Hot", price_delta=Decimal("0.00")),
            ItemVariant(menu_item_id=latte.id, name="Iced", price_delta=Decimal("3000.00")),
            ItemVariant(menu_item_id=latte.id, name="Frappe", price_delta=Decimal("5000.00")),
        ])

    db.commit()
