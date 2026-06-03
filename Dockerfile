# Dùng Node 22 (đã tích hợp sẵn module node:sqlite — không cần biên dịch native).
FROM node:22-alpine

ENV NODE_ENV=production \
    PORT=5500 \
    HOST=0.0.0.0 \
    DB_PATH=/app/data/dashboard.db \
    TICK_MS=5000

WORKDIR /app

# Dự án không có dependency ngoài; copy package.json để tận dụng cache layer.
COPY package.json ./

# Copy mã nguồn server + frontend tĩnh.
COPY src ./src
COPY public ./public

# Thư mục chứa file SQLite (sẽ được mount volume để dữ liệu bền vững).
RUN mkdir -p /app/data

EXPOSE 5500

# Healthcheck gọi REST API.
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:5500/api/health || exit 1

CMD ["node", "--disable-warning=ExperimentalWarning", "src/server.js"]
