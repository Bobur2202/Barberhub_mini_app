"""sync schema with models

Revision ID: b1c2d3e4f5a6
Revises: 9a95f2cb0b80
Create Date: 2026-12-02 16:55:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "b1c2d3e4f5a6"
down_revision: Union[str, Sequence[str], None] = "9a95f2cb0b80"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _cols(table_name: str) -> set[str]:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    return {col["name"] for col in inspector.get_columns(table_name)}


def upgrade() -> None:
    """Sync barbers and payments tables with current SQLAlchemy models."""
    barber_cols = _cols("barbers")
    with op.batch_alter_table("barbers") as batch_op:
        batch_op.alter_column("rating", existing_type=sa.Float(), nullable=True)
        if "subscription_ends_at" not in barber_cols:
            batch_op.add_column(
                sa.Column("subscription_ends_at", sa.String(length=64), nullable=True)
            )
        if "is_promoted" not in barber_cols:
            batch_op.add_column(
                sa.Column(
                    "is_promoted",
                    sa.Boolean(),
                    nullable=False,
                    server_default=sa.false(),
                )
            )
        if "promoted_until" not in barber_cols:
            batch_op.add_column(
                sa.Column("promoted_until", sa.String(length=64), nullable=True)
            )
        for old_col in ("linked_card", "is_vip", "vip_expires_at", "custom_boosted_rating"):
            if old_col in barber_cols:
                batch_op.drop_column(old_col)

    payment_cols = _cols("payments")
    with op.batch_alter_table("payments") as batch_op:
        if "purpose" not in payment_cols:
            batch_op.add_column(
                sa.Column(
                    "purpose",
                    sa.String(length=32),
                    nullable=False,
                    server_default="subscription",
                )
            )
        if "paid_at" not in payment_cols:
            batch_op.add_column(
                sa.Column("paid_at", sa.DateTime(timezone=True), nullable=True)
            )


def downgrade() -> None:
    """Revert schema sync."""
    payment_cols = _cols("payments")
    with op.batch_alter_table("payments") as batch_op:
        if "paid_at" in payment_cols:
            batch_op.drop_column("paid_at")
        if "purpose" in payment_cols:
            batch_op.drop_column("purpose")

    barber_cols = _cols("barbers")
    with op.batch_alter_table("barbers") as batch_op:
        if "promoted_until" in barber_cols:
            batch_op.drop_column("promoted_until")
        if "is_promoted" in barber_cols:
            batch_op.drop_column("is_promoted")
        if "subscription_ends_at" in barber_cols:
            batch_op.drop_column("subscription_ends_at")
