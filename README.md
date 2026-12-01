# رسانا (Rasana) — پلتفرم مدیریت یکپارچه چندمارکت‌پلیسی
*Manage your entire marketplace operation from one intelligent workspace.*

**رسانا (Rasana)** یک پلتفرم چندمستاجره (Multi-Tenant) مبتنی بر معماری Modular Monolith است که به فروشندگان آنلاین کمک می‌کند محصولات، سفارشات، ورود/خروج CSV و Excel، تولید محتوای هوشمند و همگام‌سازی خودکار با مارکت‌پلیس‌ها (**باسلام**، **دیوار**، **دیجی‌کالا** و **فروشگاه دستی**) را از یک پنل فارسی RTL با طراحی مدرن تیره مدیریت کنند.

> **تاکید بر شفافیت شبیه‌سازی**: در این نسخه MVP، آداپتورهای باسلام، دیوار و دیجی‌کالا به صورت **Demo / Mock Integration** پیاده‌سازی شده‌اند و هیچ ادعای اتصال واقعی به حساب تجاری این پلتفرم‌ها وجود ندارد.

---

## 🏗️ معماری سیستم و نمودارها

مستندات کامل معماری، تصمیمات طراحی دیتابیس، نمودار ERD و جریان آداپتورها در [docs/ARCHITECTURE.md](file:///d:/progrram/resana/docs/ARCHITECTURE.md) موجود است.

```mermaid
flowchart TD
    UI["Next.js 14 App Router (RTL Dark SaaS)"] --> API["REST API + RBAC + CSRF + Rate Limiter"]
    API --> DAL["Scoped DAL (Strict organizationId Isolation)"]
    DAL --> DB[("PostgreSQL + Prisma / Local JSON Store")]
    API --> AI["AIProvider (OpenAI-Compatible / Demo Mode)"]
    API --> Queue["BullMQ + Redis (or Local Fallback Processor)"]
    Queue --> Worker["Sync Processor + Exponential Backoff + Circuit Breaker"]
    Worker --> Providers["MarketplaceProvider Adapter Layer"]
    Providers --> BS["BasalamMockProvider (Demo)"]
    Providers --> DV["DivarMockProvider (Demo)"]
    Providers --> DK["DigikalaMockProvider (Demo)"]
    Providers --> MN["ManualProvider (Local)"]
```

---

## 🚀 راه‌اندازی سریع

### روش ۱: اجرای محلی بدون وابستگی خارجی (Zero-Dependency Local Mode)
پروژه به صورت پیش‌فرض با `DATABASE_DRIVER=memory` و ذخیره‌سازی پایدار در `data/resana-db.json` اجرا می‌شود:

```bash
pnpm install
pnpm db:generate
pnpm dev
```

سپس وارد آدرس زیر شوید:
- پنل وب رسانا: [http://localhost:3000](http://localhost:3000)
- مستندات تعاملی Swagger / OpenAPI: [http://localhost:3000/api-docs](http://localhost:3000/api-docs)

### روش ۲: اجرا با Docker Compose (PostgreSQL + Redis + MinIO)

```bash
docker compose up --build
```

---

## 🔑 حساب‌های آزمایشی دمو (Demo Credentials)

| نقش | ایمیل | رمز عبور | سازمان |
| :--- | :--- | :--- | :--- |
| **Owner (مالک)** | `demo@rasana.local` | `RasanaDemo@2025!` | فروشگاه الکترونیک رسانا (+ گالری آوا) |
| **Operator (اپراتور)** | `operator@rasana.local` | `RasanaOp@2025!` | فروشگاه الکترونیک رسانا |
| **Viewer (فقط خواندنی)** | `viewer@rasana.local` | `RasanaView@2025!` | فروشگاه الکترونیک رسانا |
| **Other Tenant (سازمان مجزا)** | `other@rasana.local` | `RasanaOther@2025!` | فروشگاه دیجیتال پارس |

---

## 🧪 اجرای تست‌ها و بیلد

```bash
pnpm test
pnpm build
```

## 📦 اسکریپت‌های اصلی

- `pnpm dev`: اجرای همزمان وب و ورکر
- `pnpm build`: بیلد کامل workspace
- `pnpm test`: اجرای تمام تست‌های واحد و یکپارچه‌سازی Vitest
- `pnpm db:generate`: تولید کلاینت Prisma
- `pnpm db:migrate`: اعمال مایگریشن PostgreSQL
- `pnpm db:seed`: بارگذاری داده‌های دمو
