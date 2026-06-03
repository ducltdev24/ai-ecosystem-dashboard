# AI Ecosystem Dashboard

Dashboard trực quan hóa **hệ sinh thái AI** (cập nhật tháng 6/2026): công ty niêm yết & unicorn theo tầng lĩnh vực, **lọc theo quốc gia** (Mỹ, châu Âu, Trung Quốc, Hàn Quốc, Nhật Bản, Đài Loan), doanh thu **chỉ mảng AI**, bảng xếp hạng model/ứng dụng và benchmark.

Ứng dụng **Node.js** (không cần `npm install` để chạy cơ bản):

- **SQLite** (`node:sqlite`, Node ≥ 22.5) — dữ liệu chính sau lần seed đầu.
- **REST** `GET /api/state` + **SSE** `GET /api/stream` — giá/vốn hóa năm hiện tại mô phỏng real-time (mean-reversion về giá seed).
- **Docker / docker-compose** tùy chọn.

## Tính năng nổi bật

- **6 tầng** công ty niêm yết (Silicon → Edge) + **6 tầng** unicorn (Frontier lab → Robotics).
- **Lọc quốc gia** trên stats, bảng dữ liệu, legend và biểu đồ phụ (đồng bộ một nút).
- **~57+ mã niêm yết**, gồm Mỹ, **châu Á** (CN/KR/JP/TW), **châu Âu** (ASML, SAP, Mistral ecosystem…).
- **Unicorn** gồm DeepSeek, Huawei, ByteDance, Mistral, Anthropic, v.v.
- Tab **💵 Doanh thu AI** — FY2025 niêm yết + ARR tư nhân (ước tính mảng AI, không phải tổng doanh thu tập đoàn).
- Tab **🗺️ Bức tranh AI** — sơ đồ **mindmap** chuỗi AI toàn cầu: gốc tách 2 hệ sinh thái **🇨🇳 Trung Quốc** / **🌐 Mỹ & phần còn lại**, mỗi bên xòe ra 6 tầng cung ứng (silicon → edge), gộp niêm yết + unicorn, nhấn node mở báo cáo.
- Tab **📈 Vốn hóa & Tăng trưởng** — gộp xếp hạng tăng trưởng giá & vốn hóa.
- **Thẻ tổng quan** có tooltip chi tiết, cập nhật theo vùng lọc.
- **Giao diện sáng/tối**, modal báo cáo kinh doanh, biểu đồ Log/Linear trong modal.
- **Benchmark** 6 bộ + timeline tiến hóa model.

## Cấu trúc thư mục

```
ai-ecosystem-dashboard/
├── src/
│   ├── server.js           # HTTP: static + API + SSE + migration khi boot
│   ├── db.js               # SQLite schema & truy vấn
│   ├── seed.js             # Seed + ensureYear2020, ensureAsia, ensureAiRevenue…
│   ├── seed-data.js        # Dữ liệu gốc US + import vùng
│   ├── asia-companies.js   # Công ty CN/KR/JP/TW + COUNTRIES
│   ├── europe-companies.js # Công ty EU
│   ├── ai-revenue.js       # Doanh thu / ARR chỉ mảng AI
│   └── market.js           # Mô phỏng giá (mean-reversion)
├── public/
│   ├── index.html
│   ├── css/styles.css
│   └── js/app.js           # UI, lọc quốc gia, charts động
├── data/                   # dashboard.db (gitignore)
├── package.json
├── Dockerfile
├── docker-compose.yml
└── README.md
```

## Yêu cầu

- **Node.js ≥ 22.5** (`node:sqlite`). Kiểm tra: `node --version`.
- Hoặc **Docker**.
- Internet cho **Chart.js** (CDN) và font Inter.

## Cách chạy

### Node.js (khuyến nghị)

```bash
node src/server.js
# Mở http://localhost:5500 — hard refresh nếu vừa sửa JS/CSS
```

Lần đầu tạo `data/dashboard.db` và gieo dữ liệu. Mỗi lần khởi động server chạy migration nhẹ (bổ sung công ty mới, đồng bộ `country`, doanh thu AI) **không ghi đè** giá real-time đang chạy.

```bash
npm start          # node src/server.js
npm run dev        # --watch
npm run seed       # gieo lại từ đầu (--force)
```

### Docker

```bash
docker compose up --build
# http://localhost:5500
```

### Tên miền + HTTPS (Caddy)

`docker compose` đã kèm service **Caddy** (reverse proxy, tự cấp chứng chỉ Let's Encrypt). Để chạy với tên miền:

1. Trỏ bản ghi **A** của tên miền về IP server.
2. Mở cổng 80/443 (vd GCP: `gcloud compute firewall-rules create allow-web --allow tcp:80,tcp:443 --source-ranges 0.0.0.0/0`).
3. Đặt domain rồi khởi động:

```bash
echo "SITE_ADDRESS=ten-mien-cua-ban.duckdns.org" > .env
docker compose up -d --build
# https://ten-mien-cua-ban.duckdns.org  (Caddy tự lấy SSL)
```

Vẫn truy cập trực tiếp được qua `http://IP:5500`. Để chỉ test bằng IP, đặt `SITE_ADDRESS=:80`.

## Biến môi trường

| Biến      | Mặc định              | Ý nghĩa |
|-----------|------------------------|---------|
| `PORT`    | `5500`                 | Cổng HTTP |
| `HOST`    | `0.0.0.0`              | Địa chỉ lắng nghe |
| `DB_PATH` | `./data/dashboard.db`  | File SQLite |
| `TICK_MS` | `5000`                 | Chu kỳ SSE tick (ms) |

## REST API

| Endpoint          | Mô tả |
|-------------------|--------|
| `GET /api/state`  | Toàn bộ state: tiers, companies, private, models, products, benchmarks, `meta.countries`, biểu đồ… |
| `GET /api/stream` | SSE: `hello` + `tick` (giá/vốn hóa cập nhật) |
| `GET /api/health` | Health check |

## Các tab

| Tab | Nội dung |
|-----|----------|
| 🗂️ Dạng Tầng | Lưới công ty niêm yết theo 6 tầng · click → modal (vốn hóa, giá, DT AI, báo cáo KD) |
| 📈 Vốn hóa & Tăng trưởng | Hai bảng: % tăng trưởng giá & vốn hóa (sắp xếp, lọc tầng/quốc gia) |
| 💵 Doanh thu AI | Doanh thu FY2025 (mảng AI) + ARR unicorn |
| 🦄 Chưa niêm yết | Unicorn / lab tư nhân (DeepSeek, Huawei, ByteDance, Mistral…) |
| 🏆 Top Model | **LIVE** Elo LLM thật (LMArena qua Hugging Face + giá/context OpenRouter) + bảng biên tập theo lĩnh vực |
| 🚀 Top Ứng dụng | Chat, search, code, design, video, audio, enterprise… |
| 🧪 Benchmark | AA Index, SWE-bench, Terminal-Bench, GPQA, AIME, HLE + timeline |

**Thanh lọc:** tầng lĩnh vực · quốc gia (🌐 🇺🇸 🇪🇺 🇨🇳 🇰🇷 🇯🇵 🇹🇼) · sắp xếp (tăng trưởng / vốn hóa / doanh thu AI).

**Real-time:** badge LIVE + nhấp nháy giá trên tab Dạng Tầng / Vốn hóa khi có tick SSE.

## Lọc quốc gia & dữ liệu vùng

- `meta.countries` trong API: ALL, US, EU, CN, KR, JP, TW.
- Công ty có cột `country` trong DB; seed từ `asia-companies.js`, `europe-companies.js`, mặc định US/TW (TSMC).
- Doanh thu niêm yết / ARR unicorn: map trong `src/ai-revenue.js` (chỉ phần AI).

## Phát triển tiếp

| Việc cần làm | File gợi ý |
|--------------|------------|
| Thêm/sửa công ty niêm yết | `asia-companies.js`, `europe-companies.js`, `seed-data.js` |
| Sửa doanh thu AI | `ai-revenue.js` → restart server (`ensureAiRevenue`) |
| Thêm model / app | `seed-data.js` → `ensureCatalogExtras()` hoặc `npm run seed -- --force` |
| Điều chỉnh mô phỏng giá | `market.js`, `TICK_MS` |
| UI / biểu đồ | `public/js/app.js`, `public/css/styles.css` |

Sau khi DB đã tồn tại, chỉnh `seed-data.js` **không** tự áp vào DB — cần migration mới trong `seed.js` hoặc seed `--force`.

## Nguồn dữ liệu

Tổng hợp tham khảo 6/2026: Artificial Analysis, LMArena, SWE-bench, báo cáo công khai, vốn hóa/ARR ước tính. **Giá real-time là mô phỏng** (không phải feed thị trường thật). Doanh thu AI là **ước tính tách mảng AI**, không phải báo cáo tài chính đầy đủ.

### Dữ liệu LLM trực tiếp (thật)

Tab 🏆 Top Model có panel **LIVE** lấy số liệu thật, **không cần API key**:

- **LMArena / Chatbot Arena Elo** — qua dataset Hugging Face [`mathewhe/chatbot-arena-elo`](https://huggingface.co/datasets/mathewhe/chatbot-arena-elo) đọc bằng `datasets-server` (JSON sạch). Cho bảng xếp hạng chất lượng/phổ biến thật theo bình chọn người dùng (Arena Score, votes, tổ chức, giấy phép).
- **OpenRouter** [`/api/v1/models`](https://openrouter.ai/api/v1/models) — bổ sung context length, giá ($/triệu token), modality.

Cơ chế: `src/sources/live-llm.js` fetch khi khởi động và **refresh mỗi 6 giờ**, cache vào bảng `config` (key `liveLlm`) và trả qua `/api/state`. Nếu fetch lỗi (offline) → **giữ cache cũ**, không làm sập app. Panel hiển thị rõ **nguồn + thời điểm lấy**; đây là số liệu công bố công khai nên có thể trễ hơn các dự phóng biên tập 6/2026 ở phần dưới.

> Vì sao không lấy "ranking theo lượng dùng" của OpenRouter: trang `openrouter.ai/rankings` render phía client (không có JSON công khai), chỉ lấy được bằng headless browser — đi ngược nguyên tắc gọn nhẹ của dự án. Vì sao không dùng Artificial Analysis API: cần API key.

## Git / SSH (tùy chọn)

Remote có thể dùng host alias SSH, ví dụ:

```text
git@github.com-ducltdev24:ducltdev24/ai-ecosystem-dashboard.git
```

(khớp `Host github.com-ducltdev24` trong `~/.ssh/config`).
