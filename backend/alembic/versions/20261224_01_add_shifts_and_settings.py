"""add cash_shifts and app_settings tables

Revision ID: 20261224_01
Revises:
Create Date: 2026-12-24 01:00:00
"""
from alembic import op
import sqlalchemy as sa

revision = "20261224_01"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    tables = set(inspector.get_table_names())

    if "cash_shifts" not in tables:
        op.create_table(
            "cash_shifts",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("opened_by_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
            sa.Column("closed_by_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=True),
            sa.Column("status", sa.String(20), nullable=False, server_default="open"),
            sa.Column("opening_lak", sa.Numeric(14, 2), nullable=False, server_default="0"),
            sa.Column("opening_thb", sa.Numeric(14, 2), nullable=False, server_default="0"),
            sa.Column("opening_usd", sa.Numeric(14, 2), nullable=False, server_default="0"),
            sa.Column("closing_lak", sa.Numeric(14, 2), nullable=True),
            sa.Column("closing_thb", sa.Numeric(14, 2), nullable=True),
            sa.Column("closing_usd", sa.Numeric(14, 2), nullable=True),
            sa.Column("expected_lak", sa.Numeric(14, 2), nullable=True),
            sa.Column("expected_thb", sa.Numeric(14, 2), nullable=True),
            sa.Column("expected_usd", sa.Numeric(14, 2), nullable=True),
            sa.Column("variance_lak", sa.Numeric(14, 2), nullable=True),
            sa.Column("variance_thb", sa.Numeric(14, 2), nullable=True),
            sa.Column("variance_usd", sa.Numeric(14, 2), nullable=True),
            sa.Column("note", sa.Text(), nullable=True),
            sa.Column("opened_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.Column("closed_at", sa.DateTime(timezone=True), nullable=True),
        )

    if "app_settings" not in tables:
        op.create_table(
            "app_settings",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("shop_name", sa.String(150), nullable=False, server_default="Cafe POS"),
            sa.Column("receipt_header", sa.Text(), nullable=False, server_default="Welcome to Cafe POS"),
            sa.Column("receipt_footer", sa.Text(), nullable=False, server_default="Thank you for your visit"),
            sa.Column("rate_thb_to_lak", sa.Numeric(14, 4), nullable=False, server_default="650"),
            sa.Column("rate_usd_to_lak", sa.Numeric(14, 4), nullable=False, server_default="21500"),
            sa.Column("sweetness_options", sa.Text(), nullable=False, server_default="0%,25%,50%,75%,100%,120%"),
            sa.Column("topping_options", sa.Text(), nullable=False, server_default="Shot,Pearl,Jelly,Oat Milk"),
            sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        )


def downgrade() -> None:
    op.drop_table("app_settings")
    op.drop_table("cash_shifts")
