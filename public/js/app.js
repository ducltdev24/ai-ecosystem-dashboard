// ======================= LOGIC & RENDER (client) =======================
// Dữ liệu được nạp từ REST API /api/state và cập nhật real-time qua SSE /api/stream.

let TIERS = [], companies = [], PRIVATE_TIERS = [], privateCompanies = [];
let MODEL_CATEGORIES = [], modelsData = [], PRODUCT_CATEGORIES = [], productsData = [];
let SECONDARY_CHARTS = {};
let BENCHMARKS = [], benchmarkScores = [], BENCHMARK_TIMELINE = null;
let benchTimelineChart = null;
let YEARS = [2021, 2022, 2023, 2024, 2025, 2026];
let BASE_YEAR = 2023;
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
function getTierColor(tid) { return TIERS.find(t => t.id === tid)?.color || "#6b7280"; }
function getTierById(tid) { return TIERS.find(t => t.id === tid); }
function getGrowthColor(g) { if (g === null) return "#475569"; if (g > 300) return "#fbbf24"; if (g > 100) return "#10b981"; if (g > 30) return "#3b82f6"; if (g > 0) return "#6366f1"; return "#ef4444"; }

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
        <div class="modal-header"><div class="modal-ticker" style="color:${tier.color}">${company.tk}</div><div class="modal-name">${company.name}</div><div class="modal-tier-badge" style="background:${tier.color}20; color:${tier.color}">${tier.emoji} ${tier.label}</div></div>
        <div class="modal-stats">
            <div class="modal-stat-item"><div class="modal-stat-label">Vốn hóa ${CUR}</div><div class="modal-stat-value">${formatCap(cap26)}</div></div>
            <div class="modal-stat-item"><div class="modal-stat-label">Giá cổ phiếu</div><div class="modal-stat-value">${formatPrice(price26)}</div></div>
            <div class="modal-stat-item"><div class="modal-stat-label">Tăng trưởng giá (${BASE_YEAR}→${CUR})</div><div class="modal-stat-value" style="color:${getGrowthColor(growthPrice)}">${growthPrice !== null ? (growthPrice > 0 ? "+" : "") + growthPrice + "%" : "N/A"}</div></div>
            <div class="modal-stat-item"><div class="modal-stat-label">P/E (forward)</div><div class="modal-stat-value">${company.pe ? company.pe : "N/A"}</div></div>
            <div class="modal-stat-item"><div class="modal-stat-label">Doanh thu 2025</div><div class="modal-stat-value">${company.revenue2025 || "N/A"}</div></div>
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

// ----------------------------- Render tabs -----------------------------
function renderGrid(filterTier, sortBy) {
    let filtered = filterTier === 0 ? companies : companies.filter(c => c.tier === filterTier);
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
                <div class="company-ticker" style="color:${tier.color}">${c.tk}</div><div class="company-name">${c.name}</div>
                <div class="company-price">${formatPrice(price26)}</div>
                <div class="company-growth" style="background:${getGrowthColor(gPrice)}20; color:${getGrowthColor(gPrice)}">${gPrice !== null ? (gPrice > 0 ? "+" : "") + gPrice + "% từ " + BASE_YEAR : "N/A"}</div>
                <div class="company-note">${c.note.substring(0, 55)}${c.note.length > 55 ? "..." : ""}</div></div>`;
        }
        html += `</div></div>`;
    }
    document.getElementById("mainContent").innerHTML = html;
    document.querySelectorAll(".company-card").forEach(card => card.addEventListener("click", () => { const tk = card.getAttribute("data-tk"); const co = companies.find(c => c.tk === tk); if (co) openModal(co); }));
}
function renderGrowthChart(filterTier) {
    let filtered = filterTier === 0 ? companies : companies.filter(c => c.tier === filterTier);
    filtered = filtered.filter(c => calcGrowthPrice(c) !== null);
    filtered.sort((a, b) => (calcGrowthPrice(b) ?? -999) - (calcGrowthPrice(a) ?? -999));
    let html = `<div style="background:var(--surface); border-radius:20px; padding:20px;"><h3 style="margin-bottom:12px;">📈 Tăng trưởng giá cổ phiếu từ ${BASE_YEAR} → ${CUR}</h3><div style="margin-bottom:8px; font-size:0.65rem; color:var(--text-dim);">*Click vào từng dòng để xem báo cáo chi tiết</div>`;
    for (const c of filtered.slice(0, 30)) {
        const g = calcGrowthPrice(c);
        const tierColor = getTierColor(c.tier);
        html += `<div class="growth-row" data-tk="${c.tk}" style="margin-bottom:8px; cursor:pointer; padding:4px 0; border-radius:8px;" onmouseover="this.style.background='var(--surface-hover)'" onmouseout="this.style.background='transparent'">
            <div style="display:flex; justify-content:space-between; font-size:0.7rem;"><span><span style="color:${tierColor}; font-weight:600;">${c.tk}</span> ${c.name}</span><span style="color:${getGrowthColor(g)}">${g > 0 ? "+" : ""}${g}%</span></div>
            <div style="background:var(--track); border-radius:10px; height:22px; overflow:hidden;"><div style="width:${Math.min(100, Math.max(0, g / 15))}%; background:${getGrowthColor(g)}; height:100%;"></div></div>
        </div>`;
    }
    html += `</div>`;
    document.getElementById("mainContent").innerHTML = html;
    document.querySelectorAll(".growth-row").forEach(row => row.addEventListener("click", () => { const tk = row.getAttribute("data-tk"); const co = companies.find(c => c.tk === tk); if (co) openModal(co); }));
}
function renderCapChart(filterTier) {
    let filtered = filterTier === 0 ? companies : companies.filter(c => c.tier === filterTier);
    filtered.sort((a, b) => (b.cap[CUR] || 0) - (a.cap[CUR] || 0));
    let html = `<div style="background:var(--surface); border-radius:20px; padding:20px;"><h3 style="margin-bottom:12px;">💰 Vốn hóa thị trường ${CUR}</h3><div style="margin-bottom:8px; font-size:0.65rem; color:var(--text-dim);">*Click vào từng công ty để xem báo cáo</div>`;
    const maxCap = filtered[0]?.cap[CUR] || 1;
    for (const c of filtered.slice(0, 25)) {
        const cap = c.cap[CUR] || 0;
        const widthPercent = (cap / maxCap) * 100;
        const tierColor = getTierColor(c.tier);
        html += `<div class="cap-row" data-tk="${c.tk}" style="margin-bottom:8px; cursor:pointer; padding:4px 0; border-radius:8px;" onmouseover="this.style.background='var(--surface-hover)'" onmouseout="this.style.background='transparent'">
            <div style="display:flex; justify-content:space-between; font-size:0.7rem;"><span><span style="color:${tierColor}; font-weight:700;">${c.tk}</span> ${c.name}</span><span style="font-weight:600;">${formatCap(cap)}</span></div>
            <div style="background:var(--track); border-radius:12px; height:26px; overflow:hidden;"><div style="width:${widthPercent}%; background:${tierColor}; height:100%;"></div></div>
        </div>`;
    }
    html += `</div>`;
    document.getElementById("mainContent").innerHTML = html;
    document.querySelectorAll(".cap-row").forEach(row => row.addEventListener("click", () => { const tk = row.getAttribute("data-tk"); const co = companies.find(c => c.tk === tk); if (co) openModal(co); }));
}
function renderPrivate() {
    const grand = privateCompanies.reduce((s, c) => s + (c.val || 0), 0);
    const maxVal = Math.max(...privateCompanies.map(c => c.val || 0));
    let html = `<div style="font-size:0.7rem; color:var(--text-dim); margin-bottom:14px; border-left:3px solid #ec4899; padding-left:8px;">🦄 ${privateCompanies.length} công ty AI chưa niêm yết · tổng định giá ≈ ${formatCap(grand)} · phân theo 6 tầng lĩnh vực (số liệu vòng gọi vốn gần nhất 6/2026)</div>`;
    for (const tier of PRIVATE_TIERS) {
        const cos = privateCompanies.filter(c => c.ptier === tier.id).sort((a, b) => (b.val || 0) - (a.val || 0));
        if (!cos.length) continue;
        const tierTotal = cos.reduce((s, c) => s + (c.val || 0), 0);
        html += `<div class="tier-section"><div class="tier-header" style="border-bottom-color:${tier.color}"><span class="tier-emoji">${tier.emoji}</span><span class="tier-title" style="color:${tier.color}">${tier.label}</span><span class="tier-desc">${tier.desc} · ${formatCap(tierTotal)}</span></div><div class="company-grid">`;
        for (const c of cos) {
            const barW = c.val ? Math.max(4, Math.round((c.val / maxVal) * 100)) : 0;
            html += `<div class="company-card" style="border-left-color:${tier.color}; cursor:default;">
                <div class="company-ticker" style="color:${tier.color}">${c.name}</div>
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
function renderStats() {
    const totalCap = companies.reduce((s, c) => s + (c.cap[CUR] || 0), 0);
    const bestGrowth = companies.reduce((best, c) => { let g = calcGrowthPrice(c); return (!best.g || g > best.g) ? { tk: c.tk, g: g } : best; }, { tk: "", g: 0 });
    const nvda = companies.find(c => c.tk === "NVDA");
    const aapl = companies.find(c => c.tk === "AAPL");
    document.getElementById("statsContainer").innerHTML = `
        <div class="stat-card"><div class="stat-label">Tổng vốn hóa AI</div><div class="stat-value" style="color:#fbbf24">${formatCap(totalCap)}</div><div class="stat-sub">${companies.length}+ công ty</div></div>
        <div class="stat-card"><div class="stat-label">Top tăng trưởng giá</div><div class="stat-value" style="color:#10b981">+${bestGrowth.g}%</div><div class="stat-sub">${bestGrowth.tk}</div></div>
        <div class="stat-card"><div class="stat-label">NVIDIA giá ${CUR}</div><div class="stat-value" style="color:#76b900">$${nvda ? nvda.price[CUR].toFixed(2) : "—"}</div><div class="stat-sub">+${nvda ? calcGrowthPrice(nvda) : "—"}%</div></div>
        <div class="stat-card"><div class="stat-label">Apple vốn hóa</div><div class="stat-value" style="color:#a855f7">${formatCap(aapl?.cap[CUR])}</div><div class="stat-sub">Giá $${aapl ? aapl.price[CUR].toFixed(0) : "—"}</div></div>
        <div class="stat-card"><div class="stat-label">AI Capex 2026</div><div class="stat-value" style="color:#3b82f6">>$700B</div><div class="stat-sub">Big Tech</div></div>
        <div class="stat-card"><div class="stat-label">Top AI chưa niêm yết</div><div class="stat-value" style="color:#ec4899">${formatCap(Math.max(...privateCompanies.map(c => c.val || 0)))}</div><div class="stat-sub">Anthropic · đã nộp IPO</div></div>
    `;
}
function renderLegend() {
    let html = `<div class="legend-tiers">`;
    for (const tier of TIERS) {
        const tierCos = companies.filter(c => c.tier === tier.id);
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
function refreshMain() {
    if (currentTab === "grid") renderGrid(currentTier, currentSort);
    else if (currentTab === "growth") renderGrowthChart(currentTier);
    else if (currentTab === "private") renderPrivate();
    else if (currentTab === "models") renderModels();
    else if (currentTab === "products") renderProducts();
    else if (currentTab === "bench") renderBenchmarks();
    else renderCapChart(currentTier);
    const fb = document.querySelector(".filter-bar");
    if (fb) fb.style.display = (currentTab === "private" || currentTab === "models" || currentTab === "products" || currentTab === "bench") ? "none" : "";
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
        else if (currentTab === "growth") target = document.querySelector(`.growth-row[data-tk="${ch.tk}"]`);
        else if (currentTab === "cap") target = document.querySelector(`.cap-row[data-tk="${ch.tk}"]`);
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
    if (currentTab === "grid" || currentTab === "growth" || currentTab === "cap") {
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
    document.querySelectorAll(".tab-btn").forEach(btn => btn.addEventListener("click", () => { document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active")); btn.classList.add("active"); currentTab = btn.getAttribute("data-tab"); refreshMain(); }));
    document.querySelectorAll(".filter-btn").forEach(btn => btn.addEventListener("click", () => { document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active")); btn.classList.add("active"); currentTier = parseInt(btn.getAttribute("data-tier")); refreshMain(); }));
    document.querySelectorAll(".sort-btn").forEach(btn => btn.addEventListener("click", () => { document.querySelectorAll(".sort-btn").forEach(b => b.classList.remove("active")); btn.classList.add("active"); currentSort = btn.getAttribute("data-sort"); if (currentTab === "grid") refreshMain(); }));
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
