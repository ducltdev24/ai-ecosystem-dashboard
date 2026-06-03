// Doanh thu / ARR FY2025 — chỉ mảng AI (ước tính, không phải tổng công ty)

/** Niêm yết: mã → doanh thu AI */
export const LISTED_AI_REVENUE_2025 = {
    NVDA: "$178B",
    AVGO: "$22B",
    AMD: "$14B",
    TSM: "$48B",
    QCOM: "$6B",
    MU: "$19B",
    MRVL: "$4.8B",
    INTC: "$3.5B",
    ANET: "$5.5B",
    VRT: "$5.8B",
    SMCI: "$13B",
    DELL: "$22B",
    ETN: "$7B",
    CEG: "$5B",
    GEV: "$10B",
    MSFT: "$58B",
    GOOGL: "$48B",
    AMZN: "$44B",
    ORCL: "$14B",
    IBM: "$9B",
    PLTR: "$2.8B",
    NOW: "$3.5B",
    CRM: "$6B",
    SNOW: "$1.1B",
    DDOG: "$1.2B",
    META: "$22B",
    APP: "$5.7B",
    CRWD: "$4.5B",
    PANW: "$4.2B",
    ADBE: "$4.5B",
    AAPL: "$9B",
    TSLA: "$2.5B",
    "981": "$4.5B",
    "688256": "$0.9B",
    CXMT: "$5.5B",
    BABA: "$18B",
    BIDU: "$6B",
    "0700": "$12B",
    NTES: "$1.8B",
    "0020": "$0.5B",
    "1024": "$2.8B",
    "002230": "$2.6B",
    HSAI: "$1.1B",
    "000660": "$22B",
    "005930": "$55B",
    "035420": "$2.2B",
    "8035": "$12B",
    "6758": "$4B",
    "9984": "$8B",
    ASML: "$32B",
    IFX: "$4B",
    STM: "$3.5B",
    SU: "$9B",
    SIE: "$12B",
    ERIC: "$5B",
    NOK: "$4.5B",
    SAP: "$8B",
    DSY: "$2.2B"
};

/** Tư nhân: tên → ARR / doanh thu AI (chỉ ghi đè khi khác tổng công ty) */
export const PRIVATE_AI_ARR = {
    "ByteDance": "$38B",
    "OpenAI": "$30B",
    "Anthropic": "$47B",
    "xAI": "$2.5B",
    "Moonshot AI": "$1.2B",
    "Huawei": "$16B",
    "DeepSeek": "$2.5B",
    "Zhipu AI": "$0.4B",
    "MiniMax": "$0.7B",
    "Baichuan": "$0.15B",
    "Mistral AI": "$0.8B",
    "Cohere": "$0.5B",
    "Databricks": "$5.4B",
    "Scale AI": "$1.2B",
    "Cursor (Anysphere)": "$2B",
    "Cognition": "$0.49B",
    "Replit": "$0.24B",
    "Lovable": "$0.2B",
    "Perplexity": "$0.35B",
    "Harvey": "$0.19B",
    "ElevenLabs": "$0.33B",
    "Runway": "$0.3B",
    "Suno": "$0.3B",
    "Synthesia": "$0.12B",
    "Midjourney": "$0.5B",
    "DeepL": "$0.3B",
    "Upstage": "$0.08B"
};

export function applyListedAiRevenue(company) {
    const ai = LISTED_AI_REVENUE_2025[company.tk];
    if (ai) company.revenue2025 = ai;
}

export function applyPrivateAiArr(company) {
    const ai = PRIVATE_AI_ARR[company.name];
    if (ai) company.arr = ai;
}

export function applyAllAiRevenue(listed, privates) {
    for (const c of listed) applyListedAiRevenue(c);
    for (const c of privates) applyPrivateAiArr(c);
}
