import { getDb, getCompanies, getConfig, updateCompanyLatest, setConfig } from "./db.js";
import { companiesData } from "./seed-data.js";

/**
 * Mô phỏng "nhịp thị trường": mỗi chu kỳ điều chỉnh nhẹ giá cổ phiếu & vốn hóa
 * của năm hiện tại theo bước ngẫu nhiên (random walk) CÓ lực kéo về mức neo
 * (mean-reversion), lưu vào DB rồi báo cho các client đang theo dõi.
 *
 * Trước đây bước ngẫu nhiên bị lệch dương cố định nên giá trôi tăng và cộng dồn
 * vô hạn theo thời gian. Nay dùng nhiễu cân bằng quanh 0 cộng với lực kéo về
 * mức "hợp lý" (giá/vốn hóa gốc trong seed), nên giá dao động quanh mức neo thay
 * vì tích lũy một chiều.
 *
 * @param {number} reversion Lực kéo về mức neo mỗi tick (0..1). Càng lớn càng bám neo.
 */
export function startMarketSimulation({ intervalMs = 5000, volatility = 0.006, reversion = 0.02, onTick } = {}) {
    const db = getDb();
    const cfg = getConfig(db);
    const years = cfg.years || [2020, 2021, 2022, 2023, 2024, 2025, 2026];
    const currentYear = Math.max(...years);

    // Mức neo = giá & vốn hóa gốc của năm hiện tại (từ seed) — coi như "giá trị hợp lý".
    const anchors = new Map();
    for (const c of companiesData) {
        anchors.set(c.tk, { price: c.price?.[currentYear] ?? null, cap: c.cap?.[currentYear] ?? null });
    }

    function tick() {
        const companies = getCompanies(db);
        const changes = [];

        db.exec("BEGIN;");
        try {
            for (const c of companies) {
                const price = c.price[currentYear];
                const cap = c.cap[currentYear];
                if (price == null) continue;

                const anchorPrice = anchors.get(c.tk)?.price ?? price;

                // Nhiễu cân bằng quanh 0 (không thiên hướng) + lực kéo về mức neo.
                const noise = (Math.random() - 0.5) * 2 * volatility;
                const pull = reversion * (anchorPrice - price) / price;
                const pct = pull + noise;
                const newPrice = Math.max(0.01, +(price * (1 + pct)).toFixed(2));
                // Vốn hóa biến động cùng tỷ lệ với giá.
                const newCap = cap != null ? +(cap * (newPrice / price)).toFixed(2) : null;

                updateCompanyLatest(c.tk, currentYear, newCap, newPrice, db);
                changes.push({
                    tk: c.tk,
                    price: newPrice,
                    cap: newCap,
                    dir: newPrice >= price ? "up" : "down"
                });
            }
            db.exec("COMMIT;");
        } catch (err) {
            db.exec("ROLLBACK;");
            throw err;
        }

        const updatedAt = new Date().toISOString();
        setConfig("updatedAt", updatedAt, db);

        const payload = { type: "tick", year: currentYear, updatedAt, changes };
        if (typeof onTick === "function") onTick(payload);
        return payload;
    }

    const timer = setInterval(tick, intervalMs);
    timer.unref?.();

    return {
        stop() {
            clearInterval(timer);
        },
        tickOnce: tick,
        currentYear
    };
}
