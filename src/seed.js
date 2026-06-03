import { getDb, getConfig, isSeeded, isBenchmarksSeeded, setConfig, getDbPath } from "./db.js";
import {
    TIERS,
    companiesData,
    PRIVATE_TIERS,
    privateCompanies,
    MODEL_CATEGORIES,
    modelsData,
    PRODUCT_CATEGORIES,
    productsData,
    SECONDARY_CHARTS,
    BENCHMARKS,
    benchmarkScores,
    BENCHMARK_TIMELINE,
    YEARS,
    BASE_YEAR,
    COUNTRIES
} from "./seed-data.js";

/** Gieo dữ liệu benchmark (idempotent). */
function insertBenchmarks(db) {
    const insBench = db.prepare(
        "INSERT INTO benchmarks(id, label, unit, color, maxScale, descr, detail_json, ord) VALUES(?,?,?,?,?,?,?,?)"
    );
    BENCHMARKS.forEach((b, i) =>
        insBench.run(b.id, b.label, b.unit, b.color, b.maxScale, b.descr, b.detail ? JSON.stringify(b.detail) : null, i)
    );

    const insScore = db.prepare(
        "INSERT INTO benchmark_scores(bench, rank, model, org, flag, score, prev, prevName) VALUES(?,?,?,?,?,?,?,?)"
    );
    for (const s of benchmarkScores) {
        insScore.run(s.bench, s.rank, s.model, s.org, s.flag, s.score, s.prev ?? null, s.prevName ?? null);
    }
}

/**
 * Bổ sung báo cáo mô hình kinh doanh cho các công ty đã có sẵn trong DB cũ.
 * Idempotent: chỉ ghi cho công ty đang thiếu business_json.
 */
export function ensureCompanyBusiness() {
    const db = getDb();
    const missing = db.prepare("SELECT COUNT(*) AS n FROM companies WHERE business_json IS NULL").get();
    if (!missing.n) return { updated: 0 };
    const upd = db.prepare("UPDATE companies SET business_json = ? WHERE tk = ? AND business_json IS NULL");
    let count = 0;
    db.exec("BEGIN;");
    try {
        for (const c of companiesData) {
            if (c.business) {
                const res = upd.run(JSON.stringify(c.business), c.tk);
                count += Number(res.changes || 0);
            }
        }
        db.exec("COMMIT;");
    } catch (err) {
        db.exec("ROLLBACK;");
        throw err;
    }
    return { updated: count };
}

/** Đồng bộ phần mô tả chi tiết của benchmark vào DB (idempotent). */
function syncBenchmarkDetails(db) {
    const upd = db.prepare("UPDATE benchmarks SET detail_json = ? WHERE id = ?");
    for (const b of BENCHMARKS) {
        if (b.detail) upd.run(JSON.stringify(b.detail), b.id);
    }
}

/**
 * Gieo lại toàn bộ bảng điểm benchmark khi dữ liệu seed thay đổi (vd. thêm model).
 * Trả về true nếu đã đồng bộ lại.
 */
function syncBenchmarkScores(db) {
    const row = db.prepare("SELECT COUNT(*) AS n FROM benchmark_scores").get();
    if (Number(row.n) === benchmarkScores.length) return false;
    const insScore = db.prepare(
        "INSERT INTO benchmark_scores(bench, rank, model, org, flag, score, prev, prevName) VALUES(?,?,?,?,?,?,?,?)"
    );
    db.exec("BEGIN;");
    try {
        db.prepare("DELETE FROM benchmark_scores").run();
        for (const s of benchmarkScores) {
            insScore.run(s.bench, s.rank, s.model, s.org, s.flag, s.score, s.prev ?? null, s.prevName ?? null);
        }
        db.exec("COMMIT;");
    } catch (err) {
        db.exec("ROLLBACK;");
        throw err;
    }
    return true;
}

/**
 * Bổ sung benchmark cho database đã seed trước đó (migration nhẹ).
 * Cho phép DB cũ nhận tab Benchmark + phần chi tiết mà không gieo lại từ đầu.
 */
export function ensureBenchmarks() {
    const db = getDb();
    if (!isBenchmarksSeeded(db)) {
        db.exec("BEGIN;");
        try {
            insertBenchmarks(db);
            db.exec("COMMIT;");
        } catch (err) {
            db.exec("ROLLBACK;");
            throw err;
        }
        setConfig("benchmarkTimeline", BENCHMARK_TIMELINE, db);
        return { added: true, benchmarks: BENCHMARKS.length };
    }
    // Đã có benchmark: đồng bộ phần chi tiết + bảng điểm (cho DB cũ).
    syncBenchmarkDetails(db);
    const scoresSynced = syncBenchmarkScores(db);
    if (scoresSynced) setConfig("benchmarkTimeline", BENCHMARK_TIMELINE, db);
    return { added: false, detailsSynced: true, scoresSynced };
}

/** Cập nhật mốc tăng trưởng 2020→2026 và bổ sung giá/vốn hóa năm 2020 cho DB đã có sẵn. */
export function ensureYear2020() {
    const db = getDb();
    const cfg = getConfig(db);
    const years = Array.isArray(cfg.years) ? cfg.years : [];
    let configUpdated = false;
    if (cfg.baseYear !== BASE_YEAR || !years.includes(2020)) {
        setConfig("years", YEARS, db);
        setConfig("baseYear", BASE_YEAR, db);
        configUpdated = true;
    }

    const upd = db.prepare("UPDATE companies SET cap_json = ?, price_json = ? WHERE tk = ?");
    let companiesPatched = 0;
    db.exec("BEGIN;");
    try {
        for (const c of companiesData) {
            if (c.price[2020] == null) continue;
            const row = db.prepare("SELECT cap_json, price_json FROM companies WHERE tk = ?").get(c.tk);
            if (!row) continue;
            const cap = JSON.parse(row.cap_json);
            const price = JSON.parse(row.price_json);
            if (price[2020] != null && cap[2020] != null) continue;
            price[2020] = c.price[2020];
            if (c.cap[2020] != null) cap[2020] = c.cap[2020];
            upd.run(JSON.stringify(cap), JSON.stringify(price), c.tk);
            companiesPatched++;
        }
        db.exec("COMMIT;");
    } catch (err) {
        db.exec("ROLLBACK;");
        throw err;
    }
    return { configUpdated, companiesPatched };
}

function ensureColumn(db, table, column, defaultVal) {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all();
    if (!cols.some((c) => c.name === column)) {
        db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} TEXT DEFAULT '${defaultVal}'`);
    }
}

/** Bổ sung cột country, công ty châu Á (CN/KR/JP) và cấu hình lọc quốc gia. */
export function ensureAsiaAndCountry() {
    const db = getDb();
    ensureColumn(db, "companies", "country", "US");
    ensureColumn(db, "private_companies", "country", "US");

    const updCo = db.prepare("UPDATE companies SET country = ?, tier = ?, name = ?, note = ? WHERE tk = ?");
    const insCo = db.prepare(
        "INSERT OR IGNORE INTO companies(tk, tier, name, note, cap_json, price_json, pe, revenue2025, ceo, business_json, country) VALUES(?,?,?,?,?,?,?,?,?,?,?)"
    );
    let listedAdded = 0;

    db.exec("BEGIN;");
    try {
        for (const c of companiesData) {
            const res = insCo.run(
                c.tk, c.tier, c.name, c.note, JSON.stringify(c.cap), JSON.stringify(c.price),
                c.pe ?? null, c.revenue2025 ?? null, c.ceo ?? null,
                c.business ? JSON.stringify(c.business) : null, c.country || "US"
            );
            if (res.changes) listedAdded++;
            else updCo.run(c.country || "US", c.tier, c.name, c.note, c.tk);
        }

        const updPrivCountry = db.prepare("UPDATE private_companies SET country = ? WHERE name = ?");
        const insPriv = db.prepare(
            "INSERT INTO private_companies(ptier, name, cat, val, arr, round, status, ceo, note, country) VALUES(?,?,?,?,?,?,?,?,?,?)"
        );
        db.prepare("DELETE FROM private_companies WHERE name = 'SenseTime'").run();

        let privAdded = 0;
        for (const c of privateCompanies) {
            const exists = db.prepare("SELECT id FROM private_companies WHERE name = ?").get(c.name);
            if (exists) updPrivCountry.run(c.country || "US", c.name);
            else {
                insPriv.run(c.ptier, c.name, c.cat, c.val ?? null, c.arr, c.round, c.status, c.ceo, c.note, c.country || "US");
                privAdded++;
            }
        }
        setConfig("countries", COUNTRIES, db);
        db.exec("COMMIT;");
        return { listedAdded, privAdded };
    } catch (err) {
        db.exec("ROLLBACK;");
        throw err;
    }
}

/** Đồng bộ doanh thu/ARR chỉ mảng AI từ seed (không ghi đè giá real-time). */
export function ensureAiRevenue() {
    const db = getDb();
    const updRev = db.prepare("UPDATE companies SET revenue2025 = ? WHERE tk = ?");
    const updArr = db.prepare("UPDATE private_companies SET arr = ? WHERE name = ?");
    let listed = 0;
    let priv = 0;
    db.exec("BEGIN;");
    try {
        for (const c of companiesData) {
            if (!c.revenue2025) continue;
            const r = updRev.run(c.revenue2025, c.tk);
            if (r.changes) listed++;
        }
        for (const c of privateCompanies) {
            if (!c.arr || c.arr === "—") continue;
            const r = updArr.run(c.arr, c.name);
            if (r.changes) priv++;
        }
        db.exec("COMMIT;");
        return { listed, priv };
    } catch (err) {
        db.exec("ROLLBACK;");
        throw err;
    }
}

/** Bổ sung model/ứng dụng mới (Doubao, Pangu…) nếu DB đã seed trước đó. */
export function ensureCatalogExtras() {
    const db = getDb();
    const extras = [
        { cat: "llm", rank: 11, name: "Pangu 5.0", org: "Huawei", flag: "🇨🇳", metric: "BenchLM 80", open: 0, note: "LLM doanh nghiệp & cloud; huấn luyện trên Ascend." },
        { cat: "chat", rank: 8, name: "Doubao", org: "ByteDance", flag: "🇨🇳", metric: "~120M MAU", note: "Trợ lý Doubao/TikTok; tăng nhanh tại Trung Quốc." },
        { cat: "chat", rank: 9, name: "ERNIE Bot", org: "Baidu", flag: "🇨🇳", metric: "~80M MAU", note: "Ứng dụng Ernie; tích hợp search Baidu." }
    ];
    const existsModel = db.prepare("SELECT id FROM models WHERE cat = ? AND name = ?");
    const insModel = db.prepare(
        "INSERT INTO models(cat, rank, name, org, flag, metric, open, note) VALUES(?,?,?,?,?,?,?,?)"
    );
    const existsProd = db.prepare("SELECT id FROM products WHERE cat = ? AND name = ?");
    const insProd = db.prepare(
        "INSERT INTO products(cat, rank, name, org, flag, metric, note) VALUES(?,?,?,?,?,?,?)"
    );
    let modelsAdded = 0;
    let productsAdded = 0;
    for (const row of extras) {
        if (row.open != null) {
            if (existsModel.get(row.cat, row.name)) continue;
            insModel.run(row.cat, row.rank, row.name, row.org, row.flag, row.metric, row.open, row.note);
            modelsAdded++;
        } else {
            if (existsProd.get(row.cat, row.name)) continue;
            insProd.run(row.cat, row.rank, row.name, row.org, row.flag, row.metric, row.note);
            productsAdded++;
        }
    }
    return { modelsAdded, productsAdded };
}

/**
 * Gieo dữ liệu vào SQLite. Mặc định chỉ gieo khi DB trống.
 * @param {{ force?: boolean }} opts force=true sẽ xóa và gieo lại từ đầu.
 */
export function seed({ force = false } = {}) {
    const db = getDb();

    if (isSeeded(db) && !force) {
        return { seeded: false, reason: "DB đã có dữ liệu" };
    }

    const run = db.exec.bind(db);

    const tx = () => {
        // Xóa dữ liệu cũ (theo thứ tự an toàn).
        for (const t of [
            "companies",
            "tiers",
            "private_companies",
            "private_tiers",
            "models",
            "model_categories",
            "products",
            "product_categories",
            "secondary_charts",
            "benchmark_scores",
            "benchmarks",
            "config"
        ]) {
            run(`DELETE FROM ${t};`);
        }

        const insTier = db.prepare("INSERT INTO tiers(id, label, emoji, color, descr) VALUES(?,?,?,?,?)");
        for (const t of TIERS) insTier.run(t.id, t.label, t.emoji, t.color, t.descr);

        const insCo = db.prepare(
            "INSERT INTO companies(tk, tier, name, note, cap_json, price_json, pe, revenue2025, ceo, business_json, country) VALUES(?,?,?,?,?,?,?,?,?,?,?)"
        );
        for (const c of companiesData) {
            insCo.run(c.tk, c.tier, c.name, c.note, JSON.stringify(c.cap), JSON.stringify(c.price), c.pe ?? null, c.revenue2025 ?? null, c.ceo ?? null, c.business ? JSON.stringify(c.business) : null, c.country || "US");
        }

        const insPTier = db.prepare("INSERT INTO private_tiers(id, label, emoji, color, descr) VALUES(?,?,?,?,?)");
        for (const t of PRIVATE_TIERS) insPTier.run(t.id, t.label, t.emoji, t.color, t.descr);

        const insPriv = db.prepare(
            "INSERT INTO private_companies(ptier, name, cat, val, arr, round, status, ceo, note, country) VALUES(?,?,?,?,?,?,?,?,?,?)"
        );
        for (const c of privateCompanies) {
            insPriv.run(c.ptier, c.name, c.cat, c.val ?? null, c.arr, c.round, c.status, c.ceo, c.note, c.country || "US");
        }

        const insMCat = db.prepare("INSERT INTO model_categories(id, label, color, src) VALUES(?,?,?,?)");
        for (const c of MODEL_CATEGORIES) insMCat.run(c.id, c.label, c.color, c.src);

        const insModel = db.prepare(
            "INSERT INTO models(cat, rank, name, org, flag, metric, open, note) VALUES(?,?,?,?,?,?,?,?)"
        );
        for (const m of modelsData) insModel.run(m.cat, m.rank, m.name, m.org, m.flag, m.metric, m.open ? 1 : 0, m.note);

        const insPCat = db.prepare("INSERT INTO product_categories(id, label, color, src) VALUES(?,?,?,?)");
        for (const c of PRODUCT_CATEGORIES) insPCat.run(c.id, c.label, c.color, c.src);

        const insProd = db.prepare(
            "INSERT INTO products(cat, rank, name, org, flag, metric, note) VALUES(?,?,?,?,?,?,?)"
        );
        for (const p of productsData) insProd.run(p.cat, p.rank, p.name, p.org, p.flag, p.metric, p.note);

        const insChart = db.prepare("INSERT INTO secondary_charts(id, labels_json, data_json) VALUES(?,?,?)");
        for (const [id, c] of Object.entries(SECONDARY_CHARTS)) {
            insChart.run(id, JSON.stringify(c.labels), JSON.stringify(c.data));
        }

        insertBenchmarks(db);
    };

    run("BEGIN;");
    try {
        tx();
        run("COMMIT;");
    } catch (err) {
        run("ROLLBACK;");
        throw err;
    }

    setConfig("years", YEARS, db);
    setConfig("baseYear", BASE_YEAR, db);
    setConfig("countries", COUNTRIES, db);
    setConfig("benchmarkTimeline", BENCHMARK_TIMELINE, db);
    setConfig("updatedAt", new Date().toISOString(), db);

    return { seeded: true, companies: companiesData.length };
}

// Cho phép chạy trực tiếp: `node src/seed.js [--force]`
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("seed.js")) {
    const force = process.argv.includes("--force");
    const result = seed({ force });
    if (result.seeded) {
        console.log(`✅ Đã gieo dữ liệu vào SQLite (${getDbPath()}) · ${result.companies} công ty niêm yết.`);
    } else {
        console.log(`ℹ️  Bỏ qua gieo dữ liệu: ${result.reason}. Dùng --force để gieo lại.`);
    }
}
