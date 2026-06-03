import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

import { getDb, getFullState } from "./db.js";
import { seed, ensureBenchmarks, ensureCompanyBusiness, ensureYear2020, ensureAsiaAndCountry, ensureAiRevenue, ensureCatalogExtras } from "./seed.js";
import { startMarketSimulation } from "./market.js";
import { refreshLiveLlm } from "./sources/live-llm.js";

const LIVE_LLM_REFRESH_MS = 6 * 60 * 60 * 1000; // 6 giờ

function startLiveLlm() {
    const run = () => refreshLiveLlm()
        .then(p => console.log(`✅ LLM trực tiếp: ${p.count} model (LMArena Elo + OpenRouter), bổ sung giá/context cho ${p.enriched}.`))
        .catch(e => console.warn(`⚠️  Không lấy được dữ liệu LLM trực tiếp (giữ cache cũ): ${e.message}`));
    run();
    const timer = setInterval(run, LIVE_LLM_REFRESH_MS);
    timer.unref?.();
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = resolve(__dirname, "..", "public");

const PORT = Number(process.env.PORT) || 5500;
const HOST = process.env.HOST || "0.0.0.0";
const TICK_MS = Number(process.env.TICK_MS) || 5000;

const MIME = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".webmanifest": "application/manifest+json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".ico": "image/x-icon",
    ".woff2": "font/woff2",
    ".map": "application/json; charset=utf-8"
};

// ----------------------------- SSE -----------------------------
const sseClients = new Set();

function broadcast(event, payload) {
    const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const res of sseClients) {
        try {
            res.write(data);
        } catch {
            sseClients.delete(res);
        }
    }
}

function handleStream(req, res) {
    res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no"
    });
    res.write(`retry: 3000\n\n`);
    res.write(`event: hello\ndata: ${JSON.stringify({ ts: Date.now() })}\n\n`);
    sseClients.add(res);

    const ping = setInterval(() => {
        try {
            res.write(`: ping\n\n`);
        } catch {
            /* ignore */
        }
    }, 25000);
    ping.unref?.();

    req.on("close", () => {
        clearInterval(ping);
        sseClients.delete(res);
    });
}

// ----------------------------- API -----------------------------
function sendJson(res, status, obj) {
    const body = JSON.stringify(obj);
    res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Length": Buffer.byteLength(body),
        "Cache-Control": "no-store"
    });
    res.end(body);
}

function handleApi(req, res, pathname) {
    if (pathname === "/api/health") {
        return sendJson(res, 200, { ok: true, clients: sseClients.size, ts: Date.now() });
    }
    if (pathname === "/api/state") {
        return sendJson(res, 200, getFullState());
    }
    if (pathname === "/api/stream") {
        return handleStream(req, res);
    }
    return sendJson(res, 404, { error: "Không tìm thấy endpoint" });
}

// ----------------------------- STATIC -----------------------------
async function serveStatic(req, res, pathname) {
    let rel = decodeURIComponent(pathname);
    if (rel === "/" || rel === "") rel = "/index.html";

    const filePath = normalize(join(PUBLIC_DIR, rel));
    if (!filePath.startsWith(PUBLIC_DIR)) {
        res.writeHead(403).end("Forbidden");
        return;
    }

    try {
        const info = await stat(filePath);
        if (info.isDirectory()) {
            return serveStatic(req, res, join(rel, "index.html"));
        }
        const data = await readFile(filePath);
        const type = MIME[extname(filePath).toLowerCase()] || "application/octet-stream";
        res.writeHead(200, {
            "Content-Type": type,
            "Content-Length": data.length,
            "Cache-Control": "no-cache, must-revalidate",
            "Last-Modified": info.mtime.toUTCString()
        });
        res.end(data);
    } catch {
        res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
        res.end("<h1>404</h1><p>Không tìm thấy tài nguyên.</p>");
    }
}

// ----------------------------- BOOT -----------------------------
function start() {
    getDb();
    const result = seed();
    console.log(
        result.seeded
            ? `✅ Đã gieo dữ liệu lần đầu vào SQLite (${result.companies} công ty).`
            : `ℹ️  SQLite đã có dữ liệu sẵn, không gieo lại.`
    );
    const bench = ensureBenchmarks();
    if (bench.added) console.log(`✅ Đã bổ sung ${bench.benchmarks} bộ benchmark cho database.`);
    const biz = ensureCompanyBusiness();
    if (biz.updated) console.log(`✅ Đã bổ sung báo cáo mô hình kinh doanh cho ${biz.updated} công ty.`);
    const y2020 = ensureYear2020();
    if (y2020.configUpdated || y2020.companiesPatched) {
        console.log(`✅ Mốc tăng trưởng 2020→2026${y2020.companiesPatched ? ` · đã bổ sung năm 2020 cho ${y2020.companiesPatched} công ty` : ""}.`);
    }
    const asia = ensureAsiaAndCountry();
    if (asia.listedAdded || asia.privAdded) {
        console.log(`✅ Bổ sung châu Á: +${asia.listedAdded} niêm yết, +${asia.privAdded} tư nhân (lọc 🇨🇳🇰🇷🇯🇵).`);
    }
    const aiRev = ensureAiRevenue();
    if (aiRev.listed || aiRev.priv) {
        console.log(`✅ Doanh thu AI: cập nhật ${aiRev.listed} niêm yết, ${aiRev.priv} tư nhân.`);
    }
    const catalog = ensureCatalogExtras();
    if (catalog.modelsAdded || catalog.productsAdded) {
        console.log(`✅ Catalog: +${catalog.modelsAdded} model, +${catalog.productsAdded} ứng dụng.`);
    }

    startLiveLlm();

    const market = startMarketSimulation({
        intervalMs: TICK_MS,
        onTick: (payload) => broadcast("tick", payload)
    });

    const server = createServer((req, res) => {
        const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
        const pathname = url.pathname;

        if (pathname.startsWith("/api/")) {
            try {
                return handleApi(req, res, pathname);
            } catch (err) {
                console.error("API error:", err);
                return sendJson(res, 500, { error: "Lỗi máy chủ" });
            }
        }
        return serveStatic(req, res, pathname);
    });

    server.listen(PORT, HOST, () => {
        console.log(`🚀 AI Ecosystem Dashboard chạy tại http://localhost:${PORT}`);
        console.log(`   • REST API:   /api/state, /api/health`);
        console.log(`   • Real-time:  /api/stream (SSE) · nhịp ${TICK_MS}ms`);
    });

    const shutdown = () => {
        console.log("\n⏹️  Đang dừng máy chủ...");
        market.stop();
        for (const res of sseClients) res.end();
        server.close(() => process.exit(0));
        setTimeout(() => process.exit(0), 2000).unref?.();
    };
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
}

start();
