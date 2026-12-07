// Admin Panel Cloudflare | Cloudflare Worker (D1 + KV) | single-file build
// Secrets: BOT_TOKEN, ADMIN_ID, GITHUB_OWNER, GITHUB_TOKEN, WEBHOOK_SECRET

// ================================================================
// DB HELPERS (D1)
// ================================================================
async function addUser(DB, username, key, device_id, expiry_date, created_by) {
  try {
    await DB.prepare(
      `INSERT INTO users (username, key, device_id, expiry_date, created_at, created_by) VALUES (?, ?, ?, ?, ?, ?)`
    ).bind(username, key, device_id, expiry_date, new Date().toISOString(), created_by).run();
    return true;
  } catch (e) { console.error('addUser error:', e); return false; }
}

async function deleteUser(DB, key) {
  const r = await DB.prepare(`DELETE FROM users WHERE key = ?`).bind(key).run();
  return r.meta.changes > 0;
}

async function getUserCountByCreator(DB, created_by) {
  const r = await DB.prepare(`SELECT COUNT(*) as cnt FROM users WHERE created_by = ?`).bind(created_by).first();
  return r?.cnt ?? 0;
}

async function updateUserExpiry(DB, key, expiry_date) {
  const r = await DB.prepare(`UPDATE users SET expiry_date = ? WHERE key = ?`).bind(expiry_date, key).run();
  return r.meta.changes > 0;
}

async function updateUserDeviceId(DB, key, device_id) {
  const r = await DB.prepare(`UPDATE users SET device_id = ? WHERE key = ?`).bind(device_id, key).run();
  return r.meta.changes > 0;
}

async function deleteUsersByCreator(DB, created_by) {
  await DB.prepare(`DELETE FROM users WHERE created_by = ?`).bind(created_by).run();
}

async function addSeller(DB, user_id, repo_name, added_by) {
  try {
    await DB.prepare(
      `INSERT INTO sellers (user_id, repo_name, added_by, added_at) VALUES (?, ?, ?, ?)`
    ).bind(user_id, repo_name, added_by, new Date().toISOString()).run();
    return true;
  } catch (e) { console.error('addSeller error:', e); return false; }
}

async function isSeller(DB, user_id) {
  const r = await DB.prepare(`SELECT 1 FROM sellers WHERE user_id = ?`).bind(user_id).first();
  return !!r;
}

async function getAllSellers(DB) {
  const r = await DB.prepare(`SELECT user_id, repo_name FROM sellers`).all();
  return r.results;
}

async function deleteSeller(DB, user_id) {
  const r = await DB.prepare(`DELETE FROM sellers WHERE user_id = ?`).bind(user_id).run();
  return r.meta.changes > 0;
}

async function getSellerById(DB, user_id) {
  return DB.prepare(`SELECT * FROM sellers WHERE user_id = ?`).bind(user_id).first();
}

async function getSellerRepo(DB, user_id) {
  const r = await DB.prepare(`SELECT repo_name FROM sellers WHERE user_id = ?`).bind(user_id).first();
  return r?.repo_name ?? null;
}

const PERMANENT_WORDS = ['دائمی', 'permanent', 'daai', 'daem', 'نامحدود'];

async function addReseller(DB, user_id, expiry_date, max_users, added_by) {
  try {
    const exp = PERMANENT_WORDS.includes(expiry_date.toLowerCase()) ? '31-12-9999' : expiry_date;
    await DB.prepare(
      `INSERT INTO resellers (user_id, expiry_date, max_users, added_by, added_at) VALUES (?, ?, ?, ?, ?)`
    ).bind(user_id, exp, max_users, added_by, new Date().toISOString()).run();
    return true;
  } catch (e) { console.error('addReseller error:', e); return false; }
}

async function isReseller(DB, user_id) {
  const r = await DB.prepare(`SELECT 1 FROM resellers WHERE user_id = ?`).bind(user_id).first();
  return !!r;
}

async function getAllResellers(DB) {
  const r = await DB.prepare(`SELECT user_id, expiry_date, max_users FROM resellers`).all();
  return r.results;
}

async function deleteReseller(DB, user_id) {
  const r = await DB.prepare(`DELETE FROM resellers WHERE user_id = ?`).bind(user_id).run();
  return r.meta.changes > 0;
}

async function getResellerById(DB, user_id) {
  return DB.prepare(`SELECT * FROM resellers WHERE user_id = ?`).bind(user_id).first();
}

async function getResellerMaxUsers(DB, user_id) {
  const r = await DB.prepare(`SELECT max_users FROM resellers WHERE user_id = ?`).bind(user_id).first();
  return r?.max_users ?? null;
}

async function getResellerExpiry(DB, user_id) {
  const r = await DB.prepare(`SELECT expiry_date FROM resellers WHERE user_id = ?`).bind(user_id).first();
  return r?.expiry_date ?? null;
}

async function getResellerAddedBy(DB, user_id) {
  const r = await DB.prepare(`SELECT added_by FROM resellers WHERE user_id = ?`).bind(user_id).first();
  return r?.added_by ?? null;
}

async function getResellersByAddedBy(DB, added_by) {
  const r = await DB.prepare(`SELECT user_id, expiry_date, max_users FROM resellers WHERE added_by = ?`).bind(added_by).all();
  return r.results;
}

async function dumpDatabase(DB) {
  const [users, sellers, resellers] = await Promise.all([
    DB.prepare('SELECT * FROM users ORDER BY created_at DESC').all(),
    DB.prepare('SELECT * FROM sellers ORDER BY added_at DESC').all(),
    DB.prepare('SELECT * FROM resellers ORDER BY added_at DESC').all(),
  ]);
  return {
    exported_at: new Date().toISOString(),
    users: users.results,
    sellers: sellers.results,
    resellers: resellers.results,
    stats: {
      users_count: users.results.length,
      sellers_count: sellers.results.length,
      resellers_count: resellers.results.length,
    },
  };
}

// ================================================================
// GITHUB HELPERS
// ================================================================
const GH_BRANCH = 'main';

function b64encode(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function b64decode(str) {
  const binary = atob(str.replace(/\n/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

async function ghRequest(url, method, data, token) {
  const headers = {
    'Accept': 'application/vnd.github+json',
    'Authorization': `token ${token}`,
    'Content-Type': 'application/json',
    'User-Agent': 'admin-panel-bot',
  };
  const opts = { method, headers };
  if (data) opts.body = JSON.stringify(data);
  try {
    return await fetch(url, opts);
  } catch (e) { console.error('ghRequest error:', e); return null; }
}

async function ghGetFile(owner, repo, path, token) {
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${path}?ref=${GH_BRANCH}`;
  const r = await ghRequest(url, 'GET', null, token);
  if (!r) return { data: null, sha: null, status: 0 };
  if (r.status === 404) return { data: [], sha: null, status: 404 };
  if (r.status === 200) {
    const json = await r.json();
    const raw = json.content ? b64decode(json.content) : '[]';
    try {
      return { data: JSON.parse(raw.trim() || '[]'), sha: json.sha, status: 200 };
    } catch {
      return { data: [], sha: json.sha, status: 200 };
    }
  }
  return { data: null, sha: null, status: r.status };
}

async function ghSaveFile(owner, repo, path, data, sha, msg, token) {
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${path}`;
  const payload = {
    message: msg,
    content: b64encode(JSON.stringify(data, null, 2)),
    branch: GH_BRANCH,
  };
  if (sha) payload.sha = sha;
  const r = await ghRequest(url, 'PUT', payload, token);
  return !!r && (r.status === 200 || r.status === 201);
}

async function getActiveUsers(owner, repo, token) {
  return ghGetFile(owner, repo, 'activeuser.json', token);
}

async function addAccountToGithub(owner, repo, key, device_id, hours, token) {
  const { data, sha } = await getActiveUsers(owner, repo, token);
  if (data === null) return { ok: false, reason: 'read' };

  const now = new Date();
  let expiry = '31-12-9999';
  if (hours) {
    const d = new Date(now.getTime() + hours * 3600000);
    expiry = `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
  }

  for (const e of data) {
    if (String(e.key).toLowerCase() === key.toLowerCase()) return { ok: false, reason: 'duplicate' };
  }

  data.push({ device_id, key, expirydate: expiry, Allowoffline: false });
  const ok = await ghSaveFile(owner, repo, 'activeuser.json', data, sha, `Add ${key}`, token);
  return ok ? { ok: true, expiry } : { ok: false, reason: 'write' };
}

async function deleteUserFromGithub(owner, repo, key, token) {
  const { data, sha } = await getActiveUsers(owner, repo, token);
  if (!data) return false;
  const newData = data.filter(u => u.key !== key);
  if (newData.length === data.length) return false;
  return ghSaveFile(owner, repo, 'activeuser.json', newData, sha, `Delete ${key}`, token);
}

async function updateUserInGithub(owner, repo, key, updates, token) {
  const { data, sha } = await getActiveUsers(owner, repo, token);
  if (!data) return false;
  let found = false;
  const newData = data.map(u => {
    if (u.key === key) { found = true; return { ...u, ...updates }; }
    return u;
  });
  if (!found) return false;
  return ghSaveFile(owner, repo, 'activeuser.json', newData, sha, `Update ${key}`, token);
}

async function getGithubUsersList(owner, repo, token) {
  const { data } = await getActiveUsers(owner, repo, token);
  if (!data) return [];
  return data.map(u => ({ key: u.key, expiry: u.expirydate, device_id: u.device_id }));
}

async function removeExpiredFromRepo(owner, repo, token) {
  const { data, sha } = await getActiveUsers(owner, repo, token);
  if (!data || data.length === 0) return { removed: 0, keys: [] };

  const now = new Date();
  const kept = [], removed = [];
  for (const u of data) {
    if (!u.expirydate || u.expirydate === '31-12-9999') { kept.push(u); continue; }
    const [d, m, y] = u.expirydate.split('-').map(Number);
    if (new Date(y, m - 1, d) < now) removed.push(u.key);
    else kept.push(u);
  }

  if (removed.length === 0) return { removed: 0, keys: [] };
  await ghSaveFile(owner, repo, 'activeuser.json', kept, sha, `Remove ${removed.length} expired users`, token);
  return { removed: removed.length, keys: removed };
}

async function getBannedList(owner, repo, token) {
  const { data, sha } = await ghGetFile(owner, repo, 'banned.json', token);
  return { list: data, sha };
}

async function banDevice(owner, repo, device_id, token) {
  const { list, sha } = await getBannedList(owner, repo, token);
  if (list === null) return { ok: false, msg: 'خطا در دریافت فایل banned.json' };
  if (list.some(i => i.device_id === device_id)) return { ok: false, msg: 'این دستگاه قبلاً بن شده است' };
  list.push({ device_id });
  const ok = await ghSaveFile(owner, repo, 'banned.json', list, sha, `Ban: ${device_id}`, token);
  return ok ? { ok: true, msg: `✅ دستگاه با Device ID: ${device_id} بن شد` } : { ok: false, msg: 'خطا در ذخیره فایل banned.json' };
}

async function unbanDevice(owner, repo, device_id, token) {
  const { list, sha } = await getBannedList(owner, repo, token);
  if (!list || list.length === 0) return { ok: false, msg: 'فایل banned.json خالی است' };
  const newList = list.filter(i => i.device_id !== device_id);
  if (newList.length === list.length) return { ok: false, msg: 'این Device ID در لیست بن یافت نشد' };
  const ok = await ghSaveFile(owner, repo, 'banned.json', newList, sha, `Unban: ${device_id}`, token);
  return ok ? { ok: true, msg: `✅ بن دستگاه ${device_id} برداشته شد` } : { ok: false, msg: 'خطا در ذخیره فایل banned.json' };
}

// ================================================================
// TELEGRAM HELPERS
// ================================================================
async function tgCall(method, body, token) {
  const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return r.json();
}

async function sendMessage(chat_id, text, token, extra = {}) {
  return tgCall('sendMessage', { chat_id, text, parse_mode: 'HTML', ...extra }, token);
}

async function editMessage(chat_id, message_id, text, token, extra = {}) {
  return tgCall('editMessageText', { chat_id, message_id, text, parse_mode: 'HTML', ...extra }, token);
}

async function deleteMessage(chat_id, message_id, token) {
  return tgCall('deleteMessage', { chat_id, message_id }, token);
}

async function answerCallback(callback_query_id, text, token) {
  return tgCall('answerCallbackQuery', { callback_query_id, text }, token);
}

async function sendDocument(chat_id, filename, content, caption, token) {
  const blob = new Blob([content], { type: 'application/octet-stream' });
  const form = new FormData();
  form.append('chat_id', String(chat_id));
  form.append('caption', caption || '');
  form.append('parse_mode', 'HTML');
  form.append('document', blob, filename);
  const r = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, {
    method: 'POST',
    body: form,
  });
  return r.json();
}

function replyKeyboard(rows) {
  return { keyboard: rows.map(row => row.map(text => ({ text }))), resize_keyboard: true };
}

function buildPaginationKeyboard(current, total, prefix) {
  if (total <= 1) {
    return { inline_keyboard: [[{ text: '🔙 بازگشت', callback_data: 'back_to_main' }]] };
  }
  const toShow = new Set([1, total]);
  for (let i = Math.max(1, current - 2); i <= Math.min(total, current + 2); i++) toShow.add(i);
  const sorted = [...toShow].sort((a, b) => a - b);
  const withDots = [];
  for (let i = 0; i < sorted.length; i++) {
    withDots.push(sorted[i]);
    if (i < sorted.length - 1 && sorted[i + 1] - sorted[i] > 1) withDots.push('...');
  }
  const pageButtons = withDots.map(p =>
    p === '...' ? { text: '...', callback_data: 'noop' }
    : p === current ? { text: `• ${p} •`, callback_data: `${prefix}_${p}` }
    : { text: String(p), callback_data: `${prefix}_${p}` }
  );
  const nav = [
    current > 1 ? { text: '◀️', callback_data: `${prefix}_${current - 1}` } : { text: ' ', callback_data: 'noop' },
    { text: '🔙 بازگشت', callback_data: 'back_to_main' },
    current < total ? { text: '▶️', callback_data: `${prefix}_${current + 1}` } : { text: ' ', callback_data: 'noop' },
  ];
  const rows = [];
  if (pageButtons.length <= 8) rows.push(pageButtons);
  else {
    const half = Math.ceil(pageButtons.length / 2);
    rows.push(pageButtons.slice(0, half));
    rows.push(pageButtons.slice(half));
  }
  rows.push(nav);
  return { inline_keyboard: rows };
}

// ================================================================
// UTILS
// ================================================================
function calculateExpiry(input) {
  const lc = input.toLowerCase().trim();
  if (PERMANENT_WORDS.includes(lc)) return '31-12-9999';
  const days = parseInt(lc, 10);
  if (isNaN(days) || days <= 0) return null;
  const d = new Date(Date.now() + days * 86400000);
  return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
}

function calculateMaxUsers(input) {
  const lc = input.toLowerCase().trim();
  if (PERMANENT_WORDS.includes(lc)) return -1;
  const n = parseInt(lc, 10);
  if (isNaN(n) || n <= 0) return null;
  return n;
}

function formatExpiry(s) {
  return s === '31-12-9999' ? 'دائمی' : (s || 'نامشخص');
}

function isExpiredDate(expiry_str) {
  if (!expiry_str || expiry_str === '31-12-9999') return false;
  const [d, m, y] = expiry_str.split('-').map(Number);
  return new Date(y, m - 1, d) < new Date();
}

async function getRole(DB, user_id, admin_id) {
  if (user_id === admin_id) return 'admin';
  if (await isSeller(DB, user_id)) return 'seller';
  if (await isReseller(DB, user_id)) return 'reseller';
  return null;
}

// Admin uses the default repo (change DEFAULT_REPO to your own repository name)
const DEFAULT_REPO = 'TempKey';

async function getUserRepo(DB, user_id, admin_id) {
  if (user_id === admin_id) return DEFAULT_REPO;
  if (await isSeller(DB, user_id)) return getSellerRepo(DB, user_id);
  if (await isReseller(DB, user_id)) {
    const added_by = await getResellerAddedBy(DB, user_id);
    if (added_by) return getUserRepo(DB, added_by, admin_id);
    return DEFAULT_REPO;
  }
  return null;
}

async function canResellerCreateMore(DB, user_id, admin_id) {
  if (user_id === admin_id) return { ok: true };
  const expiry = await getResellerExpiry(DB, user_id);
  if (expiry && isExpiredDate(expiry)) return { ok: false, msg: '❌ تاریخ انقضای ریسلر شما گذشته است' };
  const max = await getResellerMaxUsers(DB, user_id);
  if (max === -1) return { ok: true };
  const count = await getUserCountByCreator(DB, user_id);
  if (count < max) return { ok: true };
  return { ok: false, msg: `❌ شما به حداکثر تعداد کاربران (${max}) رسیده‌اید` };
}

function paginate(list, page = 1, per_page = 10) {
  const total = list.length;
  const pages = Math.ceil(total / per_page) || 1;
  const p = Math.min(Math.max(page, 1), pages);
  return { items: list.slice((p - 1) * per_page, p * per_page), total_pages: pages, total, page: p };
}

function formatUsersList(users, page, total_pages, total) {
  if (!users.length) return '📭 هیچ کاربری وجود ندارد';
  let out = `📋 لیست کاربران - صفحه ${page} از ${total_pages}\n📊 تعداد کل: ${total}\n\n`;
  const start = (page - 1) * 10 + 1;
  users.forEach(({ key, expiry, device_id }, i) => {
    out += `${start + i}. 🔑 کلید: <code>${key}</code>\n`;
    out += `   🆔 Device ID: <code>${device_id || 'نامشخص'}</code>\n`;
    out += `   📅 انقضا: ${formatExpiry(expiry)}\n   ---\n`;
  });
  return out;
}

function formatBannedList(items, page, total_pages, total) {
  if (!items.length) return '📭 هیچ کاربر بن شده‌ای وجود ندارد';
  let out = `🚫 لیست بن شده‌ها - صفحه ${page} از ${total_pages}\n📊 تعداد کل: ${total}\n\n`;
  const start = (page - 1) * 10 + 1;
  items.forEach((item, i) => {
    out += `${start + i}. 🆔 Device ID: <code>${item.device_id || 'نامشخص'}</code>\n   ---\n`;
  });
  return out;
}

// ================================================================
// BACKUP
// ================================================================
function dateParts() {
  const now = new Date();
  const dateStr = `${String(now.getDate()).padStart(2, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}-${now.getFullYear()}`;
  const timeStr = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
  return { dateStr, timeStr };
}

async function sendDailyBackup(env) {
  try {
    const dump = await dumpDatabase(env.DB);
    const json = JSON.stringify(dump, null, 2);
    const { dateStr } = dateParts();
    const caption =
      `🗄 <b>بکاپ خودکار روزانه</b>\n📅 تاریخ: ${dateStr}\n` +
      `👥 کاربران: ${dump.stats.users_count}\n👤 فروشندگان: ${dump.stats.sellers_count}\n🤝 ریسلرها: ${dump.stats.resellers_count}`;
    await sendDocument(Number(env.ADMIN_ID), `backup_${dateStr}.json`, json, caption, env.BOT_TOKEN);
  } catch (e) { console.error('sendDailyBackup error:', e); }
}

async function handleBackupCommand(chat_id, user_id, env) {
  if (Number(user_id) !== Number(env.ADMIN_ID)) {
    await sendMessage(chat_id, '🚫 دسترسی ندارید', env.BOT_TOKEN);
    return;
  }
  const proc = await sendMessage(chat_id, '🔄 در حال تهیه بکاپ...', env.BOT_TOKEN);
  try {
    const dump = await dumpDatabase(env.DB);
    const json = JSON.stringify(dump, null, 2);
    const { dateStr, timeStr } = dateParts();
    const caption =
      `🗄 <b>بکاپ دستی</b>\n📅 تاریخ: ${dateStr} | ⏰ ساعت: ${timeStr.slice(0, 2)}:${timeStr.slice(2)}\n` +
      `👥 کاربران: ${dump.stats.users_count}\n👤 فروشندگان: ${dump.stats.sellers_count}\n🤝 ریسلرها: ${dump.stats.resellers_count}`;
    if (proc?.result?.message_id) await deleteMessage(chat_id, proc.result.message_id, env.BOT_TOKEN);
    await sendDocument(chat_id, `backup_${dateStr}_${timeStr}.json`, json, caption, env.BOT_TOKEN);
  } catch (e) {
    console.error('handleBackupCommand error:', e);
    await sendMessage(chat_id, '❌ خطا در تهیه بکاپ', env.BOT_TOKEN);
  }
}

// ================================================================
// STATE (KV)
// ================================================================
async function getState(KV, user_id) {
  const raw = await KV.get(`state:${user_id}`);
  return raw ? JSON.parse(raw) : null;
}

async function setState(KV, user_id, state) {
  await KV.put(`state:${user_id}`, JSON.stringify(state), { expirationTtl: 3600 });
}

async function clearState(KV, user_id) {
  await KV.delete(`state:${user_id}`);
}

// ================================================================
// MENUS
// ================================================================
function mainMenu(role) {
  if (role === 'admin') {
    return replyKeyboard([
      ['🗑️ حذف کاربر', '✏️ ویرایش کاربر', '➕ ساخت کاربر'],
      ['📋 مشاهده لیست کاربران'],
      ['✅ حذف بن کاربر', '🚫 بن کردن کاربر'],
      ['📋 لیست بن شده‌ها'],
      ['🗑️ حذف ریسلر', '🤝 افزودن ریسلر'],
      ['📋 مشاهده ریسلرها'],
      ['🗑️ حذف فروشنده', '👤 افزودن فروشنده'],
      ['📋 مشاهده فروشندگان'],
      ['🗑️ حذف کاربران منقضی شده'],
    ]);
  }
  if (role === 'seller') {
    return replyKeyboard([
      ['🗑️ حذف کاربر', '✏️ ویرایش کاربر', '➕ ساخت کاربر'],
      ['📋 مشاهده لیست کاربران'],
      ['✅ حذف بن کاربر', '🚫 بن کردن کاربر'],
      ['📋 لیست بن شده‌ها'],
      ['🗑️ حذف ریسلر', '🤝 افزودن ریسلر'],
      ['📋 مشاهده ریسلرها'],
      ['🗑️ حذف کاربران منقضی شده'],
    ]);
  }
  return replyKeyboard([['➕ ساخت کاربر', '📋 مشاهده لیست کاربران']]);
}

function backKeyboard() {
  return replyKeyboard([['🔙 بازگشت به منوی اصلی']]);
}

// ================================================================
// MAIN UPDATE HANDLER
// ================================================================
async function handleUpdate(update, env) {
  const ADMIN_ID = Number(env.ADMIN_ID);
  const GH_OWNER = env.GITHUB_OWNER;
  const GH_TOKEN = env.GITHUB_TOKEN;

  if (update.callback_query) {
    await handleCallback(update.callback_query, env, ADMIN_ID, GH_OWNER, GH_TOKEN);
    return;
  }

  if (!update.message) return;
  const msg = update.message;
  const chat_id = msg.chat.id;
  const user_id = msg.from.id;
  const text = msg.text || '';

  if (text === '/start') {
    await clearState(env.KV, user_id);
    const role = await getRole(env.DB, user_id, ADMIN_ID);
    if (!role) { await sendMessage(chat_id, '🚫 دسترسی ندارید', env.BOT_TOKEN); return; }
    await sendMessage(chat_id, '🔐 به پنل ادمین خوش آمدید\nلطفاً یک گزینه انتخاب کنید:', env.BOT_TOKEN, { reply_markup: mainMenu(role) });
    return;
  }

  if (text === '/backup') {
    await handleBackupCommand(chat_id, user_id, env);
    return;
  }

  if (text === '🔙 بازگشت به منوی اصلی') {
    await clearState(env.KV, user_id);
    const role = await getRole(env.DB, user_id, ADMIN_ID);
    if (!role) { await sendMessage(chat_id, '🚫 دسترسی ندارید', env.BOT_TOKEN); return; }
    await sendMessage(chat_id, '🔐 منوی اصلی:', env.BOT_TOKEN, { reply_markup: mainMenu(role) });
    return;
  }

  const role = await getRole(env.DB, user_id, ADMIN_ID);
  if (!role) { await sendMessage(chat_id, '🚫 دسترسی ندارید', env.BOT_TOKEN); return; }

  const state = await getState(env.KV, user_id);
  if (state) {
    await handleStateInput(msg, state, role, env, ADMIN_ID, GH_OWNER, GH_TOKEN);
    return;
  }

  await handleMenuButton(msg, role, env, ADMIN_ID, GH_OWNER, GH_TOKEN);
}

// ================================================================
// MENU BUTTONS
// ================================================================
async function handleMenuButton(msg, role, env, ADMIN_ID, GH_OWNER, GH_TOKEN) {
  const chat_id = msg.chat.id;
  const user_id = msg.from.id;
  const text = msg.text || '';
  const isAdmin = role === 'admin';
  const isSel = role === 'seller';
  const isRes = role === 'reseller';

  if (text === '➕ ساخت کاربر') {
    if (isRes) {
      const { ok, msg: errMsg } = await canResellerCreateMore(env.DB, user_id, ADMIN_ID);
      if (!ok) { await sendMessage(chat_id, errMsg, env.BOT_TOKEN); return; }
    }
    const repo = await getUserRepo(env.DB, user_id, ADMIN_ID);
    if (!repo) { await sendMessage(chat_id, '❌ ریپوزیتوری برای شما تنظیم نشده است', env.BOT_TOKEN); return; }
    await setState(env.KV, user_id, { step: 'create_key', repo });
    await sendMessage(chat_id, '👤 لطفاً نام کاربری (کلید) را وارد کنید:', env.BOT_TOKEN, { reply_markup: backKeyboard() });
    return;
  }

  if (text === '📋 مشاهده لیست کاربران') {
    const repo = await getUserRepo(env.DB, user_id, ADMIN_ID);
    if (!repo) { await sendMessage(chat_id, '❌ ریپوزیتوری برای شما تنظیم نشده است', env.BOT_TOKEN); return; }
    const users = await getGithubUsersList(GH_OWNER, repo, GH_TOKEN);
    const { items, total_pages, total, page } = paginate(users, 1);
    const txt = formatUsersList(items, page, total_pages, total);
    await sendMessage(chat_id, txt, env.BOT_TOKEN,
      total_pages > 1 ? { reply_markup: buildPaginationKeyboard(1, total_pages, 'users_page') } : {});
    return;
  }

  if (text === '🗑️ حذف کاربر') {
    if (isRes) { await sendMessage(chat_id, '🚫 ریسلرها اجازه حذف کاربر ندارند', env.BOT_TOKEN); return; }
    await setState(env.KV, user_id, { step: 'delete_user' });
    await sendMessage(chat_id, '🗑️ لطفاً کلید کاربر مورد نظر را وارد کنید:', env.BOT_TOKEN, { reply_markup: backKeyboard() });
    return;
  }

  if (text === '✏️ ویرایش کاربر') {
    if (isRes) { await sendMessage(chat_id, '🚫 ریسلرها اجازه ویرایش کاربر ندارند', env.BOT_TOKEN); return; }
    await setState(env.KV, user_id, { step: 'edit_find_user' });
    await sendMessage(chat_id, '✏️ لطفاً کلید کاربری که می‌خواهید ویرایش کنید را وارد کنید:', env.BOT_TOKEN, { reply_markup: backKeyboard() });
    return;
  }

  if (text === '🚫 بن کردن کاربر') {
    if (!isAdmin && !isSel) { await sendMessage(chat_id, '🚫 دسترسی ندارید', env.BOT_TOKEN); return; }
    const repo = await getUserRepo(env.DB, user_id, ADMIN_ID);
    await setState(env.KV, user_id, { step: 'ban_device', repo });
    await sendMessage(chat_id, '🚫 لطفاً Device ID کاربر مورد نظر برای بن کردن را وارد کنید:', env.BOT_TOKEN, { reply_markup: backKeyboard() });
    return;
  }

  if (text === '✅ حذف بن کاربر') {
    if (!isAdmin && !isSel) { await sendMessage(chat_id, '🚫 دسترسی ندارید', env.BOT_TOKEN); return; }
    const repo = await getUserRepo(env.DB, user_id, ADMIN_ID);
    await setState(env.KV, user_id, { step: 'unban_device', repo });
    await sendMessage(chat_id, '✅ لطفاً Device ID کاربر مورد نظر برای حذف بن را وارد کنید:', env.BOT_TOKEN, { reply_markup: backKeyboard() });
    return;
  }

  if (text === '📋 لیست بن شده‌ها') {
    if (!isAdmin && !isSel) { await sendMessage(chat_id, '🚫 دسترسی ندارید', env.BOT_TOKEN); return; }
    const repo = await getUserRepo(env.DB, user_id, ADMIN_ID);
    const proc = await sendMessage(chat_id, '🔄 در حال دریافت لیست...', env.BOT_TOKEN);
    const { list } = await getBannedList(GH_OWNER, repo, GH_TOKEN);
    if (proc?.result?.message_id) await deleteMessage(chat_id, proc.result.message_id, env.BOT_TOKEN);
    if (!list || !list.length) { await sendMessage(chat_id, '📭 هیچ کاربر بن شده‌ای وجود ندارد', env.BOT_TOKEN); return; }
    const { items, total_pages, total, page } = paginate(list, 1);
    await sendMessage(chat_id, formatBannedList(items, page, total_pages, total), env.BOT_TOKEN,
      { reply_markup: buildPaginationKeyboard(1, total_pages, 'banned_page') });
    return;
  }

  if (text === '🤝 افزودن ریسلر') {
    if (!isAdmin && !isSel) { await sendMessage(chat_id, '🚫 دسترسی ندارید', env.BOT_TOKEN); return; }
    await setState(env.KV, user_id, { step: 'add_reseller_id' });
    await sendMessage(chat_id, '🆔 لطفاً ایدی عددی ریسلر را وارد کنید:', env.BOT_TOKEN, { reply_markup: backKeyboard() });
    return;
  }

  if (text === '📋 مشاهده ریسلرها') {
    if (!isAdmin && !isSel) { await sendMessage(chat_id, '🚫 دسترسی ندارید', env.BOT_TOKEN); return; }
    const list = isSel ? await getResellersByAddedBy(env.DB, user_id) : await getAllResellers(env.DB);
    if (!list.length) { await sendMessage(chat_id, '📭 هیچ ریسلری وجود ندارد', env.BOT_TOKEN); return; }
    let out = '📋 لیست ریسلرها:\n\n';
    for (const r of list) {
      const count = await getUserCountByCreator(env.DB, r.user_id);
      const repo = await getUserRepo(env.DB, r.user_id, ADMIN_ID);
      out += `🆔 ایدی: ${r.user_id}\n📅 انقضا: ${formatExpiry(r.expiry_date)}\n👥 حداکثر: ${r.max_users === -1 ? 'نامحدود' : r.max_users}\n📊 ساخته شده: ${count}\n📁 ریپو: ${repo}\n---\n`;
    }
    out += `\n📊 تعداد کل: ${list.length} ریسلر`;
    await sendMessage(chat_id, out, env.BOT_TOKEN);
    return;
  }

  if (text === '🗑️ حذف ریسلر') {
    if (!isAdmin && !isSel) { await sendMessage(chat_id, '🚫 دسترسی ندارید', env.BOT_TOKEN); return; }
    await setState(env.KV, user_id, { step: 'delete_reseller_id' });
    await sendMessage(chat_id, '🗑️ لطفاً ایدی عددی ریسلری که می‌خواهید حذف کنید را وارد کنید:', env.BOT_TOKEN, { reply_markup: backKeyboard() });
    return;
  }

  if (text === '👤 افزودن فروشنده') {
    if (!isAdmin) { await sendMessage(chat_id, '🚫 دسترسی ندارید', env.BOT_TOKEN); return; }
    await setState(env.KV, user_id, { step: 'add_seller_id' });
    await sendMessage(chat_id, '🆔 لطفاً ایدی عددی فروشنده را وارد کنید:', env.BOT_TOKEN, { reply_markup: backKeyboard() });
    return;
  }

  if (text === '📋 مشاهده فروشندگان') {
    if (!isAdmin) { await sendMessage(chat_id, '🚫 دسترسی ندارید', env.BOT_TOKEN); return; }
    const sellers = await getAllSellers(env.DB);
    if (!sellers.length) { await sendMessage(chat_id, '📭 هیچ فروشنده‌ای وجود ندارد', env.BOT_TOKEN); return; }
    let out = '📋 لیست فروشندگان:\n\n';
    for (const s of sellers) out += `🆔 ایدی: ${s.user_id}\n📁 ریپو: ${s.repo_name}\n---\n`;
    out += `\n📊 تعداد کل: ${sellers.length} فروشنده`;
    await sendMessage(chat_id, out, env.BOT_TOKEN);
    return;
  }

  if (text === '🗑️ حذف فروشنده') {
    if (!isAdmin) { await sendMessage(chat_id, '🚫 دسترسی ندارید', env.BOT_TOKEN); return; }
    await setState(env.KV, user_id, { step: 'delete_seller_id' });
    await sendMessage(chat_id, '🗑️ لطفاً ایدی عددی فروشنده‌ای که می‌خواهید حذف کنید را وارد کنید:', env.BOT_TOKEN, { reply_markup: backKeyboard() });
    return;
  }

  if (text === '🗑️ حذف کاربران منقضی شده') {
    if (!isAdmin && !isSel) { await sendMessage(chat_id, '🚫 دسترسی ندارید', env.BOT_TOKEN); return; }
    const repo = await getUserRepo(env.DB, user_id, ADMIN_ID);
    if (!repo) { await sendMessage(chat_id, '❌ ریپوزیتوری برای شما تنظیم نشده است', env.BOT_TOKEN); return; }
    const proc = await sendMessage(chat_id, '🔄 در حال بررسی و حذف کاربران منقضی شده...', env.BOT_TOKEN);
    const { removed, keys } = await removeExpiredFromRepo(GH_OWNER, repo, GH_TOKEN);
    if (proc?.result?.message_id) await deleteMessage(chat_id, proc.result.message_id, env.BOT_TOKEN);
    if (removed > 0) {
      let out = `✅ حذف کاربران منقضی شده تکمیل شد\n\n📁 ریپو: ${repo}\n🗑️ تعداد حذف شده: ${removed}\n`;
      out += `🔑 کلیدها: ${keys.slice(0, 5).join(', ')}${keys.length > 5 ? ` و ${keys.length - 5} کاربر دیگر` : ''}`;
      await sendMessage(chat_id, out, env.BOT_TOKEN);
    } else {
      await sendMessage(chat_id, '✅ هیچ کاربر منقضی شده‌ای یافت نشد', env.BOT_TOKEN);
    }
    return;
  }

  await sendMessage(chat_id, 'لطفاً از منوی زیر استفاده کنید', env.BOT_TOKEN);
}

// ================================================================
// STATE MACHINE
// ================================================================
async function handleStateInput(msg, state, role, env, ADMIN_ID, GH_OWNER, GH_TOKEN) {
  const chat_id = msg.chat.id;
  const user_id = msg.from.id;
  const text = msg.text || '';
  const isSel = role === 'seller';

  const goHome = async () => {
    await clearState(env.KV, user_id);
    await sendMessage(chat_id, '🔐 منوی اصلی:', env.BOT_TOKEN, { reply_markup: mainMenu(role) });
  };

  switch (state.step) {

    case 'create_key': {
      const key = text.trim();
      const users = await getGithubUsersList(GH_OWNER, state.repo, GH_TOKEN);
      if (users.some(u => u.key === key)) {
        await sendMessage(chat_id, '❌ این کلید قبلاً در ریپوزیتوری استفاده شده است', env.BOT_TOKEN, { reply_markup: backKeyboard() });
        return;
      }
      await setState(env.KV, user_id, { ...state, step: 'create_expiry', key });
      await sendMessage(chat_id, '📅 لطفاً مدت زمان اشتراک را وارد کنید:\nمثال: 30 (برای 30 روز)\nیا بنویسید: دائمی', env.BOT_TOKEN, { reply_markup: backKeyboard() });
      return;
    }

    case 'create_expiry': {
      const expiry = calculateExpiry(text.trim());
      if (!expiry) { await sendMessage(chat_id, '❌ لطفاً یک عدد معتبر یا "دائمی" وارد کنید', env.BOT_TOKEN, { reply_markup: backKeyboard() }); return; }
      let hours = null;
      if (expiry !== '31-12-9999') { const days = parseInt(text.trim(), 10); if (!isNaN(days)) hours = days * 24; }
      await setState(env.KV, user_id, { ...state, step: 'create_device_id', expiry, hours });
      await sendMessage(chat_id, '🆔 لطفاً Device ID را وارد کنید:', env.BOT_TOKEN, { reply_markup: backKeyboard() });
      return;
    }

    case 'create_device_id': {
      const device_id = text.trim();
      const result = await addAccountToGithub(GH_OWNER, state.repo, state.key, device_id, state.hours, GH_TOKEN);
      if (result.ok) {
        await addUser(env.DB, state.key, state.key, device_id, state.expiry, user_id);
        let out = `✅ کاربر با موفقیت ساخته شد\n\n🔑 کلید: <code>${state.key}</code>\n🆔 Device ID: <code>${device_id}</code>\n📅 انقضا: ${formatExpiry(state.expiry)}`;
        if (role === 'reseller') {
          const max = await getResellerMaxUsers(env.DB, user_id);
          const count = await getUserCountByCreator(env.DB, user_id);
          if (max !== -1) out += `\n\n📊 وضعیت: ${count}/${max}`;
        }
        await sendMessage(chat_id, out, env.BOT_TOKEN);
      } else {
        const errs = { duplicate: 'این کلید قبلاً استفاده شده است', read: 'خطا در خواندن از گیت‌هاب', write: 'خطا در نوشتن در گیت‌هاب' };
        await sendMessage(chat_id, `❌ ${errs[result.reason] || 'خطا در ذخیره‌سازی'}`, env.BOT_TOKEN);
      }
      await goHome(); return;
    }

    case 'delete_user': {
      const key = text.trim();
      const repo = await getUserRepo(env.DB, user_id, ADMIN_ID);
      const ghDel = await deleteUserFromGithub(GH_OWNER, repo, key, GH_TOKEN);
      const dbDel = await deleteUser(env.DB, key);
      if (ghDel) await sendMessage(chat_id, `✅ کاربر با کلید <code>${key}</code> حذف شد`, env.BOT_TOKEN);
      else if (dbDel) await sendMessage(chat_id, `✅ کاربر <code>${key}</code> از دیتابیس حذف شد`, env.BOT_TOKEN);
      else await sendMessage(chat_id, `❌ کاربر با کلید <code>${key}</code> یافت نشد`, env.BOT_TOKEN);
      await goHome(); return;
    }

    case 'edit_find_user': {
      const key = text.trim();
      const repo = await getUserRepo(env.DB, user_id, ADMIN_ID);
      const users = await getGithubUsersList(GH_OWNER, repo, GH_TOKEN);
      const found = users.find(u => u.key === key);
      if (!found) { await sendMessage(chat_id, `❌ کاربر با کلید <code>${key}</code> یافت نشد`, env.BOT_TOKEN); await goHome(); return; }
      await setState(env.KV, user_id, { ...state, step: 'edit_choice', key, repo, current_expiry: found.expiry, current_device_id: found.device_id });
      await sendMessage(chat_id,
        `✏️ ویرایش کاربر: <code>${key}</code>\n📅 انقضای فعلی: ${formatExpiry(found.expiry)}\n🆔 Device ID فعلی: <code>${found.device_id || 'نامشخص'}</code>\n\nلطفاً گزینه مورد نظر را انتخاب کنید:`,
        env.BOT_TOKEN, { reply_markup: replyKeyboard([['📅 ویرایش تاریخ انقضا', '🆔 ویرایش Device ID'], ['🔙 بازگشت به منوی اصلی']]) });
      return;
    }

    case 'edit_choice': {
      if (text === '📅 ویرایش تاریخ انقضا') {
        await setState(env.KV, user_id, { ...state, step: 'edit_new_expiry' });
        await sendMessage(chat_id, `✏️ انقضای فعلی: ${formatExpiry(state.current_expiry)}\nلطفاً مدت زمان جدید را وارد کنید (مثال: 30 یا دائمی):`, env.BOT_TOKEN, { reply_markup: backKeyboard() });
      } else if (text === '🆔 ویرایش Device ID') {
        await setState(env.KV, user_id, { ...state, step: 'edit_new_device_id' });
        await sendMessage(chat_id, `✏️ Device ID فعلی: <code>${state.current_device_id || 'نامشخص'}</code>\nلطفاً Device ID جدید را وارد کنید:`, env.BOT_TOKEN, { reply_markup: backKeyboard() });
      }
      return;
    }

    case 'edit_new_expiry': {
      const expiry = calculateExpiry(text.trim());
      if (!expiry) { await sendMessage(chat_id, '❌ لطفاً یک عدد معتبر یا "دائمی" وارد کنید', env.BOT_TOKEN, { reply_markup: backKeyboard() }); return; }
      const ok = await updateUserInGithub(GH_OWNER, state.repo, state.key, { expirydate: expiry }, GH_TOKEN);
      if (ok) { await updateUserExpiry(env.DB, state.key, expiry); await sendMessage(chat_id, `✅ کاربر ویرایش شد\n\n🔑 کلید: <code>${state.key}</code>\n📅 انقضای جدید: ${formatExpiry(expiry)}`, env.BOT_TOKEN); }
      else await sendMessage(chat_id, '❌ خطا در ویرایش کاربر در گیت‌هاب', env.BOT_TOKEN);
      await goHome(); return;
    }

    case 'edit_new_device_id': {
      const new_did = text.trim();
      const ok = await updateUserInGithub(GH_OWNER, state.repo, state.key, { device_id: new_did }, GH_TOKEN);
      if (ok) { await updateUserDeviceId(env.DB, state.key, new_did); await sendMessage(chat_id, `✅ کاربر ویرایش شد\n\n🔑 کلید: <code>${state.key}</code>\n🆔 Device ID جدید: <code>${new_did}</code>`, env.BOT_TOKEN); }
      else await sendMessage(chat_id, '❌ خطا در ویرایش کاربر در گیت‌هاب', env.BOT_TOKEN);
      await goHome(); return;
    }

    case 'ban_device': {
      const proc = await sendMessage(chat_id, '🔄 در حال بن کردن کاربر...', env.BOT_TOKEN);
      const result = await banDevice(GH_OWNER, state.repo, text.trim(), GH_TOKEN);
      if (proc?.result?.message_id) await deleteMessage(chat_id, proc.result.message_id, env.BOT_TOKEN);
      await sendMessage(chat_id, result.msg, env.BOT_TOKEN);
      await goHome(); return;
    }

    case 'unban_device': {
      const proc = await sendMessage(chat_id, '🔄 در حال حذف بن کاربر...', env.BOT_TOKEN);
      const result = await unbanDevice(GH_OWNER, state.repo, text.trim(), GH_TOKEN);
      if (proc?.result?.message_id) await deleteMessage(chat_id, proc.result.message_id, env.BOT_TOKEN);
      await sendMessage(chat_id, result.msg, env.BOT_TOKEN);
      await goHome(); return;
    }

    case 'add_reseller_id': {
      const rid = parseInt(text.trim(), 10);
      if (isNaN(rid)) { await sendMessage(chat_id, '❌ لطفاً یک عدد معتبر وارد کنید:', env.BOT_TOKEN, { reply_markup: backKeyboard() }); return; }
      if (rid === user_id) { await sendMessage(chat_id, '❌ نمی‌توانید خودتان را به عنوان ریسلر اضافه کنید', env.BOT_TOKEN); await goHome(); return; }
      await setState(env.KV, user_id, { ...state, step: 'add_reseller_expiry', reseller_id: rid });
      await sendMessage(chat_id, '📅 لطفاً مدت زمان ریسلر را وارد کنید:\nمثال: 30 (برای 30 روز)\nیا بنویسید: دائمی', env.BOT_TOKEN, { reply_markup: backKeyboard() });
      return;
    }

    case 'add_reseller_expiry': {
      const expiry = calculateExpiry(text.trim());
      if (!expiry) { await sendMessage(chat_id, '❌ لطفاً یک عدد معتبر یا "دائمی" وارد کنید', env.BOT_TOKEN, { reply_markup: backKeyboard() }); return; }
      await setState(env.KV, user_id, { ...state, step: 'add_reseller_max', expiry });
      await sendMessage(chat_id, '👥 لطفاً حداکثر تعداد کاربران مجاز را وارد کنید:\nمثال: 30\nیا بنویسید: دائمی (نامحدود)', env.BOT_TOKEN, { reply_markup: backKeyboard() });
      return;
    }

    case 'add_reseller_max': {
      const max = calculateMaxUsers(text.trim());
      if (max === null) { await sendMessage(chat_id, '❌ لطفاً یک عدد معتبر یا "دائمی" وارد کنید', env.BOT_TOKEN, { reply_markup: backKeyboard() }); return; }
      const ok = await addReseller(env.DB, state.reseller_id, state.expiry, max, user_id);
      if (ok) {
        const admin_repo = await getUserRepo(env.DB, user_id, ADMIN_ID);
        const max_txt = max === -1 ? 'نامحدود' : String(max);
        await sendMessage(chat_id, `✅ ریسلر با موفقیت افزوده شد\n🆔 ایدی: ${state.reseller_id}\n📅 انقضا: ${formatExpiry(state.expiry)}\n👥 حداکثر کاربر: ${max_txt}\n📁 ریپو: ${admin_repo}`, env.BOT_TOKEN);
        try { await sendMessage(state.reseller_id, `🎉 شما به عنوان ریسلر افزوده شدید!\n\n📅 انقضا: ${formatExpiry(state.expiry)}\n👥 حداکثر کاربر: ${max_txt}\n📁 ریپو: ${admin_repo}\n🔐 اکنون می‌توانید از پنل ادمین استفاده کنید.`, env.BOT_TOKEN); } catch {}
      } else { await sendMessage(chat_id, '❌ این ریسلر قبلاً افزوده شده است', env.BOT_TOKEN); }
      await goHome(); return;
    }

    case 'delete_reseller_id': {
      const rid = parseInt(text.trim(), 10);
      if (isNaN(rid)) { await sendMessage(chat_id, '❌ لطفاً یک عدد معتبر وارد کنید:', env.BOT_TOKEN, { reply_markup: backKeyboard() }); return; }
      const reseller = await getResellerById(env.DB, rid);
      if (!reseller) { await sendMessage(chat_id, `❌ ریسلر با ایدی ${rid} یافت نشد`, env.BOT_TOKEN); await goHome(); return; }
      if (isSel && reseller.added_by !== user_id) { await sendMessage(chat_id, '❌ شما فقط می‌توانید ریسلرهای خودتان را حذف کنید', env.BOT_TOKEN); await goHome(); return; }
      await deleteReseller(env.DB, rid);
      await deleteUsersByCreator(env.DB, rid);
      await sendMessage(chat_id, `✅ ریسلر با ایدی ${rid} با موفقیت حذف شد`, env.BOT_TOKEN);
      try { await sendMessage(rid, '🚫 دسترسی شما به پنل ادمین حذف شد.', env.BOT_TOKEN); } catch {}
      await goHome(); return;
    }

    case 'add_seller_id': {
      const sid = parseInt(text.trim(), 10);
      if (isNaN(sid)) { await sendMessage(chat_id, '❌ لطفاً یک عدد معتبر وارد کنید:', env.BOT_TOKEN, { reply_markup: backKeyboard() }); return; }
      if (sid === user_id) { await sendMessage(chat_id, '❌ نمی‌توانید خودتان را به عنوان فروشنده اضافه کنید', env.BOT_TOKEN); await goHome(); return; }
      await setState(env.KV, user_id, { ...state, step: 'add_seller_repo', seller_id: sid });
      await sendMessage(chat_id, '📁 لطفاً نام ریپوزیتوری را وارد کنید:', env.BOT_TOKEN, { reply_markup: backKeyboard() });
      return;
    }

    case 'add_seller_repo': {
      const repo = text.trim();
      const ok = await addSeller(env.DB, state.seller_id, repo, user_id);
      if (ok) {
        await sendMessage(chat_id, `✅ فروشنده با موفقیت افزوده شد\n🆔 ایدی: ${state.seller_id}\n📁 ریپو: ${repo}`, env.BOT_TOKEN);
        try { await sendMessage(state.seller_id, `🎉 شما به عنوان فروشنده افزوده شدید!\n\n📁 ریپوزیتوری: ${repo}\n🔐 اکنون می‌توانید از پنل ادمین استفاده کنید.`, env.BOT_TOKEN); } catch {}
      } else { await sendMessage(chat_id, '❌ این فروشنده قبلاً افزوده شده است', env.BOT_TOKEN); }
      await goHome(); return;
    }

    case 'delete_seller_id': {
      const sid = parseInt(text.trim(), 10);
      if (isNaN(sid)) { await sendMessage(chat_id, '❌ لطفاً یک عدد معتبر وارد کنید:', env.BOT_TOKEN, { reply_markup: backKeyboard() }); return; }
      const seller = await getSellerById(env.DB, sid);
      if (!seller) { await sendMessage(chat_id, `❌ فروشنده با ایدی ${sid} یافت نشد`, env.BOT_TOKEN); await goHome(); return; }
      await deleteSeller(env.DB, sid);
      await sendMessage(chat_id, `✅ فروشنده با ایدی ${sid} با موفقیت حذف شد`, env.BOT_TOKEN);
      try { await sendMessage(sid, '🚫 دسترسی شما به پنل ادمین حذف شد.', env.BOT_TOKEN); } catch {}
      await goHome(); return;
    }

    default: await clearState(env.KV, user_id);
  }
}

// ================================================================
// CALLBACK HANDLER
// ================================================================
async function handleCallback(call, env, ADMIN_ID, GH_OWNER, GH_TOKEN) {
  const user_id = call.from.id;
  const chat_id = call.message.chat.id;
  const msg_id = call.message.message_id;
  const data = call.data;

  const role = await getRole(env.DB, user_id, ADMIN_ID);
  if (!role) { await answerCallback(call.id, '🚫 دسترسی ندارید', env.BOT_TOKEN); return; }

  if (data === 'noop') { await answerCallback(call.id, '', env.BOT_TOKEN); return; }

  if (data === 'back_to_main') {
    await answerCallback(call.id, '', env.BOT_TOKEN);
    await deleteMessage(chat_id, msg_id, env.BOT_TOKEN);
    await sendMessage(chat_id, '🔐 منوی اصلی:', env.BOT_TOKEN, { reply_markup: mainMenu(role) });
    return;
  }

  if (data.startsWith('users_page_')) {
    const page = parseInt(data.split('_')[2], 10);
    const repo = await getUserRepo(env.DB, user_id, ADMIN_ID);
    if (!repo) { await answerCallback(call.id, '❌ ریپو تنظیم نشده', env.BOT_TOKEN); return; }
    const users = await getGithubUsersList(GH_OWNER, repo, GH_TOKEN);
    const { items, total_pages, total } = paginate(users, page);
    await editMessage(chat_id, msg_id, formatUsersList(items, page, total_pages, total), env.BOT_TOKEN,
      { reply_markup: buildPaginationKeyboard(page, total_pages, 'users_page') });
    await answerCallback(call.id, '', env.BOT_TOKEN);
    return;
  }

  if (data.startsWith('banned_page_')) {
    const page = parseInt(data.split('_')[2], 10);
    const repo = await getUserRepo(env.DB, user_id, ADMIN_ID);
    const { list } = await getBannedList(GH_OWNER, repo, GH_TOKEN);
    const { items, total_pages, total } = paginate(list || [], page);
    await editMessage(chat_id, msg_id, formatBannedList(items, page, total_pages, total), env.BOT_TOKEN,
      { reply_markup: buildPaginationKeyboard(page, total_pages, 'banned_page') });
    await answerCallback(call.id, '', env.BOT_TOKEN);
    return;
  }

  await answerCallback(call.id, '', env.BOT_TOKEN);
}

// ================================================================
// ENTRY POINT
// ================================================================
export default {
  async fetch(request, env) {
    if (request.method !== 'POST') return new Response('OK', { status: 200 });

    const secret = request.headers.get('X-Telegram-Bot-Api-Secret-Token');
    if (!env.WEBHOOK_SECRET || secret !== env.WEBHOOK_SECRET) return new Response('Forbidden', { status: 403 });

    try {
      const update = await request.json();
      await handleUpdate(update, env);
    } catch (e) {
      console.error('fetch error:', e);
    }

    return new Response('OK', { status: 200 });
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(sendDailyBackup(env));
  },
};
