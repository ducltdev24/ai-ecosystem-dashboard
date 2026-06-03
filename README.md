# AI Ecosystem Dashboard

Dashboard trực quan hóa **hệ sinh thái AI** (cập nhật tháng 6/2026): công ty niêm yết theo tầng, công ty chưa niêm yết (unicorn), bảng xếp hạng top model và top ứng dụng AI theo từng lĩnh vực — bao gồm cả model/sản phẩm từ Trung Quốc.

Phiên bản **2.0**: từ một trang tĩnh, dự án đã trở thành ứng dụng **Node.js hoàn chỉnh** với:

- **Backend Node.js (thuần built-in, không cần `npm install`)** phục vụ frontend tĩnh + REST API.
- **Cơ sở dữ liệu SQLite** (module `node:sqlite` tích hợp trong Node 22) lưu toàn bộ dữ liệu.
- **Real-time qua SSE (Server-Sent Events)**: máy chủ mô phỏng "nhịp thị trường", cập nhật giá & vốn hóa năm hiện tại liên tục và đẩy về trình duyệt → **các tab tự cập nhật theo thời gian** kèm hiệu ứng nhấp nháy xanh/đỏ.
- **Docker + docker-compose** để chạy gọn trong container, dữ liệu SQLite lưu ở volume.

## Cấu trúc thư mục

```
ai-ecosystem-dashboard/
├── src/
│   ├── server.js        # HTTP server: phục vụ tĩnh + REST API + SSE
│   ├── db.js            # Kết nối SQLite, schema, truy vấn
│   ├── seed.js          # Gieo dữ liệu vào SQLite (tự chạy lần đầu)
│   ├── seed-data.js     # Dữ liệu gốc (companies, model, ứng dụng…)
│   └── market.js        # Mô phỏng cập nhật giá theo thời gian
├── public/              # Frontend tĩnh
│   ├── index.html
│   ├── css/styles.css
│   └── js/app.js        # Nạp dữ liệu qua API + lắng nghe SSE
├── data/                # File SQLite (tự tạo, đã .gitignore)
├── package.json
├── Dockerfile
├── docker-compose.yml
└── README.md
```

## Yêu cầu

- **Node.js ≥ 22.5** (cần module `node:sqlite`). Kiểm tra: `node --version`.
- Hoặc **Docker** (không cần cài Node).
- Cần Internet để tải **Chart.js** (qua CDN) khi mở trang.

## Cách chạy

### Cách 1: Node.js trực tiếp (không cần cài package)

```bash
node src/server.js
# rồi mở http://localhost:5500
```

Lần chạy đầu sẽ tự tạo và gieo dữ liệu vào `data/dashboard.db`.

Nếu có `npm` trên PATH, có thể dùng:

```bash
npm start          # chạy server
npm run dev        # chạy với --watch (tự reload khi sửa file)
npm run seed       # gieo lại dữ liệu từ đầu (--force)
```

### Cách 2: Docker

```bash
docker compose up --build
# rồi mở http://localhost:5500
```

Hoặc dùng Docker thuần:

```bash
docker build -t ai-ecosystem-dashboard .
docker run -p 5500:5500 -v dashboard-data:/app/data ai-ecosystem-dashboard
```

## Biến môi trường

| Biến      | Mặc định                | Ý nghĩa |
|-----------|-------------------------|---------|
| `PORT`    | `5500`                  | Cổng HTTP |
| `HOST`    | `0.0.0.0`               | Địa chỉ lắng nghe |
| `DB_PATH` | `./data/dashboard.db`   | Đường dẫn file SQLite |
| `TICK_MS` | `5000`                  | Chu kỳ cập nhật giá real-time (ms) |

## REST API

| Endpoint        | Mô tả |
|-----------------|-------|
| `GET /api/state`  | Toàn bộ dữ liệu dashboard (tiers, companies, models, products, biểu đồ…) |
| `GET /api/stream` | Luồng SSE phát sự kiện `tick` mỗi khi giá được cập nhật |
| `GET /api/health` | Kiểm tra tình trạng máy chủ |

## Các tab chính

| Tab | Nội dung |
|-----|----------|
| 🗂️ Dạng Tầng | Công ty AI niêm yết, chia 6 tầng (Silicon → Edge). Click để xem modal chi tiết. Giá cập nhật real-time. |
| 📈 Tăng trưởng giá % | Xếp hạng tăng trưởng giá cổ phiếu theo thời gian thực. |
| 💰 Vốn hóa 2026 | Xếp hạng theo vốn hóa thị trường (cập nhật real-time). |
| 🦄 Chưa niêm yết | Công ty AI tư nhân (unicorn), chia 6 tầng theo lĩnh vực. |
| 🏆 Top Model | Xếp hạng model AI theo 6 lĩnh vực (LLM, coding, ảnh, video, nhạc, giọng nói). |
| 🚀 Top Ứng dụng | Xếp hạng sản phẩm/ứng dụng AI theo 8 lĩnh vực. |
| 🧪 Benchmark | Đánh giá hiệu suất model trên 6 benchmark chính (AA Index, SWE-bench Pro, Terminal-Bench, GPQA, AIME, HLE) + biểu đồ **tiến hóa theo thời gian** và mức cải tiến so với phiên bản đời trước. |

Badge **LIVE** ở đầu trang báo trạng thái kết nối real-time; thẻ giá nhấp nháy xanh (tăng) / đỏ (giảm) mỗi nhịp cập nhật.

## Hướng dẫn phát triển tiếp

- Dữ liệu khởi tạo nằm trong `src/seed-data.js`. Sửa file này rồi chạy lại với gieo `--force` (`npm run seed` hoặc xóa `data/dashboard.db`) để cập nhật DB.
- Sau khi đã có DB, nguồn dữ liệu chính thức là SQLite — có thể viết thêm API ghi (POST/PUT) để chỉnh sửa trực tiếp.
- Logic mô phỏng cập nhật giá nằm trong `src/market.js` (điều chỉnh biên độ `volatility` và `TICK_MS`).
- Logic hiển thị nằm trong `public/js/app.js`.

## Nguồn dữ liệu
Tổng hợp 6/2026 từ: Artificial Analysis, LMArena, SWE-bench Pro, BenchLM, Similarweb, Appfigures, JetBrains/Presenc, DataReportal và các báo cáo công khai. Số liệu mang tính tham khảo. Biến động giá real-time là **mô phỏng** phục vụ minh họa.
