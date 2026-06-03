// ======================= NGUỒN DỮ LIỆU LLM TRỰC TIẾP =======================
// Lấy bảng xếp hạng LLM THẬT (không bịa) từ hai nguồn miễn phí, không cần API key:
//   1. LMArena (Chatbot Arena) Elo — qua dataset Hugging Face `mathewhe/chatbot-arena-elo`
//      đọc bằng datasets-server (trả JSON sạch). Đây là bảng xếp hạng chất lượng/phổ biến thật.
//   2. OpenRouter `/api/v1/models` — bổ sung context length, giá ($/triệu token), modality.
// Kết quả được cache vào bảng `config` (key "liveLlm"); nếu fetch lỗi, giữ cache cũ.

import { setConfig } from "../db.js";

const OPENROUTER_MODELS = "https://openrouter.ai/api/v1/models";
const ARENA_DS = "https://datasets-server.huggingface.co/rows?dataset=mathewhe%2Fchatbot-arena-elo&config=default&split=train";

const ORG_FLAG = {
    "Google": "🇺🇸", "OpenAI": "🇺🇸", "Anthropic": "🇺🇸", "xAI": "🇺🇸",
    "Meta": "🇺🇸", "Microsoft": "🇺🇸", "Nvidia": "🇺🇸", "Amazon": "🇺🇸",
    "Databricks": "🇺🇸", "Reka": "🇺🇸", "AI21": "🇮🇱", "Cohere": "🇨🇦",
    "Mistral": "🇫🇷", "DeepSeek": "🇨🇳", "Alibaba": "🇨🇳", "01 AI": "🇨🇳",
    "Zhipu": "🇨🇳", "Moonshot": "🇨🇳", "Tencent": "🇨🇳", "Baidu": "🇨🇳",
    "ByteDance": "🇨🇳", "Huawei": "🇨🇳", "Nexusflow": "🇺🇸", "Upstage": "🇰🇷"
};

function flagForOrg(org) {
    if (!org) return "🌐";
    const key = Object.keys(ORG_FLAG).find(k => org.toLowerCase().includes(k.toLowerCase()));
    return key ? ORG_FLAG[key] : "🌐";
}

async function getJson(url) {
    const r = await fetch(url, { headers: { "user-agent": "ai-ecosystem-dashboard", "accept": "application/json" } });
    if (!r.ok) throw new Error(`HTTP ${r.status} · ${url}`);
    return r.json();
}

function norm(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
}

/** Lấy Elo Chatbot Arena (đã sắp theo hạng) từ Hugging Face datasets-server. */
async function fetchArena() {
    const j = await getJson(`${ARENA_DS}&offset=0&length=100`);
    return (j.rows || [])
        .map(x => x.row)
        .map(r => ({
            rank: r["Rank* (UB)"] ?? null,
            model: r["Model"],
            elo: r["Arena Score"] ?? null,
            ci: r["95% CI"] || "",
            votes: r["Votes"] ?? null,
            org: r["Organization"] || "",
            license: r["License"] || ""
        }))
        .filter(x => x.model && x.elo != null);
}

/** Map tên model (chuẩn hóa) → thông tin giá/context/modality từ OpenRouter. */
async function fetchOpenRouter() {
    const j = await getJson(OPENROUTER_MODELS);
    const map = new Map();
    for (const m of (j.data || [])) {
        const cleanName = String(m.name || "").replace(/^[^:]+:\s*/, ""); // bỏ tiền tố "Org: "
        const p = m.pricing || {};
        map.set(norm(cleanName), {
            context: m.context_length || m.top_provider?.context_length || null,
            pricePrompt: p.prompt != null ? +(parseFloat(p.prompt) * 1e6).toFixed(2) : null,
            priceCompletion: p.completion != null ? +(parseFloat(p.completion) * 1e6).toFixed(2) : null,
            modality: m.architecture?.modality || null
        });
    }
    return map;
}

function enrich(modelName, orMap) {
    const k = norm(modelName);
    if (orMap.has(k)) return orMap.get(k);
    for (const [kk, vv] of orMap) {
        if (kk && (kk.includes(k) || k.includes(kk))) return vv;
    }
    return null;
}

/** Lấy dữ liệu mới, kết hợp 2 nguồn và lưu cache. Trả về payload. */
export async function refreshLiveLlm() {
    const arena = await fetchArena(); // bắt buộc — nếu lỗi sẽ throw, giữ cache cũ
    let orMap = new Map();
    try { orMap = await fetchOpenRouter(); } catch { /* OpenRouter optional */ }

    const models = arena.slice(0, 40).map(a => {
        const e = enrich(a.model, orMap);
        return {
            rank: a.rank,
            model: a.model,
            elo: a.elo,
            ci: a.ci,
            votes: a.votes,
            org: a.org,
            license: a.license,
            flag: flagForOrg(a.org),
            open: /apache|mit|llama|gemma|open|qwen|deepseek/i.test(a.license || ""),
            context: e?.context || null,
            pricePrompt: e?.pricePrompt ?? null,
            priceCompletion: e?.priceCompletion ?? null,
            modality: e?.modality || null
        };
    });

    const payload = {
        source: "LMArena / Chatbot Arena (Hugging Face) + OpenRouter",
        sourceUrl: "https://lmarena.ai/leaderboard",
        fetchedAt: new Date().toISOString(),
        count: models.length,
        enriched: models.filter(m => m.context || m.pricePrompt != null).length,
        models
    };
    setConfig("liveLlm", payload);
    return payload;
}
