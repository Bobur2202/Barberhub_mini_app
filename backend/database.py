from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, Field


class AppointmentStatus(str, Enum):
    pending = "pending"
    accepted = "accepted"
    in_progress = "in_progress"
    completed = "completed"
    cancelled = "cancelled"
    no_show = "no_show"


class Service(BaseModel):
    id: str = Field(..., min_length=1, max_length=100)
    name: str = Field(..., min_length=1, max_length=120)
    duration: str = Field(..., min_length=1, max_length=50)
    price: int = Field(..., ge=0)
    old_price: Optional[int] = Field(default=None, ge=0)
    is_discount: bool = False
    note: Optional[str] = Field(default=None, max_length=200)


class Review(BaseModel):
    id: str
    author: str = Field(..., min_length=1, max_length=100)
    rating: int = Field(..., ge=1, le=5)
    date: str
    comment: str = Field(..., min_length=1, max_length=500)


class ReviewCreate(BaseModel):
    appointment_id: str = Field(..., min_length=1, max_length=100)
    rating: int = Field(..., ge=1, le=5)
    comment: str = Field(..., min_length=1, max_length=500)
    author: Optional[str] = Field(default=None, max_length=100)


class BarberCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    role: str = Field(default="Erkaklar sartaroshi", max_length=100)
    address: str = Field(default="Toshkent shahri", min_length=2, max_length=250)
    bio: str = Field(
        default="Tajribali erkaklar sartaroshi. Zamonaviy soch turmaklari va soqol parvarishi.",
        max_length=500,
    )
    avatar: str = Field(
        default="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250",
        max_length=500,
    )
    coordinates: Optional[dict] = None
    services: List[Service] = []
    work_hours: Optional[dict] = {"start": "09:00", "end": "22:00"}
    break_time: Optional[dict] = {"enabled": True, "start": "13:00", "end": "14:00"}
    starting_price: Optional[int] = Field(default=50000, ge=0)
    distance: Optional[str] = Field(default="0.8 km", max_length=50)
    phone: Optional[str] = Field(default=None, max_length=30)


class Barber(BaseModel):
    id: str
    name: str
    role: str = "Erkaklar sartaroshi"
    rating: float = 5.0
    reviews_count: int = 1
    distance: str = "0.8 km"
    starting_price: int = 50000
    address: str = "Toshkent shahri"
    avatar: str = "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250"
    bio: str = "Tajribali erkaklar sartaroshi. Zamonaviy soch turmaklari va soqol parvarishi."
    telegram_id: Optional[int] = None
    services: List[Service] = []
    reviews: List[Review] = []
    trial_days_left: int = 14
    is_trial: bool = True
    subscription_status: str = "trial"
    linked_card: Optional[dict] = None
    payment_method: Optional[str] = None
    work_hours: Optional[dict] = {"start": "09:00", "end": "22:00"}
    break_time: Optional[dict] = {"enabled": True, "start": "13:00", "end": "14:00"}
    salon_photos: List[str] = []
    is_working_today: bool = True
    days_off: List[str] = []
    before_after_gallery: List[dict] = []
    loyalty_program: Optional[dict] = {
        "enabled": True,
        "required_visits": 5,
        "reward": "5-tashrifda 50% chegirma yoki bepul soqol/maska",
    }
    is_vip: bool = False
    vip_expires_at: Optional[str] = None
    custom_boosted_rating: Optional[float] = None
    is_verified: bool = False
    is_demo: bool = False
    coordinates: Optional[dict] = None
    phone: Optional[str] = None


class AppointmentCreate(BaseModel):
    barber_id: str = Field(..., min_length=1, max_length=100)
    service_id: str = Field(..., min_length=1, max_length=100)
    client_name: str = Field(..., min_length=2, max_length=100)
    client_phone: str = Field(..., pattern=r"^\+998\d{9}$")
    client_telegram_id: Optional[int] = None
    date_str: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    time_slot: str = Field(..., pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    notes: Optional[str] = Field(default=None, max_length=500)
    is_multi_person: bool = False
    multi_person_details: Optional[dict] = None


class Appointment(BaseModel):
    id: str
    barber_id: str
    barber_name: str
    barber_avatar: Optional[str] = None
    service_name: str
    price: int
    client_name: str
    client_phone: str
    client_telegram_id: Optional[int] = None
    date_str: str
    time_slot: str
    status: AppointmentStatus = AppointmentStatus.pending
    reviewed: bool = False
    client_rating: Optional[int] = None
    client_comment: Optional[str] = None
    reminder_sent: bool = False
    sms_sent: bool = False
    created_at: str
    is_multi_person: bool = False
    multi_person_details: Optional[dict] = None
    queue_status: str = "waiting"
    estimated_wait_minutes: Optional[int] = 20
    group_id: Optional[str] = None


DEFAULT_PLATFORM_SETTINGS = {
    "subscription_price": 50000,
    "vip_boost_price": 40000,
    "payment_card": "8600 0000 0000 0000",
    "payment_card_holder": "BARBERHUB MA'MURIYATI",
    "click_url": "https://my.click.uz/",
    "payme_url": "https://payme.uz/",
    "trial_days": 14,
    "support_telegram": "@barberhub_admin",
    "announcement_active": False,
    "announcement_text": "🎉 BarberHub platformasiga xush kelibsiz! Eng yaxshi ustalarga qulay navbat oling.",
    "announcement_type": "promo",
    "maintenance_mode": False,
    "maintenance_message": "Tizimda profilaktika ishlari olib borilmoqda. Tez orada qaytamiz!",
}
