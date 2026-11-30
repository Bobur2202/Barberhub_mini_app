import html
import os
import json
import logging
from dotenv import load_dotenv
from aiogram import Bot, Dispatcher, types, F

load_dotenv()
from aiogram.filters import CommandStart, Command
from aiogram.filters.callback_data import CallbackData
from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton, WebAppInfo, MenuButtonWebApp
from aiogram.enums import ParseMode


class AptAction(CallbackData, prefix="apt"):
    action: str
    apt_id: str

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

BOT_TOKEN = os.getenv("BOT_TOKEN", "")
WEBAPP_URL = os.getenv("WEBAPP_URL", "https://barberhub.uz")

bot = None
dp = Dispatcher()

# Faqat to'g'ri token formatida bo'lsagina Bot'ni initsializatsiya qilamiz
if BOT_TOKEN and ":" in BOT_TOKEN and len(BOT_TOKEN) > 15:
    try:
        bot = Bot(token=BOT_TOKEN)
        logger.info("Telegram Bot muvaffaqiyatli initsializatsiya qilindi.")
    except Exception as e:
        logger.warning(f"Bot tokenida xatolik: {e}. Bot passiv rejimda ishlaydi.")
else:
    logger.info("BOT_TOKEN belgilanmagan. Telegram xabarnomalari konsolga (simulyatsiya) chiqariladi.")

from db.session import AsyncSessionLocal
from services import user_service


async def save_user_language(user_id: int, lang: str, first_name: str | None = None):
    try:
        async with AsyncSessionLocal() as db:
            await user_service.upsert_bot_user(
                db, user_id=int(user_id), first_name=first_name, lang=lang
            )
    except Exception as e:
        logger.error(f"Tilni saqlashda xatolik: {e}")


async def get_user_language(user_id: int) -> str:
    try:
        async with AsyncSessionLocal() as db:
            return await user_service.get_user_language(db, int(user_id))
    except Exception as e:
        logger.error(f"Tilni o'qishda xatolik: {e}")
        return "uz"


def get_language_selection_keyboard():
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(text="🇺🇿 O'zbekcha", callback_data="setlang_uz"),
                InlineKeyboardButton(text="🇷🇺 Русский", callback_data="setlang_ru"),
                InlineKeyboardButton(text="🇬🇧 English", callback_data="setlang_en"),
            ]
        ]
    )


def get_welcome_content(lang: str, first_name: str, user_id: int):
    first_name = html.escape(first_name or "Foydalanuvchi")
    
    if lang == "ru":
        text = (
            f"👋 Здравствуйте, <b>{first_name}</b>!\n\n"
            "💈 Добро пожаловать в <b>BarberHub</b> — экосистему лучших барбершопов и онлайн-записи!\n\n"
            "📍 <b>Вы клиент?</b> Найдите лучших мастеров поблизости, смотрите живую очередь и записывайтесь в 1 клик.\n"
            "✂️ <b>Вы мастер?</b> Добавьте свой барбершоп в каталог, привлекайте новых клиентов и управляйте записями.\n\n"
            f"🆔 Ваш Telegram ID: <code>{user_id}</code>\n"
            "(Если вы мастер, все уведомления о новых записях будут приходить на этот ID)\n\n"
            "Нажмите кнопку ниже, чтобы открыть приложение 👇"
        )
        keyboard = InlineKeyboardMarkup(
            inline_keyboard=[
                [
                    InlineKeyboardButton(
                        text="✂️ Открыть BarberHub",
                        web_app=WebAppInfo(url=f"{WEBAPP_URL}?lang=ru")
                    )
                ],
                [
                    InlineKeyboardButton(
                        text="ℹ️ О боте и сервисе",
                        callback_data="about_bot_ru"
                    ),
                    InlineKeyboardButton(
                        text="🌐 Сменить язык",
                        callback_data="choose_lang"
                    )
                ]
            ]
        )
    elif lang == "en":
        text = (
            f"👋 Welcome, <b>{first_name}</b>!\n\n"
            "💈 Welcome to <b>BarberHub</b> — premier barbershop network and live booking ecosystem!\n\n"
            "📍 <b>Are you a client?</b> Discover top barbers nearby, check live queues and book appointments in 1 click.\n"
            "✂️ <b>Are you a barber?</b> Join the directory, grow your client base and manage appointments effortlessly.\n\n"
            f"🆔 Your Telegram ID: <code>{user_id}</code>\n"
            "(As a barber, all booking alerts will arrive at this ID)\n\n"
            "Tap below to start the Mini App 👇"
        )
        keyboard = InlineKeyboardMarkup(
            inline_keyboard=[
                [
                    InlineKeyboardButton(
                        text="✂️ Open BarberHub App",
                        web_app=WebAppInfo(url=f"{WEBAPP_URL}?lang=en")
                    )
                ],
                [
                    InlineKeyboardButton(
                        text="ℹ️ About the Bot",
                        callback_data="about_bot_en"
                    ),
                    InlineKeyboardButton(
                        text="🌐 Change Language",
                        callback_data="choose_lang"
                    )
                ]
            ]
        )
    else:  # 'uz' default
        text = (
            f"👋 Assalomu alaykum, <b>{first_name}</b>!\n\n"
            "💈 <b>BarberHub</b> — erkaklar sartaroshxonalari tarmog'i va qulay onlayn navbat ekotizimiga xush kelibsiz!\n\n"
            "📍 <b>Mijozmisiz?</b> Yaqin atrofdagi eng mohir ustalarni toping, jonli navbatni ko'ring va 1 bosishda oldindan band qiling.\n"
            "✂️ <b>Ustamisiz?</b> O'z sartaroshxonangizni katalogga qo'shing, yangi mijozlar oqimini jalb qiling va buyurtmalarni boshqaring.\n\n"
            f"🆔 Sizning Telegram ID: <code>{user_id}</code>\n"
            "(Usta sifatida barcha yangi mijozlar xabarnomasi shu ID ga keladi)\n\n"
            "Batafsil ma'lumot olish yoki ilovani ishga tushirish uchun quyidagi tugmani bosing 👇"
        )
        keyboard = InlineKeyboardMarkup(
            inline_keyboard=[
                [
                    InlineKeyboardButton(
                        text="✂️ BarberHub Ilovasini Ochish",
                        web_app=WebAppInfo(url=f"{WEBAPP_URL}?lang=uz")
                    )
                ],
                [
                    InlineKeyboardButton(
                        text="ℹ️ Bot haqida ma'lumot",
                        callback_data="about_bot_uz"
                    ),
                    InlineKeyboardButton(
                        text="🌐 Tilni o'zgartirish",
                        callback_data="choose_lang"
                    )
                ]
            ]
        )
    return text, keyboard


def get_about_bot_content(lang: str):
    if lang == "ru":
        text = (
            "💈 <b>О платформе BarberHub:</b>\n\n"
            "<b>BarberHub</b> — современная платформа для барбершопов, избавляющая от живых очередей и полностью автоматизирующая процесс записи.\n\n"
            "✨ <b>Преимущества для клиентов:</b>\n"
            "• 📍 <b>GPS и карта:</b> Моментальный поиск ближайших мастеров и расчет времени пешком.\n"
            "• ⭐️ <b>Честное портфолио:</b> Реальные фотоработы мастеров, цены и отзывы.\n"
            "• ⏰ <b>Живая очередь:</b> Просмотр занятости и бронирование удобного времени без звонков.\n"
            "• 🔔 <b>Напоминания:</b> Автоматическое оповещение за 30-60 минут до визита.\n"
            "• 👨‍👦 <b>Парная запись:</b> Запись для себя и друга или ребенка в смежные слоты.\n"
            "• 🤖 <b>AI Стилист:</b> Подбор идеальной стрижки под вашу форму лица через нейросеть.\n\n"
            "💼 <b>Для мастеров и барбершопов:</b>\n"
            "• 📈 Поток новых клиентов и бесплатное подключение.\n"
            "• 📲 Мгновенные пуш-уведомления в Telegram о каждой новой записи.\n"
            "• 💰 Кассовый учет, статистика за день и надежное облачное хранилище.\n\n"
            "🚀 <i>Использование приложения абсолютно бесплатно!</i>"
        )
        keyboard = InlineKeyboardMarkup(
            inline_keyboard=[
                [
                    InlineKeyboardButton(
                        text="✂️ Открыть BarberHub",
                        web_app=WebAppInfo(url=f"{WEBAPP_URL}?lang=ru")
                    )
                ],
                [
                    InlineKeyboardButton(
                        text="⬅️ Назад в меню",
                        callback_data="back_to_menu"
                    )
                ]
            ]
        )
    elif lang == "en":
        text = (
            "💈 <b>About BarberHub Platform:</b>\n\n"
            "<b>BarberHub</b> is a cutting-edge platform designed to eliminate waiting queues and automate barbershop scheduling.\n\n"
            "✨ <b>Client Benefits:</b>\n"
            "• 📍 <b>GPS & Map:</b> Instant discovery of nearby barbers with walking distances.\n"
            "• ⭐️ <b>Verified Portfolio:</b> Genuine gallery photos, honest prices and reviews.\n"
            "• ⏰ <b>Live Queue:</b> Real-time slot availability and effortless 1-tap booking.\n"
            "• 🔔 <b>Automated Reminders:</b> Notifications delivered 30-60 mins prior to appointment.\n"
            "• 👨‍👦 <b>Duo Booking:</b> Book consecutive slots for yourself and a friend/child.\n"
            "• 🤖 <b>AI Hairstyle Advisor:</b> Smart haircut suggestions tailored to your face shape.\n\n"
            "💼 <b>For Barbers & Salons:</b>\n"
            "• 📈 Client acquisition stream and quick setup.\n"
            "• 📲 Instant Telegram alerts for every booking.\n"
            "• 💰 Daily revenue tracking, receipt generation, and cloud sync.\n\n"
            "🚀 <i>The application is completely free to use!</i>"
        )
        keyboard = InlineKeyboardMarkup(
            inline_keyboard=[
                [
                    InlineKeyboardButton(
                        text="✂️ Open BarberHub App",
                        web_app=WebAppInfo(url=f"{WEBAPP_URL}?lang=en")
                    )
                ],
                [
                    InlineKeyboardButton(
                        text="⬅️ Back to Menu",
                        callback_data="back_to_menu"
                    )
                ]
            ]
        )
    else:  # 'uz'
        text = (
            "💈 <b>BarberHub Platformasi Haqida:</b>\n\n"
            "<b>BarberHub</b> — sartaroshxonalarda navbat kutish vaqtini yo'qotish va jarayonni to'liq avtomatlashtirish uchun ishlab chiqilgan zamonaviy platforma.\n\n"
            "✨ <b>Mijozlar uchun afzalliklar:</b>\n"
            "• 📍 <b>GPS va Xarita:</b> Eng yaqin sartaroshlarni va piyoda yurish vaqtini bir zumda aniqlash.\n"
            "• ⭐️ <b>Haqiqiy portfolio:</b> Ustalarning bajargan ishlari, narxlar va mijozlar sharhlari.\n"
            "• ⏰ <b>Jonli Navbat:</b> Salonga bormasdan oldin jonli navbatni ko'rish va o'zingizga qulay vaqtni band qilish.\n"
            "• 🔔 <b>Tezkor Eslatmalar:</b> Navbatga 30 daqiqa qolganda bot orqali avtomatik ogohlantirish.\n"
            "• 👨‍👦 <b>Birga yozilish:</b> O'zingiz va do'stingiz yoki farzandingiz uchun ketma-ket joy band qilish.\n"
            "• 🤖 <b>AI Maslahatchi:</b> Yuz tuzilishingizga mos soch turmagini sun'iy intellekt orqali tavsiya qilish.\n\n"
            "💼 <b>Ustalar va Barbershoplar uchun:</b>\n"
            "• 📈 Yangi mijozlar oqimi va bepul ro'yxatdan o'tish.\n"
            "• 📲 Har bir yangi buyurtma haqida Telegram bot orqali qo'ng'iroqdek darhol xabar olish.\n"
            "• 💰 Kunlik tushum, kassa hisoboti va mijozlar bazasini xavfsiz saqlash.\n\n"
            "🚀 <i>Ilovadan foydalanish mutlaqo bepul!</i>"
        )
        keyboard = InlineKeyboardMarkup(
            inline_keyboard=[
                [
                    InlineKeyboardButton(
                        text="✂️ BarberHub Ilovasini Ochish",
                        web_app=WebAppInfo(url=f"{WEBAPP_URL}?lang=uz")
                    )
                ],
                [
                    InlineKeyboardButton(
                        text="⬅️ Menyoga qaytish",
                        callback_data="back_to_menu"
                    )
                ]
            ]
        )
    return text, keyboard


@dp.message(CommandStart())
async def start_handler(message: types.Message):
    """
    /start bosilganda foydalanuvchiga birinchi bo'lib til tanlash tugmalari taqdim etiladi.
    Til tanlangach, Mini App o'sha tanlangan tilda ochiladi!
    """
    user_id = message.from_user.id
    current_lang = await get_user_language(user_id)
    await save_user_language(user_id, current_lang, first_name=message.from_user.first_name)

    prompt_text = (
        "👋 <b>Assalomu alaykum! Iltimos, muloqot tilini tanlang:</b>\n"
        "Здравствуйте! Пожалуйста, выберите язык обслуживания:\n"
        "Welcome! Please choose your preferred language:"
    )
    await message.answer(prompt_text, reply_markup=get_language_selection_keyboard(), parse_mode=ParseMode.HTML)


@dp.message(Command(commands=["language", "til", "lang"]))
async def command_language(message: types.Message):
    """Tilni o'zgartirish buyrug'i"""
    prompt_text = (
        "🌐 <b>Iltimos, yangi tilni tanlang:</b>\n"
        "Пожалуйста, выберите новый язык:\n"
        "Please select a new language:"
    )
    await message.answer(prompt_text, reply_markup=get_language_selection_keyboard(), parse_mode=ParseMode.HTML)


@dp.message(Command("stop"))
async def command_stop(message: types.Message):
    """Ommaviy xabarnomalardan (broadcast) voz kechish"""
    user_id = message.from_user.id
    lang = await get_user_language(user_id)
    try:
        async with AsyncSessionLocal() as db:
            await user_service.upsert_bot_user(
                db,
                user_id=int(user_id),
                first_name=message.from_user.first_name,
                lang=lang,
                is_active=False,
            )
    except Exception as e:
        logger.error(f"/stop saqlashda xatolik: {e}")

    if lang == "ru":
        text = "🔕 Вы отписались от рассылок. Чтобы снова получать новости, отправьте /start."
    elif lang == "en":
        text = "🔕 You have unsubscribed from broadcasts. Send /start anytime to re-enable."
    else:
        text = "🔕 Siz ommaviy xabarnomalardan voz kechdingiz. Qayta yoqish uchun /start yuboring."
    await message.answer(text)


@dp.callback_query(F.data.startswith("setlang_"))
async def callback_set_language(callback: types.CallbackQuery):
    lang = callback.data.split("_")[1]
    user_id = callback.from_user.id
    await save_user_language(user_id, lang, first_name=callback.from_user.first_name)

    # Telegram Chat Menu tugmasini ham tanlangan til bo'yicha yangilaymiz
    if bot:
        try:
            btn_title = "✂️ BarberHub" if lang == "uz" else "✂️ Открыть BarberHub" if lang == "ru" else "✂️ Open BarberHub"
            await bot.set_chat_menu_button(
                chat_id=user_id,
                menu_button=MenuButtonWebApp(
                    text=btn_title,
                    web_app=WebAppInfo(url=f"{WEBAPP_URL}?lang={lang}")
                )
            )
        except Exception as e:
            logger.warning(f"Menu tugmasini yangilashda xatolik: {e}")

    welcome_text, keyboard = get_welcome_content(lang, callback.from_user.first_name, user_id)
    try:
        await callback.message.edit_text(welcome_text, reply_markup=keyboard, parse_mode=ParseMode.HTML)
    except Exception:
        await callback.message.answer(welcome_text, reply_markup=keyboard, parse_mode=ParseMode.HTML)
    await callback.answer()


@dp.callback_query(F.data == "choose_lang")
async def callback_choose_lang(callback: types.CallbackQuery):
    prompt_text = (
        "🌐 <b>Iltimos, tilni tanlang:</b>\n"
        "Пожалуйста, выберите язык:\n"
        "Please choose your language:"
    )
    try:
        await callback.message.edit_text(prompt_text, reply_markup=get_language_selection_keyboard(), parse_mode=ParseMode.HTML)
    except Exception:
        await callback.message.answer(prompt_text, reply_markup=get_language_selection_keyboard(), parse_mode=ParseMode.HTML)
    await callback.answer()


@dp.callback_query(F.data == "back_to_menu")
async def callback_back_to_menu(callback: types.CallbackQuery):
    user_id = callback.from_user.id
    lang = await get_user_language(user_id)
    welcome_text, keyboard = get_welcome_content(lang, callback.from_user.first_name, user_id)
    try:
        await callback.message.edit_text(welcome_text, reply_markup=keyboard, parse_mode=ParseMode.HTML)
    except Exception:
        await callback.message.answer(welcome_text, reply_markup=keyboard, parse_mode=ParseMode.HTML)
    await callback.answer()


@dp.callback_query(F.data.startswith("about_bot"))
async def about_bot_callback(callback: types.CallbackQuery):
    """Bot haqida to'liq ma'lumot beruvchi callback xabari"""
    data = callback.data
    user_id = callback.from_user.id
    if data == "about_bot_ru":
        lang = "ru"
    elif data == "about_bot_en":
        lang = "en"
    elif data == "about_bot_uz":
        lang = "uz"
    else:
        lang = await get_user_language(user_id)

    about_text, keyboard = get_about_bot_content(lang)
    try:
        await callback.message.edit_text(about_text, reply_markup=keyboard, parse_mode=ParseMode.HTML)
    except Exception:
        await callback.message.answer(about_text, reply_markup=keyboard, parse_mode=ParseMode.HTML)
    await callback.answer()


async def send_appointment_notification_to_barber(
    bot: Bot,
    barber_chat_id: int,
    appointment_data: dict
):
    """
    Mijoz Mini-App'da navbat band qilganda ustaga keladigan tezkor xabarnoma.
    """
    apt_id = str(appointment_data.get("id") or "")
    client_name = html.escape(str(appointment_data.get("client_name") or ""))
    phone = html.escape(str(appointment_data.get("client_phone") or ""))
    service = html.escape(str(appointment_data.get("service_name") or ""))
    date_str = html.escape(str(appointment_data.get("date_str") or ""))
    time_slot = html.escape(str(appointment_data.get("time_slot") or ""))
    price = int(appointment_data.get("price") or 0)

    multi_info = ""
    if appointment_data.get("is_multi_person"):
        mp = appointment_data.get("multi_person_details") or {}
        c_title = html.escape(str(mp.get("companion_title", "Ota-bola")))
        c_service = html.escape(str(mp.get("companion_service", "")))
        c_slot = html.escape(str(mp.get("second_slot", "")))
        multi_info = (
            f"👨‍👦 <b>Buyurtma turi:</b> 2 kishi ({c_title})\n"
            f"➕ <b>2-xizmat:</b> {c_service} ({c_slot})\n"
        )

    text = (
        "🔔 <b>YANGI MIJOZ YOZILDI!</b>\n\n"
        f"👤 <b>Mijoz:</b> {client_name}\n"
        f"📞 <b>Telefon:</b> {phone}\n"
        f"{multi_info}"
        f"✂️ <b>Xizmat:</b> {service}\n"
        f"📅 <b>Sana:</b> {date_str}\n"
        f"⏰ <b>Vaqt:</b> {time_slot}\n"
        f"💰 <b>Narxi:</b> {price:,} UZS\n\n"
        "Iltimos, navbatni tasdiqlang yoki bekor qiling:"
    )

    keyboard = InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(
                    text="✅ Qabul qilish",
                    callback_data=AptAction(action="accept", apt_id=apt_id).pack(),
                ),
                InlineKeyboardButton(
                    text="❌ Bekor qilish",
                    callback_data=AptAction(action="reject", apt_id=apt_id).pack(),
                ),
            ]
        ]
    )

    if not bot:
        logger.info(f"\n[TELEGRAM PUSH SIMULATSIYA] Ustaga xabar yuborildi (Chat ID: {barber_chat_id}):\n{text}")
        return

    # Faqat tegishli ustaga xabarni yetkazish
    if barber_chat_id:
        try:
            await bot.send_message(
                chat_id=barber_chat_id,
                text=text,
                reply_markup=keyboard,
                parse_mode=ParseMode.HTML
            )
            logger.info(f"Bildirishnoma yuborildi: {barber_chat_id}")
        except Exception as e:
            logger.error(f"Xabar yuborishda xatolik ({barber_chat_id}): {e}")


async def send_appointment_status_to_client(
    bot: Bot,
    client_chat_id: int,
    appointment_data: dict,
    status: str  # "accepted" | "rejected" | "cancelled" | "completed"
):
    """
    Usta navbatni qabul qilganda, rad etganda yoki yakunlaganda mijozga Telegram orqali boradigan tezkor xabar.
    Mijoz tiliga mos holda yuboriladi.
    """
    if not client_chat_id:
        return

    lang = await get_user_language(client_chat_id)
    barber_name = html.escape(str(appointment_data.get("barber_name", "Usta")))
    service = html.escape(str(appointment_data.get("service_name", "Xizmat")))
    date_str = html.escape(str(appointment_data.get("date_str", "")))
    time_slot = html.escape(str(appointment_data.get("time_slot", "")))
    price = int(appointment_data.get("price", 0) or 0)

    if lang == "ru":
        if status == "accepted":
            text = (
                "🎉 <b>ВАША ЗАПИСЬ ПОДТВЕРЖДЕНА!</b>\n\n"
                f"💈 <b>Мастер:</b> {barber_name}\n"
                f"✂️ <b>Услуга:</b> {service}\n"
                f"📅 <b>Дата:</b> {date_str}\n"
                f"⏰ <b>Время:</b> {time_slot}\n"
                f"💰 <b>Стоимость:</b> {price:,} UZS\n\n"
                "✅ Мастер ждет вас в назначенное время. Пожалуйста, приходите вовремя!"
            )
        elif status in ["rejected", "cancelled"]:
            text = (
                "❌ <b>ЗАПИСЬ ОТМЕНЕНА</b>\n\n"
                f"Уважаемый клиент, мастер <b>{barber_name}</b> отменил запись на {date_str} {time_slot}.\n\n"
                "Пожалуйста, выберите другое свободное время или другого мастера."
            )
        elif status == "completed":
            text = (
                "✨ <b>УСЛУГА ЗАВЕРШЕНА!</b>\n\n"
                f"💈 <b>Мастер:</b> {barber_name}\n"
                f"✂️ <b>Услуга:</b> {service}\n\n"
                "Спасибо за визит! Оцените работу мастера в приложении ⭐"
            )
        else:
            text = f"Статус вашей записи обновлен: {status}"
    elif lang == "en":
        if status == "accepted":
            text = (
                "🎉 <b>APPOINTMENT CONFIRMED!</b>\n\n"
                f"💈 <b>Barber:</b> {barber_name}\n"
                f"✂️ <b>Service:</b> {service}\n"
                f"📅 <b>Date:</b> {date_str}\n"
                f"⏰ <b>Time:</b> {time_slot}\n"
                f"💰 <b>Price:</b> {price:,} UZS\n\n"
                "✅ The barber is expecting you on time. Please arrive punctually!"
            )
        elif status in ["rejected", "cancelled"]:
            text = (
                "❌ <b>APPOINTMENT CANCELLED</b>\n\n"
                f"Dear client, barber <b>{barber_name}</b> has cancelled your booking for {date_str} {time_slot}.\n\n"
                "Please choose another time slot or another barber."
            )
        elif status == "completed":
            text = (
                "✨ <b>SERVICE COMPLETED!</b>\n\n"
                f"💈 <b>Barber:</b> {barber_name}\n"
                f"✂️ <b>Service:</b> {service}\n\n"
                "Thank you for visiting! Please rate your experience in the Mini App ⭐"
            )
        else:
            text = f"Appointment status updated: {status}"
    else:  # uz
        if status == "accepted":
            text = (
                "🎉 <b>NAVBATINGIZ QABUL QILINDI!</b>\n\n"
                f"💈 <b>Usta:</b> {barber_name}\n"
                f"✂️ <b>Xizmat:</b> {service}\n"
                f"📅 <b>Sana:</b> {date_str}\n"
                f"⏰ <b>Vaqt:</b> {time_slot}\n"
                f"💰 <b>Narxi:</b> {price:,} UZS\n\n"
                "✅ Usta sizni belgilangan vaqtda kutadi. Sartaroshxonaga o'z vaqtida kelishingizni so'raymiz!"
            )
        elif status in ["rejected", "cancelled"]:
            text = (
                "❌ <b>NAVBAT BEKOR QILINDI</b>\n\n"
                f"Hurmatli mijoz, usta <b>{barber_name}</b> {date_str} {time_slot} dagi navbatingizni bekor qildi.\n\n"
                "Iltimos, boshqa bo'sh vaqt yoki boshqa ustani tanlang."
            )
        elif status == "completed":
            text = (
                "✨ <b>XIZMAT YAKUNLANDI!</b>\n\n"
                f"💈 <b>Usta:</b> {barber_name}\n"
                f"✂️ <b>Xizmat:</b> {service}\n\n"
                "Tashrifingiz uchun tashakkur! Iltimos, Mini-App'ga kirib ustaga o'z baho va fikringizni bildiring ⭐"
            )
        else:
            text = f"Navbatingiz holati yangilandi: {status}"

    if not bot:
        logger.info(f"\n[TELEGRAM PUSH SIMULATSIYA] Mijozga xabar yuborildi (Chat ID: {client_chat_id}):\n{text}")
        return

    try:
        await bot.send_message(
            chat_id=client_chat_id,
            text=text,
            parse_mode=ParseMode.HTML
        )
        logger.info(f"Mijozga xabarnoma yuborildi: {client_chat_id}")
    except Exception as e:
        logger.error(f"Mijozga xabar yuborishda xatolik ({client_chat_id}): {e}")


async def send_appointment_reminder_to_client(bot, client_chat_id: int, appointment_data: dict, minutes_left: int = 60):
    """
    Navbatga 1 soat (yoki belgilangan vaqt) qolganda mijozga Telegram eslatmasi
    """
    if not client_chat_id:
        return

    lang = await get_user_language(client_chat_id)
    barber_name = html.escape(str(appointment_data.get("barber_name", "Sartarosh")))
    service = html.escape(str(appointment_data.get("service_name", "Soch turmaklash")))
    date_str = html.escape(str(appointment_data.get("date_str", "Bugun")))
    time_slot = html.escape(str(appointment_data.get("time_slot", "15:00")))
    client_name = html.escape(str(appointment_data.get("client_name", "Mijoz")))

    if lang == "ru":
        text = (
            f"⏰ <b>ДО ВАШЕЙ ЗАПИСИ ОСТАЛСЯ 1 ЧАС!</b>\n\n"
            f"Уважаемый(ая) <b>{client_name}</b>,\n"
            f"Напоминаем, что через 1 час у вас запись к мастеру <b>{barber_name}</b>.\n\n"
            f"💈 <b>Мастер:</b> {barber_name}\n"
            f"✂️ <b>Услуга:</b> {service}\n"
            f"🕒 <b>Время:</b> {date_str}, {time_slot}\n\n"
            f"📍 Пожалуйста, приходите вовремя! ✂️"
        )
    elif lang == "en":
        text = (
            f"⏰ <b>1 HOUR UNTIL YOUR APPOINTMENT!</b>\n\n"
            f"Dear <b>{client_name}</b>,\n"
            f"This is a reminder that your appointment with <b>{barber_name}</b> is in approximately 1 hour.\n\n"
            f"💈 <b>Barber:</b> {barber_name}\n"
            f"✂️ <b>Service:</b> {service}\n"
            f"🕒 <b>Time:</b> {date_str}, {time_slot}\n\n"
            f"📍 Please arrive on time! ✂️"
        )
    else:  # uz
        text = (
            f"⏰ <b>QABULINGIZGA 1 SOAT QOLDI!</b>\n\n"
            f"Hurmatli <b>{client_name}</b>,\n"
            f"Sizning <b>{barber_name}</b> qabuliga yozilgan navbatingizga taxminan 1 soat vaqt qoldi.\n\n"
            f"💈 <b>Usta:</b> {barber_name}\n"
            f"✂️ <b>Xizmat:</b> {service}\n"
            f"🕒 <b>Vaqti:</b> {date_str}, {time_slot}\n\n"
            f"📍 Sartaroshxonaga o'z vaqtida yetib kelishingizni so'raymiz! ✂️"
        )

    if not bot:
        logger.info(f"\n[TELEGRAM ESLATMA SIMULATSIYA] Mijozga eslatma yuborildi (Chat ID: {client_chat_id}):\n{text}")
        return

    try:
        await bot.send_message(
            chat_id=client_chat_id,
            text=text,
            parse_mode=ParseMode.HTML
        )
        logger.info(f"Mijozga 1 soatlik eslatma yuborildi: {client_chat_id}")
    except Exception as e:
        logger.error(f"Mijozga eslatma yuborishda xatolik ({client_chat_id}): {e}")


async def handle_apt_action(
    callback: types.CallbackQuery,
    callback_data: AptAction,
    session_factory=None,
    bot_instance: Bot | None = None,
):
    from fastapi import HTTPException
    from services import appointment_service, barber_service

    factory = session_factory or AsyncSessionLocal
    active_bot = bot_instance if bot_instance is not None else bot
    caller_id = callback.from_user.id
    caller_lang = await get_user_language(caller_id)

    async with factory() as db:
        apt = await appointment_service.get_appointment_by_id(db, callback_data.apt_id)
        if not apt:
            msg = (
                "Запись не найдена"
                if caller_lang == "ru"
                else "Appointment not found"
                if caller_lang == "en"
                else "Navbat topilmadi"
            )
            await callback.answer(msg, show_alert=True)
            return

        barber = await barber_service.get_barber_orm(db, apt.barber_id)
        if not barber or barber.telegram_id is None or int(barber.telegram_id) != int(caller_id):
            msg = (
                "Нет доступа: эта запись принадлежит другому мастеру"
                if caller_lang == "ru"
                else "Access denied: this booking belongs to another barber"
                if caller_lang == "en"
                else "Ruxsat yo'q: bu navbat boshqa ustaga tegishli"
            )
            await callback.answer(msg, show_alert=True)
            return

        target_status = "accepted" if callback_data.action == "accept" else "cancelled"

        if apt.status != "pending":
            already_msg = (
                f"Уже обработано ({apt.status})"
                if caller_lang == "ru"
                else f"Already processed ({apt.status})"
                if caller_lang == "en"
                else f"Allaqachon ko'rib chiqilgan ({apt.status})"
            )
            try:
                base_text = html.escape(callback.message.text or "")
                await callback.message.edit_text(
                    f"{base_text}\n\nℹ️ <b>{html.escape(already_msg)}</b>",
                    parse_mode=ParseMode.HTML,
                    reply_markup=None,
                )
            except Exception:
                pass
            await callback.answer(already_msg)
            return

        try:
            appointment_service.validate_status_transition(apt.status, target_status)
        except HTTPException as exc:
            await callback.answer(str(exc.detail), show_alert=True)
            return

        apt.status = target_status
        await db.commit()
        await db.refresh(apt)
        apt_schema = appointment_service.appointment_orm_to_schema(apt)

    if apt.client_telegram_id:
        await send_appointment_status_to_client(
            bot=active_bot,
            client_chat_id=apt.client_telegram_id,
            appointment_data=apt_schema.model_dump(),
            status=target_status,
        )

    if target_status == "accepted":
        result_line = (
            "✅ <b>ЗАПИСЬ ПОДТВЕРЖДЕНА!</b> Клиент уведомлён."
            if caller_lang == "ru"
            else "✅ <b>APPOINTMENT ACCEPTED!</b> Client notified."
            if caller_lang == "en"
            else "✅ <b>NAVBAT QABUL QILINDI!</b> Mijozga xabar yuborildi."
        )
        toast = (
            "Запись подтверждена!"
            if caller_lang == "ru"
            else "Booking confirmed!"
            if caller_lang == "en"
            else "Navbat tasdiqlandi!"
        )
    else:
        result_line = (
            "❌ <b>ЗАПИСЬ ОТМЕНЕНА.</b> Клиент уведомлён."
            if caller_lang == "ru"
            else "❌ <b>APPOINTMENT CANCELLED.</b> Client notified."
            if caller_lang == "en"
            else "❌ <b>NAVBAT BEKOR QILINDI.</b> Mijozga xabar yuborildi."
        )
        toast = (
            "Запись отменена."
            if caller_lang == "ru"
            else "Booking cancelled."
            if caller_lang == "en"
            else "Navbat bekor qilindi."
        )

    base_text = html.escape(callback.message.text or "")
    try:
        await callback.message.edit_text(
            f"{base_text}\n\n{result_line}",
            parse_mode=ParseMode.HTML,
            reply_markup=None,
        )
    except Exception:
        pass
    await callback.answer(toast)


@dp.callback_query(AptAction.filter())
async def callback_apt_action(callback: types.CallbackQuery, callback_data: AptAction):
    await handle_apt_action(callback, callback_data)


@dp.pre_checkout_query()
async def handle_pre_checkout(pre_checkout_query: types.PreCheckoutQuery):
    from sqlalchemy import select
    from db.models import PaymentORM

    payment_id = pre_checkout_query.invoice_payload
    try:
        async with AsyncSessionLocal() as db:
            res = await db.execute(select(PaymentORM).where(PaymentORM.id == payment_id))
            payment = res.scalar_one_or_none()
            if not payment or payment.status != "pending":
                await pre_checkout_query.answer(ok=False, error_message="To'lov topilmadi yoki allaqachon yakunlangan.")
                return
            if int(payment.amount) != int(pre_checkout_query.total_amount):
                await pre_checkout_query.answer(ok=False, error_message="To'lov summasi mos kelmadi.")
                return
        await pre_checkout_query.answer(ok=True)
    except Exception as err:
        logger.error(f"PreCheckout xatosi: {err}")
        await pre_checkout_query.answer(ok=False, error_message="Server xatoligi.")


@dp.message(F.successful_payment)
async def handle_successful_payment(message: types.Message):
    from services import payment_service

    sp = message.successful_payment
    payment_id = sp.invoice_payload
    try:
        async with AsyncSessionLocal() as db:
            payment, barber = await payment_service.mark_payment_paid_and_activate(
                db=db,
                payment_id=payment_id,
                external_id=sp.telegram_payment_charge_id,
            )
        lang = await get_user_language(message.from_user.id)
        if lang == "ru":
            txt = f"✅ Оплата принята! Тариф для <b>{html.escape(barber.name)}</b> активирован."
        elif lang == "en":
            txt = f"✅ Payment confirmed! Plan for <b>{html.escape(barber.name)}</b> is now active."
        else:
            txt = f"✅ To'lov qabul qilindi! <b>{html.escape(barber.name)}</b> uchun tarif faollashtirildi."
        await message.answer(txt, parse_mode=ParseMode.HTML)
    except Exception as err:
        logger.error(f"Successful payment xatosi: {err}")
