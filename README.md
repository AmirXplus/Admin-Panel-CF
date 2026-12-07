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
- Remove expired accounts with one tap.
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
- Daily automatic backup sent to the administrator (Cron Trigger).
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
| ![Cron](https://img.shields.io/badge/Cron_Triggers-F38020?style=flat&logo=cloudflare&logoColor=white) | Scheduled daily backup |
| ![GitHub](https://img.shields.io/badge/GitHub_REST_API-181717?style=flat&logo=github&logoColor=white) | Remote data management |

## 📂 Project Structure

```
Admin-Panel-Cloudflare/
│
├── src/
│   └── worker.js
├── schema.sql
├── wrangler.toml
├── package.json
├── .dev.vars.example
├── README.md
├── LICENSE
└── .gitignore
```

> Local files such as `.dev.vars`, `.wrangler/` and database backups are ignored by Git.

## ☁️ Cloudflare Resources

The names below are the ones used throughout this project. The **binding names are fixed** because the code reads `env.DB` and `env.KV`; the other names can be changed freely.

| Resource | Name | Binding / Variable | Notes |
| -------- | ---- | ------------------ | ----- |
| Worker | `admin-panel-bot` | - | Entry file: `src/worker.js` |
| D1 Database | `admin-panel-bot-db` | `DB` | Tables: `users`, `sellers`, `resellers` |
| KV Namespace | `admin-panel-bot-kv` | `KV` | Conversation state (`state:<user_id>`, expires after 1 hour) |
| Cron Trigger | `0 20 * * *` | - | Daily backup, 20:00 UTC (23:30 Tehran) |

## 🔑 Environment Variables

Add all of them as **Secrets** (`npx wrangler secret put NAME`, or Dashboard → Worker → Settings → Variables and Secrets).

| Name | Description |
| ---- | ----------- |
| `BOT_TOKEN` | Telegram bot token from [@BotFather](https://t.me/BotFather) |
| `ADMIN_ID` | Numeric Telegram ID of the administrator |
| `GITHUB_OWNER` | GitHub username or organization that owns the data repositories |
| `GITHUB_TOKEN` | GitHub Personal Access Token with **Contents: Read and write** on those repositories |
| `WEBHOOK_SECRET` | Random string (A-Z, a-z, 0-9, `_`, `-`). Must match the `secret_token` used in `setWebhook` |

## 🗄️ Database

Database name: **`admin-panel-bot-db`** (binding `DB`). The full schema is in [`schema.sql`](schema.sql).

| Table | Columns | Purpose |
| ----- | ------- | ------- |
| `users` | `id`, `username`, `key`, `device_id`, `expiry_date`, `created_at`, `created_by` | Local record of every created user |
| `sellers` | `user_id` (PK), `repo_name`, `added_by`, `added_at` | Sellers and their dedicated repository |
| `resellers` | `user_id` (PK), `expiry_date`, `max_users`, `added_by`, `added_at` | Resellers, expiry and user limit (`-1` = unlimited) |

> `repo_name` is **not** unique, so several sellers can share one repository.

## ⏰ Cron Job (Daily Backup)

The Worker exports a `scheduled()` handler. Cloudflare calls it automatically on the schedule defined in `wrangler.toml`:

```toml
[triggers]
crons = ["0 20 * * *"]
```

| Item | Value |
| ---- | ----- |
| Schedule | `0 20 * * *` → every day at 20:00 **UTC** (23:30 Tehran time) |
| Action | Dumps `users`, `sellers` and `resellers` to JSON and sends it to the admin as `backup_DD-MM-YYYY.json` |
| Recipient | The Telegram account in `ADMIN_ID` |
| Manual run | Send `/backup` to the bot (admin only) |

**Adding it from the dashboard:** Workers & Pages → your Worker → **Settings** → **Triggers** → **Cron Triggers** → **Add** → enter `0 20 * * *`.

**Changing the time:** edit the cron expression. Cloudflare cron always uses UTC.

| Expression | Runs |
| ---------- | ---- |
| `0 20 * * *` | Every day 20:00 UTC |
| `0 */6 * * *` | Every 6 hours |
| `0 0 * * 0` | Every Sunday 00:00 UTC |

**Testing locally:**

```
npm run cron:test
curl "http://localhost:8787/__scheduled?cron=0+20+*+*+*"
```

> The admin must have sent `/start` to the bot at least once, otherwise Telegram will not allow the bot to message them.

## 👤 Roles

| Role | Permissions |
| ---- | ----------- |
| 👑 Admin | Everything, including sellers and `/backup` |
| 🛠️ Seller | Users, bans, expired cleanup and his own resellers, inside his own repository |
| 🤝 Reseller | Create and list users only, limited by expiry date and `max_users` |

## 🔗 GitHub Repository Format

Each seller works on a repository (`<GITHUB_OWNER>/<repo_name>`), branch `main`, with these files at the root:

**`activeuser.json`**

```json
[
  {
    "device_id": "abc123",
    "key": "username",
    "expirydate": "30-12-2026",
    "Allowoffline": false
  }
]
```

**`banned.json`**

```json
[
  { "device_id": "abc123" }
]
```

Dates use the `DD-MM-YYYY` format, and `31-12-9999` means permanent. Missing files are created automatically on the first write.

## ⚙️ Requirements

- Node.js 18+
- Cloudflare Account (Workers, D1 and KV)
- Telegram Bot Token
- Telegram Administrator ID
- GitHub Account
- GitHub Personal Access Token

## 🚀 Installation

### Option A: Wrangler (CLI)

**1. Clone the repository**

```
git clone https://github.com/AmirXplus/Admin-Panel-Cloudflare.git
cd Admin-Panel-Cloudflare
npm install
```

**2. Create the D1 database and the KV namespace**

```
npx wrangler d1 create admin-panel-bot-db
npx wrangler kv namespace create admin-panel-bot-kv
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

**5. Deploy** (the Cron Trigger is registered automatically)

```
npm run deploy
```

### Option B: Cloudflare Dashboard (no CLI)

1. **Workers & Pages** → **Create** → **Worker** → name it `admin-panel-bot` → Deploy.
2. **Edit code** → paste the whole content of `src/worker.js` → Deploy.
3. **Storage & Databases** → **D1** → create `admin-panel-bot-db` → open **Console** → run the content of `schema.sql`.
4. **Storage & Databases** → **KV** → create `admin-panel-bot-kv`.
5. Worker → **Settings** → **Bindings** → add **D1 database** with variable name `DB`, and **KV namespace** with variable name `KV`.
6. Worker → **Settings** → **Variables and Secrets** → add the 5 secrets from the table above.
7. Worker → **Settings** → **Triggers** → **Cron Triggers** → add `0 20 * * *`.

### Set the Telegram webhook

```
curl "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook" \
  -d "url=https://<YOUR_WORKER>.<YOUR_SUBDOMAIN>.workers.dev" \
  -d "secret_token=<WEBHOOK_SECRET>"
```

Verify it with:

```
curl "https://api.telegram.org/bot<BOT_TOKEN>/getWebhookInfo"
```

Then open the bot in Telegram and send `/start`.

## 🧩 First Run

The admin (`ADMIN_ID`) works immediately. To add the first sellers, use **👤 افزودن فروشنده** in the bot, or insert them directly in the D1 console:

```sql
INSERT INTO sellers (user_id, repo_name, added_by, added_at)
VALUES (123456789, 'my-repo', YOUR_ADMIN_ID, datetime('now'));
```

## 🛠️ Troubleshooting

| Problem | Cause / Fix |
| ------- | ----------- |
| Bot does not answer | Check `getWebhookInfo`; `WEBHOOK_SECRET` must match `secret_token` exactly |
| `403 Forbidden` in logs | Missing or wrong `WEBHOOK_SECRET` |
| "قبلاً افزوده شده" for a new seller | The `user_id` already exists, or the table schema is wrong. Check logs with `npm run logs` |
| `no such table` | `schema.sql` was not executed on the **remote** database |
| Backup not received | Admin never sent `/start`, or the cron trigger is not added |
| GitHub errors on create/edit | Token lacks **Contents: Read and write**, wrong `GITHUB_OWNER`, or the branch is not `main` |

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
- بکاپ خودکار روزانه برای ادمین (Cron Trigger)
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
| ![Cron](https://img.shields.io/badge/Cron_Triggers-F38020?style=flat&logo=cloudflare&logoColor=white) | بکاپ زمان‌بندی‌شده روزانه |
| ![GitHub](https://img.shields.io/badge/GitHub_REST_API-181717?style=flat&logo=github&logoColor=white) | مدیریت اطلاعات آنلاین |

## 📂 ساختار پروژه

```
Admin-Panel-Cloudflare/
│
├── src/
│   └── worker.js
├── schema.sql
├── wrangler.toml
├── package.json
├── .dev.vars.example
├── README.md
├── LICENSE
└── .gitignore
```

> فایل‌های محلی مانند `.dev.vars`، پوشه `.wrangler/` و بکاپ‌های دیتابیس توسط Git نادیده گرفته می‌شوند.

## ☁️ منابع Cloudflare

اسم‌های جدول زیر در کل پروژه استفاده شده‌اند. **اسم Binding ها ثابت است** چون کد از `env.DB` و `env.KV` استفاده می‌کند؛ بقیه اسم‌ها آزادانه قابل تغییرند.

| منبع | اسم | Binding / متغیر | توضیح |
| ---- | --- | ---------------- | ----- |
| Worker | `admin-panel-bot` | - | فایل اصلی: `src/worker.js` |
| دیتابیس D1 | `admin-panel-bot-db` | `DB` | جدول‌ها: `users`، `sellers`، `resellers` |
| فضای KV | `admin-panel-bot-kv` | `KV` | وضعیت مکالمه (`state:<user_id>`، انقضا بعد از ۱ ساعت) |
| Cron Trigger | `0 20 * * *` | - | بکاپ روزانه، ساعت ۲۰:۰۰ UTC (۲۳:۳۰ به وقت تهران) |

## 🔑 متغیرهای محیطی

همه‌ی آن‌ها را به‌صورت **Secret** اضافه کنید (`npx wrangler secret put NAME` یا داشبورد ← Worker ← Settings ← Variables and Secrets).

| نام | توضیح |
| --- | ----- |
| `BOT_TOKEN` | توکن ربات از [@BotFather](https://t.me/BotFather) |
| `ADMIN_ID` | آیدی عددی تلگرام ادمین |
| `GITHUB_OWNER` | نام کاربری یا ارگانیزیشن گیت‌هاب صاحب ریپوها |
| `GITHUB_TOKEN` | توکن GitHub با دسترسی **Contents: Read and write** روی ریپوهای مربوطه |
| `WEBHOOK_SECRET` | یک رشته تصادفی (حروف انگلیسی، عدد، `_` و `-`). باید با `secret_token` در `setWebhook` یکی باشد |

## 🗄️ پایگاه داده

نام دیتابیس: **`admin-panel-bot-db`** (با Binding برابر `DB`). ساختار کامل در فایل [`schema.sql`](schema.sql) قرار دارد.

| جدول | ستون‌ها | کاربرد |
| ---- | ------- | ------ |
| `users` | `id`، `username`، `key`، `device_id`، `expiry_date`، `created_at`، `created_by` | رکورد محلی همه‌ی کاربران ساخته‌شده |
| `sellers` | `user_id` (کلید اصلی)، `repo_name`، `added_by`، `added_at` | فروشندگان و ریپوی اختصاصی آن‌ها |
| `resellers` | `user_id` (کلید اصلی)، `expiry_date`، `max_users`، `added_by`، `added_at` | ریسلرها، تاریخ انقضا و سقف کاربر (`-1` یعنی نامحدود) |

> ستون `repo_name` یکتا (UNIQUE) **نیست**، بنابراین چند فروشنده می‌توانند یک ریپو را به اشتراک بگذارند.

## ⏰ کرون‌جاب (بکاپ روزانه)

Worker یک تابع `scheduled()` دارد که Cloudflare طبق زمان‌بندی تعریف‌شده در `wrangler.toml` به‌صورت خودکار آن را اجرا می‌کند:

```toml
[triggers]
crons = ["0 20 * * *"]
```

| مورد | مقدار |
| ---- | ----- |
| زمان‌بندی | `0 20 * * *` ← هر روز ساعت ۲۰:۰۰ به وقت **UTC** (۲۳:۳۰ به وقت تهران) |
| کار انجام‌شده | از جدول‌های `users`، `sellers` و `resellers` فایل JSON ساخته و با نام `backup_DD-MM-YYYY.json` برای ادمین می‌فرستد |
| گیرنده | اکانت تلگرام تعریف‌شده در `ADMIN_ID` |
| اجرای دستی | ارسال `/backup` به ربات (فقط ادمین) |

**اضافه کردن از داشبورد:** Workers & Pages ← Worker شما ← **Settings** ← **Triggers** ← **Cron Triggers** ← **Add** ← مقدار `0 20 * * *` را وارد کنید.

**تغییر ساعت:** عبارت cron را عوض کنید. کرون Cloudflare همیشه بر اساس UTC است.

| عبارت | زمان اجرا |
| ----- | --------- |
| `0 20 * * *` | هر روز ساعت ۲۰:۰۰ UTC |
| `0 */6 * * *` | هر ۶ ساعت |
| `0 0 * * 0` | هر یکشنبه ساعت ۰۰:۰۰ UTC |

**تست محلی:**

```
npm run cron:test
curl "http://localhost:8787/__scheduled?cron=0+20+*+*+*"
```

> ادمین باید حداقل یک بار `/start` را برای ربات فرستاده باشد، وگرنه تلگرام اجازه ارسال پیام از طرف ربات را نمی‌دهد.

## 👤 سطح‌های دسترسی

| نقش | دسترسی‌ها |
| --- | --------- |
| 👑 ادمین | همه‌چیز، شامل فروشندگان و `/backup` |
| 🛠️ فروشنده | کاربران، بن، حذف منقضی‌ها و ریسلرهای خودش، فقط داخل ریپوی خودش |
| 🤝 ریسلر | فقط ساخت و مشاهده‌ی کاربران، با محدودیت تاریخ انقضا و `max_users` |

## 🔗 ساختار ریپوی گیت‌هاب

هر فروشنده روی یک ریپو (`<GITHUB_OWNER>/<repo_name>`) و شاخه‌ی `main` کار می‌کند و فایل‌های زیر در ریشه‌ی آن قرار دارند:

**`activeuser.json`**

```json
[
  {
    "device_id": "abc123",
    "key": "username",
    "expirydate": "30-12-2026",
    "Allowoffline": false
  }
]
```

**`banned.json`**

```json
[
  { "device_id": "abc123" }
]
```

فرمت تاریخ `DD-MM-YYYY` است و مقدار `31-12-9999` یعنی دائمی. اگر فایلی وجود نداشته باشد در اولین نوشتن خودکار ساخته می‌شود.

## ⚙️ پیش‌نیازها

- Node.js نسخه 18 یا جدیدتر
- حساب Cloudflare (Workers، D1 و KV)
- توکن ربات تلگرام
- شناسه عددی ادمین
- حساب GitHub
- توکن GitHub با دسترسی‌های موردنیاز

## 🚀 نصب و راه‌اندازی

### روش اول: Wrangler (خط فرمان)

**۱. دریافت پروژه**

```
git clone https://github.com/AmirXplus/Admin-Panel-Cloudflare.git
cd Admin-Panel-Cloudflare
npm install
```

**۲. ساخت دیتابیس D1 و فضای KV**

```
npx wrangler d1 create admin-panel-bot-db
npx wrangler kv namespace create admin-panel-bot-kv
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

**۵. دیپلوی** (کرون‌جاب هم خودکار ثبت می‌شود)

```
npm run deploy
```

### روش دوم: داشبورد Cloudflare (بدون CLI)

۱. **Workers & Pages** ← **Create** ← **Worker** ← اسم `admin-panel-bot` ← Deploy.
۲. **Edit code** ← تمام محتوای `src/worker.js` را جایگزین کنید ← Deploy.
۳. **Storage & Databases** ← **D1** ← دیتابیس `admin-panel-bot-db` را بسازید ← در **Console** محتوای `schema.sql` را اجرا کنید.
۴. **Storage & Databases** ← **KV** ← فضای `admin-panel-bot-kv` را بسازید.
۵. Worker ← **Settings** ← **Bindings** ← یک **D1 database** با نام متغیر `DB` و یک **KV namespace** با نام متغیر `KV` اضافه کنید.
۶. Worker ← **Settings** ← **Variables and Secrets** ← ۵ متغیر جدول بالا را اضافه کنید.
۷. Worker ← **Settings** ← **Triggers** ← **Cron Triggers** ← مقدار `0 20 * * *` را اضافه کنید.

### تنظیم وبهوک تلگرام

```
curl "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook" \
  -d "url=https://<YOUR_WORKER>.<YOUR_SUBDOMAIN>.workers.dev" \
  -d "secret_token=<WEBHOOK_SECRET>"
```

برای بررسی:

```
curl "https://api.telegram.org/bot<BOT_TOKEN>/getWebhookInfo"
```

سپس ربات را در تلگرام باز کنید و `/start` را ارسال کنید.

## 🧩 اولین اجرا

ادمین (`ADMIN_ID`) بلافاصله دسترسی دارد. برای افزودن اولین فروشنده‌ها از دکمه‌ی **👤 افزودن فروشنده** در ربات استفاده کنید، یا مستقیم در کنسول D1 وارد کنید:

```sql
INSERT INTO sellers (user_id, repo_name, added_by, added_at)
VALUES (123456789, 'my-repo', YOUR_ADMIN_ID, datetime('now'));
```

## 🛠️ رفع مشکل

| مشکل | علت / راه‌حل |
| ---- | ------------- |
| ربات جواب نمی‌دهد | `getWebhookInfo` را بررسی کنید؛ `WEBHOOK_SECRET` باید دقیقاً با `secret_token` یکی باشد |
| خطای `403 Forbidden` در لاگ | `WEBHOOK_SECRET` تنظیم نشده یا اشتباه است |
| پیام «قبلاً افزوده شده» برای فروشنده جدید | آیدی از قبل وجود دارد یا ساختار جدول اشتباه است. لاگ را با `npm run logs` ببینید |
| خطای `no such table` | فایل `schema.sql` روی دیتابیس **remote** اجرا نشده است |
| بکاپ نمی‌رسد | ادمین هرگز `/start` نزده، یا Cron Trigger اضافه نشده است |
| خطای GitHub هنگام ساخت یا ویرایش | توکن دسترسی **Contents: Read and write** ندارد، `GITHUB_OWNER` اشتباه است، یا شاخه `main` نیست |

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
