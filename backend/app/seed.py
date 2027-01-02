from decimal import Decimal
from sqlalchemy.orm import Session

from app.auth import hash_password
from app.config import settings
from app.models import Category, ItemVariant, MenuItem, User, UserRole


CATEGORY_NAMES_LAO = {
    "Coffee": "ກາເຟ",
    "Tea": "ຊາ",
    "Bakery": "ເຂົ້າໜົມ",
    "Matcha": "ມັດຊະ",
    "Drinks": "ເຄື່ອງດື່ມ",
}

MENU_NAMES_LAO = {
    "Cafe Latte": "ລາເທ້ກາເຟ",
    "Coffee": "ກາເຟ",
    "Cofee": "ກາເຟ",
    "Tea": "ຊາ",
    "Matcha": "ມັດຊະ",
    "ມັດຊະລາເຕ້": "ມັດຊະລາເທ້",
}

VARIANT_NAMES_LAO = {
    "Hot": "ຮ້ອນ",
    "Iced": "ເຢັນ",
    "Frappe": "ປັ່ນ",
}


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
    else:
        admin.password_hash = hash_password(settings.seed_admin_password)

    default_categories = [
        ("ກາເຟ", 1),
        ("ຊາ", 2),
        ("ເຂົ້າໜົມ", 3),
    ]
    cat_map = {}
    for name, order in default_categories:
        cat = db.query(Category).filter(Category.name == name).first()
        if not cat:
            english_name = next(
                (english for english, lao in CATEGORY_NAMES_LAO.items() if lao == name),
                None,
            )
            cat = (
                db.query(Category).filter(Category.name == english_name).first()
                if english_name
                else None
            )
            if cat:
                cat.name = name
                cat.sort_order = order
                db.flush()
            else:
                cat = Category(name=name, sort_order=order)
                db.add(cat)
                db.flush()
        cat_map[name] = cat

    for cat in db.query(Category).all():
        lao_name = CATEGORY_NAMES_LAO.get(cat.name)
        if lao_name:
            cat.name = lao_name

    for item in db.query(MenuItem).all():
        lao_name = MENU_NAMES_LAO.get(item.name)
        if lao_name:
            item.name = lao_name

    for variant in db.query(ItemVariant).all():
        lao_name = VARIANT_NAMES_LAO.get(variant.name)
        if lao_name:
            variant.name = lao_name

    latte = db.query(MenuItem).filter(MenuItem.name == "ລາເທ້ກາເຟ").first()
    if not latte:
        latte = MenuItem(
            category_id=cat_map["ກາເຟ"].id,
            name="ລາເທ້ກາເຟ",
            base_price=Decimal("25000.00"),
            is_available=True,
        )
        db.add(latte)
        db.flush()
        db.add_all([
            ItemVariant(menu_item_id=latte.id, name="ຮ້ອນ", price_delta=Decimal("0.00")),
            ItemVariant(menu_item_id=latte.id, name="ເຢັນ", price_delta=Decimal("3000.00")),
            ItemVariant(menu_item_id=latte.id, name="ປັ່ນ", price_delta=Decimal("5000.00")),
        ])

    db.commit()
