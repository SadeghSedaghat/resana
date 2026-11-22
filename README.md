# رسانا (Rasana)
*«یکبار ثبت، همه‌جا منتشر» — پلتفرم یکپارچه انتشار و همگام‌سازی چندکاناله فروشگاهی*

> **English Summary**: Rasana is a multi-channel Iranian e-commerce seller platform built for a 2-week MVP proof-of-capability for the Product Builder role at Amadast. A seller creates a product once (title, description, price in Toman, images) and Rasana publishes and keeps it synchronized across Digikala (ریال + review delay), Basalam (تومان + instant approval), and Divar (تومان + 30-day listing expiry). Built with Next.js 14 App Router, TypeScript, Tailwind CSS, BullMQ + Redis, PostgreSQL + Prisma, AES-256-GCM encryption, Argon2id auth, S3/MinIO storage, and Docker Compose.

---

## 🏗️ معماری سیستم (Architecture Diagram)

```mermaid
flowchart TD
    subgraph Client["رابط کاربری و کلاینت"]
        UI["وب اپلیکیشن رسانا (Next.js 14 RTL)"]
    end

    subgraph Security["لایه امنیت و دسترسی"]
        Auth["احراز هویت (Auth.js + Argon2id)"]
        DAL["لایه ایزولاسیون فروشنده (Scoped DAL)"]
        Crypto["رمزنگاری اعتبارنامه‌ها (AES-256-GCM)"]
    end

    subgraph Core["هسته برنامه و ذخیره‌سازی"]
        DB[("پایگاه داده PostgreSQL")]
        S3[("ذخیره‌سازی تصاویر S3 / MinIO")]
        Queue["صف پیام BullMQ (Redis)"]
    end

    subgraph Workers["پردازش نامتقارن و ورکر"]
        Worker["ورکر پس‌زمینه رسانا"]
        Breaker["مدار قطع‌کننده (Circuit Breaker)"]
        Retry["تلاش مجدد خودکار (Backoff)"]
    end

    subgraph Adapters["آداپتورهای فروشگاه (Channel Adapters)"]
        DK["آداپتور دیجی‌کالا (DigikalaAdapter)"]
        BS["آداپتور باسلام (BasalamAdapter)"]
        DV["آداپتور دیوار (DivarAdapter)"]
    end

    subgraph Markets["مارکت‌پلیس‌ها (شبیه‌ساز هوشمند)"]
        MockDK["دیجی‌کالا (ریال، حداقل ۳ عکس، صف بازبینی)"]
        MockBS["باسلام (تومان، تایید آنی)"]
        MockDV["دیوار (تومان، انقضای ۳۰ روزه)"]
    end

    UI --> Auth
    UI --> DAL
    DAL --> DB
    UI --> S3
    DAL --> Queue
    Queue --> Worker
    Worker --> Breaker
    Breaker --> Retry
    Worker --> DK & BS & DV
    DK --> MockDK
    BS --> MockBS
    DV --> MockDV
```

---

## 🚀 راه‌اندازی سریع با یک دستور (One-Command Setup)

تمامی اجزای سیستم (پایگاه‌داده PostgreSQL، صف Redis، استوریج MinIO، ورکر و وب اپلیکیشن) به صورت یکپارچه در `docker-compose.yml` پیکربندی شده‌اند:

```bash
docker compose up --build
```

پس از بالا آمدن کانتینرها، پایگاه داده به صورت خودکار **مایگریشن و داده‌های اولیه (Seed)** را دریافت کرده و در آدرس زیر در دسترس خواهد بود:

👉 **آدرس پنل رسانا**: [http://localhost:3000](http://localhost:3000)

---

## 🔑 مشخصات ورود به حساب دمو (Demo Credentials)

یک حساب کاربری پیش‌فرض همراه با ۷ کالای واقعی با وضعیت‌های ترکیبی (فعال، در انتظار بررسی، رد شده و خطا) از قبل در سیستم بارگذاری شده است:

* **آدرس ایمیل**: `demo@rasana.local`
* **رمز عبور**: `RasanaDemo@2025!`

*(در صفحه لاگین یک دکمه «تکمیل خودکار دمو» تعبیه شده است که بدون نیاز به تایپ، این مشخصات را وارد می‌کند)*

---

## 🎨 راهنمای تغییر تم و تطبیق با هویت بصری آمدست (How to Retheme)

سامانه رسانا بر پایه **Design Tokens** طراحی شده است تا در کمتر از ۲ دقیقه به پالت رنگی هر برندی (از جمله [amadast.com](https://amadast.com)) تغییر یابد.
کافیست فایل [apps/web/app/globals.css](file:///d:/progrram/resana/apps/web/app/globals.css) را باز کرده و مقادیر بلوک **BRAND TOKENS** را ویرایش کنید:

```css
/* ==========================================================================
   BRAND TOKENS (Amadast / Rasana Design System)
   ========================================================================== */
:root {
  --primary: 221 83% 53%;             /* رنگ اصلی برند رسانا / آمدست */
  --primary-foreground: 210 40% 98%;

  --background: 210 20% 98%;          /* پس‌زمینه نرم و چشم‌نواز */
  --foreground: 222 47% 11%;          /* رنگ نوشته‌ها با کنتراست بالا */

  --card: 0 0% 100%;                  /* رنگ کارت‌ها */
  --radius: 0.625rem;                 /* شعاع گوشه‌ها (۱۰ پیکسل) */

  --success: 142 71% 45%;             /* سبز: وضعیت کالاهای LIVE */
  --warning: 38 92% 50%;              /* کهربایی: وضعیت PENDING_REVIEW */
  --destructive: 0 84% 60%;           /* قرمز: کالاهای REJECTED یا FAILED */
}
```

---

## 🔌 نحوه اتصال آداپتورهای رسمی در محیط پروداکشن (Swap Mock for Real)

سامانه رسانا از الگوی **Channel Adapter** پیروی می‌کند. هسته نرم‌افزار تنها این رابط استاندارد را می‌شناسد:

```typescript
interface ChannelAdapter {
  authenticate(account: ChannelAccountPayload): Promise<AuthResult>;
  refreshToken(account: ChannelAccountPayload): Promise<void>;
  createListing(product: ProductPayload): Promise<ListingResult>;
  updateListing(channelListingId: string, changes: Partial<ProductPayload>): Promise<ListingResult>;
  updatePrice(channelListingId: string, priceToman: number): Promise<ListingResult>;
  uploadImages(images: ImageInput[]): Promise<string[]>;
  getListingStatus(channelListingId: string): Promise<ListingStatus>;
  validate(product: ProductPayload): ValidationResult;
}
```

برای اتصال به API‌های رسمی در آینده:
1. متغیر محیطی `MARKETPLACE_MODE=real` را در `.env` قرار دهید.
2. در کلاس‌های `DigikalaAdapter`، `BasalamAdapter` و `DivarAdapter` در مسیر `packages/adapters/src/adapters/`، بخش‌های مشخص شده با کامنت `// TODO:` را با اندپوینت‌های رسمی جایگزین نمایید.

---

## 🧪 اجرای آزمون‌های خودکار (Automated Tests)

تست‌های واحد با استفاده از Vitest با سرعت بالا اجرا می‌شوند:

```bash
pnpm test
```

موارد پوشش داده شده در تست‌ها:
1. **ایزولاسیون قطعی مستاجران (Tenant Isolation)**: اثبات عدم امکان دسترسی یا دستکاری کالاهای فروشنده الف توسط فروشنده ب (دفع IDOR).
2. **رمزنگاری دوطرفه AES-256-GCM**: تست رفت‌وبرگشت رمزنگاری و اعتبارسنجی تگ احراز اصالت.
3. **قواعد اعتبارسنجی کانال‌ها**: سقف عنوان دیجی‌کالا (۱۰۰)، دیوار (۷۰)، حداقل ۳ تصویر دیجی‌کالا، عبارات ممنوعه و محدوده قیمت.
4. **تبدیل ارز**: فرمول تبدیل تومان به ریال (دیجی‌کالا) و تومان (باسلام و دیوار).
5. **رفتار ورکر صف و مدار قطع‌کننده (Circuit Breaker)**: تست شکست متوالی و Idempotency.

---

## 📦 اسکریپت‌های پروژه (Scripts)

* `pnpm dev`: اجرای همزمان وب و ورکر در محیط لوکال
* `pnpm build`: کامپایل تایپ‌اسکریپت و بیلد Next.js
* `pnpm test`: اجرای کلیه آزمون‌های Vitest
* `pnpm db:migrate`: اعمال مایگریشن دیتابیس
* `pnpm db:seed`: بازنشانی و بارگذاری داده‌های اولیه دمو
* `pnpm demo`: دستور تک‌خطی برای آماده‌سازی فوری محیط آزمون
