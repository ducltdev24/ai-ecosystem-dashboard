import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Vị trí file database: mặc định ./data/dashboard.db (ghi đè bằng biến môi trường DB_PATH).
const DB_PATH = process.env.DB_PATH
    ? resolve(process.env.DB_PATH)
    : resolve(__dirname, "..", "data", "dashboard.db");

mkdirSync(dirname(DB_PATH), { recursive: true });

let _db = null;

/** Trả về kết nối SQLite dùng chung (singleton). */
export function getDb() {
    if (_db) return _db;
    _db = new DatabaseSync(DB_PATH);
    _db.exec("PRAGMA journal_mode = WAL;");
    _db.exec("PRAGMA foreign_keys = ON;");
    initSchema(_db);
    return _db;
}

export function getDbPath() {
    return DB_PATH;
}

/** Tạo bảng nếu chưa có. */
function initSchema(db) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS config (
            key   TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS tiers (
            id    INTEGER PRIMARY KEY,
            label TEXT NOT NULL,
            emoji TEXT,
            color TEXT,
            descr TEXT
        );

        CREATE TABLE IF NOT EXISTS companies (
            tk            TEXT PRIMARY KEY,
            tier          INTEGER NOT NULL,
            name          TEXT NOT NULL,
            note          TEXT,
            cap_json      TEXT NOT NULL,
            price_json    TEXT NOT NULL,
            pe            REAL,
            revenue2025   TEXT,
            ceo           TEXT,
            business_json TEXT,
            country       TEXT DEFAULT 'US'
        );

        CREATE TABLE IF NOT EXISTS private_tiers (
            id    INTEGER PRIMARY KEY,
            label TEXT NOT NULL,
            emoji TEXT,
            color TEXT,
            descr TEXT
        );

        CREATE TABLE IF NOT EXISTS private_companies (
            id     INTEGER PRIMARY KEY AUTOINCREMENT,
            ptier  INTEGER NOT NULL,
            name   TEXT NOT NULL,
            cat    TEXT,
            val    REAL,
            arr    TEXT,
            round  TEXT,
            status TEXT,
            ceo    TEXT,
            note   TEXT,
            country TEXT DEFAULT 'US'
        );

        CREATE TABLE IF NOT EXISTS model_categories (
            id    TEXT PRIMARY KEY,
            label TEXT NOT NULL,
            color TEXT,
            src   TEXT
        );

        CREATE TABLE IF NOT EXISTS models (
            id     INTEGER PRIMARY KEY AUTOINCREMENT,
            cat    TEXT NOT NULL,
            rank   INTEGER NOT NULL,
            name   TEXT NOT NULL,
            org    TEXT,
            flag   TEXT,
            metric TEXT,
            open   INTEGER DEFAULT 0,
            note   TEXT
        );

        CREATE TABLE IF NOT EXISTS product_categories (
            id    TEXT PRIMARY KEY,
            label TEXT NOT NULL,
            color TEXT,
            src   TEXT
        );

        CREATE TABLE IF NOT EXISTS products (
            id     INTEGER PRIMARY KEY AUTOINCREMENT,
            cat    TEXT NOT NULL,
            rank   INTEGER NOT NULL,
            name   TEXT NOT NULL,
            org    TEXT,
            flag   TEXT,
            metric TEXT,
            note   TEXT
        );

        CREATE TABLE IF NOT EXISTS secondary_charts (
            id          TEXT PRIMARY KEY,
            labels_json TEXT NOT NULL,
            data_json   TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS benchmarks (
            id          TEXT PRIMARY KEY,
            label       TEXT NOT NULL,
            unit        TEXT,
            color       TEXT,
            maxScale    REAL,
            descr       TEXT,
            detail_json TEXT,
            ord         INTEGER
        );

        CREATE TABLE IF NOT EXISTS benchmark_scores (
            id       INTEGER PRIMARY KEY AUTOINCREMENT,
            bench    TEXT NOT NULL,
            rank     INTEGER NOT NULL,
            model    TEXT NOT NULL,
            org      TEXT,
            flag     TEXT,
            score    REAL,
            prev     REAL,
            prevName TEXT
        );
    `);

    // Migration nhẹ: bổ sung cột cho DB được tạo từ phiên bản trước.
    ensureColumn(db, "benchmarks", "detail_json", "TEXT");
    ensureColumn(db, "companies", "business_json", "TEXT");
}

/** Thêm cột vào bảng nếu chưa tồn tại (idempotent). */
function ensureColumn(db, table, column, type) {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all();
    if (!cols.some((c) => c.name === column)) {
        db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type};`);
    }
}

export function isSeeded(db = getDb()) {
    const row = db.prepare("SELECT COUNT(*) AS n FROM companies").get();
    return row.n > 0;
}

// ----------------------------- ĐỌC DỮ LIỆU -----------------------------

function parseYearMap(json) {
    const obj = JSON.parse(json);
    const out = {};
    for (const [k, v] of Object.entries(obj)) out[Number(k)] = v;
    return out;
}

export function getConfig(db = getDb()) {
    const rows = db.prepare("SELECT key, value FROM config").all();
    const cfg = {};
    for (const r of rows) cfg[r.key] = JSON.parse(r.value);
    return cfg;
}

export function getTiers(db = getDb()) {
    return db.prepare("SELECT id, label, emoji, color, descr AS desc FROM tiers ORDER BY id").all();
}

export function getCompanies(db = getDb()) {
    return db
        .prepare("SELECT tk, tier, name, note, cap_json, price_json, pe, revenue2025, ceo, business_json, country FROM companies")
        .all()
        .map((r) => ({
            tk: r.tk,
            tier: r.tier,
            name: r.name,
            note: r.note,
            cap: parseYearMap(r.cap_json),
            price: parseYearMap(r.price_json),
            pe: r.pe,
            revenue2025: r.revenue2025,
            ceo: r.ceo,
            business: r.business_json ? JSON.parse(r.business_json) : null,
            country: r.country || "US"
        }));
}

export function getPrivateTiers(db = getDb()) {
    return db.prepare("SELECT id, label, emoji, color, descr AS desc FROM private_tiers ORDER BY id").all();
}

export function getPrivateCompanies(db = getDb()) {
    return db
        .prepare("SELECT ptier, name, cat, val, arr, round, status, ceo, note, country FROM private_companies ORDER BY ptier, val DESC")
        .all()
        .map((r) => ({ ...r, country: r.country || "US" }));
}

export function getModelCategories(db = getDb()) {
    return db.prepare("SELECT id, label, color, src FROM model_categories").all();
}

export function getModels(db = getDb()) {
    return db
        .prepare("SELECT cat, rank, name, org, flag, metric, open, note FROM models ORDER BY cat, rank")
        .all()
        .map((r) => ({ ...r, open: !!r.open }));
}

export function getProductCategories(db = getDb()) {
    return db.prepare("SELECT id, label, color, src FROM product_categories").all();
}

export function getProducts(db = getDb()) {
    return db.prepare("SELECT cat, rank, name, org, flag, metric, note FROM products ORDER BY cat, rank").all();
}

export function getSecondaryCharts(db = getDb()) {
    const rows = db.prepare("SELECT id, labels_json, data_json FROM secondary_charts").all();
    const out = {};
    for (const r of rows) out[r.id] = { labels: JSON.parse(r.labels_json), data: JSON.parse(r.data_json) };
    return out;
}

export function getBenchmarks(db = getDb()) {
    return db
        .prepare("SELECT id, label, unit, color, maxScale, descr AS desc, detail_json FROM benchmarks ORDER BY ord")
        .all()
        .map((r) => {
            const { detail_json, ...rest } = r;
            return { ...rest, detail: detail_json ? JSON.parse(detail_json) : null };
        });
}

export function getBenchmarkScores(db = getDb()) {
    return db
        .prepare("SELECT bench, rank, model, org, flag, score, prev, prevName FROM benchmark_scores ORDER BY bench, rank")
        .all();
}

export function isBenchmarksSeeded(db = getDb()) {
    const row = db.prepare("SELECT COUNT(*) AS n FROM benchmarks").get();
    return row.n > 0;
}

/** Toàn bộ trạng thái dashboard để gửi cho frontend trong một lần. */
export function getFullState(db = getDb()) {
    const cfg = getConfig(db);
    return {
        meta: {
            tiers: getTiers(db),
            privateTiers: getPrivateTiers(db),
            modelCategories: getModelCategories(db),
            productCategories: getProductCategories(db),
            years: cfg.years || [2020, 2021, 2022, 2023, 2024, 2025, 2026],
            baseYear: cfg.baseYear ?? 2020,
            countries: cfg.countries || null,
            updatedAt: cfg.updatedAt || null
        },
        companies: getCompanies(db),
        privateCompanies: getPrivateCompanies(db),
        models: getModels(db),
        products: getProducts(db),
        secondaryCharts: getSecondaryCharts(db),
        benchmarks: getBenchmarks(db),
        benchmarkScores: getBenchmarkScores(db),
        benchmarkTimeline: cfg.benchmarkTimeline || null,
        liveLlm: cfg.liveLlm || null
    };
}

// ----------------------------- GHI DỮ LIỆU -----------------------------

export function setConfig(key, value, db = getDb()) {
    db.prepare("INSERT INTO config(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(
        key,
        JSON.stringify(value)
    );
}

/** Cập nhật vốn hóa & giá năm hiện tại cho một mã (dùng cho mô phỏng thị trường). */
export function updateCompanyLatest(tk, year, cap, price, db = getDb()) {
    const row = db.prepare("SELECT cap_json, price_json FROM companies WHERE tk = ?").get(tk);
    if (!row) return;
    const capMap = JSON.parse(row.cap_json);
    const priceMap = JSON.parse(row.price_json);
    if (cap != null) capMap[year] = cap;
    if (price != null) priceMap[year] = price;
    db.prepare("UPDATE companies SET cap_json = ?, price_json = ? WHERE tk = ?").run(
        JSON.stringify(capMap),
        JSON.stringify(priceMap),
        tk
    );
}
