# 💈 BarberHub Live Uz — Erkaklar Sartaroshxonalari Uchun SaaS & Telegram Mini App Ekotizimi

<p align="center">
  <img src="https://img.shields.io/badge/React-18.3-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Vite-6.4-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/FastAPI-0.115-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Aiogram-3.x-2CA5E0?style=for-the-badge&logo=telegram&logoColor=white" alt="Aiogram" />
  <img src="https://img.shields.io/badge/Python-3.13-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python" />
</p>

---

## 📌 Loyiha haqida (Overview)

**BarberHub Live Uz** — bu O'zbekistondagi zamonaviy erkaklar sartaroshxonalari (Barbershoplar) va mijozlarni bitta platformaga birlashtiruvchi, jonli navbat kutish muammosini butunlay bartaraf etuvchi **Telegram Mini App (TMA)** va **SaaS CRM** ekotizimidir.

Ilova ikki tomonlama (Dual-Mode) arxitekturaga ega:
* **Mijozlar uchun (Marketplace & Booking)**: GPS orqali eng yaqin sartaroshlarni topish, jonli navbat radarini kuzatish, Google/Apple kalendarlariga sinxronlash, bir zumda taksi yoki marshrut ochish hamda AI yordamida soch turmagi tanlash.
* **Ustalar va Salon egalari uchun (SaaS CRM Dashboard)**: Soatbay ish jadvali, navbatlarni qabul qilish/boshqarish, mijozni kresloga real-vaqtda chaqirish (`Call to Chair`), kunlik kassa hisoboti, xizmatlar narxi va davomiyligini erkin sozlash hamda VIP Boost monetizatsiyasi.

---

## 🚀 Asosiy Imkoniyatlar (Core Features)

### 1. ⏳ Jonli Navbat Radari (Live Queue Radar) & Kalendar Integratsiyasi
- **Jonli Radar:** Mijoz ustaning hozirgi bandligini (masalan: *"Usta sizdan oldingi 1 ta mijozni qabul qilmoqda ~15-20 daq"*) real vaqtda ko'rib turadi.
- **Tezkor chaqiruv:** Usta qabulga tayyor bo'lganda, ekranda yashil jonli radar signali yonadi va Telegram orqali bildirishnoma boradi.
- **Kalendarlar sinxronizatsiyasi:** 1 bosishda navbatni **Google Calendar** yoki **Apple Calendar (.ics)** dasturiga avtomatik qo'shish.

### 2. 📍 Aqlli GPS Geolokatsiya & Marshrut / Taksi (Haversine Formula)
- Qurilma geolokatsiyasi orqali eng yaqin sartaroshlar, aniq masofa (`350 m`, `1.2 km`) va **piyoda yurish vaqti** avtomatik hisoblanadi.
- **Xarita va Taksi Tanlash Modali (`MapNavigationModal`):**
  - 🗺️ **Google Xaritalar** va **Yandex Xaritalar** ilovalarida to'g'ridan-to'g'ri ochish.
  - 🚕 **Yandex Go** orqali manzil koordinatasiga 1 bosishda taksi chaqirish.
  - Xavfsiz `openExternalUrl` moduli orqali Telegram Android/iOS WebApp ichida xatoliklarsiz ochilish.

### 3. 🤖 AI Sartarosh Maslahatchi (AI Hairstyle Advisor)
- Foydalanuvchining yuz shakli (Oval, Dumaloq, Kvadrat va h.k.) hamda soch turiga qarab sun'iy intellekt orqali eng mos tushuvchi soch va soqol turmaklarini tavsiya qilish.
- Tavsiya etilgan turmakni bajaruvchi eng mohir ustalarga darhol yo'naltirish.

### 4. 👨‍👦 Juft Navbat Tizimi (Duo Booking / Multi-Person)
- O'zi va do'sti yoki farzandi uchun ketma-ket 2 ta bo'sh vaqt slotini bitta buyurtma orqali band qilish.
- Bolalar sochi uchun avtomatik xizmat va narx tanlovi.

### 5. 🎟️ Virtual Sadoqat Kartasi (Digital Loyalty Stamp Card)
- Har bir mijoz uchun 5 ta raqamli tashrif shtampi.
- Har 5-tashrifda 50% chegirma yoki bepul sovg'a vaucheri tizimi.

### 6. ⚡ 1-Bosishda Qayta Yozilish (1-Click Re-book)
- Avval tashrif buyurilgan usta va xizmatga katalogning eng yuqorisidan bitta tugma orqali qayta navbat olish.

### 7. ✂️ Oldin va Keyin (Before & After) Interaktiv Slayder
- Ustalar portfolio fotosuratlarini mijozlar chapga-o'ngga surib ko'rishi mumkin bo'lgan interaktiv taqqoslash slayderi.

### 8. 💼 Usta SaaS Kabineti (Barber CRM & Kassa)
- **Soatbay ish grafigi:** Har bir 45 daqiqalik slotlar holati (Bo'sh, Band, Tushlik/Tanaffus).
- **Mijozni kresloga chaqirish:** Usta navbati kelgan mijozni Telegram orqali qo'ng'iroqdek darhol ogohlantirishi mumkin.
- **Kassa & Moliya:** Kunlik tushum, xizmatlar soni va batafsil chek (kvitansiya) hisoboti.
- **Erkin davomiylik:** Xizmatlar davomiyligini qat'iy cheklovlarsiz (daqiqalarda) qo'lda kiritish.
- **Ish vaqti va dam olish:** Ish boshlanish/tugash vaqti, tushlik oralig'i va haftalik dam olish kunlarini mustaqil sozlash.
- **VIP Boost & To'lovlar:** Usta profilini TOP-1 o'ringa ko'tarish uchun Click Up, Payme, Uzum Bank to'lov tizimlari orqali avtomatik to'lov integratsiyasi.

### 9. 👑 Super Admin Boshqaruv Paneli
- Platforma egasi uchun barcha ro'yxatdan o'tgan ustalar monitoringi.
- Ustalarning obuna muddatlarini boshqarish, faollashtirish va to'xtatish.
- Butun platforma bo'ylab mijozlar uchun **Umumiy E'lonlar/Aksiyalar bannerini** yoqish va boshqarish.

### 10. 🌐 Dinamik 2 Tomonlama Til Sinxronizatsiyasi (i18n)
- 🇺🇿 **O'zbekcha** | 🇷🇺 **Русский** | 🇬🇧 **English**
- Telegram botda `/start` bosilganda tanlangan til WebApp ga uzatiladi.
- Telegramning pastki doimiy Menyu tugmasi (`MenuButtonWebApp`) ham tanlangan til bo'yicha dinamik yangilanadi.
- Ilova ichida til o'zgartirilsa, bu o'zgarish backend va botga real-vaqtda saqlanadi.

### 11. 🌓 Zamonaviy Tungi va Kunduzgi Rejim (Apple & Telegram Dark Theme)
- Chuqur sokin fon (`#0B1120` / `slate-950`), nozik chegaralar (`slate-800`), yagona oltin/amber aksentlar (`amber-400`).
- Ko'zni toliqtirmaydigan, ortiqcha rang-baranglikdan xoli professional UI.

---

## 📱 Ekranlar Ro'yxati (Application Screens)

| № | Ekran | Vazifasi |
|---|---|---|
| 1 | **SplashScreen** | Til tanlash (UZ/RU/EN) va "Bot haqida" to'liq ma'lumot modali |
| 2 | **RoleSelectionScreen** | Rolni tanlash (Men mijozman / Men ustaman) & Super Admin PIN kirish |
| 3 | **CatalogScreen** | Asosiy katalog: GPS qidiruv, Filtrlar, Hudud tanlash modali, 1-bosishda yozilish |
| 4 | **BarberProfileScreen** | Usta profili: Ish vaqti, Sadoqat kartasi, Xizmatlar, Oldin/Keyin slayder, Galereya, Sharhlar |
| 5 | **DateTimeScreen** | 7 kunlik sana lentasi, Soatbay slotlar, Tushlik hisobi, 2-mijoz (bola) qo'shish |
| 6 | **ConfirmScreen** | Telefon raqamni O'zbekiston formatida (+998) kiritish, buyurtma xulosasi va tasdiqlash |
| 7 | **ClientAppointmentsScreen** | Jonli Navbat Radari, Google/Apple kalendar, Marshrut/Taksi, Ko'chirish va Bekor qilish |
| 8 | **AdminDashboardScreen** | Usta SaaS paneli: Soatbay grafik, Jonli chaqiruv, Xizmatlar, Kassa, VIP Boost, To'lovlar |
| 9 | **SuperAdminScreen** | Platforma egasi kabineti: Barcha ustalar monitoringi, platforma e'lonlari boshqaruvi |
| 10 | **BarberRegisterScreen** | Yangi ustani ro'yxatdan o'tkazish, GPS koordinatani xaritadan belgilash |
| 11 | **AiHairstyleAdvisorScreen** | Yuz shakliga mos turmaklarni AI orqali tavsiya qilish moduli |

---

## 🛠 Texnologiyalar Steki (Tech Stack)

### Frontend:
- **Kutubxona:** React 18.3 (Single Page Application)
- **Yig'uvchi (Bundler):** Vite 6.4 (Tezkor HMR va optimallashtirilgan build)
- **Styling:** Tailwind CSS 3.4 (To'liq Dark/Light mode moslashuv)
- **Belgilar (Icons):** Lucide React
- **Telegram SDK:** `@telegram-apps/sdk` / Telegram WebApp Native API
- **Haptics:** Maxsus tebranish (Vibration/Haptic Feedback) mexanizmi

### Backend & Bot:
- **API Framework:** FastAPI 0.115 (Python 3.13 asinxron REST API)
- **Ma'lumotlar bazasi:** SQLAlchemy 2.0 (async) + Alembic migratsiyalari (PostgreSQL / SQLite)
- **Telegram Bot Framework:** Aiogram 3.x (Asinxron xabarlar, Inline tugmalar, MenuButtonWebApp)
- **Autentifikatsiya:** Telegram WebApp `initData` (HMAC-SHA256) va RBAC
- **Ma'lumotlar modellari:** Pydantic v2
- **Kors-server:** CORS Middleware (`CORS_ORIGINS` env orqali)

---

## 📁 Loyiha Tuzilmasi (Folder Structure)

```text
barberhub/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── HeaderBar.jsx             # Yuqori panel: Rejim, Super Admin, Til almashtirgich
│   │   │   ├── MapNavigationModal.jsx    # Google Maps, Yandex Maps, Yandex Go taksi modali
│   │   │   └── BeforeAfterSlider.jsx     # Oldin va Keyin interaktiv surish slayderi
│   │   ├── pages/
│   │   │   ├── CatalogScreen.jsx         # Mijoz asosiy katalogi
│   │   │   ├── BarberProfileScreen.jsx   # Usta batafsil sahifasi
│   │   │   ├── DateTimeScreen.jsx        # Sana va vaqt slotlari
│   │   │   ├── ConfirmScreen.jsx         # Tasdiqlash va mijoz ma'lumotlari
│   │   │   ├── ClientAppointmentsScreen.jsx # Navbatlarim & Jonli Radar
│   │   │   ├── AdminDashboardScreen.jsx  # Usta kabineti (CRM & Kassa)
│   │   │   ├── SuperAdminScreen.jsx      # Platforma egasi boshqaruvi
│   │   │   ├── BarberRegisterScreen.jsx  # Usta bo'lib ro'yxatdan o'tish
│   │   │   ├── RoleSelectionScreen.jsx   # Rol tanlash sahifasi
│   │   │   ├── SplashScreen.jsx          # Birinchi kirish sahifasi
│   │   │   └── AiHairstyleAdvisorScreen.jsx # AI maslahatchi
│   │   ├── services/
│   │   │   └── api.js                    # Backend bilan aloqa (REST API)
│   │   ├── utils/
│   │   │   ├── openExternalUrl.js        # Telegram xavfsiz universal link ochuvchi
│   │   │   ├── calendarHelper.js         # Apple Calendar (.ics) generatsiyasi
│   │   │   └── haptics.js                # Telegram tebranish feedbacki
│   │   ├── i18n/
│   │   │   └── translations.js           # UZ / RU / EN til lug'atlari
│   │   ├── App.jsx                       # Asosiy router va holat menejeri
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── main.py                           # FastAPI REST API server
│   ├── bot.py                            # Aiogram 3.x Telegram boti
│   ├── database.py                       # Ma'lumotlar bazasi va Pydantic modellar
│   ├── data/
│   │   └── user_languages.json           # Foydalanuvchilar tanlagan tillari
│   └── requirements.txt
│
├── start_all.bat                         # Bitta buyruqda Frontend + Backend + Botni ishga tushirish
├── start_frontend.bat                    # Faqat frontendni ishga tushirish
├── start_backend.bat                     # Faqat backendni ishga tushirish
└── README.md
```

---

## ⚡ O'rnatish va Ishga Tushirish (Getting Started)

### 1-usul: Bitta bosishda ishga tushirish (Windows)
Loyiha ildizidagi **`start_all.bat`** faylini ishga tushiring. Bu skript frontend va backendni avtomatik ishga tushiradi.

### 2-usul: Qo'lda ishga tushirish

#### 1. Frontendni ishga tushirish:
```bash
cd frontend
npm install
npm run dev
```
👉 Lokal havola: `http://localhost:5173`

#### 2. Backend va Telegram Botni ishga tushirish:
```bash
cd backend
python -m venv venv
venv\Scripts\activate       # Windows
pip install -r requirements.txt
alembic upgrade head        # Ma'lumotlar bazasi jadvallarini yaratish
python -m scripts.seed      # (Ixtiyoriy) 3 ta demo ustani yuklash
python -m uvicorn main:app --reload --port 8000
```
👉 API Swagger hujjati: `http://localhost:8000/docs`

##### Telegram Bot rejimlari (Webhook vs Polling)
- **Production (`BOT_MODE=webhook`, sukut bo'yicha):** FastAPI ichidagi `POST /telegram/webhook` endpointi `X-Telegram-Bot-Api-Secret-Token` (`WEBHOOK_SECRET`) sarlavhasi orqali yangilanishlarni qabul qiladi. Takroriy polling ishga tushmaydi.
- **Lokal ishlab chiqish (`BOT_MODE=polling`):** `BOT_MODE=polling` o'rnatilganda FastAPI `lifespan` ichida polling ishlaydi (yoki `uvicorn` ichida o'chirib, alohida `python run_bot.py` orqali ishga tushiring — bir vaqtning o'zida ikkita poller ishlamasligi shart).
- **Foydalanuvchi buyruqlari:** `/start` foydalanuvchini `bot_users` jadvaliga faol qilib yozadi; `/stop` ommaviy xabarnomalardan (broadcast) voz kechish imkonini beradi.

### 3-usul: Docker Compose (PostgreSQL + API)
```bash
docker compose up --build -d
docker compose exec api python -m scripts.seed
```

---

## 🔐 Xavfsizlik va Maxfiylik
- Barcha tashqi havolalar Telegram WebApp doirasida xavfsiz `openExternalUrl` moduli orqali ochiladi (`net::ERR_UNKNOWN_URL_SCHEME` xatoliklari bartaraf qilingan).
- Master Super Admin huquqi Telegram ID asosida himoyalangan (`1973875822`).
- Telefon raqamlar avtomatik tekshiruvdan o'tadi va milliy `+998` formatida saqlanadi.

---

## 👨‍💻 Muallif va Bog'lanish
- **Dasturchi:** Bobur Raximov ([@Bobur2202](https://github.com/Bobur2202))
- **Email:** raximovbobur332@gmail.com
- **Platforma:** BarberHub Live Uz

*Loyiha eng zamonaviy Full-Stack arxitekturasi, Telegram WebApp imkoniyatlari va SaaS biznes modelini namoyish etuvchi to'liq amaliy portfolio loyihasidir.*
