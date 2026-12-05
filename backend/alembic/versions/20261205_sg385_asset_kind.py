"""asset_kind side table for the stored (module, kind) per item (SG-385, G1)

Revision ID: 20261205_sg385_asset_kind
Revises: 20261102_sg279_candidate_state
Create Date: 2026-12-05

Schema only: `upgrade()` writes no row (D58 B2). One row per asset is kept
equal to today's rule by `refresh_asset_kind` at every writer (W-a1); no
reader uses this table until W-a2.
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261205_sg385_asset_kind"
down_revision: Union[str, None] = "20261102_sg279_candidate_state"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _has_table(name: str) -> bool:
    return sa.inspect(op.get_bind()).has_table(name)


def upgrade() -> None:
    if not op.get_context().as_sql and _has_table("asset_kind"):
        return
    op.create_table(
        "asset_kind",
        sa.Column("asset_id", sa.String(length=36), nullable=False),
        sa.Column("module", sa.String(length=50), nullable=True),
        sa.Column("kind", sa.String(length=200), nullable=False),
        sa.Column("source_assertion_id", sa.String(length=36), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["asset_id"], ["asset.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(
            ["source_assertion_id"], ["assertion.id"], ondelete="SET NULL"
        ),
        sa.PrimaryKeyConstraint("asset_id"),
    )
    op.create_index(op.f("ix_asset_kind_module"), "asset_kind", ["module"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_asset_kind_module"), table_name="asset_kind")
    op.drop_table("asset_kind")
