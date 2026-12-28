// Ahmed Raza Shaikh — portfolio API (Express app).
//
// Deployment shape:
//   - Vercel serves the Vite frontend from dist/ and runs this app as a
//     serverless function (api/index.mjs) for /api/* and /uploads/*.
//   - Locally, server/index.mjs runs this same app (Vite middleware in dev,
//     built dist/ in production).
//
// Persistence:
//   - Production (Vercel, or NODE_ENV=production / `npm start`): Supabase is
//     the ONLY store. The whole portfolio document lives in one row of the
//     `portfolio_store` table (id = 1, jsonb `data`); uploads live in the
//     private `portfolio-uploads` Storage bucket and are served back through
//     GET /uploads/<name>. Both are reached server-side only, via the
//     Supabase REST APIs with the service-role key — that key never reaches
//     the frontend bundle or the repo.
//   - Local dev without Supabase env vars: the old local JSON store
//     (data/portfolio.json + data/uploads/) is used, dev-only.
//   - Production WITHOUT the Supabase env vars fails closed with a clear
//     error. It never falls back to local files, so a first visitor can
//     never claim the owner setup on an ephemeral filesystem.
import express from "express";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
// Required (not read via a computed fs path) so Vercel's function bundler
// traces and ships seed.json with the serverless function.
const seedData = require("./seed.json");

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA_DIR = path.join(ROOT, "data");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const DATA_FILE = path.join(DATA_DIR, "portfolio.json");

// Tiny .env loader (PORT, SESSION_SECRET) — no extra dependency needed.
try {
  for (const line of fs.readFileSync(path.join(ROOT, ".env"), "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch {
  /* no .env file — defaults apply */
}
export const PORT = Number(process.env.PORT) || 5173;
const SESSION_SECRET = process.env.SESSION_SECRET || "";
const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const USE_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
export const PRODUCTION =
  process.argv.includes("--production") ||
  process.env.NODE_ENV === "production" ||
  Boolean(process.env.VERCEL);
const UPLOAD_BUCKET = "portfolio-uploads";

/** Returns a clear configuration error, or null when it is safe to serve. */
function configError() {
  if (Boolean(SUPABASE_URL) !== Boolean(SUPABASE_SERVICE_ROLE_KEY)) {
    return "Server configuration incomplete: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must both be set (see README).";
  }
  if (PRODUCTION && !USE_SUPABASE) {
    return "Server configuration incomplete: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required in production (see README). Local file storage is never used in production.";
  }
  if (PRODUCTION && !SESSION_SECRET) {
    return "Server configuration incomplete: SESSION_SECRET is required in production (see README).";
  }
  return null;
}

/* ---------------- data store ----------------
   One JSON document holds everything (content, messages, remarks, auth,
   sessions). In production it is the single `portfolio_store` row in
   Supabase; in local dev without Supabase env vars it is
   data/portfolio.json. The document is reloaded at the start of every API
   request so serverless instances never serve stale state, and every
   save() is queued and awaited before the response is sent. */
function defaultStore() {
  return {
    ...structuredClone(seedData),
    auth: null, // { passwordSalt, passwordHash, totpSecret, pendingTotpSecret,
    //              pendingExpiresAt, failedAttempts, lockedUntil, lastTotpStep }
    sessions: [], // { tokenHash, expiresAt }
    challenges: [], // { tokenHash, recoveryCodeId, totpStep, expiresAt }
    recoveryCodes: [], // { id, codeHash, usedAt }
    nextIds: {
      project: 100, skill: 100, experience: 100, certification: 100,
      media: 1, message: 1, remark: 100, recoveryCode: 1,
    },
  };
}
function mergeStore(raw) {
  const base = defaultStore();
  return { ...base, ...raw, nextIds: { ...base.nextIds, ...(raw.nextIds ?? {}) } };
}

/* ----- local dev store (only when Supabase env vars are absent) ----- */
function loadLocalStore() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  if (fs.existsSync(DATA_FILE)) {
    return mergeStore(JSON.parse(fs.readFileSync(DATA_FILE, "utf8")));
  }
  const fresh = defaultStore();
  saveLocalStore(fresh);
  return fresh;
}
function saveLocalStore(doc) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const tmp = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(doc, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}

/* ----- Supabase REST (server-side only, service-role key) ----- */
async function supabaseFetch(pathname, options = {}) {
  const res = await fetch(`${SUPABASE_URL}${pathname}`, {
    ...options,
    signal: AbortSignal.timeout(15_000),
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      ...(options.headers ?? {}),
    },
  });
  return res;
}
async function loadSupabaseStore() {
  const res = await supabaseFetch("/rest/v1/portfolio_store?id=eq.1&select=data");
  if (!res.ok) throw new Error(`Supabase read failed (HTTP ${res.status}).`);
  const rows = await res.json();
  if (Array.isArray(rows) && rows.length > 0 && rows[0]?.data) {
    return mergeStore(rows[0].data);
  }
  // First run: seed the single row from server/seed.json.
  const fresh = defaultStore();
  const insert = await supabaseFetch("/rest/v1/portfolio_store", {
    method: "POST",
    headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ id: 1, data: fresh }),
  });
  if (insert.ok) return fresh;
  if (insert.status === 409) {
    // Another instance seeded first; read its row instead.
    const retry = await supabaseFetch("/rest/v1/portfolio_store?id=eq.1&select=data");
    if (retry.ok) {
      const retryRows = await retry.json();
      if (Array.isArray(retryRows) && retryRows[0]?.data) return mergeStore(retryRows[0].data);
    }
  }
  throw new Error(`Supabase seed failed (HTTP ${insert.status}). Did you run supabase/schema.sql?`);
}
async function saveSupabaseStore(doc) {
  const res = await supabaseFetch("/rest/v1/portfolio_store?id=eq.1", {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ data: doc, updated_at: new Date().toISOString() }),
  });
  if (!res.ok) throw new Error(`Supabase save failed (HTTP ${res.status}).`);
}

let store = null;
let saveChain = Promise.resolve();
/** Queue a persist of the current document; awaited before responding. */
function save() {
  const snapshot = structuredClone(store);
  saveChain = saveChain.then(() =>
    USE_SUPABASE ? saveSupabaseStore(snapshot) : saveLocalStore(snapshot),
  );
  // Prevent an unhandled rejection if a later save supersedes this one;
  // flushSaves() still observes the failure through saveChain.
  saveChain.catch(() => {});
  return saveChain;
}
async function flushSaves() {
  await saveChain;
}
/** Reload the document fresh for this request (after pending saves land). */
async function ensureStore() {
  await saveChain.catch(() => {});
  store = USE_SUPABASE ? await loadSupabaseStore() : loadLocalStore();
}
const nextId = (kind) => store.nextIds[kind]++;

/* ---------------- small helpers ---------------- */
class ApiError extends Error {}
const fail = (msg) => {
  throw new ApiError(msg);
};
function str(v, { min = 0, max = 5000, field = "field", trim = true } = {}) {
  if (v === undefined || v === null) v = "";
  if (typeof v !== "string") fail(`Invalid ${field}.`);
  const out = trim ? v.trim() : v;
  if (out.length < min) fail(`Please fill in ${field}.`);
  if (out.length > max) fail(`${field} is too long.`);
  return out;
}
function num(v, { min = 0, max = 999999, fallback = 0 } = {}) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}
const sha256Hex = (text) => crypto.createHash("sha256").update(text).digest("hex");
const randomToken = () => crypto.randomBytes(32).toString("base64url");
function timingSafeEqualStr(a, b) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}
const uploadUrl = (key) => (key ? `/uploads/${path.basename(key)}` : null);
const MIME_BY_EXT = {
  ".pdf": "application/pdf", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".png": "image/png", ".gif": "image/gif", ".webp": "image/webp",
  ".svg": "image/svg+xml",
};
async function storeUpload(base64, mimeType, prefix) {
  const bytes = Buffer.from(base64, "base64");
  if (bytes.length === 0) fail("That file was empty.");
  if (bytes.length > 9_000_000) fail("That file is too large (max about 9 MB).");
  const extByMime = {
    "application/pdf": ".pdf", "image/jpeg": ".jpg", "image/png": ".png",
    "image/gif": ".gif", "image/webp": ".webp", "image/svg+xml": ".svg",
  };
  const ext = extByMime[mimeType] ?? "";
  const name = `${prefix}-${Date.now()}-${crypto.randomBytes(5).toString("hex")}${ext}`;
  if (USE_SUPABASE) {
    const res = await supabaseFetch(`/storage/v1/object/${UPLOAD_BUCKET}/${encodeURIComponent(name)}`, {
      method: "POST",
      headers: { "Content-Type": mimeType || "application/octet-stream", "x-upsert": "false" },
      body: bytes,
    });
    if (!res.ok) throw new Error(`Upload storage failed (HTTP ${res.status}).`);
  } else {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    fs.writeFileSync(path.join(UPLOAD_DIR, name), bytes);
  }
  return name;
}
async function deleteUpload(key) {
  if (!key) return;
  const name = path.basename(key);
  try {
    if (USE_SUPABASE) {
      await supabaseFetch(`/storage/v1/object/${UPLOAD_BUCKET}/${encodeURIComponent(name)}`, {
        method: "DELETE",
      });
    } else {
      fs.unlinkSync(path.join(UPLOAD_DIR, name));
    }
  } catch {
    /* already gone */
  }
}
async function readUpload(name) {
  if (USE_SUPABASE) {
    const res = await supabaseFetch(`/storage/v1/object/${UPLOAD_BUCKET}/${encodeURIComponent(name)}`);
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  }
  try {
    return fs.readFileSync(path.join(UPLOAD_DIR, name));
  } catch {
    return null;
  }
}

/* ---------------- owner security ----------------
   Same flow as Ahmed chose: create password once at first-time setup ->
   QR scan + authenticator code -> recovery codes. Every login after that,
   in this order: (1) 6-digit authenticator code from the account saved at
   setup (or a one-time recovery code) — the QR/secret is NEVER served at
   login; (2) password last — only then a session cookie is issued.
   No email verification. Passwords are hashed with scrypt; session and
   challenge tokens are stored only as SHA-256 hashes. 5 failed attempts
   lock login for 15 minutes. Errors are distinct Roman Urdu messages. */
const SESSION_MS = 8 * 60 * 60 * 1000;
const CHALLENGE_MS = 10 * 60 * 1000;
const PENDING_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;
const LOCK_MS = 15 * 60 * 1000;
const INVALID = "Invalid credentials.";
const WRONG_CODE =
  "Authenticator code ghalat hai, ya ye code pehle istemal ho chuka hai. App mein jo naya 6-digit code aa raha hai, woh likhein.";
const WRONG_RECOVERY =
  "Recovery code ghalat hai ya pehle istemal ho chuka hai. Doosra recovery code likhein, ya authenticator code istemal karein.";
const WRONG_PASSWORD =
  "Password ghalat hai. Dobara pehle authenticator code likhein, phir sahi password — agar code app mein abhi wohi hai to wohi code chalega.";
const LOGIN_EXPIRED =
  "Login ka waqt khatam ho gaya hai (10 minute). Dobara shuru karein: pehle authenticator code, phir password.";
const SESSION_EXPIRED = "Admin session khatam ho gaya hai. Dobara login karein: pehle authenticator code, phir password.";

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return { passwordSalt: salt.toString("base64"), passwordHash: hash.toString("base64") };
}
function verifyPassword(password, auth) {
  const candidate = crypto.scryptSync(password, Buffer.from(auth.passwordSalt, "base64"), 64, {
    N: 16384, r: 8, p: 1,
  });
  return timingSafeEqualStr(candidate.toString("base64"), auth.passwordHash);
}

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function base32Encode(buf) {
  let bits = 0, value = 0, out = "";
  for (const b of buf) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}
function base32Decode(text) {
  const clean = text.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0, value = 0;
  const out = [];
  for (const ch of clean) {
    value = (value << 5) | B32.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}
function totpAtStep(secretBase32, step) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const sig = crypto.createHmac("sha1", base32Decode(secretBase32)).update(counter).digest();
  const offset = sig[19] & 15;
  const binary =
    ((sig[offset] & 127) << 24) | ((sig[offset + 1] & 255) << 16) |
    ((sig[offset + 2] & 255) << 8) | (sig[offset + 3] & 255);
  return String(binary % 1_000_000).padStart(6, "0");
}
/** Returns the matched time step, or null. Rejects replayed steps. */
function verifyTotp(secretBase32, code, lastUsedStep) {
  if (!/^\d{6}$/.test(code)) return null;
  const nowStep = Math.floor(Date.now() / 30_000);
  for (const step of [nowStep - 1, nowStep, nowStep + 1]) {
    if (step <= lastUsedStep) continue;
    if (timingSafeEqualStr(totpAtStep(secretBase32, step), code)) return step;
  }
  return null;
}
const otpauthUri = (secret) =>
  `otpauth://totp/${encodeURIComponent("Ahmed Raza Shaikh Portfolio:buildwithahmedraza@gmail.com")}` +
  `?secret=${secret}&issuer=${encodeURIComponent("Ahmed Raza Shaikh Portfolio")}&algorithm=SHA1&digits=6&period=30`;
const groupedSecret = (secret) => secret.replace(/(.{4})/g, "$1 ").trim();

function assertNotLocked() {
  const auth = store.auth;
  if (auth?.lockedUntil && auth.lockedUntil > Date.now()) {
    const minutes = Math.max(1, Math.ceil((auth.lockedUntil - Date.now()) / 60_000));
    fail(`Bohat zyada ghalat koshishon ki wajah se login band hai. ${minutes} minute baad dobara try karein.`);
  }
}
function registerFailure() {
  const auth = store.auth;
  if (!auth) return;
  auth.failedAttempts = (auth.failedAttempts ?? 0) + 1;
  if (auth.failedAttempts >= MAX_FAILURES) {
    auth.failedAttempts = 0;
    auth.lockedUntil = Date.now() + LOCK_MS;
  }
  save();
}
function makeRecoveryCodes() {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const codes = [];
  store.recoveryCodes = [];
  for (let i = 0; i < 8; i++) {
    const chars = [...crypto.randomBytes(12)].map((b) => alphabet[b % alphabet.length]).join("");
    codes.push(`${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`);
    store.recoveryCodes.push({ id: nextId("recoveryCode"), codeHash: sha256Hex(chars), usedAt: null });
  }
  return codes;
}
function findRecoveryCode(code) {
  const normalized = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (normalized.length !== 12) return null;
  const hash = sha256Hex(normalized);
  const row = store.recoveryCodes.find((r) => r.codeHash === hash && !r.usedAt);
  return row ? row.id : null;
}

/* sessions: httpOnly cookie, token stored only as a hash */
function signToken(token) {
  if (!SESSION_SECRET) return token;
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(token).digest("base64url");
  return `${token}.${sig}`;
}
function unsignToken(value) {
  if (!value) return "";
  if (!SESSION_SECRET) return value;
  const [token, sig] = value.split(".");
  if (!token || !sig) return "";
  const expected = crypto.createHmac("sha256", SESSION_SECRET).update(token).digest("base64url");
  return timingSafeEqualStr(sig, expected) ? token : "";
}
function parseCookies(req) {
  const out = {};
  for (const part of (req.headers.cookie ?? "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
function sessionTokenFromReq(req) {
  return unsignToken(parseCookies(req)["pf_session"] ?? "");
}
function hasValidSession(req) {
  const token = sessionTokenFromReq(req);
  if (!token) return false;
  const hash = sha256Hex(token);
  const row = store.sessions.find((s) => s.tokenHash === hash);
  return Boolean(row && row.expiresAt > Date.now());
}
function requireAdmin(req) {
  if (!hasValidSession(req)) fail(SESSION_EXPIRED);
}
function startSession(req, res) {
  const token = randomToken();
  const now = Date.now();
  store.sessions = store.sessions.filter((s) => s.expiresAt > now);
  store.sessions.push({ tokenHash: sha256Hex(token), expiresAt: now + SESSION_MS });
  save();
  const secure = req.secure || req.headers["x-forwarded-proto"] === "https";
  res.setHeader(
    "Set-Cookie",
    `pf_session=${encodeURIComponent(signToken(token))}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_MS / 1000}${secure ? "; Secure" : ""}`,
  );
  // Placeholder for the client, which only tracks "logged in" state; the
  // real session token never reaches JavaScript.
  return "httpOnly-cookie";
}
function clearSession(req, res) {
  const token = sessionTokenFromReq(req);
  if (token) {
    const hash = sha256Hex(token);
    store.sessions = store.sessions.filter((s) => s.tokenHash !== hash);
    save();
  }
  res.setHeader("Set-Cookie", "pf_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0");
}

/* ---------------- public content shaping ---------------- */
function publicPortfolio(req) {
  const isOwner = hasValidSession(req);
  const p = store.profile;
  const profile = {};
  for (const key of ["name", "title", "email", "github", "about", "educationTitle", "educationNote", "qualities"]) {
    profile[key] = p[key] ?? "";
  }
  const bySort = (a, b) => a.sort - b.sort || a.id - b.id;
  return {
    isOwner,
    profile,
    projects: [...store.projects].sort(bySort).map((x) => ({ ...x, imageUrl: uploadUrl(x.imageBlobKey) })),
    skills: [...store.skills].sort(bySort),
    experience: [...store.experience].sort(bySort),
    certifications: [...store.certifications].sort(bySort).map((c) => ({
      ...c,
      fileUrl: uploadUrl(c.fileBlobKey),
      previewUrl: uploadUrl(c.previewBlobKey),
    })),
    remarks: store.remarks
      .filter((r) => r.status === "approved")
      .sort((a, b) => b.id - a.id)
      .map(({ id, name, role, remark, rating, createdAt }) => ({ id, name, role, remark, rating, createdAt })),
    pendingRemarkCount: isOwner ? store.remarks.filter((r) => r.status === "pending").length : 0,
    cv: store.cv ? { name: store.cv.name, url: uploadUrl(store.cv.file) } : null,
    unreadCount: isOwner ? store.messages.filter((m) => !m.isRead).length : 0,
  };
}

/* ---------------- API actions ----------------
   Names mirror the original portfolio actions so the React client is the
   same code; sessionToken arguments are ignored (cookie session instead). */
const ADMIN_ACTIONS = new Set([
  "saveProject", "deleteProject", "saveSkill", "deleteSkill",
  "saveExperience", "deleteExperience", "saveCertification", "deleteCertification",
  "saveProfile", "uploadMedia", "listMedia", "deleteMedia", "uploadCv", "removeCv",
  "listMessages", "setMessageRead", "deleteMessage", "changeOwnerPassword",
  "beginReset2fa", "confirmReset2fa", "listRemarks", "setRemarkStatus",
  "deleteRemark", "uploadCertificationFile",
]);

const actions = {
  getPortfolio: (req) => publicPortfolio(req),

  sendMessage: (_req, a) => {
    const name = str(a.name, { min: 1, max: 120, field: "your name" });
    const email = str(a.email, { min: 3, max: 200, field: "your email" });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("Please enter a valid email address.");
    const hourAgo = Date.now() - 60 * 60 * 1000;
    if (store.messages.filter((m) => Date.parse(m.createdAt) > hourAgo).length >= 30) {
      fail("Too many messages right now. Please try again later.");
    }
    store.messages.push({
      id: nextId("message"), name, email,
      subject: str(a.subject, { max: 200, field: "subject" }),
      message: str(a.message, { min: 1, max: 4000, field: "message" }),
      isRead: false, createdAt: new Date().toISOString(),
    });
    save();
    return { ok: true };
  },

  submitRemark: (_req, a) => {
    if (str(a.website, { max: 200 })) return { ok: true }; // honeypot
    const name = str(a.name, { min: 1, max: 120, field: "your name" });
    const remark = str(a.remark, { min: 3, max: 1200, field: "your remark" });
    const hourAgo = Date.now() - 60 * 60 * 1000;
    const recent = store.remarks.filter((r) => Date.parse(r.createdAt) > hourAgo);
    if (recent.length >= 30) fail("Too many remarks right now. Please try again later.");
    if (recent.some((r) => r.name.toLowerCase() === name.toLowerCase() && r.remark.toLowerCase() === remark.toLowerCase())) {
      fail("This remark was already submitted. Thank you!");
    }
    store.remarks.push({
      id: nextId("remark"), name,
      role: str(a.role, { max: 160, field: "role" }),
      remark, rating: num(a.rating, { min: 0, max: 5 }),
      status: "pending", createdAt: new Date().toISOString(),
    });
    save();
    return { ok: true };
  },

  /* ----- owner access: setup, 2-step login, security ----- */
  ownerAuthStatus: (req) => ({
    isOwner: true, // the login page itself is reachable; credentials decide
    setupNeeded: !store.auth?.totpSecret,
    authenticated: hasValidSession(req),
  }),

  beginOwnerSetup: (_req, a) => {
    if (store.auth?.totpSecret) {
      fail("Setup pehle se mukammal hai. Authenticator code aur password se login karein — QR dobara scan karne ki zaroorat nahi.");
    }
    const password = str(a.password, { min: 1, max: 200, field: "password", trim: false });
    const secret = base32Encode(crypto.randomBytes(20));
    store.auth = {
      ...hashPassword(password),
      totpSecret: null,
      pendingTotpSecret: secret,
      pendingExpiresAt: Date.now() + PENDING_MS,
      failedAttempts: 0,
      lockedUntil: null,
      lastTotpStep: 0,
    };
    save();
    return { secret: groupedSecret(secret), otpauthUri: otpauthUri(secret) };
  },

  confirmOwnerSetup: (req, res, a) => {
    const auth = store.auth;
    if (!auth?.pendingTotpSecret || auth.totpSecret || !auth.pendingExpiresAt || auth.pendingExpiresAt < Date.now()) {
      fail("Setup ka waqt khatam ho gaya hai. Password set karke dobara shuru karein.");
    }
    const step = verifyTotp(auth.pendingTotpSecret, str(a.code, { max: 20 }).replace(/\s/g, ""), auth.lastTotpStep);
    if (step === null) fail(WRONG_CODE);
    auth.totpSecret = auth.pendingTotpSecret;
    auth.pendingTotpSecret = null;
    auth.pendingExpiresAt = null;
    auth.lastTotpStep = step;
    auth.failedAttempts = 0;
    auth.lockedUntil = null;
    const recoveryCodes = makeRecoveryCodes();
    const sessionToken = startSession(req, res);
    save();
    return { sessionToken, recoveryCodes };
  },

  // NOTE: there is deliberately no login QR action. The QR/secret is served
  // only by beginOwnerSetup (first-time setup) and beginReset2fa
  // (authenticated reset) — never at login.
  ownerLoginStep1: (_req, a) => {
    const auth = store.auth;
    if (!auth?.totpSecret) fail(INVALID);
    assertNotLocked();
    const code = str(a.code, { min: 6, max: 24, field: "code" }).replace(/\s/g, "");
    const isTotp = /^\d{6}$/.test(code);
    const matchedStep = isTotp ? verifyTotp(auth.totpSecret, code, auth.lastTotpStep) : null;
    const recoveryCodeId = isTotp ? null : findRecoveryCode(code);
    if (matchedStep === null && recoveryCodeId === null) {
      registerFailure();
      fail(isTotp ? WRONG_CODE : WRONG_RECOVERY);
    }
    // Neither the TOTP step nor the recovery code is consumed yet: both are
    // marked used only once the password step passes, so a wrong password
    // does not burn the code still showing in the authenticator app.
    const now = Date.now();
    const passwordToken = randomToken();
    store.challenges = store.challenges.filter((c) => c.expiresAt > now);
    store.challenges.push({
      tokenHash: sha256Hex(passwordToken), recoveryCodeId,
      totpStep: matchedStep, expiresAt: now + CHALLENGE_MS,
    });
    save();
    return { passwordToken };
  },

  ownerLoginPassword: (req, res, a) => {
    const token = str(a.passwordToken, { min: 20, max: 200, field: "login token" });
    const hash = sha256Hex(token);
    const challenge = store.challenges.find((c) => c.tokenHash === hash);
    // Single-use token, whatever happens next.
    store.challenges = store.challenges.filter((c) => c.tokenHash !== hash);
    const auth = store.auth;
    if (!auth?.totpSecret) { save(); fail(INVALID); }
    assertNotLocked();
    if (!challenge || challenge.expiresAt < Date.now()) { save(); fail(LOGIN_EXPIRED); }
    const password = str(a.password, { min: 1, max: 200, field: "password", trim: false });
    if (!verifyPassword(password, auth)) {
      save();
      registerFailure();
      fail(WRONG_PASSWORD);
    }
    if (challenge.recoveryCodeId !== null) {
      const recovery = store.recoveryCodes.find((r) => r.id === challenge.recoveryCodeId);
      if (!recovery || recovery.usedAt) { save(); fail(WRONG_RECOVERY); }
      recovery.usedAt = Date.now();
    }
    if (challenge.totpStep !== null && challenge.totpStep <= auth.lastTotpStep) {
      save();
      fail(WRONG_CODE);
    }
    auth.failedAttempts = 0;
    auth.lockedUntil = null;
    if (challenge.totpStep !== null) auth.lastTotpStep = Math.max(auth.lastTotpStep, challenge.totpStep);
    const sessionToken = startSession(req, res);
    save();
    return { sessionToken };
  },

  ownerLogout: (req, res) => {
    clearSession(req, res);
    return { ok: true };
  },

  changeOwnerPassword: (req, res, a) => {
    const auth = store.auth;
    if (!auth?.totpSecret) fail(INVALID);
    assertNotLocked();
    const pwOk = verifyPassword(str(a.currentPassword, { min: 1, max: 200, trim: false }), auth);
    const step = pwOk ? verifyTotp(auth.totpSecret, str(a.code, { max: 20 }).replace(/\s/g, ""), auth.lastTotpStep) : null;
    if (!pwOk || step === null) {
      registerFailure();
      fail(INVALID);
    }
    const newPassword = str(a.newPassword, { min: 1, max: 200, field: "new password", trim: false });
    Object.assign(auth, hashPassword(newPassword));
    auth.failedAttempts = 0;
    auth.lockedUntil = null;
    auth.lastTotpStep = step;
    store.sessions = [];
    store.challenges = [];
    const sessionToken = startSession(req, res);
    save();
    return { sessionToken };
  },

  beginReset2fa: (_req, a) => {
    const auth = store.auth;
    if (!auth?.totpSecret) fail(INVALID);
    assertNotLocked();
    const pwOk = verifyPassword(str(a.currentPassword, { min: 1, max: 200, trim: false }), auth);
    const step = pwOk ? verifyTotp(auth.totpSecret, str(a.code, { max: 20 }).replace(/\s/g, ""), auth.lastTotpStep) : null;
    if (!pwOk || step === null) {
      registerFailure();
      fail(INVALID);
    }
    const secret = base32Encode(crypto.randomBytes(20));
    auth.pendingTotpSecret = secret;
    auth.pendingExpiresAt = Date.now() + PENDING_MS;
    auth.lastTotpStep = step;
    save();
    return { secret: groupedSecret(secret), otpauthUri: otpauthUri(secret) };
  },

  confirmReset2fa: (req, a) => {
    const auth = store.auth;
    if (!auth?.pendingTotpSecret || !auth.pendingExpiresAt || auth.pendingExpiresAt < Date.now()) {
      fail("That reset has expired. Start it again.");
    }
    const step = verifyTotp(auth.pendingTotpSecret, str(a.code, { max: 20 }).replace(/\s/g, ""), 0);
    if (step === null) fail(INVALID);
    auth.totpSecret = auth.pendingTotpSecret;
    auth.pendingTotpSecret = null;
    auth.pendingExpiresAt = null;
    auth.failedAttempts = 0;
    auth.lockedUntil = null;
    auth.lastTotpStep = step;
    const recoveryCodes = makeRecoveryCodes();
    const keepHash = sha256Hex(sessionTokenFromReq(req));
    store.sessions = store.sessions.filter((s) => s.tokenHash === keepHash);
    save();
    return { recoveryCodes };
  },

  /* ----- admin: content ----- */
  saveProject: (_req, a) => {
    const values = {
      title: str(a.title, { min: 1, max: 160, field: "project title" }),
      subtitle: str(a.subtitle, { max: 200 }),
      description: str(a.description, { max: 2000 }),
      category: str(a.category, { max: 80 }),
      tags: str(a.tags, { max: 300 }),
      link: str(a.link, { max: 500 }),
      featured: Boolean(a.featured),
      slot: num(a.slot, { min: 1, max: 99, fallback: 99 }),
      sort: num(a.sort, { min: 0, max: 999, fallback: 50 }),
      animation: str(a.animation, { max: 40 }) || "generic",
      imageBlobKey: a.imageBlobKey ? str(a.imageBlobKey, { max: 300 }) : null,
    };
    let row = a.id ? store.projects.find((p) => p.id === Number(a.id)) : null;
    if (row) Object.assign(row, values);
    else {
      row = { id: nextId("project"), ...values };
      store.projects.push(row);
    }
    save();
    return { id: row.id };
  },
  deleteProject: (_req, a) => {
    store.projects = store.projects.filter((p) => p.id !== Number(a.id));
    save();
    return { ok: true };
  },
  saveSkill: (_req, a) => {
    const values = {
      category: str(a.category, { min: 1, max: 80, field: "category" }),
      name: str(a.name, { min: 1, max: 120, field: "skill name" }),
      sort: num(a.sort, { min: 0, max: 999, fallback: 50 }),
    };
    let row = a.id ? store.skills.find((s) => s.id === Number(a.id)) : null;
    if (row) Object.assign(row, values);
    else {
      row = { id: nextId("skill"), ...values };
      store.skills.push(row);
    }
    save();
    return { id: row.id };
  },
  deleteSkill: (_req, a) => {
    store.skills = store.skills.filter((s) => s.id !== Number(a.id));
    save();
    return { ok: true };
  },
  saveExperience: (_req, a) => {
    const values = {
      title: str(a.title, { min: 1, max: 200, field: "title" }),
      org: str(a.org, { max: 200 }),
      period: str(a.period, { max: 120 }),
      bullets: str(a.bullets, { max: 4000 }),
      sort: num(a.sort, { min: 0, max: 999, fallback: 50 }),
    };
    let row = a.id ? store.experience.find((e) => e.id === Number(a.id)) : null;
    if (row) Object.assign(row, values);
    else {
      row = { id: nextId("experience"), ...values };
      store.experience.push(row);
    }
    save();
    return { id: row.id };
  },
  deleteExperience: (_req, a) => {
    store.experience = store.experience.filter((e) => e.id !== Number(a.id));
    save();
    return { ok: true };
  },
  saveCertification: (_req, a) => {
    const values = {
      title: str(a.title, { min: 1, max: 200, field: "title" }),
      issuer: str(a.issuer, { max: 200 }),
      dateLabel: str(a.dateLabel, { max: 120 }),
      link: str(a.link, { max: 500 }),
      description: str(a.description, { max: 2000 }),
      detail: str(a.detail, { max: 2000 }),
      fileAsset: str(a.fileAsset, { max: 80 }),
      fileName: str(a.fileName, { max: 200 }),
      fileBlobKey: a.fileBlobKey ? str(a.fileBlobKey, { max: 300 }) : null,
      previewBlobKey: a.previewBlobKey ? str(a.previewBlobKey, { max: 300 }) : null,
      sort: num(a.sort, { min: 0, max: 999, fallback: 50 }),
    };
    let row = a.id ? store.certifications.find((c) => c.id === Number(a.id)) : null;
    if (row) Object.assign(row, values);
    else {
      row = { id: nextId("certification"), ...values };
      store.certifications.push(row);
    }
    save();
    return { id: row.id };
  },
  deleteCertification: async (_req, a) => {
    const row = store.certifications.find((c) => c.id === Number(a.id));
    if (row) {
      await deleteUpload(row.fileBlobKey);
      await deleteUpload(row.previewBlobKey);
    }
    store.certifications = store.certifications.filter((c) => c.id !== Number(a.id));
    save();
    return { ok: true };
  },
  uploadCertificationFile: async (_req, a) => {
    const row = store.certifications.find((c) => c.id === Number(a.id));
    if (!row) fail("That certificate no longer exists.");
    const kind = a.kind === "preview" ? "preview" : "file";
    const mimeType = str(a.mimeType, { min: 1, max: 100 });
    if (kind === "file" && mimeType !== "application/pdf") fail("Certificate files must be PDF.");
    if (kind === "preview" && !mimeType.startsWith("image/")) fail("Certificate previews must be images.");
    const key = await storeUpload(str(a.dataBase64, { min: 1, max: 12_000_000, trim: false }), mimeType, `cert-${row.id}-${kind}`);
    if (kind === "file") {
      await deleteUpload(row.fileBlobKey);
      row.fileBlobKey = key;
      row.fileName = str(a.name, { min: 1, max: 200 });
    } else {
      await deleteUpload(row.previewBlobKey);
      row.previewBlobKey = key;
    }
    save();
    return { ok: true };
  },
  saveProfile: (_req, a) => {
    const email = str(a.email, { min: 3, max: 200, field: "email" });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("Please enter a valid email address.");
    store.profile = {
      name: str(a.name, { min: 1, max: 160, field: "name" }),
      title: str(a.title, { min: 1, max: 300, field: "title" }),
      email,
      github: str(a.github, { max: 500 }),
      about: str(a.about, { max: 3000 }),
      educationTitle: str(a.educationTitle, { max: 200 }),
      educationNote: str(a.educationNote, { max: 200 }),
      qualities: str(a.qualities, { max: 1000 }),
    };
    save();
    return { ok: true };
  },
  uploadMedia: async (_req, a) => {
    const mimeType = str(a.mimeType, { min: 1, max: 100 });
    if (!mimeType.startsWith("image/")) fail("Only image files can go in the media library.");
    const blobKey = await storeUpload(str(a.dataBase64, { min: 1, max: 9_000_000, trim: false }), mimeType, "media");
    const row = {
      id: nextId("media"),
      name: str(a.name, { min: 1, max: 200, field: "file name" }),
      blobKey, contentType: mimeType, createdAt: new Date().toISOString(),
    };
    store.media.push(row);
    save();
    return { id: row.id, blobKey, url: uploadUrl(blobKey) };
  },
  listMedia: () => ({
    items: [...store.media]
      .sort((x, y) => y.id - x.id)
      .map((m) => ({ ...m, url: uploadUrl(m.blobKey) })),
  }),
  deleteMedia: async (_req, a) => {
    const row = store.media.find((m) => m.id === Number(a.id));
    if (row) await deleteUpload(row.blobKey);
    store.media = store.media.filter((m) => m.id !== Number(a.id));
    save();
    return { ok: true };
  },
  uploadCv: async (_req, a) => {
    const mimeType = str(a.mimeType, { max: 100 }) || "application/pdf";
    const file = await storeUpload(str(a.dataBase64, { min: 1, max: 12_000_000, trim: false }), mimeType, "cv");
    if (store.cv) await deleteUpload(store.cv.file);
    store.cv = { name: str(a.name, { min: 1, max: 200, field: "file name" }), file };
    save();
    return { ok: true };
  },
  removeCv: async () => {
    if (store.cv) await deleteUpload(store.cv.file);
    store.cv = null;
    save();
    return { ok: true };
  },
  listMessages: () => ({
    messages: [...store.messages].sort((x, y) => y.id - x.id),
  }),
  setMessageRead: (_req, a) => {
    const row = store.messages.find((m) => m.id === Number(a.id));
    if (row) row.isRead = Boolean(a.isRead);
    save();
    return { ok: true };
  },
  deleteMessage: (_req, a) => {
    store.messages = store.messages.filter((m) => m.id !== Number(a.id));
    save();
    return { ok: true };
  },
  listRemarks: () => ({
    remarks: [...store.remarks].sort((x, y) => y.id - x.id),
  }),
  setRemarkStatus: (_req, a) => {
    if (!["pending", "approved", "rejected"].includes(a.status)) fail("Invalid status.");
    const row = store.remarks.find((r) => r.id === Number(a.id));
    if (row) row.status = a.status;
    save();
    return { ok: true };
  },
  deleteRemark: (_req, a) => {
    store.remarks = store.remarks.filter((r) => r.id !== Number(a.id));
    save();
    return { ok: true };
  },
};

/* ---------------- express app ---------------- */
const app = express();
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  next();
});
app.use(express.json({ limit: "15mb" }));

/* Fail closed on bad configuration, then load the document fresh. */
async function withStore(req, res, next) {
  const problem = configError();
  if (problem) return res.status(500).json({ error: problem });
  try {
    await ensureStore();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Database se rabta nahi ho raha. Thodi dair baad dobara try karein." });
  }
  return next();
}

/* Uploaded files: private Supabase bucket (or local dev folder), served
   through the API so existing /uploads/<name> URLs keep working. */
app.get("/uploads/:name", withStore, async (req, res) => {
  const name = path.basename(String(req.params.name ?? ""));
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name) || name.includes("..")) {
    return res.status(404).json({ error: "Not found." });
  }
  try {
    const bytes = await readUpload(name);
    if (!bytes) return res.status(404).json({ error: "Not found." });
    const ext = path.extname(name).toLowerCase();
    res.setHeader("Content-Type", MIME_BY_EXT[ext] ?? "application/octet-stream");
    res.setHeader("Cache-Control", "public, max-age=3600");
    if (ext === ".svg") res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
    return res.send(bytes);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "File load nahi ho saki. Thodi dair baad dobara try karein." });
  }
});

app.post("/api/:action", withStore, async (req, res) => {
  const name = req.params.action;
  const handler = actions[name];
  if (!handler) return res.status(404).json({ error: "Not found." });
  // Basic CSRF guard: a cross-site Origin is never legitimate here.
  const origin = req.headers.origin;
  if (origin) {
    try {
      if (new URL(origin).host !== req.headers.host) {
        return res.status(403).json({ error: "Forbidden." });
      }
    } catch {
      return res.status(403).json({ error: "Forbidden." });
    }
  }
  let result;
  let failure = null;
  try {
    if (ADMIN_ACTIONS.has(name)) requireAdmin(req);
    const args = req.body && typeof req.body === "object" ? req.body : {};
    // Handlers that set cookies take (req, res, args); the rest (req, args).
    result =
      handler.length >= 3 || ["confirmOwnerSetup", "ownerLoginPassword", "ownerLogout", "changeOwnerPassword"].includes(name)
        ? await handler(req, res, args)
        : await handler(req, args);
  } catch (err) {
    failure = err;
  }
  // Every queued save must land before we answer — including on the error
  // paths that record a failed login attempt.
  try {
    await flushSaves();
  } catch (err) {
    console.error(err);
    if (!failure) {
      return res.status(500).json({ error: "Data save nahi ho saka. Thodi dair baad dobara try karein." });
    }
  }
  if (failure) {
    if (failure instanceof ApiError) return res.status(400).json({ error: failure.message });
    console.error(failure);
    return res.status(500).json({ error: "Something went wrong on the server. Please try again." });
  }
  return res.json(result ?? { ok: true });
});

export { app, configError, USE_SUPABASE };
export default app;
