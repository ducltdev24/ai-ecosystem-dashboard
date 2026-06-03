// ======================= LOGIC & RENDER (client) =======================
// Dữ liệu được nạp từ REST API /api/state và cập nhật real-time qua SSE /api/stream.

let TIERS = [], companies = [], PRIVATE_TIERS = [], privateCompanies = [], COUNTRIES = [];
let currentCountry = "ALL";
let MODEL_CATEGORIES = [], modelsData = [], PRODUCT_CATEGORIES = [], productsData = [];
let liveLlm = null;
let SECONDARY_CHARTS = {};
let BENCHMARKS = [], benchmarkScores = [], BENCHMARK_TIMELINE = null;
let benchTimelineChart = null;
let YEARS = [2020, 2021, 2022, 2023, 2024, 2025, 2026];
let BASE_YEAR = 2020;
let CUR = 2026; // năm hiện tại (mới nhất) — dữ liệu được cập nhật theo thời gian

// Bảng màu cho các biểu đồ phụ (khớp thiết kế gốc)
const CHART_PALETTE = ['#76b900', '#f97316', '#ef4444', '#ec4899', '#3b82f6', '#6366f1', '#10b981', '#f59e0b', '#8b5cf6', '#64748b'];

const CLOUD_GROWTH_BY_COUNTRY = {
    ALL: { labels: ["Google Cloud", "Azure", "AWS", "Alibaba Cloud"], data: [63, 40, 28, 32] },
    US: { labels: ["Google Cloud", "Azure", "AWS", "Oracle OCI"], data: [63, 40, 28, 45] },
    CN: { labels: ["Alibaba Cloud", "Tencent Cloud", "Baidu AI Cloud"], data: [38, 28, 22] },
    EU: { labels: ["SAP BTP", "OVHcloud", "Scaleway"], data: [30, 22, 18] },
    KR: { labels: ["Naver Cloud", "KT Cloud"], data: [35, 20] },
    JP: { labels: ["SoftBank / SB Cloud", "NTT Cloud"], data: [25, 18] },
    TW: { labels: ["TSMC ecosystem", "MediaTek edge AI"], data: [22, 15] }
};

const CODE_SHARE_BY_COUNTRY = {
    ALL: { labels: ["Cursor", "GitHub Copilot", "Claude Code", "Qwen Coder", "DeepSeek", "Khác"], data: [31, 24, 22, 9, 7, 7] },
    US: { labels: ["Cursor", "GitHub Copilot", "Claude Code", "Windsurf", "Replit", "Khác"], data: [31, 24, 22, 8, 6, 9] },
    CN: { labels: ["Qwen Coder", "DeepSeek", "Kimi Code", "GitHub Copilot", "Cursor", "Khác"], data: [28, 22, 18, 14, 10, 8] },
    EU: { labels: ["GitHub Copilot", "Cursor", "JetBrains AI", "Mistral dev", "Khác"], data: [32, 26, 12, 8, 22] }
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
function closeModal() { document.getElementById("companyModal").classList.remove("active"); if (capChartInstance) capChartInstance.destroy(); if (priceChartInstance) priceChartInstance.destroy(); destroyDetailChart(); currentCompany = null; }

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

// ----------------------------- Modal chi tiết Model / Ứng dụng -----------------------------
let detailChartInstance = null;

function destroyDetailChart() {
    if (detailChartInstance) { detailChartInstance.destroy(); detailChartInstance = null; }
}

function renderDetailChart(cfg) {
    destroyDetailChart();
    const el = document.getElementById("detailChart");
    if (!el) return;
    detailChartInstance = new Chart(el.getContext("2d"), cfg);
}

// Map nhà phát triển → dòng thời gian AA Index (nếu có) để vẽ lịch sử tăng trưởng thật.
const MODEL_ORG_SERIES = [
    { match: ["Anthropic"], name: "Anthropic · Claude" },
    { match: ["OpenAI"], name: "OpenAI · GPT" },
    { match: ["Google"], name: "Google · Gemini" },
    { match: ["xAI"], name: "xAI · Grok" },
    { match: ["DeepSeek"], name: "DeepSeek 🇨🇳" },
    { match: ["Moonshot"], name: "Moonshot · Kimi 🇨🇳" },
    { match: ["Alibaba"], name: "Alibaba · Qwen 🇨🇳" }
];

function findModelTimeline(m) {
    if (!BENCHMARK_TIMELINE || !BENCHMARK_TIMELINE.series) return null;
    const hit = MODEL_ORG_SERIES.find(s => s.match.some(k => (m.org || "").includes(k)));
    if (!hit) return null;
    return BENCHMARK_TIMELINE.series.find(se => se.name === hit.name) || null;
}

function modelBenchmarkRows(m) {
    return benchmarkScores
        .filter(s => s.model === m.name)
        .map(s => ({ ...s, meta: BENCHMARKS.find(b => b.id === s.bench) }))
        .filter(s => s.meta)
        .sort((a, b) => a.meta.label.localeCompare(b.meta.label));
}

function modelAppearances(m) {
    return modelsData
        .filter(x => x.name === m.name)
        .map(x => ({ cat: MODEL_CATEGORIES.find(c => c.id === x.cat), rank: x.rank }))
        .filter(x => x.cat);
}

// Đường cong tăng trưởng minh họa (logistic), chuẩn hóa 0–100, tất định theo tên.
const TREND_POINTS = ["2023 Q1", "2023 Q3", "2024 Q1", "2024 Q3", "2025 Q1", "2025 Q3", "2026 Q1", "2026 Q2"];
function seedFromString(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
    return h;
}
function illustrativeTrend(seedKey, finalLevel) {
    const n = TREND_POINTS.length;
    const seed = seedFromString(seedKey);
    const mid = 0.42 + (seed % 28) / 100;
    const k = 7 + (seed % 5);
    const arr = [];
    for (let i = 0; i < n; i++) {
        const x = i / (n - 1);
        const logistic = 1 / (1 + Math.exp(-k * (x - mid)));
        arr.push(Math.round(finalLevel * logistic));
    }
    arr[n - 1] = Math.round(finalLevel);
    return arr;
}

function detailDeltaBadge(score, prev, prevName) {
    if (prev == null) return "";
    const d = +(score - prev).toFixed(1);
    return `<span class="bench-delta${d > 0 ? "" : " flat"}">▲ +${d} vs ${prevName || "đời trước"}</span>`;
}

function openModelModal(m) {
    currentCompany = null;
    if (capChartInstance) { capChartInstance.destroy(); capChartInstance = null; }
    if (priceChartInstance) { priceChartInstance.destroy(); priceChartInstance = null; }
    destroyDetailChart();

    const cat = MODEL_CATEGORIES.find(c => c.id === m.cat);
    const color = cat ? cat.color : "#6366f1";
    const benchRows = modelBenchmarkRows(m);
    const appearances = modelAppearances(m);
    const bestRank = Math.min(...appearances.map(a => a.rank), m.rank);
    const series = findModelTimeline(m);
    const openBadge = m.open
        ? `<span class="modal-tier-badge" style="background:#10b98120;color:#10b981">OPEN · mã nguồn mở</span>`
        : `<span class="modal-tier-badge" style="background:rgba(148,163,184,0.18);color:var(--text-muted)">Đóng (proprietary)</span>`;

    const benchTable = benchRows.length ? `<div class="biz-report">
        <div class="biz-title" style="color:${color}">📊 Thành tích trên benchmark (kèm cải tiến so với đời trước)</div>
        ${benchRows.map(s => `<div class="biz-item" style="border-left-color:${s.meta.color}">
            <span class="biz-label">${s.meta.label} · hạng ${s.rank === 1 ? "🥇" : s.rank === 2 ? "🥈" : s.rank === 3 ? "🥉" : "#" + s.rank}</span>
            <span class="biz-text"><b style="color:${s.meta.color}">${s.score}${s.meta.unit === "%" ? "%" : " " + s.meta.unit}</b> ${detailDeltaBadge(s.score, s.prev, s.prevName)}</span>
        </div>`).join("")}
    </div>` : "";

    const appearChips = appearances.length ? `<div style="margin-top:6px;"><div style="font-size:0.7rem;color:var(--text-muted);margin-bottom:4px;">🏆 Xếp hạng theo lĩnh vực:</div><div class="peer-list">${appearances.map(a => `<span class="peer-item" style="cursor:default;background:${a.cat.color}1a;color:${a.cat.color}">${a.cat.label} · #${a.rank}</span>`).join("")}</div></div>` : "";

    const chartTitle = series ? "📈 Lịch sử tăng trưởng · AA Intelligence Index" : "📈 Xu hướng phổ biến (minh họa, chuẩn hóa)";
    const chartNote = series
        ? `<span style="font-size:0.65rem;color:var(--text-dim)">Điểm trí tuệ tổng hợp của dòng ${m.org} qua các quý (Artificial Analysis).</span>`
        : `<span style="font-size:0.65rem;color:var(--text-dim)">Đường cong minh họa độ phổ biến tương đối — chưa có chuỗi điểm benchmark theo thời gian cho model này.</span>`;

    const peers = modelsData.filter(x => x.cat === m.cat && x.name !== m.name).sort((a, b) => a.rank - b.rank).slice(0, 6);

    document.getElementById("modalBody").innerHTML = `
        <div class="modal-header">
            <div class="modal-ticker" style="color:${color}">${m.flag} ${m.name}</div>
            <div class="modal-name">${m.org}</div>
            ${cat ? `<div class="modal-tier-badge" style="background:${color}20;color:${color}">${cat.label}</div>` : ""}
            ${openBadge}
        </div>
        <div class="modal-stats">
            <div class="modal-stat-item"><div class="modal-stat-label">Hạng cao nhất</div><div class="modal-stat-value" style="color:${color}">#${bestRank}</div></div>
            <div class="modal-stat-item"><div class="modal-stat-label">Chỉ số nổi bật</div><div class="modal-stat-value" style="font-size:0.95rem;">${m.metric}</div></div>
            <div class="modal-stat-item"><div class="modal-stat-label">Số benchmark có mặt</div><div class="modal-stat-value">${benchRows.length || "—"}</div></div>
        </div>
        <div class="modal-note" style="border-left-color:${color}"><strong>📌 ${m.note}</strong><br><span style="font-size:0.7rem;">🤖 Model AI · dữ liệu tham khảo 6/2026 (Artificial Analysis, LMArena, SWE-bench…)</span></div>
        ${appearChips}
        <div class="modal-chart-row">
            <div class="chart-container"><div class="chart-header"><h4>${chartTitle}</h4></div><div class="modal-chart"><canvas id="detailChart"></canvas></div>${chartNote}</div>
        </div>
        ${benchTable}
        ${peers.length ? `<div><div style="font-size:0.7rem; color:var(--text-muted);">🔗 Cùng lĩnh vực (click để xem):</div><div class="peer-list" id="peerList"></div></div>` : ""}
    `;

    if (series) {
        renderDetailChart({
            type: "line",
            data: { labels: BENCHMARK_TIMELINE.points, datasets: [{ label: "AA Index", data: series.data, borderColor: series.color || color, backgroundColor: (series.color || color) + "22", fill: true, tension: 0.25, spanGaps: true, pointRadius: 3 }] },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => `AA Index: ${ctx.raw}` } } }, scales: { y: { ticks: { color: "#94a3b8" } }, x: { ticks: { color: "#94a3b8", font: { size: 9 } } } } }
        });
    } else {
        const finalLevel = Math.max(35, 100 - bestRank * 9);
        renderDetailChart({
            type: "line",
            data: { labels: TREND_POINTS, datasets: [{ label: "Phổ biến", data: illustrativeTrend(m.name, finalLevel), borderColor: color, backgroundColor: color + "22", fill: true, tension: 0.3, pointRadius: 3 }] },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => `Chỉ số phổ biến (minh họa): ${ctx.raw}/100` } } }, scales: { y: { min: 0, max: 100, ticks: { color: "#94a3b8" } }, x: { ticks: { color: "#94a3b8", font: { size: 9 } } } } }
        });
    }

    if (peers.length) {
        const peerDiv = document.getElementById("peerList");
        peerDiv.innerHTML = peers.map(p => `<span class="peer-item" data-mname="${p.name.replace(/"/g, "&quot;")}">${p.flag} ${p.name}</span>`).join("");
        peerDiv.querySelectorAll(".peer-item").forEach(el => el.addEventListener("click", (e) => { e.stopPropagation(); const peer = modelsData.find(x => x.name === el.getAttribute("data-mname") && x.cat === m.cat) || modelsData.find(x => x.name === el.getAttribute("data-mname")); if (peer) openModelModal(peer); }));
    }
    document.getElementById("companyModal").classList.add("active");
}

function openProductModal(p) {
    currentCompany = null;
    if (capChartInstance) { capChartInstance.destroy(); capChartInstance = null; }
    if (priceChartInstance) { priceChartInstance.destroy(); priceChartInstance = null; }
    destroyDetailChart();

    const cat = PRODUCT_CATEGORIES.find(c => c.id === p.cat);
    const color = cat ? cat.color : "#f59e0b";
    const peers = productsData.filter(x => x.cat === p.cat && x.name !== p.name).sort((a, b) => a.rank - b.rank).slice(0, 6);
    const finalLevel = Math.max(35, 100 - p.rank * 8);

    document.getElementById("modalBody").innerHTML = `
        <div class="modal-header">
            <div class="modal-ticker" style="color:${color}">${p.flag} ${p.name}</div>
            <div class="modal-name">${p.org}</div>
            ${cat ? `<div class="modal-tier-badge" style="background:${color}20;color:${color}">${cat.label}</div>` : ""}
            <div class="modal-tier-badge" style="background:rgba(99,102,241,0.15);color:#a5b4fc">Hạng #${p.rank}</div>
        </div>
        <div class="modal-stats">
            <div class="modal-stat-item"><div class="modal-stat-label">Hạng trong lĩnh vực</div><div class="modal-stat-value" style="color:${color}">#${p.rank}</div></div>
            <div class="modal-stat-item"><div class="modal-stat-label">Quy mô / chỉ số</div><div class="modal-stat-value" style="font-size:0.95rem;">${p.metric}</div></div>
            <div class="modal-stat-item"><div class="modal-stat-label">Nhà phát triển</div><div class="modal-stat-value" style="font-size:0.9rem;">${p.org}</div></div>
        </div>
        <div class="modal-note" style="border-left-color:${color}"><strong>📌 ${p.note}</strong><br><span style="font-size:0.7rem;">🚀 Ứng dụng AI · dữ liệu tham khảo 6/2026 (Similarweb, Appfigures, DataReportal…)</span></div>
        <div class="biz-report">
            <div class="biz-title" style="color:${color}">🏢 Hồ sơ ứng dụng</div>
            <div class="biz-item" style="border-left-color:${color}"><span class="biz-label">🧩 Lĩnh vực</span><span class="biz-text">${cat ? cat.label : p.cat} · ${cat ? cat.src : ""}</span></div>
            <div class="biz-item" style="border-left-color:${color}"><span class="biz-label">📊 Quy mô / chỉ số</span><span class="biz-text">${p.metric}</span></div>
            <div class="biz-item" style="border-left-color:${color}"><span class="biz-label">🌍 Khu vực</span><span class="biz-text">${getCountryLabel(flagToRegion(p.flag)) || p.flag}</span></div>
        </div>
        <div class="modal-chart-row">
            <div class="chart-container"><div class="chart-header"><h4>📈 Xu hướng phổ biến (minh họa, chuẩn hóa)</h4></div><div class="modal-chart"><canvas id="detailChart"></canvas></div><span style="font-size:0.65rem;color:var(--text-dim)">Đường cong minh họa đà tăng độ phổ biến tương đối 2023→2026 (chuẩn hóa 0–100), không phải số người dùng tuyệt đối.</span></div>
        </div>
        ${peers.length ? `<div><div style="font-size:0.7rem; color:var(--text-muted);">🔗 Cùng lĩnh vực (click để xem):</div><div class="peer-list" id="peerList"></div></div>` : ""}
    `;

    renderDetailChart({
        type: "line",
        data: { labels: TREND_POINTS, datasets: [{ label: "Phổ biến", data: illustrativeTrend(p.name, finalLevel), borderColor: color, backgroundColor: color + "22", fill: true, tension: 0.3, pointRadius: 3 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => `Chỉ số phổ biến (minh họa): ${ctx.raw}/100` } } }, scales: { y: { min: 0, max: 100, ticks: { color: "#94a3b8" } }, x: { ticks: { color: "#94a3b8", font: { size: 9 } } } } }
    });

    if (peers.length) {
        const peerDiv = document.getElementById("peerList");
        peerDiv.innerHTML = peers.map(x => `<span class="peer-item" data-pname="${x.name.replace(/"/g, "&quot;")}">${x.flag} ${x.name}</span>`).join("");
        peerDiv.querySelectorAll(".peer-item").forEach(el => el.addEventListener("click", (e) => { e.stopPropagation(); const peer = productsData.find(x => x.name === el.getAttribute("data-pname") && x.cat === p.cat); if (peer) openProductModal(peer); }));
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

function mmTrunc(str, n) {
    str = String(str);
    return str.length > n ? str.slice(0, n - 1) + "…" : str;
}

function mmShortTier(label) {
    return label.replace(/^[^—]*—\s*/, "").replace(/\s*\(.*\)$/, "");
}

function mmEscape(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Ánh xạ tầng unicorn (P-tầng) về 6 tầng cung ứng của khối niêm yết.
const PTIER_TO_TIER = { 1: 4, 2: 3, 3: 5, 4: 5, 5: 5, 6: 6 };

// Tọa độ cột của sơ đồ mindmap (viewBox 0 0 920 H).
const MM = {
    rootX: 14, rootW: 170,
    trunkX: 232, trunkW: 152,
    tierX: 432, tierW: 218,
    leafX: 700, leafW: 206,
    rowH: 26, tierGap: 14, trunkGap: 34, pad: 24, vw: 920
};

function mmEdge(x1, y1, x2, y2, color) {
    const mx = (x1 + x2) / 2;
    return `<path class="mm-edge" d="M${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}" stroke="${color}"/>`;
}

function mmNode(x, y, w, label, opts) {
    const h = 24, ry = y - h / 2;
    const attr = opts.attr || "";
    return `<g class="mm-node ${opts.cls || ""}" ${attr}>
        <title>${mmEscape(opts.title || label)}</title>
        <rect x="${x}" y="${ry}" width="${w}" height="${h}" rx="8" fill="${opts.fill}" stroke="${opts.stroke}" stroke-width="${opts.sw || 1}"/>
        <text x="${x + 11}" y="${y + 4}" fill="${opts.textFill}" ${opts.bold ? 'font-weight="800"' : ''}>${mmEscape(label)}</text>
    </g>`;
}

function bindEcoClicks() {
    document.querySelectorAll(".mm-node[data-tk]").forEach(n => n.addEventListener("click", () => {
        const co = companies.find(c => c.tk === n.getAttribute("data-tk"));
        if (co) openModal(co);
    }));
    document.querySelectorAll(".mm-node[data-pname]").forEach(n => n.addEventListener("click", () => {
        const co = privateCompanies.find(c => c.name === n.getAttribute("data-pname"));
        if (co) openPrivateModal(co);
    }));
}

function renderEcosystem() {
    const listed = filterListed(companies);
    const priv = filterPrivateList(privateCompanies);
    const regionLabel = getCountryLabel(currentCountry);
    const listedCap = listed.reduce((s, c) => s + (c.cap[CUR] || 0), 0);
    const privVal = priv.reduce((s, c) => s + (c.val || 0), 0);

    const ROOT_COLOR = "#6366f1";

    // Gộp unicorn vào đúng tầng cung ứng (taxonomy 6 tầng niêm yết).
    const regionOf = (country) => (country === "CN" ? "CN" : "US");
    const REGIONS = [
        { id: "CN", label: "Trung Quốc", emoji: "🇨🇳", color: "#f43f5e" },
        { id: "US", label: "Mỹ & phần còn lại", emoji: "🌐", color: "#3b82f6" }
    ];

    // Dựng 2 nhánh theo khu vực; mỗi nhánh xòe ra 6 tầng cung ứng.
    const trunks = REGIONS.map(region => {
        const tiers = TIERS.map(t => {
            const listedCos = listed.filter(c => c.tier === t.id && regionOf(c.country) === region.id);
            const privCos = priv.filter(c => PTIER_TO_TIER[c.ptier] === t.id && regionOf(c.country) === region.id);
            const leavesAll = [
                ...listedCos.map(c => ({
                    label: `${getCountryFlag(c.country)} ${c.tk}`,
                    title: `${c.name} · ${formatCap(c.cap[CUR] || 0)} vốn hóa`,
                    attr: `data-tk="${c.tk}"`,
                    size: c.cap[CUR] || 0
                })),
                ...privCos.map(c => ({
                    label: `🦄 ${getCountryFlag(c.country)} ${mmTrunc(c.name, 13)}`,
                    title: `${c.name} (unicorn) · ${c.cat} · ${formatCap(c.val)} định giá`,
                    attr: `data-pname="${c.name.replace(/"/g, "&quot;")}"`,
                    size: c.val || 0
                }))
            ].sort((a, b) => b.size - a.size);
            return {
                tier: t, count: leavesAll.length,
                leaves: leavesAll.slice(0, 7),
                extra: Math.max(0, leavesAll.length - 7)
            };
        }).filter(g => g.count > 0);
        const total = tiers.reduce((s, g) => s + g.count, 0);
        return { label: region.label, emoji: region.emoji, color: region.color, total, tiers };
    }).filter(tr => tr.tiers.length > 0);

    // Bố trí theo trục dọc: mỗi lá 1 hàng, node tầng/nhánh canh giữa các con.
    let y = MM.pad;
    for (const tr of trunks) {
        for (const g of tr.tiers) {
            const start = y;
            let ly = start;
            for (const leaf of g.leaves) { leaf.y = ly + MM.rowH / 2; ly += MM.rowH; }
            if (g.extra > 0) { g.extraY = ly + MM.rowH / 2; ly += MM.rowH; }
            g.y = (start + ly) / 2;
            y = ly + MM.tierGap;
        }
        const first = tr.tiers[0], last = tr.tiers[tr.tiers.length - 1];
        tr.y = (first.y + last.y) / 2;
        y += MM.trunkGap;
    }
    const totalH = Math.max(y + MM.pad, 200);
    const rootY = trunks.length ? (trunks[0].y + trunks[trunks.length - 1].y) / 2 : totalH / 2;

    // Vẽ cạnh trước (nằm dưới), node sau.
    let edges = "", nodes = "";
    const rRight = MM.rootX + MM.rootW, tRight = MM.trunkX + MM.trunkW, tierRight = MM.tierX + MM.tierW;

    for (const tr of trunks) {
        edges += mmEdge(rRight, rootY, MM.trunkX, tr.y, tr.color);
        for (const g of tr.tiers) {
            edges += mmEdge(tRight, tr.y, MM.tierX, g.y, tr.color);
            for (const leaf of g.leaves) edges += mmEdge(tierRight, g.y, MM.leafX, leaf.y, g.tier.color);
            if (g.extra > 0) edges += mmEdge(tierRight, g.y, MM.leafX, g.extraY, g.tier.color);
        }
    }

    nodes += mmNode(MM.rootX, rootY, MM.rootW, "🌐 Chuỗi AI toàn cầu", {
        cls: "mm-root", fill: ROOT_COLOR, stroke: ROOT_COLOR, textFill: "#fff", bold: true
    });

    for (const tr of trunks) {
        nodes += mmNode(MM.trunkX, tr.y, MM.trunkW, `${tr.emoji} ${mmTrunc(tr.label, 16)} · ${tr.total}`, {
            cls: "mm-trunk", fill: tr.color, stroke: tr.color, textFill: "#fff", bold: true,
            title: `${tr.label}: ${tr.total} công ty AI`
        });
        for (const g of tr.tiers) {
            const c = g.tier.color;
            nodes += mmNode(MM.tierX, g.y, MM.tierW, `${g.tier.emoji} ${mmTrunc(mmShortTier(g.tier.label), 22)} · ${g.count}`, {
                cls: "mm-tier", fill: `${c}22`, stroke: `${c}88`, textFill: c,
                title: `${g.tier.label} — ${g.tier.desc}`
            });
            for (const leaf of g.leaves) {
                nodes += mmNode(MM.leafX, leaf.y, MM.leafW, leaf.label, {
                    cls: "mm-leaf", fill: `${c}14`, stroke: `${c}55`, textFill: c,
                    title: leaf.title, attr: leaf.attr
                });
            }
            if (g.extra > 0) {
                nodes += mmNode(MM.leafX, g.extraY, MM.leafW, `+${g.extra} thực thể khác`, {
                    cls: "mm-more", fill: "transparent", stroke: `${c}44`, textFill: c
                });
            }
        }
    }

    const svg = trunks.length
        ? `<div class="mm-scroll"><svg class="mm-svg" viewBox="0 0 ${MM.vw} ${totalH}" width="${MM.vw}" height="${totalH}" preserveAspectRatio="xMidYMin meet">${edges}${nodes}</svg></div>`
        : `<div class="eco-intro">Không có dữ liệu cho vùng lọc <b>${regionLabel}</b>.</div>`;

    const topModels = modelsData.filter(m => m.cat === "llm" && m.rank <= 3).map(m => m.name).join(" · ");
    const topApps = productsData.filter(p => p.cat === "chat" && p.rank <= 3).map(p => p.name).join(" · ");

    const cnTrunk = trunks.find(t => t.color === "#f43f5e");
    const usTrunk = trunks.find(t => t.color === "#3b82f6");

    const html = `<div class="eco-wrap">
        <div class="eco-intro">
            <b>🗺️ Sơ đồ logic chuỗi AI toàn cầu</b> · lọc <b>${regionLabel}</b> · 6/2026<br>
            Gốc <b>🌐 Chuỗi AI toàn cầu</b> tách 2 hệ sinh thái <b>🇨🇳 Trung Quốc</b> và <b>🌐 Mỹ &amp; phần còn lại</b>;
            mỗi bên xòe ra 6 tầng cung ứng <b>silicon → hạ tầng → cloud → platform → ứng dụng → edge</b> (đọc trên xuống = chiều cung ứng:
            tầng trên cung cấp đầu vào cho tầng dưới). Mỗi tầng liệt kê công ty niêm yết + unicorn (🦄). Nhấn một nút để mở báo cáo.
        </div>
        <div class="eco-summary">
            <div class="eco-stat"><div class="eco-stat-val">${cnTrunk ? cnTrunk.total : 0}</div><div class="eco-stat-lbl">🇨🇳 Công ty Trung Quốc</div></div>
            <div class="eco-stat"><div class="eco-stat-val">${usTrunk ? usTrunk.total : 0}</div><div class="eco-stat-lbl">🌐 Mỹ &amp; phần còn lại</div></div>
            <div class="eco-stat"><div class="eco-stat-val">${listed.length}</div><div class="eco-stat-lbl">Niêm yết · ${formatCap(listedCap)}</div></div>
            <div class="eco-stat"><div class="eco-stat-val">${priv.length}</div><div class="eco-stat-lbl">🦄 Unicorn · ${formatCap(privVal)}</div></div>
        </div>
        <div class="eco-intel">
            <div class="eco-intel-title">🧠 Lớp trí tuệ chạy trên chuỗi này</div>
            <div class="eco-intel-chips">
                <span class="eco-intel-chip">Frontier LLM: ${topModels || "—"}</span>
                <span class="eco-intel-chip">Ứng dụng đầu cuối: ${topApps || "—"}</span>
            </div>
        </div>
        ${svg}
    </div>`;

    document.getElementById("mainContent").innerHTML = html;
    bindEcoClicks();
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
function fmtDateTime(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d)) return "—";
    return d.toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function liveLlmPanelHtml() {
    if (!liveLlm || !liveLlm.models || !liveLlm.models.length) return "";
    const L = liveLlm;
    let rows = "";
    for (const m of L.models) {
        const medal = m.rank === 1 ? "🥇" : m.rank === 2 ? "🥈" : m.rank === 3 ? "🥉" : `#${m.rank}`;
        const openBadge = m.open ? `<span class="llm-live-tag">OPEN</span>` : "";
        const ctx = m.context ? `${Math.round(m.context / 1000)}K ctx` : "";
        const price = m.pricePrompt != null ? `$${m.pricePrompt}/M in` : "";
        const meta = [m.org, ctx, price].filter(Boolean).join(" · ");
        rows += `<div class="llm-live-row">
            <div class="llm-live-rank">${medal}</div>
            <div class="llm-live-main">
                <div class="llm-live-name">${m.flag} ${m.model} ${openBadge}</div>
                <div class="llm-live-sub">${meta}</div>
            </div>
            <div class="llm-live-score">
                <div class="llm-live-elo">${m.elo}<span class="llm-live-ci">${m.ci || ""}</span></div>
                <div class="llm-live-votes">${m.votes ? m.votes.toLocaleString("vi-VN") + " votes" : ""}</div>
            </div>
        </div>`;
    }
    return `<div class="llm-live-panel">
        <div class="llm-live-head">
            <span class="llm-live-badge"><span class="llm-live-dot"></span>LIVE · dữ liệu thật</span>
            <span class="llm-live-title">Bảng xếp hạng LLM theo Elo người dùng bình chọn</span>
        </div>
        <div class="llm-live-source">Nguồn: <a href="${L.sourceUrl}" target="_blank" rel="noopener">${L.source}</a> · lấy lúc ${fmtDateTime(L.fetchedAt)} · ${L.count} model (${L.enriched} có giá/context từ OpenRouter)</div>
        <div class="llm-live-note">⚠️ Đây là số liệu Arena Elo công bố công khai (cập nhật theo nguồn gốc, có thể trễ hơn các dự phóng 6/2026 ở phần bên dưới). Elo = điểm so kè do người dùng bình chọn; càng cao càng mạnh.</div>
        <div class="llm-live-list">${rows}</div>
    </div>`;
}

function renderModels() {
    const cn = modelsData.filter(m => m.flag === "🇨🇳").length;
    const op = modelsData.filter(m => m.open).length;
    let html = liveLlmPanelHtml();
    html += `<div style="font-size:0.7rem; color:var(--text-dim); margin:14px 0; border-left:3px solid #6366f1; padding-left:8px;">🏆 ${modelsData.length} model AI hàng đầu theo ${MODEL_CATEGORIES.length} lĩnh vực · ${cn} model Trung Quốc 🇨🇳 · ${op} mã nguồn mở (OPEN) · biên tập 6/2026 (dự phóng). Nguồn tham chiếu: Artificial Analysis, LMArena, SWE-bench Pro, BenchLM…</div>`;
    for (const cat of MODEL_CATEGORIES) {
        const rows = modelsData.filter(m => m.cat === cat.id).sort((a, b) => a.rank - b.rank);
        if (!rows.length) continue;
        html += `<div class="tier-section"><div class="tier-header" style="border-bottom-color:${cat.color}"><span class="tier-title" style="color:${cat.color}">${cat.label}</span><span class="tier-desc">${rows.length} model · ${cat.src}</span></div>`;
        for (const m of rows) {
            const medal = m.rank === 1 ? "🥇" : m.rank === 2 ? "🥈" : m.rank === 3 ? "🥉" : `#${m.rank}`;
            const openBadge = m.open ? `<span style="font-size:0.5rem; background:#10b98120; color:#10b981; padding:1px 5px; border-radius:10px; vertical-align:middle;">OPEN</span>` : "";
            html += `<div class="rank-row" data-mname="${m.name.replace(/"/g, "&quot;")}" data-mcat="${m.cat}" style="display:flex; align-items:center; gap:10px; background:var(--surface); border-radius:12px; padding:9px 12px; margin-bottom:7px; border-left:3px solid ${cat.color}; cursor:pointer;">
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
    document.querySelectorAll(".rank-row[data-mname]").forEach(row => row.addEventListener("click", () => {
        const name = row.getAttribute("data-mname"), c = row.getAttribute("data-mcat");
        const m = modelsData.find(x => x.name === name && x.cat === c);
        if (m) openModelModal(m);
    }));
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
            html += `<div class="rank-row" data-pname="${m.name.replace(/"/g, "&quot;")}" data-pcat="${m.cat}" style="display:flex; align-items:center; gap:10px; background:var(--surface); border-radius:12px; padding:9px 12px; margin-bottom:7px; border-left:3px solid ${cat.color}; cursor:pointer;">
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
    document.querySelectorAll(".rank-row[data-pname]").forEach(row => row.addEventListener("click", () => {
        const name = row.getAttribute("data-pname"), c = row.getAttribute("data-pcat");
        const p = productsData.find(x => x.name === name && x.cat === c);
        if (p) openProductModal(p);
    }));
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
        refreshSecondaryCharts();
        refreshMain();
    }));
}

function flagToRegion(flag) {
    if (flag === "🇨🇳") return "CN";
    if (flag === "🇺🇸") return "US";
    if (["🇫🇷", "🇩🇪", "🇬🇧", "🇪🇺"].includes(flag)) return "EU";
    if (flag === "🇯🇵") return "JP";
    if (flag === "🇰🇷") return "KR";
    if (flag === "🇹🇼") return "TW";
    return "OTHER";
}

function itemMatchesCountry(flag) {
    if (!currentCountry || currentCountry === "ALL") return true;
    return flagToRegion(flag) === currentCountry;
}

function parseFirstNumber(str) {
    if (!str) return null;
    const m = String(str).replace(/,/g, "").match(/([\d.]+)\s*([MB])?/i);
    if (!m) return null;
    let n = parseFloat(m[1]);
    if (m[2] === "B") n *= 1000;
    return n;
}

function parseLlmScore(metric, rank) {
    const aa = metric?.match(/AA Index\s*([\d.]+)/i);
    if (aa) return parseFloat(aa[1]);
    const bench = metric?.match(/BenchLM\s*([\d.]+)/i);
    if (bench) return parseFloat(bench[1]) * 0.65;
    return Math.max(40, 62 - (rank || 5) * 2);
}

function setChartHint(canvasId, text) {
    const sub = document.getElementById(canvasId)?.closest(".chart-card")?.querySelector(".chart-sub");
    if (sub) sub.textContent = text;
}

function buildChipShareData() {
    const chips = filterListed(companies).filter(c => c.tier === 1 && (c.cap[CUR] || 0) > 0);
    if (chips.length >= 2) {
        const total = chips.reduce((s, c) => s + (c.cap[CUR] || 0), 0);
        const top = [...chips].sort((a, b) => (b.cap[CUR] || 0) - (a.cap[CUR] || 0)).slice(0, 5);
        const rest = total - top.reduce((s, c) => s + (c.cap[CUR] || 0), 0);
        const labels = top.map(c => c.tk);
        const data = top.map(c => Math.round(((c.cap[CUR] || 0) / total) * 100));
        if (rest > 0 && chips.length > top.length) {
            labels.push("Khác");
            data.push(Math.max(1, Math.round((rest / total) * 100)));
        }
        return { labels, data, hint: `Vốn hóa T1 · ${chips.length} mã · ${getCountryLabel(currentCountry)}` };
    }
    const sc = SECONDARY_CHARTS.chipShare;
    return { labels: sc?.labels || [], data: sc?.data || [], hint: "Thị phần accelerator & ASIC (toàn cầu)" };
}

function buildUnicornData() {
    const list = filterPrivateList(privateCompanies).filter(c => c.val).sort((a, b) => (b.val || 0) - (a.val || 0)).slice(0, 5);
    if (list.length) {
        return {
            labels: list.map(c => c.name),
            data: list.map(c => c.val),
            hint: `Định giá tỷ USD · top ${list.length} unicorn · ${getCountryLabel(currentCountry)}`
        };
    }
    const sc = SECONDARY_CHARTS.unicorn;
    return { labels: sc?.labels || [], data: sc?.data || [], hint: "Định giá GenAI (toàn cầu)" };
}

function buildCountryModelData() {
    const items = [...modelsData, ...productsData];
    const counts = { US: 0, CN: 0, EU: 0, JP: 0, KR: 0, TW: 0, OTHER: 0 };
    for (const x of items) {
        const r = flagToRegion(x.flag);
        if (counts[r] != null) counts[r]++;
        else counts.OTHER++;
    }
    const regions = [
        ["US", "🇺🇸 Mỹ", "#3b82f6"],
        ["CN", "🇨🇳 Trung Quốc", "#ef4444"],
        ["EU", "🇪🇺 Châu Âu", "#a855f7"],
        ["JP", "🇯🇵 Nhật", "#f97316"],
        ["KR", "🇰🇷 Hàn Quốc", "#10b981"],
        ["TW", "🇹🇼 Đài Loan", "#38bdf8"],
        ["OTHER", "🌐 Khác", "#94a3b8"]
    ];
    let rows = regions.map(([id, label, color]) => ({ id, label: `${label} (${counts[id]})`, n: counts[id], color }));
    if (currentCountry && currentCountry !== "ALL") {
        rows = rows.filter(r => r.id === currentCountry || r.id === "OTHER");
    } else {
        rows = rows.filter(r => r.n > 0);
    }
    return {
        labels: rows.map(r => r.label),
        data: rows.map(r => r.n),
        colors: rows.map(r => r.color),
        hint: `Top model & ứng dụng · ${items.length} mục trong dashboard`
    };
}

function buildLlmIndexData() {
    let llms = modelsData.filter(m => m.cat === "llm" && itemMatchesCountry(m.flag)).sort((a, b) => a.rank - b.rank);
    if (!llms.length) llms = modelsData.filter(m => m.cat === "llm").sort((a, b) => a.rank - b.rank).slice(0, 5);
    else llms = llms.slice(0, 6);
    return {
        labels: llms.map(m => `${m.name} ${m.flag}`),
        data: llms.map(m => parseLlmScore(m.metric, m.rank)),
        hint: "Điểm AA / BenchLM · tab 🏆 Top Model"
    };
}

function buildChatMauData() {
    let chats = productsData.filter(p => p.cat === "chat" && itemMatchesCountry(p.flag))
        .sort((a, b) => a.rank - b.rank);
    if (!chats.length) chats = productsData.filter(p => p.cat === "chat").sort((a, b) => a.rank - b.rank).slice(0, 7);
    else chats = chats.slice(0, 7);
    const labels = chats.map(c => `${c.name} ${c.flag}`);
    const data = chats.map(c => parseFirstNumber(c.metric) || 10);
    return { labels, data, hint: "MAU triệu · tab 🚀 Top Ứng dụng · chat" };
}

function buildCodeShareData() {
    const preset = CODE_SHARE_BY_COUNTRY[currentCountry] || CODE_SHARE_BY_COUNTRY.ALL;
    const sc = SECONDARY_CHARTS.codeShare;
    return {
        labels: preset?.labels || sc?.labels || [],
        data: preset?.data || sc?.data || [],
        hint: "% dev sử dụng (ước tính 6/2026)"
    };
}

let secondaryChartInstances = {};

function destroySecondaryCharts() {
    for (const ch of Object.values(secondaryChartInstances)) ch?.destroy();
    secondaryChartInstances = {};
}

function upsertChart(canvasId, type, labels, data, colors, options = {}) {
    const el = document.getElementById(canvasId);
    if (!el) return;
    secondaryChartInstances[canvasId]?.destroy();
    const palette = colors || CHART_PALETTE;
    secondaryChartInstances[canvasId] = new Chart(el, {
        type,
        data: { labels, datasets: [{ label: options.label || "", data, backgroundColor: palette.slice(0, labels.length) }] },
        options: {
            responsive: true,
            plugins: { legend: { position: options.legend || "bottom", labels: { color: "#94a3b8", font: { size: type === "doughnut" ? 9 : 10 } } }, ...options.plugins },
            ...options.chartOptions
        }
    });
}

function refreshSecondaryCharts() {
    if (!SECONDARY_CHARTS || typeof Chart === "undefined") return;
    destroySecondaryCharts();

    const chip = buildChipShareData();
    upsertChart("chipShareChart", "doughnut", chip.labels, chip.data, null, { legend: "bottom" });
    setChartHint("chipShareChart", chip.hint);

    const cloud = CLOUD_GROWTH_BY_COUNTRY[currentCountry] || CLOUD_GROWTH_BY_COUNTRY.ALL;
    upsertChart("cloudGrowthChart", "bar", cloud.labels, cloud.data, CHART_PALETTE.slice(2, 6), {
        label: "YoY Q1/2026 (%)",
        legend: "bottom",
        plugins: { legend: { display: false } },
        chartOptions: { scales: { x: { ticks: { color: "#94a3b8", font: { size: 9 } } }, y: { ticks: { color: "#94a3b8" } } } }
    });
    setChartHint("cloudGrowthChart", `Tăng trưởng cloud AI · ${getCountryLabel(currentCountry)}`);

    const uni = buildUnicornData();
    upsertChart("unicornChart", "bar", uni.labels, uni.data, CHART_PALETTE.slice(0, 5), {
        label: "Định giá (tỷ USD)",
        plugins: { legend: { display: false } },
        chartOptions: { scales: { x: { ticks: { color: "#94a3b8", font: { size: 8 } } }, y: { ticks: { color: "#94a3b8" } } } }
    });
    setChartHint("unicornChart", uni.hint);

    const country = buildCountryModelData();
    upsertChart("countryChart", "doughnut", country.labels, country.data, country.colors, { legend: "bottom" });
    setChartHint("countryChart", country.hint);

    const llm = buildLlmIndexData();
    upsertChart("llmIndexChart", "bar", llm.labels, llm.data, CHART_PALETTE.slice(0, 6), {
        plugins: { legend: { display: false } },
        chartOptions: { indexAxis: "y", scales: { x: { min: 40, ticks: { color: "#94a3b8" } }, y: { ticks: { color: "#cbd5e1", font: { size: 10 } } } } }
    });
    setChartHint("llmIndexChart", llm.hint);

    const chat = buildChatMauData();
    upsertChart("chatMauChart", "bar", chat.labels, chat.data, CHART_PALETTE.slice(0, 7), {
        label: "MAU (triệu)",
        plugins: { legend: { display: false } },
        chartOptions: { scales: { x: { ticks: { color: "#94a3b8", font: { size: 8 } } }, y: { ticks: { color: "#94a3b8" } } } }
    });
    setChartHint("chatMauChart", chat.hint);

    const code = buildCodeShareData();
    upsertChart("codeShareChart", "doughnut", code.labels, code.data, null, { legend: "bottom" });
    setChartHint("codeShareChart", code.hint);

    const regionLabel = getCountryLabel(currentCountry);
    const sectionSub = document.querySelector(".section-sub");
    if (sectionSub) {
        sectionSub.innerHTML = `Trực quan hóa từ tab <b>🏆 Top Model</b> & <b>🚀 Top Ứng dụng</b> · lọc <b>${regionLabel}</b> · cập nhật 6/2026`;
    }
}

function initSecondaryCharts() {
    refreshSecondaryCharts();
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
    const showEcosystem = currentTab === "ecosystem";
    const showSort = ["grid", "markets", "revenue"].includes(currentTab);
    const fb = document.querySelector(".filter-bar");
    if (fb) fb.style.display = (showDataTabs || showEcosystem) ? "" : "none";
    const showTierFilters = showDataTabs && !showEcosystem;
    document.querySelectorAll(".filter-btn[data-tier]").forEach(b => { b.style.display = showTierFilters ? "" : "none"; });
    const countryBar = document.getElementById("countryFilterBar");
    if (countryBar) countryBar.style.display = "flex";
    const sortGroup = document.querySelector(".sort-group");
    if (sortGroup) sortGroup.style.display = showSort ? "" : "none";
}

function updatePageChrome() {
    const hideCharts = currentTab === "ecosystem";
    document.querySelectorAll(".charts-row").forEach(el => { el.style.display = hideCharts ? "none" : ""; });
    const secTitle = document.querySelector(".section-title");
    const secSub = document.querySelector(".section-sub");
    if (secTitle) secTitle.style.display = hideCharts ? "none" : "";
    if (secSub) secSub.style.display = hideCharts ? "none" : "";
    const legend = document.getElementById("legendContainer");
    if (legend) legend.style.display = hideCharts ? "none" : "";
}

function refreshMain() {
    updateFilterBars();
    updatePageChrome();
    updateSortButtons();
    if (currentTab === "revenue" && currentSort === "growth") currentSort = "revenue";
    if (currentTab !== "revenue" && currentSort === "revenue") currentSort = "growth";

    if (currentTab === "grid") renderGrid(currentTier, currentSort);
    else if (currentTab === "ecosystem") renderEcosystem();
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
    el.textContent = `Cập nhật ${d.toLocaleTimeString("vi-VN")}`;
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

// ----------------------------- Kéo–thả đổi thứ tự tab -----------------------------
const TAB_ORDER_KEY = "tabOrder";

function restoreTabOrder() {
    const tabs = document.querySelector(".tabs");
    if (!tabs) return;
    let order = null;
    try { order = JSON.parse(localStorage.getItem(TAB_ORDER_KEY) || "null"); } catch { order = null; }
    if (!Array.isArray(order)) return;
    const byId = new Map([...tabs.querySelectorAll(".tab-btn")].map(b => [b.getAttribute("data-tab"), b]));
    order.forEach(id => { const b = byId.get(id); if (b) tabs.appendChild(b); });
}

function persistTabOrder() {
    const tabs = document.querySelector(".tabs");
    if (!tabs) return;
    const order = [...tabs.querySelectorAll(".tab-btn")].map(b => b.getAttribute("data-tab"));
    try { localStorage.setItem(TAB_ORDER_KEY, JSON.stringify(order)); } catch { /* ignore */ }
}

function tabDragAfter(tabs, x) {
    const els = [...tabs.querySelectorAll(".tab-btn:not(.dragging)")];
    let closest = { offset: -Infinity, el: null };
    for (const el of els) {
        const box = el.getBoundingClientRect();
        const offset = x - box.left - box.width / 2;
        if (offset < 0 && offset > closest.offset) closest = { offset, el };
    }
    return closest.el;
}

function initTabDrag() {
    const tabs = document.querySelector(".tabs");
    if (!tabs) return;
    let dragEl = null;
    tabs.querySelectorAll(".tab-btn").forEach(btn => {
        btn.setAttribute("draggable", "true");
        btn.addEventListener("dragstart", (e) => {
            dragEl = btn;
            btn.classList.add("dragging");
            if (e.dataTransfer) {
                e.dataTransfer.effectAllowed = "move";
                try { e.dataTransfer.setData("text/plain", btn.getAttribute("data-tab")); } catch { /* ignore */ }
            }
        });
        btn.addEventListener("dragend", () => {
            btn.classList.remove("dragging");
            dragEl = null;
            persistTabOrder();
        });
    });
    tabs.addEventListener("dragover", (e) => {
        if (!dragEl) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
        const after = tabDragAfter(tabs, e.clientX);
        if (after == null) tabs.appendChild(dragEl);
        else if (after !== dragEl) tabs.insertBefore(dragEl, after);
    });
    tabs.addEventListener("drop", (e) => e.preventDefault());
}

// ----------------------------- Bootstrap -----------------------------
function bindEvents() {
    restoreTabOrder();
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
    initTabDrag();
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
    liveLlm = s.liveLlm || null;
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
