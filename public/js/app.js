// ======================= LOGIC & RENDER (client) =======================
// Dữ liệu được nạp từ REST API /api/state và cập nhật real-time qua SSE /api/stream.

let TIERS = [], companies = [], PRIVATE_TIERS = [], privateCompanies = [], COUNTRIES = [];
let currentCountry = "ALL";
let MODEL_CATEGORIES = [], modelsData = [], PRODUCT_CATEGORIES = [], productsData = [];
let SECONDARY_CHARTS = {};
let BENCHMARKS = [], benchmarkScores = [], BENCHMARK_TIMELINE = null;
let benchTimelineChart = null;
let YEARS = [2020, 2021, 2022, 2023, 2024, 2025, 2026];
let BASE_YEAR = 2020;
let CUR = 2026; // năm hiện tại (mới nhất) — dữ liệu được cập nhật theo thời gian

// Bảng màu cho các biểu đồ phụ (khớp thiết kế gốc)
const CHART_COLORS = {
    chipShare: ['#76b900', '#f97316', '#ef4444', '#64748b'],
    cloudGrowth: ['#3b82f6', '#6366f1', '#f59e0b'],
    unicorn: ['#d97706', '#10b981', '#3b82f6', '#ef4444'],
    llmIndex: ['#d97706', '#10b981', '#3b82f6', '#ef4444', '#ef4444'],
    chatMau: ['#0ea5e9', '#3b82f6', '#10b981', '#6366f1', '#ef4444', '#d97706', '#64748b'],
    codeShare: ['#8b5cf6', '#3b82f6', '#d97706', '#10b981', '#f59e0b', '#64748b']
};

function calcGrowthPrice(c) { let b = c.price[BASE_YEAR], cur = c.price[CUR]; if (!b || !cur) return null; return Math.round((cur - b) / b * 100); }
function formatCap(v) { if (!v) return "N/A"; return v >= 1000 ? `$${(v / 1000).toFixed(1)}T` : `$${Math.round(v)}B`; }
function formatPrice(p) { return `$${p.toFixed(2)}`; }
/** Chuỗi doanh thu/ARR ($215.9B, $148M…) → số tỷ USD để so sánh & vẽ thanh. */
function parseMoneyB(s) {
    if (!s || s === "—" || s === "N/A") return null;
    const m = String(s).replace(/~/g, "").match(/([\d.]+)\s*([MBT])?/i);
    if (!m) return null;
    let n = parseFloat(m[1]);
    const u = (m[2] || "B").toUpperCase();
    if (u === "M") return n / 1000;
    if (u === "T") return n * 1000;
    return n;
}
function formatRevB(b) {
    if (b == null) return "N/A";
    return b >= 1000 ? `$${(b / 1000).toFixed(1)}T` : b >= 1 ? `$${b % 1 ? b.toFixed(1) : Math.round(b)}B` : `$${Math.round(b * 1000)}M`;
}
function getTierColor(tid) { return TIERS.find(t => t.id === tid)?.color || "#6b7280"; }
function getTierById(tid) { return TIERS.find(t => t.id === tid); }
function getGrowthColor(g) { if (g === null) return "#475569"; if (g > 300) return "#fbbf24"; if (g > 100) return "#10b981"; if (g > 30) return "#3b82f6"; if (g > 0) return "#6366f1"; return "#ef4444"; }

const COUNTRY_FLAGS = { US: "🇺🇸", EU: "🇪🇺", CN: "🇨🇳", KR: "🇰🇷", JP: "🇯🇵", TW: "🇹🇼", ALL: "🌐" };
const CLOUD_TKS_BY_COUNTRY = {
    ALL: ["MSFT", "GOOGL", "AMZN", "ORCL"],
    US: ["MSFT", "GOOGL", "AMZN", "ORCL"],
    CN: ["BABA", "BIDU", "0700"],
    EU: ["SAP"],
    KR: ["035420"],
    JP: ["9984"],
    TW: ["TSM"]
};
function getCountryFlag(code) { return COUNTRY_FLAGS[code] || "🌐"; }
function getCountryLabel(code) { return COUNTRIES.find(c => c.id === code)?.label || code; }
function filterListed(list) {
    if (!currentCountry || currentCountry === "ALL") return list;
    return list.filter(c => c.country === currentCountry);
}
function filterPrivateList(list) {
    if (!currentCountry || currentCountry === "ALL") return list;
    return list.filter(c => c.country === currentCountry);
}

// ----------------------------- Modal charts -----------------------------
let currentCompany = null;
let capChartInstance = null, priceChartInstance = null;
let capLog = false, priceLog = false;

function renderModalCharts() {
    if (!currentCompany) return;
    const tier = getTierById(currentCompany.tier);
    const capData = YEARS.map(y => currentCompany.cap[y] || null);
    const priceData = YEARS.map(y => currentCompany.price[y] || null);

    if (capChartInstance) capChartInstance.destroy();
    const ctxCap = document.getElementById("modalCapChart").getContext("2d");
    capChartInstance = new Chart(ctxCap, {
        type: 'line',
        data: { labels: YEARS, datasets: [{ label: 'Vốn hóa (tỷ USD)', data: capData, borderColor: tier.color, backgroundColor: tier.color + "20", fill: true, tension: 0.2, pointRadius: 4 }] },
        options: { responsive: true, maintainAspectRatio: true, plugins: { tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${formatCap(ctx.raw)}` } } }, scales: { y: { type: capLog ? 'logarithmic' : 'linear', ticks: { callback: (v) => v >= 1000 ? (v / 1000) + "T" : v + "B" }, title: { display: true, text: capLog ? 'Log scale (tỷ USD)' : 'Linear (tỷ USD)' } } } }
    });
    if (priceChartInstance) priceChartInstance.destroy();
    const ctxPrice = document.getElementById("modalPriceChart").getContext("2d");
    priceChartInstance = new Chart(ctxPrice, {
        type: 'line',
        data: { labels: YEARS, datasets: [{ label: 'Giá cổ phiếu (USD)', data: priceData, borderColor: tier.color, backgroundColor: tier.color + "20", fill: true, tension: 0.2, pointRadius: 4 }] },
        options: { responsive: true, maintainAspectRatio: true, plugins: { tooltip: { callbacks: { label: (ctx) => `$${ctx.raw?.toFixed(2)}` } } }, scales: { y: { type: priceLog ? 'logarithmic' : 'linear', ticks: { callback: (v) => `$${v}` }, title: { display: true, text: priceLog ? 'Log scale (USD)' : 'Linear (USD)' } } } }
    });
}

function toggleCapScale() { capLog = !capLog; renderModalCharts(); updateToggleButtons(); }
function togglePriceScale() { priceLog = !priceLog; renderModalCharts(); updateToggleButtons(); }
function updateToggleButtons() {
    const capBtn = document.getElementById("capScaleBtn");
    const priceBtn = document.getElementById("priceScaleBtn");
    if (capBtn) capBtn.classList.toggle("active", capLog);
    if (priceBtn) priceBtn.classList.toggle("active", priceLog);
}

function openModal(company) {
    currentCompany = company;
    capLog = false; priceLog = false;
    const tier = getTierById(company.tier);
    const growthPrice = calcGrowthPrice(company);
    const cap26 = company.cap[CUR];
    const price26 = company.price[CUR];
    const peers = companies.filter(c => c.tier === company.tier && c.tk !== company.tk).slice(0, 5);
    const modalBody = document.getElementById("modalBody");
    modalBody.innerHTML = `
        <div class="modal-header"><div class="modal-ticker" style="color:${tier.color}">${getCountryFlag(company.country)} ${company.tk}</div><div class="modal-name">${company.name}</div><div class="modal-tier-badge" style="background:${tier.color}20; color:${tier.color}">${tier.emoji} ${tier.label}</div><div class="modal-tier-badge" style="background:rgba(236,72,153,0.12); color:#f9a8d4">${getCountryLabel(company.country)}</div></div>
        <div class="modal-stats">
            <div class="modal-stat-item"><div class="modal-stat-label">Vốn hóa ${CUR}</div><div class="modal-stat-value">${formatCap(cap26)}</div></div>
            <div class="modal-stat-item"><div class="modal-stat-label">Giá cổ phiếu</div><div class="modal-stat-value">${formatPrice(price26)}</div></div>
            <div class="modal-stat-item"><div class="modal-stat-label">Tăng trưởng giá (${BASE_YEAR}→${CUR})</div><div class="modal-stat-value" style="color:${getGrowthColor(growthPrice)}">${growthPrice !== null ? (growthPrice > 0 ? "+" : "") + growthPrice + "%" : "N/A"}</div></div>
            <div class="modal-stat-item"><div class="modal-stat-label">P/E (forward)</div><div class="modal-stat-value">${company.pe ? company.pe : "N/A"}</div></div>
            <div class="modal-stat-item"><div class="modal-stat-label">Doanh thu AI (FY2025)</div><div class="modal-stat-value">${company.revenue2025 || "N/A"}</div></div>
            <div class="modal-stat-item"><div class="modal-stat-label">CEO</div><div class="modal-stat-value" style="font-size:0.9rem;">${company.ceo || "—"}</div></div>
        </div>
        <div class="modal-note" style="border-left-color:${tier.color}"><strong>📌 ${company.note}</strong><br><span style="font-size:0.7rem;">📍 Giá cập nhật real-time (mô phỏng nhịp thị trường)</span></div>
        ${company.business ? `<div class="biz-report">
            <div class="biz-title" style="color:${tier.color}">🏢 Báo cáo mô hình kinh doanh</div>
            <div class="biz-item" style="border-left-color:${tier.color}"><span class="biz-label">⚙️ Mô hình</span><span class="biz-text">${company.business.model}</span></div>
            <div class="biz-item" style="border-left-color:${tier.color}"><span class="biz-label">💵 Nguồn doanh thu</span><span class="biz-text">${company.business.revenue}</span></div>
            <div class="biz-item" style="border-left-color:${tier.color}"><span class="biz-label">🛡️ Lợi thế cạnh tranh</span><span class="biz-text">${company.business.moat}</span></div>
            <div class="biz-item" style="border-left-color:#ef4444"><span class="biz-label">⚠️ Rủi ro chính</span><span class="biz-text">${company.business.risk}</span></div>
        </div>` : ""}
        <div class="modal-chart-row">
            <div class="chart-container"><div class="chart-header"><h4>📈 Vốn hóa thị trường (tỷ USD)</h4><button id="capScaleBtn" class="scale-toggle" onclick="toggleCapScale()">Linear</button></div><div class="modal-chart"><canvas id="modalCapChart"></canvas></div></div>
            <div class="chart-container"><div class="chart-header"><h4>💹 Giá cổ phiếu (USD)</h4><button id="priceScaleBtn" class="scale-toggle" onclick="togglePriceScale()">Linear</button></div><div class="modal-chart"><canvas id="modalPriceChart"></canvas></div></div>
        </div>
        ${peers.length ? `<div><div style="font-size:0.7rem; color:var(--text-muted);">🔗 Cùng tầng (click để xem):</div><div class="peer-list" id="peerList"></div></div>` : ""}
    `;
    renderModalCharts();
    updateToggleButtons();
    if (peers.length) {
        const peerDiv = document.getElementById("peerList");
        peerDiv.innerHTML = peers.map(p => `<span class="peer-item" data-tk="${p.tk}">${p.tk}</span>`).join("");
        peerDiv.querySelectorAll(".peer-item").forEach(el => el.addEventListener("click", (e) => { e.stopPropagation(); const peer = companies.find(c => c.tk === el.getAttribute("data-tk")); if (peer) openModal(peer); }));
    }
    document.getElementById("companyModal").classList.add("active");
}
function closeModal() { document.getElementById("companyModal").classList.remove("active"); if (capChartInstance) capChartInstance.destroy(); if (priceChartInstance) priceChartInstance.destroy(); currentCompany = null; }

function getPrivateTierById(pid) { return PRIVATE_TIERS.find(t => t.id === pid); }

function openPrivateModal(company) {
    currentCompany = null;
    if (capChartInstance) { capChartInstance.destroy(); capChartInstance = null; }
    if (priceChartInstance) { priceChartInstance.destroy(); priceChartInstance = null; }
    const tier = getPrivateTierById(company.ptier);
    const color = tier ? tier.color : "#ec4899";
    const grand = privateCompanies.reduce((s, c) => s + (c.val || 0), 0);
    const valShare = company.val && grand ? Math.round((company.val / grand) * 100) : null;
    const peers = privateCompanies.filter(c => c.ptier === company.ptier && c.name !== company.name).sort((a, b) => (b.val || 0) - (a.val || 0)).slice(0, 6);
    const modalBody = document.getElementById("modalBody");
    modalBody.innerHTML = `
        <div class="modal-header"><div class="modal-ticker" style="color:${color}">${getCountryFlag(company.country)} ${company.name}</div><div class="modal-name">${company.cat}</div>${tier ? `<div class="modal-tier-badge" style="background:${color}20; color:${color}">${tier.emoji} ${tier.label}</div>` : ""}<div class="modal-tier-badge" style="background:rgba(236,72,153,0.12); color:#f9a8d4">${getCountryLabel(company.country)}</div></div>
        <div class="modal-stats">
            <div class="modal-stat-item"><div class="modal-stat-label">Định giá gần nhất</div><div class="modal-stat-value" style="color:${color}">${company.val ? formatCap(company.val) : "Chưa định giá VC"}</div></div>
            <div class="modal-stat-item"><div class="modal-stat-label">Doanh thu AI (ARR)</div><div class="modal-stat-value">${company.arr && company.arr !== "—" ? company.arr : "N/A"}</div></div>
            <div class="modal-stat-item"><div class="modal-stat-label">% tổng định giá nhóm</div><div class="modal-stat-value">${valShare !== null ? valShare + "%" : "—"}</div></div>
            <div class="modal-stat-item"><div class="modal-stat-label">Trạng thái</div><div class="modal-stat-value" style="font-size:0.9rem;">${company.status || "—"}</div></div>
            <div class="modal-stat-item"><div class="modal-stat-label">Vòng gọi vốn</div><div class="modal-stat-value" style="font-size:0.9rem;">${company.round || "—"}</div></div>
            <div class="modal-stat-item"><div class="modal-stat-label">CEO / Sáng lập</div><div class="modal-stat-value" style="font-size:0.9rem;">${company.ceo || "—"}</div></div>
        </div>
        <div class="modal-note" style="border-left-color:${color}"><strong>📌 ${company.note}</strong><br><span style="font-size:0.7rem;">🦄 Công ty AI chưa niêm yết · số liệu vòng gọi vốn gần nhất (6/2026)</span></div>
        <div class="biz-report">
            <div class="biz-title" style="color:${color}">🏢 Hồ sơ công ty</div>
            <div class="biz-item" style="border-left-color:${color}"><span class="biz-label">🧩 Lĩnh vực</span><span class="biz-text">${company.cat}</span></div>
            <div class="biz-item" style="border-left-color:${color}"><span class="biz-label">🔁 Vòng gọi vốn gần nhất</span><span class="biz-text">${company.round || "—"}</span></div>
            <div class="biz-item" style="border-left-color:${color}"><span class="biz-label">📊 Trạng thái</span><span class="biz-text">${company.status || "—"}</span></div>
            ${tier ? `<div class="biz-item" style="border-left-color:${color}"><span class="biz-label">🏷️ Tầng lĩnh vực</span><span class="biz-text">${tier.label} — ${tier.desc || ""}</span></div>` : ""}
        </div>
        ${peers.length ? `<div><div style="font-size:0.7rem; color:var(--text-muted);">🔗 Cùng nhóm (click để xem):</div><div class="peer-list" id="peerList"></div></div>` : ""}
    `;
    if (peers.length) {
        const peerDiv = document.getElementById("peerList");
        peerDiv.innerHTML = peers.map(p => `<span class="peer-item" data-name="${p.name}">${p.name}</span>`).join("");
        peerDiv.querySelectorAll(".peer-item").forEach(el => el.addEventListener("click", (e) => { e.stopPropagation(); const peer = privateCompanies.find(c => c.name === el.getAttribute("data-name")); if (peer) openPrivateModal(peer); }));
    }
    document.getElementById("companyModal").classList.add("active");
}

// ----------------------------- Render tabs -----------------------------
function renderGrid(filterTier, sortBy) {
    let filtered = filterListed(filterTier === 0 ? companies : companies.filter(c => c.tier === filterTier));
    if (sortBy === "growth") filtered = [...filtered].sort((a, b) => (calcGrowthPrice(b) ?? -999) - (calcGrowthPrice(a) ?? -999));
    else filtered = [...filtered].sort((a, b) => (b.cap[CUR] || 0) - (a.cap[CUR] || 0));
    const tiersToShow = filterTier === 0 ? TIERS : TIERS.filter(t => t.id === filterTier);
    let html = "";
    for (const tier of tiersToShow) {
        const tierCos = filtered.filter(c => c.tier === tier.id);
        if (!tierCos.length) continue;
        html += `<div class="tier-section"><div class="tier-header" style="border-bottom-color:${tier.color}"><span class="tier-emoji">${tier.emoji}</span><span class="tier-title" style="color:${tier.color}">${tier.label}</span><span class="tier-desc">${tier.desc}</span></div><div class="company-grid">`;
        for (const c of tierCos) {
            const gPrice = calcGrowthPrice(c);
            const price26 = c.price[CUR];
            const sparkVals = YEARS.map(y => c.price[y]).filter(v => v !== undefined);
            const maxSpark = Math.max(...sparkVals, 1);
            html += `<div class="company-card" data-tk="${c.tk}" style="border-left-color:${tier.color}"><div class="sparkline">${sparkVals.map(v => `<div class="spark-bar" style="height:${Math.round((v / maxSpark) * 24)}px; background:${tier.color}"></div>`).join("")}</div>
                <div class="company-ticker" style="color:${tier.color}">${getCountryFlag(c.country)} ${c.tk}</div><div class="company-name">${c.name}</div>
                <div class="company-price">${formatPrice(price26)}</div>
                <div class="company-growth" style="background:${getGrowthColor(gPrice)}20; color:${getGrowthColor(gPrice)}">${gPrice !== null ? (gPrice > 0 ? "+" : "") + gPrice + "% từ " + BASE_YEAR : "N/A"}</div>
                <div class="company-note">${c.note.substring(0, 55)}${c.note.length > 55 ? "..." : ""}</div></div>`;
        }
        html += `</div></div>`;
    }
    document.getElementById("mainContent").innerHTML = html;
    document.querySelectorAll(".company-card").forEach(card => card.addEventListener("click", () => { const tk = card.getAttribute("data-tk"); const co = companies.find(c => c.tk === tk); if (co) openModal(co); }));
}
function renderMarkets(filterTier, sortBy) {
    let filtered = filterListed(filterTier === 0 ? companies : companies.filter(c => c.tier === filterTier));
    if (sortBy === "growth") {
        filtered = filtered.filter(c => calcGrowthPrice(c) !== null)
            .sort((a, b) => (calcGrowthPrice(b) ?? -999) - (calcGrowthPrice(a) ?? -999));
    } else {
        filtered = [...filtered].sort((a, b) => (b.cap[CUR] || 0) - (a.cap[CUR] || 0));
    }
    const maxCap = Math.max(...filtered.map(c => c.cap[CUR] || 0), 1);
    const maxGrowth = Math.max(...filtered.map(c => calcGrowthPrice(c) ?? 0), 1);

    const sortHint = sortBy === "growth"
        ? `Đang sắp theo tăng trưởng giá · ${filtered.length} công ty`
        : `Đang sắp theo vốn hóa · ${filtered.length} công ty`;

    let growthHtml = `<div class="markets-panel"><h3>📈 Tăng trưởng giá ${BASE_YEAR} → ${CUR}</h3><div class="markets-hint">${sortHint} · click dòng để xem báo cáo</div>`;
    for (const c of filtered.slice(0, 30)) {
        const g = calcGrowthPrice(c);
        const tierColor = getTierColor(c.tier);
        const gBar = g != null ? Math.min(100, Math.max(4, (g / maxGrowth) * 100)) : 0;
        growthHtml += `<div class="markets-row growth-row" data-tk="${c.tk}">
            <div class="markets-row-head"><span><span style="color:${tierColor};font-weight:600;">${getCountryFlag(c.country)} ${c.tk}</span> ${c.name}</span><span style="color:${getGrowthColor(g)}">${g != null ? (g > 0 ? "+" : "") + g + "%" : "N/A"}</span></div>
            <div class="markets-bar"><div style="width:${gBar}%;background:${getGrowthColor(g)}"></div></div>
        </div>`;
    }
    growthHtml += `</div>`;

    let capHtml = `<div class="markets-panel"><h3>💰 Vốn hóa ${CUR}</h3><div class="markets-hint">${sortHint} · click dòng để xem báo cáo</div>`;
    for (const c of filtered.slice(0, 30)) {
        const cap = c.cap[CUR] || 0;
        const widthPercent = (cap / maxCap) * 100;
        const tierColor = getTierColor(c.tier);
        capHtml += `<div class="markets-row cap-row" data-tk="${c.tk}">
            <div class="markets-row-head"><span><span style="color:${tierColor};font-weight:700;">${getCountryFlag(c.country)} ${c.tk}</span> ${c.name}</span><span style="font-weight:600;">${formatCap(cap)}</span></div>
            <div class="markets-bar markets-bar-cap"><div style="width:${widthPercent}%;background:${tierColor}"></div></div>
        </div>`;
    }
    capHtml += `</div>`;

    document.getElementById("mainContent").innerHTML = `<div class="markets-grid">${growthHtml}${capHtml}</div>`;
    document.querySelectorAll(".markets-row").forEach(row => row.addEventListener("click", () => {
        const co = companies.find(c => c.tk === row.getAttribute("data-tk"));
        if (co) openModal(co);
    }));
}

function renderRevenue(filterTier, sortBy) {
    let filtered = filterListed(filterTier === 0 ? companies : companies.filter(c => c.tier === filterTier));
    const withRev = filtered.filter(c => parseMoneyB(c.revenue2025) != null);
    const noRev = filtered.filter(c => parseMoneyB(c.revenue2025) == null);

    if (sortBy === "cap") {
        filtered = [...withRev, ...noRev].sort((a, b) => (b.cap[CUR] || 0) - (a.cap[CUR] || 0));
    } else if (sortBy === "growth") {
        filtered = [...withRev].sort((a, b) => (calcGrowthPrice(b) ?? -999) - (calcGrowthPrice(a) ?? -999)).concat(noRev);
    } else {
        filtered = [...withRev].sort((a, b) => parseMoneyB(b.revenue2025) - parseMoneyB(a.revenue2025)).concat(noRev);
    }

    const maxRev = Math.max(...withRev.map(c => parseMoneyB(c.revenue2025)), 0.01);
    const totalRev = withRev.reduce((s, c) => s + parseMoneyB(c.revenue2025), 0);
    const sortHint = sortBy === "cap"
        ? `Sắp theo vốn hóa · ${withRev.length} mã có DT`
        : sortBy === "growth"
            ? `Sắp theo tăng trưởng giá · ${withRev.length} mã có DT`
            : `Sắp theo doanh thu · ${withRev.length} mã`;

    let listedHtml = `<div class="markets-panel"><h3>💵 Doanh thu AI FY2025 (niêm yết)</h3>
        <div class="markets-hint">Chỉ mảng AI · tổng ≈ ${formatRevB(totalRev)} · ${sortHint} · click xem báo cáo</div>`;
    for (const c of filtered.slice(0, 32)) {
        const revB = parseMoneyB(c.revenue2025);
        const tierColor = getTierColor(c.tier);
        const barW = revB != null ? Math.min(100, Math.max(4, (revB / maxRev) * 100)) : 0;
        const ps = revB && c.cap[CUR] ? (c.cap[CUR] / revB).toFixed(1) : null;
        listedHtml += `<div class="markets-row revenue-row" data-tk="${c.tk}">
            <div class="markets-row-head"><span><span style="color:${tierColor};font-weight:600;">${getCountryFlag(c.country)} ${c.tk}</span> ${c.name}</span>
            <span style="font-weight:600;color:${tierColor}">${c.revenue2025 || "N/A"}</span></div>
            <div class="markets-bar markets-bar-cap"><div style="width:${barW}%;background:${tierColor}"></div></div>
            <div style="font-size:0.62rem;color:var(--text-dim);margin-top:3px;">${revB != null ? `Vốn hóa ${formatCap(c.cap[CUR])}${ps ? ` · P/S ~${ps}x` : ""}${c.pe ? ` · P/E ${c.pe}` : ""}` : "Chưa có số liệu DT"}</div>
        </div>`;
    }
    listedHtml += `</div>`;

    const privWithArr = filterPrivateList(privateCompanies).filter(c => parseMoneyB(c.arr) != null)
        .sort((a, b) => parseMoneyB(b.arr) - parseMoneyB(a.arr));
    const maxArr = Math.max(...privWithArr.map(c => parseMoneyB(c.arr)), 0.01);
    const totalArr = privWithArr.reduce((s, c) => s + parseMoneyB(c.arr), 0);

    let arrHtml = `<div class="markets-panel"><h3>🦄 Doanh thu AI / ARR (chưa niêm yết)</h3>
        <div class="markets-hint">Chỉ mảng AI · tổng ARR ≈ ${formatRevB(totalArr)} · ${privWithArr.length} mã · click xem hồ sơ</div>`;
    for (const c of privWithArr.slice(0, 20)) {
        const arrB = parseMoneyB(c.arr);
        const tier = getPrivateTierById(c.ptier);
        const color = tier ? tier.color : "#ec4899";
        const barW = Math.min(100, Math.max(4, (arrB / maxArr) * 100));
        arrHtml += `<div class="markets-row private-card revenue-private-row" data-name="${c.name}">
            <div class="markets-row-head"><span><span style="color:${color};font-weight:600;">${getCountryFlag(c.country)} ${c.name}</span></span>
            <span style="font-weight:600;color:${color}">${c.arr}</span></div>
            <div class="markets-bar"><div style="width:${barW}%;background:${color}"></div></div>
            <div style="font-size:0.62rem;color:var(--text-dim);margin-top:3px;">${c.cat} · ${formatCap(c.val)} định giá</div>
        </div>`;
    }
    arrHtml += `</div>`;

    document.getElementById("mainContent").innerHTML = `<div class="markets-grid">${listedHtml}${arrHtml}</div>`;
    document.querySelectorAll(".revenue-row").forEach(row => row.addEventListener("click", () => {
        const co = companies.find(c => c.tk === row.getAttribute("data-tk"));
        if (co) openModal(co);
    }));
    document.querySelectorAll(".revenue-private-row").forEach(row => row.addEventListener("click", () => {
        const co = privateCompanies.find(c => c.name === row.getAttribute("data-name"));
        if (co) openPrivateModal(co);
    }));
}

function updateSortButtons() {
    const growthBtn = document.querySelector('.sort-btn[data-sort="growth"]');
    const revBtn = document.querySelector('.sort-btn[data-sort="revenue"]');
    const onRevenue = currentTab === "revenue";
    if (growthBtn) growthBtn.hidden = onRevenue;
    if (revBtn) revBtn.hidden = !onRevenue;
}

function renderPrivate(filterTier) {
    let list = filterPrivateList(privateCompanies);
    if (filterTier) list = list.filter(c => c.ptier === filterTier);
    const grand = list.reduce((s, c) => s + (c.val || 0), 0);
    const maxVal = Math.max(...list.map(c => c.val || 0), 1);
    const countryHint = currentCountry === "ALL" ? "" : ` · ${getCountryFlag(currentCountry)} ${getCountryLabel(currentCountry)}`;
    let html = `<div style="font-size:0.7rem; color:var(--text-dim); margin-bottom:14px; border-left:3px solid #ec4899; padding-left:8px;">🦄 ${list.length} công ty chưa niêm yết${countryHint} · tổng định giá ≈ ${formatCap(grand)} · 6 tầng lĩnh vực (6/2026)</div>`;
    for (const tier of PRIVATE_TIERS) {
        const cos = list.filter(c => c.ptier === tier.id).sort((a, b) => (b.val || 0) - (a.val || 0));
        if (!cos.length) continue;
        const tierTotal = cos.reduce((s, c) => s + (c.val || 0), 0);
        html += `<div class="tier-section"><div class="tier-header" style="border-bottom-color:${tier.color}"><span class="tier-emoji">${tier.emoji}</span><span class="tier-title" style="color:${tier.color}">${tier.label}</span><span class="tier-desc">${tier.desc} · ${formatCap(tierTotal)}</span></div><div class="company-grid">`;
        for (const c of cos) {
            const barW = c.val ? Math.max(4, Math.round((c.val / maxVal) * 100)) : 0;
            html += `<div class="company-card private-card" data-name="${c.name}" style="border-left-color:${tier.color};">
                <div class="company-ticker" style="color:${tier.color}">${getCountryFlag(c.country)} ${c.name}</div>
                <div class="company-name">${c.cat}</div>
                <div class="company-price">${formatCap(c.val)}</div>
                <div style="background:var(--bg); border-radius:8px; height:6px; overflow:hidden; margin:6px 0;"><div style="width:${barW}%; background:${tier.color}; height:100%;"></div></div>
                <div style="display:flex; flex-wrap:wrap; gap:4px; margin:4px 0;">
                    <span class="company-growth" style="background:${tier.color}20; color:${tier.color}">💵 ARR ${c.arr}</span>
                    <span class="company-growth" style="background:rgba(99,102,241,0.15); color:#a5b4fc">${c.status}</span>
                </div>
                <div class="company-note">🔁 ${c.round}<br>👤 ${c.ceo} · ${c.note}</div>
            </div>`;
        }
        html += `</div></div>`;
    }
    document.getElementById("mainContent").innerHTML = html;
    document.querySelectorAll(".private-card").forEach(card => card.addEventListener("click", () => { const name = card.getAttribute("data-name"); const co = privateCompanies.find(c => c.name === name); if (co) openPrivateModal(co); }));
}
function renderModels() {
    const cn = modelsData.filter(m => m.flag === "🇨🇳").length;
    const op = modelsData.filter(m => m.open).length;
    let html = `<div style="font-size:0.7rem; color:var(--text-dim); margin-bottom:14px; border-left:3px solid #6366f1; padding-left:8px;">🏆 ${modelsData.length} model AI hàng đầu theo ${MODEL_CATEGORIES.length} lĩnh vực · ${cn} model Trung Quốc 🇨🇳 · ${op} mã nguồn mở (OPEN) · cập nhật 6/2026. Nguồn: Artificial Analysis, LMArena, SWE-bench Pro, BenchLM…</div>`;
    for (const cat of MODEL_CATEGORIES) {
        const rows = modelsData.filter(m => m.cat === cat.id).sort((a, b) => a.rank - b.rank);
        if (!rows.length) continue;
        html += `<div class="tier-section"><div class="tier-header" style="border-bottom-color:${cat.color}"><span class="tier-title" style="color:${cat.color}">${cat.label}</span><span class="tier-desc">${rows.length} model · ${cat.src}</span></div>`;
        for (const m of rows) {
            const medal = m.rank === 1 ? "🥇" : m.rank === 2 ? "🥈" : m.rank === 3 ? "🥉" : `#${m.rank}`;
            const openBadge = m.open ? `<span style="font-size:0.5rem; background:#10b98120; color:#10b981; padding:1px 5px; border-radius:10px; vertical-align:middle;">OPEN</span>` : "";
            html += `<div style="display:flex; align-items:center; gap:10px; background:var(--surface); border-radius:12px; padding:9px 12px; margin-bottom:7px; border-left:3px solid ${cat.color};">
                <div style="font-size:0.95rem; font-weight:800; min-width:32px; text-align:center; color:${cat.color}">${medal}</div>
                <div style="flex:1; min-width:0;">
                    <div style="font-weight:700; font-size:0.82rem;">${m.flag} ${m.name} ${openBadge}</div>
                    <div style="font-size:0.64rem; color:var(--text-muted); margin-top:2px;">${m.org} · ${m.note}</div>
                </div>
                <div style="font-size:0.62rem; font-weight:700; color:${cat.color}; background:${cat.color}1a; padding:4px 8px; border-radius:10px; white-space:nowrap; text-align:center;">${m.metric}</div>
            </div>`;
        }
        html += `</div>`;
    }
    document.getElementById("mainContent").innerHTML = html;
}
function renderProducts() {
    const cn = productsData.filter(m => m.flag === "🇨🇳").length;
    let html = `<div style="font-size:0.7rem; color:var(--text-dim); margin-bottom:14px; border-left:3px solid #f59e0b; padding-left:8px;">🚀 ${productsData.length} sản phẩm/ứng dụng AI hàng đầu theo ${PRODUCT_CATEGORIES.length} lĩnh vực · ${cn} sản phẩm Trung Quốc 🇨🇳 · cập nhật 6/2026. Nguồn: Similarweb, Appfigures, Presenc/JetBrains, DataReportal…</div>`;
    for (const cat of PRODUCT_CATEGORIES) {
        const rows = productsData.filter(m => m.cat === cat.id).sort((a, b) => a.rank - b.rank);
        if (!rows.length) continue;
        html += `<div class="tier-section"><div class="tier-header" style="border-bottom-color:${cat.color}"><span class="tier-title" style="color:${cat.color}">${cat.label}</span><span class="tier-desc">${rows.length} sản phẩm · ${cat.src}</span></div>`;
        for (const m of rows) {
            const medal = m.rank === 1 ? "🥇" : m.rank === 2 ? "🥈" : m.rank === 3 ? "🥉" : `#${m.rank}`;
            html += `<div style="display:flex; align-items:center; gap:10px; background:var(--surface); border-radius:12px; padding:9px 12px; margin-bottom:7px; border-left:3px solid ${cat.color};">
                <div style="font-size:0.95rem; font-weight:800; min-width:32px; text-align:center; color:${cat.color}">${medal}</div>
                <div style="flex:1; min-width:0;">
                    <div style="font-weight:700; font-size:0.82rem;">${m.flag} ${m.name}</div>
                    <div style="font-size:0.64rem; color:var(--text-muted); margin-top:2px;">${m.org} · ${m.note}</div>
                </div>
                <div style="font-size:0.62rem; font-weight:700; color:${cat.color}; background:${cat.color}1a; padding:4px 8px; border-radius:10px; white-space:nowrap; text-align:center;">${m.metric}</div>
            </div>`;
        }
        html += `</div>`;
    }
    document.getElementById("mainContent").innerHTML = html;
}
function median(nums) {
    if (!nums.length) return null;
    const s = [...nums].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

function statTipRows(rows) {
    return rows.map(([k, v]) => `<div class="stat-tip-row"><span>${k}</span><span>${v}</span></div>`).join("");
}

function statCard({ label, value, color, sub, title, desc, rows }) {
    return `<div class="stat-card stat-has-tip">
        <div class="stat-label">${label}</div>
        <div class="stat-value" style="color:${color}">${value}</div>
        <div class="stat-sub">${sub}</div>
        <div class="stat-tip">
            <div class="stat-tip-title">${title}</div>
            <div class="stat-tip-desc">${desc}</div>
            <div class="stat-tip-rows">${statTipRows(rows)}</div>
        </div>
    </div>`;
}

function statsRegionPrefix() {
    if (!currentCountry || currentCountry === "ALL") return "";
    const c = COUNTRIES.find(x => x.id === currentCountry);
    return c ? `${c.emoji} ${c.label} · ` : "";
}

function renderStats() {
    const listed = filterListed(companies);
    const priv = filterPrivateList(privateCompanies);
    const region = statsRegionPrefix();

    const totalCap = listed.reduce((s, c) => s + (c.cap[CUR] || 0), 0);
    const top5Cap = [...listed].sort((a, b) => (b.cap[CUR] || 0) - (a.cap[CUR] || 0)).slice(0, 5);
    const tierCaps = TIERS.map(t => ({
        tier: t,
        cap: listed.filter(c => c.tier === t.id).reduce((s, c) => s + (c.cap[CUR] || 0), 0)
    })).filter(x => x.cap > 0);

    const tier1 = listed.filter(c => c.tier === 1);
    const tier1Cap = tier1.reduce((s, c) => s + (c.cap[CUR] || 0), 0);
    const chipLeader = [...tier1].sort((a, b) => (b.cap[CUR] || 0) - (a.cap[CUR] || 0))[0];
    const leaderShare = tier1Cap && chipLeader?.cap[CUR] ? Math.round((chipLeader.cap[CUR] / tier1Cap) * 100) : 0;
    const topChip = [...tier1].sort((a, b) => (b.cap[CUR] || 0) - (a.cap[CUR] || 0)).slice(0, 4);

    const withGrowth = listed.filter(c => calcGrowthPrice(c) !== null);
    const growths = withGrowth.map(c => calcGrowthPrice(c));
    const avgGrowth = growths.length ? Math.round(growths.reduce((a, b) => a + b, 0) / growths.length) : 0;
    const medGrowth = median(growths) ?? 0;
    const upCount = growths.filter(g => g > 0).length;
    const topGainers = [...withGrowth].sort((a, b) => calcGrowthPrice(b) - calcGrowthPrice(a)).slice(0, 3);
    const topLosers = [...withGrowth].sort((a, b) => calcGrowthPrice(a) - calcGrowthPrice(b)).slice(0, 3);

    const cloudTks = CLOUD_TKS_BY_COUNTRY[currentCountry] || CLOUD_TKS_BY_COUNTRY.ALL;
    const cloudCos = listed.filter(c => cloudTks.includes(c.tk));
    const cloudCap = cloudCos.reduce((s, c) => s + (c.cap[CUR] || 0), 0);
    const cloudShare = totalCap ? Math.round((cloudCap / totalCap) * 100) : 0;
    const cloudLabel = currentCountry === "CN" ? "Cloud & internet TQ" : currentCountry === "EU" ? "Enterprise & cloud EU" : "Hyperscaler & Cloud";

    const privateTotal = priv.reduce((s, c) => s + (c.val || 0), 0);
    const topPrivate = [...priv].filter(c => c.val).sort((a, b) => (b.val || 0) - (a.val || 0)).slice(0, 5);
    const ipoReady = priv.filter(c => /IPO|niêm yết/i.test(c.status || "")).length;
    const topPrivateName = topPrivate[0]?.name || "—";

    const cards = [
        statCard({
            label: `${region}Vốn hóa niêm yết`,
            value: formatCap(totalCap),
            color: "#fbbf24",
            sub: `${listed.length} mã · ${tierCaps.length} tầng lĩnh vực`,
            title: `${region}📊 Công ty niêm yết`,
            desc: `Tổng vốn hóa ${CUR}${currentCountry && currentCountry !== "ALL" ? ` (${getCountryLabel(currentCountry)})` : ""}. Số liệu cập nhật qua SSE.`,
            rows: [
                ["Top 1", `${top5Cap[0]?.tk} · ${formatCap(top5Cap[0]?.cap[CUR])} (${totalCap ? Math.round(top5Cap[0].cap[CUR] / totalCap * 100) : 0}%)`],
                ["Top 2–3", `${top5Cap[1]?.tk} ${formatCap(top5Cap[1]?.cap[CUR])} · ${top5Cap[2]?.tk} ${formatCap(top5Cap[2]?.cap[CUR])}`],
                ["Lớn nhất T1", chipLeader ? `${chipLeader.tk} ${formatCap(chipLeader.cap[CUR])}` : "—"],
                ["Phân bổ", tierCaps.slice(0, 3).map(x => `${x.tier.emoji} ${formatCap(x.cap)}`).join(" · ")],
                ["Cập nhật", "Real-time (SSE)"]
            ]
        }),
        statCard({
            label: `${region}Tầng Chip & Silicon`,
            value: formatCap(tier1Cap),
            color: "#ef4444",
            sub: chipLeader ? `${chipLeader.tk} ${leaderShare}% nhóm chip` : tier1.length ? "Tầng 1" : "Không có mã",
            title: "🔴 Tầng 1 — Silicon & Chip",
            desc: "GPU, ASIC, HBM, lithography và vi xử lý AI. Tỷ trọng theo mã lớn nhất trong vùng lọc.",
            rows: [
                ["Số mã", `${tier1.length} công ty`],
                ["Dẫn đầu", chipLeader ? `${chipLeader.tk} · ${formatCap(chipLeader.cap[CUR])}` : "—"],
                ["Giá", chipLeader ? `$${chipLeader.price[CUR]?.toFixed(2) ?? "—"} (+${calcGrowthPrice(chipLeader)}% từ ${BASE_YEAR})` : "—"],
                ...topChip.slice(0, 3).map((c, i) => [`#${i + 1} ${c.tk}`, formatCap(c.cap[CUR])]),
                ["% toàn ngành", `${totalCap ? Math.round(tier1Cap / totalCap * 100) : 0}% tổng vốn hóa`]
            ]
        }),
        statCard({
            label: `${region}Tăng trưởng giá TB`,
            value: `+${avgGrowth}%`,
            color: "#10b981",
            sub: `trung vị +${medGrowth}% · ${upCount}/${withGrowth.length} mã tăng`,
            title: `📈 Tăng trưởng giá cổ phiếu ${BASE_YEAR} → ${CUR}`,
            desc: "Trung bình và trung vị % thay đổi giá từ mốc năm gốc đến năm hiện tại — phản ánh xu hướng chung, tránh nhiễu từ một mã outlier (ví dụ APP).",
            rows: [
                ["Trung bình", `+${avgGrowth}% (${withGrowth.length} mã)`],
                ["Trung vị", `+${medGrowth}%`],
                ["Mã tăng giá", `${upCount} / ${withGrowth.length}`],
                ...topGainers.map(c => [`▲ ${c.tk}`, `+${calcGrowthPrice(c)}%`]),
                ...topLosers.map(c => [`▼ ${c.tk}`, `${calcGrowthPrice(c) > 0 ? "+" : ""}${calcGrowthPrice(c)}%`])
            ]
        }),
        statCard({
            label: `${region}${cloudLabel}`,
            value: formatCap(cloudCap),
            color: "#3b82f6",
            sub: cloudCos.length ? `${cloudShare}% tổng vốn hóa · ${cloudCos.length} mã` : "Không có mã cloud trong vùng",
            title: `🔵 ${cloudLabel}`,
            desc: currentCountry === "EU"
                ? "Nền tảng phần mềm doanh nghiệp & cloud châu Âu (SAP, v.v.)."
                : currentCountry === "CN"
                    ? "Big Tech internet & cloud Trung Quốc."
                    : "Hyperscaler cung cấp nền tảng cloud & GPU cluster cho AI.",
            rows: cloudCos.length ? cloudCos.map(c => [c.tk, `${formatCap(c.cap[CUR])} · $${c.price[CUR]?.toFixed(0) ?? "—"}`]).concat([
                ["Tổng nhóm", formatCap(cloudCap)]
            ]) : [["Gợi ý", "Chọn 🌐 Tất cả hoặc 🇺🇸 Mỹ để xem Big Tech cloud"]]
        }),
        statCard({
            label: `${region}AI chưa niêm yết`,
            value: formatCap(privateTotal),
            color: "#ec4899",
            sub: `${priv.length} unicorn · ${topPrivateName} dẫn đầu`,
            title: "🦄 Startup & lab AI tư nhân",
            desc: "Tổng định giá (post-money gần nhất) theo vòng gọi vốn, không phải vốn hóa sàn. Dùng để so sánh quy mô hệ sinh thái AI ngoài thị trường công khai.",
            rows: [
                ["Số công ty", `${priv.length}`],
                ["Tổng định giá", formatCap(privateTotal)],
                ["Chuẩn bị IPO", `${ipoReady} mã (ước tính)`],
                ...topPrivate.slice(0, 4).map(c => [c.name, `${formatCap(c.val)} · ${c.status}`])
            ]
        }),
        statCard({
            label: `${region}Hạ tầng AI (T2)`,
            value: formatCap(tierCaps.find(x => x.tier.id === 2)?.cap || 0),
            color: "#f97316",
            sub: "Server · điện · làm mát · networking",
            title: "🟠 Tầng 2 — Hạ tầng & Năng lượng",
            desc: "Capex thực tế cho data center AI: server GPU, làm mát lỏng, nguồn điện, networking. Hưởng lợi trực tiếp từ bùng nổ xây dựng cụm AI.",
            rows: [
                ["Vốn hóa T2", formatCap(tierCaps.find(x => x.tier.id === 2)?.cap || 0)],
                ["% tổng", `${totalCap ? Math.round((tierCaps.find(x => x.tier.id === 2)?.cap || 0) / totalCap * 100) : 0}%`],
                ["Đại diện", "VRT · SMCI · ANET · DELL · CEG"],
                ["Xu hướng", "Điện hạt nhân & làm mát lỏng khan hiếm"],
                ["Nguồn capex", "Big Tech >$700B/năm (2026)"]
            ]
        })
    ];
    document.getElementById("statsContainer").innerHTML = cards.join("");
}
function renderCountryBar() {
    const bar = document.getElementById("countryFilterBar");
    if (!bar) return;
    bar.innerHTML = `<span class="country-label">Quốc gia</span>` +
        COUNTRIES.map(c => `<button type="button" class="country-btn${c.id === currentCountry ? " active" : ""}" data-country="${c.id}">${c.emoji} ${c.label}</button>`).join("");
    bar.querySelectorAll(".country-btn").forEach(btn => btn.addEventListener("click", () => {
        document.querySelectorAll(".country-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        currentCountry = btn.getAttribute("data-country");
        renderStats();
        renderLegend();
        refreshMain();
    }));
}

function renderLegend() {
    const listed = filterListed(companies);
    let html = `<div class="legend-tiers">`;
    for (const tier of TIERS) {
        const tierCos = listed.filter(c => c.tier === tier.id);
        const totalTier = tierCos.reduce((s, c) => s + (c.cap[CUR] || 0), 0);
        html += `<div class="legend-item" style="border-left-color:${tier.color}"><div class="legend-header"><span class="legend-title">${tier.emoji} ${tier.label}</span><span class="legend-total">${formatCap(totalTier)}</span></div><div class="legend-desc">${tier.desc}</div><div class="legend-companies">${tierCos.slice(0, 6).map(c => `<span style="background:${tier.color}20; color:${tier.color}">${c.tk}</span>`).join("")}${tierCos.length > 6 ? `<span>+${tierCos.length - 6}</span>` : ""}</div></div>`;
    }
    html += `</div>`;
    document.getElementById("legendContainer").innerHTML = html;
}

let secondaryInited = false;
function initSecondaryCharts() {
    if (secondaryInited) return;
    secondaryInited = true;
    const sc = SECONDARY_CHARTS;
    if (sc.chipShare) new Chart(document.getElementById("chipShareChart"), { type: 'doughnut', data: { labels: sc.chipShare.labels, datasets: [{ data: sc.chipShare.data, backgroundColor: CHART_COLORS.chipShare }] }, options: { responsive: true, plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8' } } } } });
    if (sc.cloudGrowth) new Chart(document.getElementById("cloudGrowthChart"), { type: 'bar', data: { labels: sc.cloudGrowth.labels, datasets: [{ label: 'YoY Q1/2026 (%)', data: sc.cloudGrowth.data, backgroundColor: CHART_COLORS.cloudGrowth }] }, options: { responsive: true } });
    if (sc.unicorn) new Chart(document.getElementById("unicornChart"), { type: 'bar', data: { labels: sc.unicorn.labels, datasets: [{ label: 'Định giá (tỷ USD)', data: sc.unicorn.data, backgroundColor: CHART_COLORS.unicorn }] }, options: { responsive: true } });

    const allItems = [...modelsData, ...productsData];
    const usN = allItems.filter(x => x.flag === "🇺🇸").length;
    const cnN = allItems.filter(x => x.flag === "🇨🇳").length;
    const otherN = allItems.length - usN - cnN;
    new Chart(document.getElementById("countryChart"), { type: 'doughnut', data: { labels: [`🇺🇸 Mỹ (${usN})`, `🇨🇳 Trung Quốc (${cnN})`, `🌐 Khác (${otherN})`], datasets: [{ data: [usN, cnN, otherN], backgroundColor: ['#3b82f6', '#ef4444', '#94a3b8'] }] }, options: { responsive: true, plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8', font: { size: 10 } } } } } });
    if (sc.llmIndex) new Chart(document.getElementById("llmIndexChart"), { type: 'bar', data: { labels: sc.llmIndex.labels, datasets: [{ label: 'AA Index', data: sc.llmIndex.data, backgroundColor: CHART_COLORS.llmIndex }] }, options: { indexAxis: 'y', responsive: true, plugins: { legend: { display: false } }, scales: { x: { min: 45, ticks: { color: '#94a3b8' } }, y: { ticks: { color: '#cbd5e1', font: { size: 10 } } } } } });
    if (sc.chatMau) new Chart(document.getElementById("chatMauChart"), { type: 'bar', data: { labels: sc.chatMau.labels, datasets: [{ label: 'MAU (triệu)', data: sc.chatMau.data, backgroundColor: CHART_COLORS.chatMau }] }, options: { responsive: true, plugins: { legend: { display: false } }, scales: { x: { ticks: { color: '#94a3b8', font: { size: 9 } } }, y: { ticks: { color: '#94a3b8' } } } } });
    if (sc.codeShare) new Chart(document.getElementById("codeShareChart"), { type: 'doughnut', data: { labels: sc.codeShare.labels, datasets: [{ data: sc.codeShare.data, backgroundColor: CHART_COLORS.codeShare }] }, options: { responsive: true, plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8', font: { size: 9 } } } } } });
}

function renderBenchmarks() {
    if (benchTimelineChart) { benchTimelineChart.destroy(); benchTimelineChart = null; }
    const cn = new Set(benchmarkScores.filter(s => s.flag === "🇨🇳").map(s => s.model)).size;
    let html = `<div style="font-size:0.7rem; color:var(--text-dim); margin-bottom:14px; border-left:3px solid #6366f1; padding-left:8px;">🧪 Đánh giá hiệu suất ${BENCHMARKS.length} benchmark chính · điểm cao hơn = mạnh hơn · badge ▲ cho biết mức <b>cải tiến so với phiên bản đời trước</b>. Nguồn: Artificial Analysis, SWE-bench, GPQA, AIME, HLE… (số liệu tham khảo 6/2026).</div>`;

    // ----- Phần 1: Tiến hóa theo thời gian (cải tiến ra sao) -----
    if (BENCHMARK_TIMELINE && BENCHMARK_TIMELINE.series) {
        const gains = BENCHMARK_TIMELINE.series.map(s => {
            const vals = s.data.filter(v => v != null);
            const gain = vals.length > 1 ? +(vals[vals.length - 1] - vals[0]).toFixed(1) : 0;
            return { name: s.name, color: s.color, gain };
        });
        html += `<div class="bench-timeline-card">
            <h3>📈 Cải tiến theo thời gian · AA Intelligence Index</h3>
            <div class="chart-sub">Điểm trí tuệ tổng hợp của các dòng model frontier qua từng quý (2023 → 2026)</div>
            <div class="bench-canvas-wrap"><canvas id="benchTimelineCanvas"></canvas></div>
            <div class="bench-gain-row">${gains.map(g => `<span class="bench-gain" style="background:${g.color}22; color:${g.color}">${g.name}: ▲ +${g.gain} điểm</span>`).join("")}</div>
        </div>`;
    }

    // ----- Phần 2: Bảng xếp hạng từng benchmark -----
    for (const b of BENCHMARKS) {
        const rows = benchmarkScores.filter(s => s.bench === b.id).sort((a, b2) => a.rank - b2.rank);
        if (!rows.length) continue;
        const maxScale = b.maxScale || Math.max(...rows.map(r => r.score)) * 1.1;
        const leader = rows[0];
        const d = b.detail;
        html += `<div class="tier-section">
            <div class="tier-header bench-head" data-bench="${b.id}" style="border-bottom-color:${b.color}">
                <span class="tier-title" style="color:${b.color}">${b.label}</span>
                <span class="tier-desc">${b.desc}${d ? ` <span class="bench-toggle" style="color:${b.color}">ℹ️ chi tiết ▾</span>` : ""}</span>
            </div>`;
        if (d) {
            const leaderTxt = leader ? `${leader.flag} ${leader.model} — ${leader.score}${b.unit === "%" ? "%" : " " + b.unit}` : "—";
            html += `<div class="bench-detail" id="benchDetail-${b.id}" hidden>
                <div class="bench-detail-item"><b>📋 Đo gì:</b> ${d.measures}</div>
                <div class="bench-detail-item"><b>📊 Chấm điểm:</b> ${d.scoring}</div>
                <div class="bench-detail-item"><b>⭐ Vì sao quan trọng:</b> ${d.why}</div>
                <div class="bench-detail-item"><b>🏆 Dẫn đầu (6/2026):</b> ${leaderTxt}</div>
            </div>`;
        }
        for (const s of rows) {
            const medal = s.rank === 1 ? "🥇" : s.rank === 2 ? "🥈" : s.rank === 3 ? "🥉" : `#${s.rank}`;
            const pct = Math.min(100, (s.score / maxScale) * 100);
            const delta = (s.prev != null) ? +(s.score - s.prev).toFixed(1) : null;
            const deltaBadge = delta != null
                ? `<span class="bench-delta${delta > 0 ? "" : " flat"}">▲ +${delta} vs ${s.prevName || "đời trước"}</span>`
                : "";
            html += `<div class="bench-row" style="border-left-color:${b.color}">
                <div class="bench-medal" style="color:${b.color}">${medal}</div>
                <div class="bench-main">
                    <div class="bench-name">${s.flag} ${s.model}</div>
                    <div class="bench-org">${s.org}</div>
                    <div class="bench-track"><div class="bench-fill" style="width:${pct}%; background:${b.color}"></div></div>
                </div>
                <div class="bench-metrics">
                    <span class="bench-score" style="color:${b.color}">${s.score}${b.unit === "%" ? "%" : " " + b.unit}</span>
                    ${deltaBadge}
                </div>
            </div>`;
        }
        html += `</div>`;
    }
    document.getElementById("mainContent").innerHTML = html;

    // Bấm vào tiêu đề một benchmark để bung / thu phần giải thích chi tiết.
    document.querySelectorAll(".bench-head").forEach(h => h.addEventListener("click", () => {
        const id = h.getAttribute("data-bench");
        const panel = document.getElementById(`benchDetail-${id}`);
        const toggle = h.querySelector(".bench-toggle");
        if (!panel) return;
        const hidden = panel.hasAttribute("hidden");
        if (hidden) { panel.removeAttribute("hidden"); if (toggle) toggle.textContent = "ℹ️ thu gọn ▴"; }
        else { panel.setAttribute("hidden", ""); if (toggle) toggle.textContent = "ℹ️ chi tiết ▾"; }
    }));

    // Khởi tạo biểu đồ timeline sau khi canvas đã có trong DOM.
    if (BENCHMARK_TIMELINE && BENCHMARK_TIMELINE.series) {
        const ctx = document.getElementById("benchTimelineCanvas");
        if (ctx) {
            benchTimelineChart = new Chart(ctx, {
                type: "line",
                data: {
                    labels: BENCHMARK_TIMELINE.points,
                    datasets: BENCHMARK_TIMELINE.series.map(s => ({
                        label: s.name,
                        data: s.data,
                        borderColor: s.color,
                        backgroundColor: s.color + "22",
                        tension: 0.3,
                        spanGaps: true,
                        pointRadius: 3,
                        borderWidth: 2,
                        fill: false
                    }))
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: { mode: "index", intersect: false },
                    plugins: { legend: { position: "bottom", labels: { color: "#94a3b8", font: { size: 11 }, boxWidth: 12 } } },
                    scales: {
                        x: { ticks: { color: "#94a3b8", font: { size: 10 } }, grid: { color: "rgba(148,163,184,0.18)" } },
                        y: { title: { display: true, text: "AA Index", color: "#94a3b8" }, ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,0.18)" } }
                    }
                }
            });
        }
    }
}

let currentTab = "grid", currentTier = 0, currentSort = "growth";

function updateFilterBars() {
    const showDataTabs = ["grid", "markets", "revenue", "private"].includes(currentTab);
    const showSort = ["grid", "markets", "revenue"].includes(currentTab);
    const fb = document.querySelector(".filter-bar");
    if (fb) fb.style.display = showDataTabs ? "" : "none";
    document.querySelectorAll(".filter-btn[data-tier]").forEach(b => { b.style.display = showDataTabs ? "" : "none"; });
    const countryBar = document.getElementById("countryFilterBar");
    if (countryBar) countryBar.style.display = "flex";
    const sortGroup = document.querySelector(".sort-group");
    if (sortGroup) sortGroup.style.display = showSort ? "" : "none";
}

function refreshMain() {
    updateFilterBars();
    updateSortButtons();
    if (currentTab === "revenue" && currentSort === "growth") currentSort = "revenue";
    if (currentTab !== "revenue" && currentSort === "revenue") currentSort = "growth";

    if (currentTab === "grid") renderGrid(currentTier, currentSort);
    else if (currentTab === "markets") renderMarkets(currentTier, currentSort);
    else if (currentTab === "revenue") renderRevenue(currentTier, currentSort);
    else if (currentTab === "private") renderPrivate(currentTier);
    else if (currentTab === "models") renderModels();
    else if (currentTab === "products") renderProducts();
    else if (currentTab === "bench") renderBenchmarks();
}

// ----------------------------- Real-time (SSE) -----------------------------
function setLive(on) {
    const badge = document.getElementById("liveBadge");
    const text = document.getElementById("liveText");
    if (!badge) return;
    badge.classList.toggle("off", !on);
    text.textContent = on ? "LIVE" : "Mất kết nối";
}

function setLastUpdated(iso) {
    const el = document.getElementById("lastUpdated");
    if (!el || !iso) return;
    const d = new Date(iso);
    el.textContent = `· Cập nhật lúc ${d.toLocaleTimeString("vi-VN")}`;
}

function flashChanges(changes) {
    for (const ch of changes) {
        const cls = ch.dir === "up" ? "flash-up" : "flash-down";
        let target = null;
        if (currentTab === "grid") target = document.querySelector(`.company-card[data-tk="${ch.tk}"] .company-price`);
        else if (currentTab === "markets") target = document.querySelector(`.markets-row[data-tk="${ch.tk}"] .markets-row-head span:last-child`);
        if (target) {
            target.classList.remove("flash-up", "flash-down");
            void target.offsetWidth; // reset animation
            target.classList.add(cls);
        }
    }
}

function applyTick(payload) {
    if (!Array.isArray(payload.changes)) return;
    const byTk = new Map(companies.map(c => [c.tk, c]));
    for (const ch of payload.changes) {
        const c = byTk.get(ch.tk);
        if (!c) continue;
        if (ch.price != null) c.price[CUR] = ch.price;
        if (ch.cap != null) c.cap[CUR] = ch.cap;
    }
    setLastUpdated(payload.updatedAt);
    renderStats();
    if (currentTab === "grid" || currentTab === "markets") {
        refreshMain();
        flashChanges(payload.changes);
    }
}

function connectStream() {
    let es;
    try {
        es = new EventSource("/api/stream");
    } catch {
        setLive(false);
        return;
    }
    es.addEventListener("hello", () => setLive(true));
    es.addEventListener("tick", (e) => {
        try { applyTick(JSON.parse(e.data)); } catch { /* ignore */ }
    });
    es.onopen = () => setLive(true);
    es.onerror = () => setLive(false); // EventSource tự kết nối lại
}

// ----------------------------- Theme sáng/tối -----------------------------
function applyThemeButton(theme) {
    const icon = document.getElementById("themeIcon");
    const label = document.getElementById("themeLabel");
    if (icon) icon.textContent = theme === "light" ? "☀️" : "🌙";
    if (label) label.textContent = theme === "light" ? "Sáng" : "Tối";
}

function setTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem("theme", theme); } catch { /* ignore */ }
    applyThemeButton(theme);
}

function initTheme() {
    let theme = "dark";
    try { theme = localStorage.getItem("theme") || "dark"; } catch { /* ignore */ }
    setTheme(theme);
    const btn = document.getElementById("themeToggle");
    if (btn) btn.addEventListener("click", () => {
        const current = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
        setTheme(current === "light" ? "dark" : "light");
    });
}

// ----------------------------- Bootstrap -----------------------------
function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach(btn => btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        currentTab = btn.getAttribute("data-tab");
        if (currentTab === "revenue") {
            currentSort = "revenue";
            document.querySelectorAll(".sort-btn").forEach(b => b.classList.remove("active"));
            const revBtn = document.querySelector('.sort-btn[data-sort="revenue"]');
            if (revBtn) revBtn.classList.add("active");
        } else if (currentSort === "revenue") {
            currentSort = "growth";
            document.querySelectorAll(".sort-btn").forEach(b => b.classList.remove("active"));
            const gBtn = document.querySelector('.sort-btn[data-sort="growth"]');
            if (gBtn) gBtn.classList.add("active");
        }
        refreshMain();
    }));
    document.querySelectorAll(".filter-btn").forEach(btn => btn.addEventListener("click", () => { document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active")); btn.classList.add("active"); currentTier = parseInt(btn.getAttribute("data-tier")); refreshMain(); }));
    document.querySelectorAll(".sort-btn").forEach(btn => btn.addEventListener("click", () => { document.querySelectorAll(".sort-btn").forEach(b => b.classList.remove("active")); btn.classList.add("active"); currentSort = btn.getAttribute("data-sort"); if (currentTab === "grid" || currentTab === "markets" || currentTab === "revenue") refreshMain(); }));
    document.getElementById("modalCloseBtn").addEventListener("click", closeModal);
    document.getElementById("companyModal").addEventListener("click", (e) => { if (e.target === document.getElementById("companyModal")) closeModal(); });
}

async function loadState() {
    const res = await fetch("/api/state");
    if (!res.ok) throw new Error("Không tải được /api/state");
    const s = await res.json();
    TIERS = s.meta.tiers;
    PRIVATE_TIERS = s.meta.privateTiers;
    MODEL_CATEGORIES = s.meta.modelCategories;
    PRODUCT_CATEGORIES = s.meta.productCategories;
    YEARS = s.meta.years;
    BASE_YEAR = s.meta.baseYear;
    COUNTRIES = s.meta.countries || [
        { id: "ALL", label: "Tất cả", emoji: "🌐" },
        { id: "US", label: "Mỹ", emoji: "🇺🇸" },
        { id: "CN", label: "Trung Quốc", emoji: "🇨🇳" },
        { id: "KR", label: "Hàn Quốc", emoji: "🇰🇷" },
        { id: "JP", label: "Nhật Bản", emoji: "🇯🇵" },
        { id: "EU", label: "Châu Âu", emoji: "🇪🇺" },
        { id: "TW", label: "Đài Loan", emoji: "🇹🇼" }
    ];
    renderCountryBar();
    CUR = Math.max(...YEARS);
    companies = s.companies;
    privateCompanies = s.privateCompanies;
    modelsData = s.models;
    productsData = s.products;
    SECONDARY_CHARTS = s.secondaryCharts;
    BENCHMARKS = s.benchmarks || [];
    benchmarkScores = s.benchmarkScores || [];
    BENCHMARK_TIMELINE = s.benchmarkTimeline || null;
    setLastUpdated(s.meta.updatedAt);
}

async function init() {
    initTheme();
    bindEvents();
    try {
        await loadState();
        renderStats();
        renderLegend();
        initSecondaryCharts();
        refreshMain();
        connectStream();
    } catch (err) {
        document.getElementById("mainContent").innerHTML = `<div class="loading">⚠️ Lỗi tải dữ liệu: ${err.message}. Hãy đảm bảo máy chủ đang chạy.</div>`;
        console.error(err);
    }
}

document.addEventListener("DOMContentLoaded", init);
