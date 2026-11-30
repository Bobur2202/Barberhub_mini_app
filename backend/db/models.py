from datetime import datetime, timezone
from typing import Any, Optional

from sqlalchemy import (
    BigInteger,
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .session import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class BotUser(Base):
    __tablename__ = "bot_users"

    telegram_id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    first_name: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    lang: Mapped[str] = mapped_column(String(8), default="uz", server_default="uz")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, server_default="1")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class BarberORM(Base):
    __tablename__ = "barbers"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    role: Mapped[str] = mapped_column(String(120), default="Erkaklar sartaroshi")
    rating: Mapped[Optional[float]] = mapped_column(Float, nullable=True, default=None)
    reviews_count: Mapped[int] = mapped_column(Integer, default=0)
    distance: Mapped[str] = mapped_column(String(50), default="0.8 km")
    starting_price: Mapped[int] = mapped_column(Integer, default=50000)
    address: Mapped[str] = mapped_column(String(255), default="Toshkent shahri")
    avatar: Mapped[str] = mapped_column(
        String(500),
        default="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250",
    )
    bio: Mapped[str] = mapped_column(
        Text,
        default="Tajribali erkaklar sartaroshi. Zamonaviy soch turmaklari va soqol parvarishi.",
    )
    telegram_id: Mapped[Optional[int]] = mapped_column(BigInteger, nullable=True, index=True)
    phone: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    coordinates: Mapped[Optional[dict[str, Any]]] = mapped_column(JSON, nullable=True)

    trial_days_left: Mapped[int] = mapped_column(Integer, default=14)
    is_trial: Mapped[bool] = mapped_column(Boolean, default=True)
    subscription_status: Mapped[str] = mapped_column(String(32), default="trial")
    subscription_ends_at: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    payment_method: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)

    work_hours: Mapped[Optional[dict[str, Any]]] = mapped_column(
        JSON, default=lambda: {"start": "09:00", "end": "22:00"}
    )
    break_time: Mapped[Optional[dict[str, Any]]] = mapped_column(
        JSON, default=lambda: {"enabled": True, "start": "13:00", "end": "14:00"}
    )
    salon_photos: Mapped[list[Any]] = mapped_column(JSON, default=list)
    is_working_today: Mapped[bool] = mapped_column(Boolean, default=True)
    days_off: Mapped[list[Any]] = mapped_column(JSON, default=list)
    before_after_gallery: Mapped[list[Any]] = mapped_column(JSON, default=list)
    loyalty_program: Mapped[Optional[dict[str, Any]]] = mapped_column(
        JSON,
        default=lambda: {
            "enabled": True,
            "required_visits": 5,
            "reward": "5-tashrifda 50% chegirma yoki bepul soqol/maska",
        },
    )

    is_promoted: Mapped[bool] = mapped_column(Boolean, default=False)
    promoted_until: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, server_default="0")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)

    services: Mapped[list["ServiceORM"]] = relationship(
        back_populates="barber", cascade="all, delete-orphan", lazy="selectin"
    )
    reviews: Mapped[list["ReviewORM"]] = relationship(
        back_populates="barber", cascade="all, delete-orphan", lazy="selectin"
    )
    appointments: Mapped[list["AppointmentORM"]] = relationship(
        back_populates="barber", cascade="all, delete-orphan"
    )


class ServiceORM(Base):
    __tablename__ = "services"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    barber_id: Mapped[str] = mapped_column(
        ForeignKey("barbers.id", ondelete="CASCADE"), index=True
    )
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    duration_minutes: Mapped[int] = mapped_column(Integer, default=35)
    price: Mapped[int] = mapped_column(Integer, nullable=False)
    old_price: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    is_discount: Mapped[bool] = mapped_column(Boolean, default=False)
    note: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)

    barber: Mapped["BarberORM"] = relationship(back_populates="services")


class ReviewORM(Base):
    __tablename__ = "reviews"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    barber_id: Mapped[str] = mapped_column(
        ForeignKey("barbers.id", ondelete="CASCADE"), index=True
    )
    author: Mapped[str] = mapped_column(String(100), nullable=False)
    rating: Mapped[int] = mapped_column(Integer, nullable=False)
    date: Mapped[str] = mapped_column(String(32), nullable=False)
    comment: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)

    barber: Mapped["BarberORM"] = relationship(back_populates="reviews")


class AppointmentORM(Base):
    __tablename__ = "appointments"
    __table_args__ = (
        Index("ix_appointments_barber_starts", "barber_id", "starts_at"),
        Index("ix_appointments_client_tg", "client_telegram_id"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    barber_id: Mapped[str] = mapped_column(ForeignKey("barbers.id", ondelete="CASCADE"))
    barber_name: Mapped[str] = mapped_column(String(120), nullable=False)
    barber_avatar: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    service_name: Mapped[str] = mapped_column(String(120), nullable=False)
    price: Mapped[int] = mapped_column(Integer, nullable=False)
    client_name: Mapped[str] = mapped_column(String(100), nullable=False)
    client_phone: Mapped[str] = mapped_column(String(32), nullable=False)
    client_telegram_id: Mapped[Optional[int]] = mapped_column(BigInteger, nullable=True)
    date_str: Mapped[str] = mapped_column(String(32), nullable=False)
    time_slot: Mapped[str] = mapped_column(String(16), nullable=False)
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    ends_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="pending")
    queue_status: Mapped[str] = mapped_column(String(24), default="waiting")
    estimated_wait_minutes: Mapped[Optional[int]] = mapped_column(Integer, default=20)
    group_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    reviewed: Mapped[bool] = mapped_column(Boolean, default=False)
    client_rating: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    client_comment: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    reminder_sent: Mapped[bool] = mapped_column(Boolean, default=False)
    sms_sent: Mapped[bool] = mapped_column(Boolean, default=False)
    is_multi_person: Mapped[bool] = mapped_column(Boolean, default=False)
    multi_person_details: Mapped[Optional[dict[str, Any]]] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)

    barber: Mapped["BarberORM"] = relationship(back_populates="appointments")


class AdminORM(Base):
    __tablename__ = "admins"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(120), default="Admin")
    role: Mapped[str] = mapped_column(String(32), default="admin")
    note: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    added_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class PlatformSettingORM(Base):
    __tablename__ = "platform_settings"

    key: Mapped[str] = mapped_column(String(100), primary_key=True)
    value: Mapped[Any] = mapped_column(JSON, nullable=True)


class PaymentORM(Base):
    __tablename__ = "payments"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    barber_id: Mapped[str] = mapped_column(
        ForeignKey("barbers.id", ondelete="CASCADE"), index=True
    )
    provider: Mapped[str] = mapped_column(String(32), nullable=False)
    purpose: Mapped[str] = mapped_column(String(32), default="subscription")
    plan_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    amount: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="pending")
    external_id: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    paid_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)
