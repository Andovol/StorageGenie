from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base
from app.models.base import TimestampMixin


class AssetKind(TimestampMixin, Base):
    """SG-385 G1: the stored (module, kind) per item (side table, W-a1).

    One row per `asset.id`: `module` is NULL when the item has no module yet,
    `kind` mirrors `effective_kind_expression()` at every write (readers stay
    on today's rule until W-a2), `source_assertion_id` names the winning
    accepted classification or NULL. Writers keep it equal via
    `refresh_asset_kind`; readers do not touch it yet.
    """

    __tablename__ = "asset_kind"

    asset_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("asset.id", ondelete="CASCADE"), primary_key=True
    )
    module: Mapped[str | None] = mapped_column(String(50), nullable=True, index=True)
    kind: Mapped[str] = mapped_column(String(200), nullable=False)
    source_assertion_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("assertion.id", ondelete="SET NULL"), nullable=True
    )
