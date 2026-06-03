import { getDb, getCompanies, getConfig, updateCompanyLatest, setConfig } from "./db.js";

/**
 * Mô phỏng "nhịp thị trường": mỗi chu kỳ điều chỉnh nhẹ giá cổ phiếu & vốn hóa
 * của năm hiện tại theo bước ngẫu nhiên (random walk), lưu vào DB rồi báo cho
 * các client đang theo dõi để các tab tự cập nhật theo thời gian.
 */
export function startMarketSimulation({ intervalMs = 5000, volatility = 0.006, onTick } = {}) {
    const db = getDb();
    const cfg = getConfig(db);
    const years = cfg.years || [2021, 2022, 2023, 2024, 2025, 2026];
    const currentYear = Math.max(...years);

    function tick() {
        const companies = getCompanies(db);
        const changes = [];

        db.exec("BEGIN;");
        try {
            for (const c of companies) {
                const price = c.price[currentYear];
                const cap = c.cap[currentYear];
                if (price == null) continue;

                // Bước ngẫu nhiên ±volatility, lệch nhẹ dương để mô phỏng đà thị trường.
                const pct = (Math.random() - 0.48) * 2 * volatility;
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
