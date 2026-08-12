# باشگاه من — Gym Tracker

نرم‌افزار دسکتاپ ویندوز برای مدیریت حضور و غیاب، ثبت تمرینات و مشاهده پیشرفت — کاملاً آفلاین.

## فناوری‌ها

- Electron + Vite + React + TypeScript
- Tailwind CSS (تم Dark/Light)
- SQLite محلی با `sql.js` (بدون وابستگی native)
- Recharts برای نمودارها
- jsPDF برای خروجی گزارش
- تقویم شمسی با `jalaali-js`
- فونت Vazirmatn (آفلاین از طریق `@fontsource/vazirmatn`)

## اجرای توسعه

```bash
npm install
npm run dev
```

## ساخت نصب‌کننده ویندوز

```bash
npm run build
```

خروجی در پوشه `release` (مثلاً `GymTracker-1.0.0-Setup.exe`).

اگر دانلود از GitHub قطع شد، اسکریپت بیلد به‌صورت خودکار از آینه `npmmirror` و Electron محلی (`node_modules/electron/dist`) استفاده می‌کند.

فقط پوشه بدون نصب‌کننده:

```bash
npm run build:dir
```

## داده‌ها

پایگاه‌داده SQLite در مسیر `userData` اپلیکیشن ویندوز ذخیره می‌شود (معمولاً `%APPDATA%/gym-tracker/gym-tracker.sqlite`).
