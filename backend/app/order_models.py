from datetime import date
from typing import Annotated, Literal, Self
from uuid import UUID

from pydantic import (
    AwareDatetime,
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    model_validator,
)

Kind = Literal["regular", "rayunan", "hall", "bazaar"]
Channel = Literal["whatsapp", "phone"]
Status = Literal["draft", "confirmed", "in_progress", "ready", "completed", "cancelled"]
Text = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, pattern=r"^[^\x00]+$")
]
Rupiah = Annotated[int, Field(strict=True, ge=0, le=2**63 - 1)]
Quantity = Annotated[int, Field(strict=True, gt=0, le=2**31 - 1)]
Version = Annotated[int, Field(strict=True, gt=0, le=2**63 - 1)]
Composition = dict[str, object] | list[object]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")


class RayunanComposition(Input):
    """Isi per paket saat kesepakatan. Lauk yang belum dipilih hanya untuk draft."""

    main: Literal["Gurame", "Pepes gurame"] | None
    sides: list[Text]
    sambal: Text | None = None
    extra: Text | None = None
    notes: Text | None = None


class CatalogMatch(BaseModel):
    id: UUID
    name: str
    category: str
    package_contents: list[str]
    price: int | None


class CatalogItem(Input):
    """Nama dan harga disalin dari katalog saat pencatatan."""

    menu_item_id: UUID
    quantity: Quantity
    composition: Composition | None = None


class ManualItem(Input):
    name: Text
    quantity: Quantity
    unit_price: Rupiah | None = None
    composition: Composition | None = None


class RetainedItem(Input):
    """Pertahankan snapshot item milik pesanan ini saat mengubah kuantitas."""

    item_id: UUID
    quantity: Quantity


class RayunanRevision(RetainedItem):
    """Perbarui varian draft tanpa membaca ulang harga atau nama katalog."""

    name: Text
    unit_price: Rupiah | None
    composition: RayunanComposition


class Agreement(Input):
    organization: Text
    coupon_price: Rupiah | None = None
    organization_share: Rupiah | None = None
    restaurant_share: Rupiah | None = None
    minimum_quantity: Annotated[int, Field(strict=True, ge=0, le=2**31 - 1)] | None = (
        None
    )
    terms: Text | None = None
    dates: list[date] = Field(default_factory=list)

    @model_validator(mode="after")
    def unique_dates(self) -> Self:
        if len(set(self.dates)) != len(self.dates):
            raise ValueError("Tanggal penukaran tidak boleh berulang.")
        return self


class RecordRedemption(Input):
    version: Version
    idempotency_key: UUID
    redemption_date: date
    quantity: Quantity
    physical_reference: Text | None = None


class ReverseRedemption(Input):
    version: Version
    idempotency_key: UUID
    reversal_of: UUID
    reason: Text


class Redemption(BaseModel):
    id: UUID
    redemption_date: date
    quantity: int
    physical_reference: str | None
    recorded_by: UUID
    recorded_by_name: str
    recorded_at: AwareDatetime
    reversal_of: UUID | None
    reason: str | None


class BazaarSummary(BaseModel):
    valid_quantity: int
    organization_total: int | None
    restaurant_total: int | None


class Draft(Input):
    customer_name: Text
    kind: Kind
    channel: Channel | None = None
    contact: Text | None = None
    ordered_at: AwareDatetime | None = None
    scheduled_at: AwareDatetime | None = None
    hall_end: AwareDatetime | None = None
    agreement: Agreement | None = None
    details: Text | None = None
    notes: Text | None = None
    total: Rupiah | None = None
    dp_target: Rupiah | None = None
    items: list[CatalogItem | ManualItem] = Field(default_factory=list)


class Edit(Input):
    """Bidang yang tidak dikirim dipertahankan. Jika dikirim, items adalah daftar lengkap."""

    version: Version
    customer_name: Text | None = None
    channel: Channel | None = None
    contact: Text | None = None
    ordered_at: AwareDatetime | None = None
    scheduled_at: AwareDatetime | None = None
    hall_end: AwareDatetime | None = None
    agreement: Agreement | None = None
    details: Text | None = None
    notes: Text | None = None
    total: Rupiah | None = None
    dp_target: Rupiah | None = None
    items: list[CatalogItem | ManualItem | RetainedItem | RayunanRevision] | None = None

    @model_validator(mode="after")
    def check_fields(self) -> Self:
        if not self.model_fields_set - {"version"}:
            raise ValueError("Tidak ada perubahan.")
        for field in ("customer_name", "ordered_at", "items"):
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError("Bidang wajib tidak boleh null.")
        return self


class Transition(Input):
    version: Version
    status: Status
    reason: Text | None = None

    @model_validator(mode="after")
    def cancellation_reason(self) -> Self:
        if self.status == "cancelled" and not self.reason:
            raise ValueError("Pembatalan memerlukan alasan.")
        return self


class Correction(Input):
    """Koreksi administratif pemilik tanpa mengubah status, jadwal, atau ledger."""

    version: Version
    reason: Text
    customer_name: Text | None = None
    contact: Text | None = None
    notes: Text | None = None
    details: Text | None = None

    @model_validator(mode="after")
    def check_fields(self) -> Self:
        if not self.model_fields_set - {"version", "reason"} or (
            "customer_name" in self.model_fields_set and self.customer_name is None
        ):
            raise ValueError("Koreksi tidak valid.")
        return self


class Item(BaseModel):
    id: UUID
    menu_item_id: UUID | None
    name_snapshot: str
    unit_price_snapshot: int | None
    composition_snapshot: Composition | None
    quantity: int


class Summary(BaseModel):
    id: UUID
    customer_name: str
    kind: Kind
    status: Status
    channel: Channel | None
    ordered_at: AwareDatetime
    scheduled_at: AwareDatetime | None
    hall_end: AwareDatetime | None
    hall_conflict: bool
    details: str | None
    total: int | None
    dp_target: int | None
    version: int
    overdue: bool
    outside_hours: bool
    is_nyepi: bool | None


Method = Literal["cash", "qris", "transfer"]
Purpose = Literal["dp", "settlement"]


class RecordPayment(Input):
    version: Version
    idempotency_key: UUID
    amount: Annotated[Rupiah, Field(gt=0)]
    method: Method
    purpose: Purpose


class ReversePayment(Input):
    version: Version
    idempotency_key: UUID
    reversal_of: UUID
    reason: Text


class Payment(BaseModel):
    id: UUID
    amount: int
    method: Method
    purpose: Purpose | None
    recorded_at: AwareDatetime
    recorded_by: UUID
    recorded_by_name: str
    reversal_of: UUID | None
    reason: str | None


class Order(Summary):
    agreement: Agreement | None
    redemptions: list[Redemption]
    bazaar_summary: BazaarSummary | None
    contact: str | None
    notes: str | None
    cancellation_reason: str | None
    created_at: AwareDatetime
    created_by: UUID
    created_by_name: str
    items: list[Item]
    payments: list[Payment]

    paid: int
    remaining: int | None


class OrderPage(BaseModel):
    orders: list[Summary]
    count: int


class AuditEvent(BaseModel):
    id: UUID
    order_id: UUID
    actor_id: UUID
    actor_name: str
    created_at: AwareDatetime
    action: str
    changes: dict[str, object]
    reason: str | None


class Nyepi(Input):
    nyepi_date: date


class Calendar(BaseModel):
    nyepi_date: date | None
    orders: list[Summary]
