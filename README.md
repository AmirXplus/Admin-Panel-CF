# ⚡ Admin Panel Cloudflare

### Serverless Telegram Administration System

A serverless Telegram bot built on Cloudflare Workers for managing users, subscriptions, sellers, resellers and GitHub-based access control.

[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/docs/Web/JavaScript)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![Telegram](https://img.shields.io/badge/Telegram-Bot-26A5E4?style=for-the-badge&logo=telegram&logoColor=white)](https://telegram.org/)
[![GitHub](https://img.shields.io/badge/GitHub-API-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/)
[![D1](https://img.shields.io/badge/Cloudflare-D1-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://developers.cloudflare.com/d1/)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge&logo=opensourceinitiative&logoColor=white)](https://github.com/AmirXplus/Admin-Panel-Cloudflare/blob/main/LICENSE)

[🇬🇧 English](#-english) • [🇮🇷 فارسی](#-فارسی)

---

# 🇬🇧 English

## 📌 About

**Admin Panel Cloudflare** is a serverless Telegram administration system built to provide centralized management of users, subscriptions, sellers and resellers.

Powered by the **GitHub REST API**, the project manages remote user data across GitHub repositories, while **Cloudflare D1** stores sellers, resellers and local records and **Cloudflare KV** keeps conversation state.

The system implements role-based access control, providing dedicated management capabilities for administrators, sellers and resellers.

## ✨ Features

### 👥 User Management

- Create, edit and delete user accounts.
- View and manage registered users.
- Set and update subscription expiration dates.
- Remove expired accounts automatically with one tap.
- Browse user lists with pagination.

### 🔗 GitHub Integration

- Manage remote user data through the GitHub REST API.
- Work with `activeuser.json` and `banned.json`.
- Support dedicated repositories for sellers.
- Perform repository-based data operations.

### 🛠️ Seller Management

- Add and remove sellers.
- Assign dedicated repositories.
- Manage seller-related user accounts.
- Control seller permissions.

### 🤝 Reseller Management

- Create and remove reseller accounts.
- Configure reseller expiration dates.
- Set user creation limits.
- Apply role-based restrictions.

### 🔐 Access Control

- Separate administrator, seller and reseller permissions.
- Manage device identifiers.
- Ban and unban Device IDs.
- View registered and banned users.

### 🗄️ Database & Backup

- Cloudflare D1 (SQLite) storage.
- Persistent user, seller and reseller records.
- Daily automatic backup sent to the administrator.
- Manual backup with the `/backup` command.

### 🤖 Telegram Interface

- Interactive reply and inline keyboards.
- Dedicated administration menus.
- Paginated user management.
- Role-based management interface.

## 🧰 Tech Stack

| Technology | Purpose |
| ---------- | ------- |
| ![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black) | Core application |
| ![Workers](https://img.shields.io/badge/Cloudflare_Workers-F38020?style=flat&logo=cloudflare&logoColor=white) | Serverless runtime |
| ![Telegram](https://img.shields.io/badge/Telegram_Bot_API-26A5E4?style=flat&logo=telegram&logoColor=white) | Telegram Bot API (webhook) |
| ![D1](https://img.shields.io/badge/Cloudflare_D1-003B57?style=flat&logo=sqlite&logoColor=white) | Database |
| ![KV](https://img.shields.io/badge/Cloudflare_KV-F38020?style=flat&logo=cloudflare&logoColor=white) | Conversation state |
| ![GitHub](https://img.shields.io/badge/GitHub_REST_API-181717?style=flat&logo=github&logoColor=white) | Remote data management |

## 📂 Project Structure

```
Admin-Panel-Cloudflare/
│
├── src/
│   └── index.js
├── schema.sql
├── wrangler.toml
├── package.json
├── .dev.vars.example
├── README.md
├── LICENSE
└── .gitignore
```

> Local files such as `.dev.vars`, `.wrangler/` and database backups are ignored by Git.

## ⚙️ Requirements

- Node.js 18+
- Cloudflare Account (Workers, D1 and KV)
- Telegram Bot Token
- Telegram Administrator ID
- GitHub Account
- GitHub Personal Access Token

## 🚀 Installation

**1. Clone the repository**

```
git clone https://github.com/AmirXplus/Admin-Panel-Cloudflare.git
cd Admin-Panel-Cloudflare
npm install
```

**2. Create the D1 database and the KV namespace**

```
npx wrangler d1 create admin-panel-bot-db
npx wrangler kv namespace create KV
```

Copy the returned IDs into `wrangler.toml` (`database_id` and `id`).

**3. Create the tables**

```
npm run db:init
```

**4. Set the secrets**

```
npx wrangler secret put BOT_TOKEN
npx wrangler secret put ADMIN_ID
npx wrangler secret put GITHUB_OWNER
npx wrangler secret put GITHUB_TOKEN
npx wrangler secret put WEBHOOK_SECRET
```

**5. Deploy**

```
npm run deploy
```

**6. Set the Telegram webhook**

```
curl "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook" \
  -d "url=https://<YOUR_WORKER>.workers.dev" \
  -d "secret_token=<WEBHOOK_SECRET>"
```

Then open the bot in Telegram and send `/start`.

## 🔒 Security

- Never expose your Telegram bot token.
- Keep GitHub access tokens private.
- Use only the permissions required by the application.
- Always set a `WEBHOOK_SECRET`; requests without it are rejected.
- Avoid committing sensitive user information.
- Keep `.dev.vars`, backups and credentials out of public repositories.

## 📜 License

Distributed under the **MIT License**.

See the [LICENSE](https://github.com/AmirXplus/Admin-Panel-Cloudflare/blob/main/LICENSE) file for more information.

---

# 🇮🇷 فارسی

## 📌 درباره پروژه

**Admin Panel Cloudflare** یک سیستم مدیریتی سرورلس مبتنی بر تلگرام و Cloudflare Workers است که با هدف مدیریت متمرکز کاربران، اشتراک‌ها، فروشندگان و ریسلرها توسعه داده شده است.

این پروژه با استفاده از **GitHub REST API** اطلاعات کاربران را در ریپازیتوری‌های گیت‌هاب مدیریت می‌کند؛ اطلاعات فروشندگان، ریسلرها و رکوردهای محلی در **Cloudflare D1** و وضعیت مکالمه در **Cloudflare KV** ذخیره می‌شود.

سیستم دارای ساختار سطح‌بندی دسترسی است و امکانات مدیریتی مجزایی برای ادمین، فروشنده و ریسلر ارائه می‌دهد.

## ✨ امکانات

### 👥 مدیریت کاربران

- ساخت، ویرایش و حذف حساب کاربران
- مشاهده و مدیریت کاربران ثبت‌شده
- تعیین و ویرایش تاریخ انقضای اشتراک
- حذف کاربران منقضی‌شده تنها با یک دکمه
- نمایش صفحه‌بندی‌شده فهرست کاربران

### 🔗 اتصال به GitHub

- مدیریت اطلاعات کاربران از طریق GitHub REST API
- کار با فایل‌های `activeuser.json` و `banned.json`
- پشتیبانی از ریپازیتوری اختصاصی فروشندگان
- انجام عملیات مدیریت اطلاعات در ریپازیتوری‌ها

### 🛠️ مدیریت فروشندگان

- افزودن و حذف فروشنده
- اختصاص ریپازیتوری اختصاصی
- مدیریت کاربران مربوط به فروشندگان
- کنترل سطح دسترسی فروشندگان

### 🤝 مدیریت ریسلرها

- ساخت و حذف حساب ریسلر
- تعیین تاریخ انقضای ریسلر
- تعیین محدودیت ساخت کاربران
- اعمال محدودیت بر اساس سطح دسترسی

### 🔐 کنترل دسترسی

- تفکیک سطح دسترسی ادمین، فروشنده و ریسلر
- مدیریت شناسه دستگاه‌ها
- بن و آن‌بن Device ID
- مشاهده فهرست کاربران و کاربران مسدودشده

### 🗄️ پایگاه داده و بکاپ

- ذخیره‌سازی اطلاعات با Cloudflare D1 (SQLite)
- نگهداری اطلاعات کاربران، فروشندگان و ریسلرها
- بکاپ خودکار روزانه برای ادمین
- بکاپ دستی با دستور `/backup`

### 🤖 رابط کاربری تلگرام

- کیبوردهای تعاملی (Reply و Inline)
- بخش‌های مدیریتی مجزا
- صفحه‌بندی فهرست کاربران
- رابط مدیریتی مبتنی بر سطح دسترسی

## 🧰 فناوری‌های استفاده‌شده

| فناوری | کاربرد |
| ------ | ------ |
| ![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black) | هسته اصلی برنامه |
| ![Workers](https://img.shields.io/badge/Cloudflare_Workers-F38020?style=flat&logo=cloudflare&logoColor=white) | اجرای سرورلس |
| ![Telegram](https://img.shields.io/badge/Telegram_Bot_API-26A5E4?style=flat&logo=telegram&logoColor=white) | ارتباط با تلگرام (وبهوک) |
| ![D1](https://img.shields.io/badge/Cloudflare_D1-003B57?style=flat&logo=sqlite&logoColor=white) | پایگاه داده |
| ![KV](https://img.shields.io/badge/Cloudflare_KV-F38020?style=flat&logo=cloudflare&logoColor=white) | ذخیره وضعیت مکالمه |
| ![GitHub](https://img.shields.io/badge/GitHub_REST_API-181717?style=flat&logo=github&logoColor=white) | مدیریت اطلاعات آنلاین |

## 📂 ساختار پروژه

```
Admin-Panel-Cloudflare/
│
├── src/
│   └── index.js
├── schema.sql
├── wrangler.toml
├── package.json
├── .dev.vars.example
├── README.md
├── LICENSE
└── .gitignore
```

> فایل‌های محلی مانند `.dev.vars`، پوشه `.wrangler/` و بکاپ‌های دیتابیس توسط Git نادیده گرفته می‌شوند.

## ⚙️ پیش‌نیازها

- Node.js نسخه 18 یا جدیدتر
- حساب Cloudflare (Workers، D1 و KV)
- توکن ربات تلگرام
- شناسه عددی ادمین
- حساب GitHub
- توکن GitHub با دسترسی‌های موردنیاز

## 🚀 نصب و راه‌اندازی

**۱. دریافت پروژه**

```
git clone https://github.com/AmirXplus/Admin-Panel-Cloudflare.git
cd Admin-Panel-Cloudflare
npm install
```

**۲. ساخت دیتابیس D1 و فضای KV**

```
npx wrangler d1 create admin-panel-bot-db
npx wrangler kv namespace create KV
```

شناسه‌های دریافتی را در فایل `wrangler.toml` قرار دهید (`database_id` و `id`).

**۳. ساخت جدول‌ها**

```
npm run db:init
```

**۴. تنظیم متغیرهای محرمانه**

```
npx wrangler secret put BOT_TOKEN
npx wrangler secret put ADMIN_ID
npx wrangler secret put GITHUB_OWNER
npx wrangler secret put GITHUB_TOKEN
npx wrangler secret put WEBHOOK_SECRET
```

**۵. دیپلوی**

```
npm run deploy
```

**۶. تنظیم وبهوک تلگرام**

```
curl "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook" \
  -d "url=https://<YOUR_WORKER>.workers.dev" \
  -d "secret_token=<WEBHOOK_SECRET>"
```

سپس ربات را در تلگرام باز کنید و `/start` را ارسال کنید.

## 🔒 نکات امنیتی

- توکن ربات تلگرام را در اختیار دیگران قرار ندهید.
- توکن دسترسی GitHub را محرمانه نگه دارید.
- فقط مجوزهای موردنیاز برنامه را به توکن GitHub اختصاص دهید.
- حتماً `WEBHOOK_SECRET` را تنظیم کنید؛ درخواست‌های بدون آن رد می‌شوند.
- اطلاعات حساس کاربران را در ریپازیتوری عمومی منتشر نکنید.
- فایل `.dev.vars`، بکاپ‌ها و اطلاعات محرمانه را از Git خارج نگه دارید.

## 📜 لایسنس

این پروژه تحت مجوز **MIT License** منتشر شده است.

برای مشاهده جزئیات، فایل [LICENSE](https://github.com/AmirXplus/Admin-Panel-Cloudflare/blob/main/LICENSE) را مطالعه کنید.

---

### ⚡ Admin Panel Cloudflare

**Developed by [AmirXplus](https://github.com/AmirXplus)**

[GitHub Repository](https://github.com/AmirXplus/Admin-Panel-Cloudflare)
