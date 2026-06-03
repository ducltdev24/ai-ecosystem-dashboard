import { getDb, isSeeded, isBenchmarksSeeded, setConfig, getDbPath } from "./db.js";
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
    BASE_YEAR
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
    // Đã có benchmark: chỉ đồng bộ phần chi tiết (cho DB cũ thiếu detail).
    syncBenchmarkDetails(db);
    return { added: false, detailsSynced: true };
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
            "INSERT INTO companies(tk, tier, name, note, cap_json, price_json, pe, revenue2025, ceo, business_json) VALUES(?,?,?,?,?,?,?,?,?,?)"
        );
        for (const c of companiesData) {
            insCo.run(c.tk, c.tier, c.name, c.note, JSON.stringify(c.cap), JSON.stringify(c.price), c.pe ?? null, c.revenue2025 ?? null, c.ceo ?? null, c.business ? JSON.stringify(c.business) : null);
        }

        const insPTier = db.prepare("INSERT INTO private_tiers(id, label, emoji, color, descr) VALUES(?,?,?,?,?)");
        for (const t of PRIVATE_TIERS) insPTier.run(t.id, t.label, t.emoji, t.color, t.descr);

        const insPriv = db.prepare(
            "INSERT INTO private_companies(ptier, name, cat, val, arr, round, status, ceo, note) VALUES(?,?,?,?,?,?,?,?,?)"
        );
        for (const c of privateCompanies) {
            insPriv.run(c.ptier, c.name, c.cat, c.val ?? null, c.arr, c.round, c.status, c.ceo, c.note);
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
