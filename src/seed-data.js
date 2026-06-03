// ======================= DỮ LIỆU GỐC CẬP NHẬT THÁNG 6/2026 =======================
// Module này chỉ chứa dữ liệu khởi tạo (seed) cho SQLite. Sau khi seed lần đầu,
// nguồn dữ liệu chính thức là database; file này dùng để gieo lại khi DB trống.

import { COUNTRIES, asiaListedCompanies, asiaPrivateCompanies } from "./asia-companies.js";
import { europeListedCompanies, europePrivateCompanies } from "./europe-companies.js";
import { applyAllAiRevenue } from "./ai-revenue.js";
export { COUNTRIES };

export const TIERS = [
    { id: 1, label: "Tầng 1 — Silicon & Chip", emoji: "🔴", color: "#ef4444", descr: "GPU, ASIC, HBM, vi xử lý AI" },
    { id: 2, label: "Tầng 2 — Hạ tầng & Năng lượng", emoji: "🟠", color: "#f97316", descr: "Server, networking, làm mát, điện" },
    { id: 3, label: "Tầng 3 — Cloud & Hyperscaler", emoji: "🔵", color: "#3b82f6", descr: "Nền tảng cloud, hosting AI" },
    { id: 4, label: "Tầng 4 — Platform & Data", emoji: "🟣", color: "#a855f7", descr: "Data platform, MLOps, enterprise" },
    { id: 5, label: "Tầng 5 — Ứng dụng AI", emoji: "🟢", color: "#10b981", descr: "Sản phẩm end-user, quảng cáo" },
    { id: 6, label: "Tầng 6 — Edge & Thiết bị", emoji: "⚪", color: "#94a3b8", descr: "On-device AI, xe tự lái" }
];

export const companiesData = [
    { tier: 1, tk: "NVDA", name: "NVIDIA", note: "GPU AI · 80% thị phần accelerator", cap: { 2021: 735, 2022: 288, 2023: 1220, 2024: 3280, 2025: 3350, 2026: 5396 }, price: { 2021: 29.5, 2022: 11.5, 2023: 49, 2024: 132, 2025: 135, 2026: 222.82 }, pe: 34, revenue2025: "$215.9B", ceo: "Jensen Huang", business: { model: "Fabless: thiết kế GPU/accelerator AI và bán kèm nền tảng phần mềm CUDA, thuê TSMC sản xuất.", revenue: "Mảng Data Center (GPU H100/B200, hệ thống NVLink) áp đảo; còn lại từ Gaming, Pro-Viz, Automotive.", moat: "Hệ sinh thái CUDA khóa chân nhà phát triển + thị phần ~80% accelerator AI.", risk: "Phụ thuộc TSMC, Big Tech tự làm ASIC, và kiểm soát xuất khẩu sang Trung Quốc." } },
    { tier: 1, tk: "AVGO", name: "Broadcom", note: "Custom ASIC cho Meta/Google/Apple", cap: { 2021: 248, 2022: 222, 2023: 508, 2024: 1100, 2025: 980, 2026: 2180 }, price: { 2021: 55, 2022: 48, 2023: 112, 2024: 245, 2025: 218, 2026: 481.57 }, pe: 89, revenue2025: "$51B", ceo: "Hock Tan", business: { model: "Thiết kế chip tùy biến (ASIC) cho khách hàng lớn + mảng phần mềm hạ tầng (VMware).", revenue: "Hai trụ: Semiconductor (ASIC AI, networking) và Infrastructure Software (VMware).", moat: "Đối tác thiết kế ASIC cho Google/Meta, kho IP networking, VMware bám sâu doanh nghiệp.", risk: "Tập trung vào vài khách hàng lớn, rủi ro tích hợp VMware, chu kỳ bán dẫn." } },
    { tier: 1, tk: "AMD", name: "AMD", note: "GPU AI MI300X cạnh tranh NVIDIA", cap: { 2021: 195, 2022: 83, 2023: 170, 2024: 205, 2025: 185, 2026: 850 }, price: { 2021: 120, 2022: 52, 2023: 108, 2024: 130, 2025: 117, 2026: 521.54 }, pe: 155, revenue2025: "$24B", ceo: "Lisa Su", business: { model: "Fabless: CPU (EPYC/Ryzen) + GPU AI (MI300/MI400) + FPGA (Xilinx).", revenue: "Data Center (CPU server + GPU AI) tăng mạnh, kèm Client, Gaming, Embedded.", moat: "Đối thủ khả thi duy nhất của NVIDIA ở GPU AI; CPU server giành thị phần từ Intel.", risk: "Phần mềm ROCm còn sau CUDA; phụ thuộc năng lực TSMC." } },
    { tier: 1, tk: "TSM", name: "TSMC", note: "Sản xuất chip 3nm/2nm cho NVIDIA/Apple", cap: { 2021: 670, 2022: 410, 2023: 450, 2024: 930, 2025: 1060, 2026: 2304 }, price: { 2021: 129, 2022: 79, 2023: 87, 2024: 179, 2025: 204, 2026: 446.71 }, pe: 24, revenue2025: "$85B", ceo: "C.C. Wei", business: { model: "Xưởng đúc (foundry) gia công chip theo hợp đồng cho các hãng fabless toàn cầu.", revenue: "Tính theo wafer/nút công nghệ; nút tiên tiến 3nm/2nm cho HPC & smartphone đóng góp lớn nhất.", moat: "Dẫn đầu nút tiên tiến, quy mô sản xuất khó sao chép, khách hàng NVIDIA/Apple/AMD.", risk: "Rủi ro địa chính trị Đài Loan, capex khổng lồ, tập trung khách hàng cao cấp." } },
    { tier: 1, tk: "QCOM", name: "Qualcomm", note: "AI chip smartphone & edge NPU", cap: { 2021: 190, 2022: 120, 2023: 125, 2024: 175, 2025: 155, 2026: 254 }, price: { 2021: 170, 2022: 108, 2023: 112, 2024: 157, 2025: 139, 2026: 232.85 }, pe: 25, revenue2025: "$38B", ceo: "Cristiano Amon", business: { model: "Bán chip Snapdragon + thu phí bản quyền sáng chế (licensing).", revenue: "QCT (chip handset, IoT, automotive) cộng QTL (royalty bằng sáng chế 4G/5G).", moat: "Kho sáng chế modem/5G và NPU cho AI on-device trên thiết bị.", risk: "Phụ thuộc smartphone, Apple tự làm modem, tranh chấp về phí licensing." } },
    { tier: 1, tk: "MU", name: "Micron", note: "HBM memory cho GPU AI", cap: { 2021: 92, 2022: 55, 2023: 90, 2024: 125, 2025: 115, 2026: 1187 }, price: { 2021: 84, 2022: 50, 2023: 82, 2024: 114, 2025: 105, 2026: 1052 }, pe: 18, revenue2025: "$25B", ceo: "Sanjay Mehrotra", business: { model: "Sản xuất bộ nhớ DRAM & NAND, đặc biệt HBM cho GPU AI.", revenue: "DRAM (gồm HBM) chiếm phần lớn, NAND còn lại; bán cho data center, mobile, auto.", moat: "Một trong 3 nhà DRAM lớn toàn cầu; HBM cháy hàng nhờ nhu cầu AI.", risk: "Chu kỳ giá bộ nhớ biến động rất mạnh; capex cao." } },
    { tier: 1, tk: "MRVL", name: "Marvell", note: "Custom AI silicon & networking", cap: { 2021: 55, 2022: 32, 2023: 50, 2024: 95, 2025: 110, 2026: 254 }, price: { 2021: 66, 2022: 38, 2023: 60, 2024: 114, 2025: 132, 2026: 290.79 }, pe: 100, revenue2025: "$5.9B", ceo: "Matt Murphy", business: { model: "Thiết kế silicon tùy biến & chip networking/quang cho data center.", revenue: "Data center (custom AI silicon, DSP quang, switch) là động lực; còn carrier, enterprise.", moat: "Năng lực thiết kế custom cộng IP kết nối tốc độ cao cho cụm AI.", risk: "Cạnh tranh Broadcom; phụ thuộc chu kỳ chi tiêu data center." } },
    { tier: 1, tk: "INTC", name: "Intel", note: "Tái cơ cấu · AI chip mới", cap: { 2021: 210, 2022: 118, 2023: 175, 2024: 90, 2025: 88, 2026: 542 }, price: { 2021: 52, 2022: 29, 2023: 43, 2024: 22, 2025: 21, 2026: 107.93 }, pe: null, revenue2025: "$54B", ceo: "Lip-Bu Tan", business: { model: "IDM: vừa thiết kế vừa sản xuất CPU; mở mảng foundry (IFS) và chip AI Gaudi.", revenue: "Client (PC) cộng Data Center; mảng foundry còn nhỏ và đang lỗ.", moat: "Quy mô x86 và hệ sinh thái rộng — nhưng lợi thế đang xói mòn.", risk: "Tụt hậu nút sản xuất, đốt tiền cho foundry, mất thị phần vào AMD/ARM." } },
    { tier: 2, tk: "ANET", name: "Arista", note: "Ethernet networking AI cluster", cap: { 2021: 40, 2022: 33, 2023: 58, 2024: 130, 2025: 120, 2026: 221 }, price: { 2021: 52, 2022: 43, 2023: 76, 2024: 170, 2025: 157, 2026: 175.6 }, pe: 60, revenue2025: "$6.2B", ceo: "Jayshree Ullal", business: { model: "Bán switch/router hiệu năng cao + hệ điều hành mạng EOS cho data center.", revenue: "Phần cứng networking cộng phần mềm/dịch vụ; khách hàng cloud titan (Meta, Microsoft).", moat: "EOS thống nhất, Ethernet cho cụm AI, gắn chặt các hyperscaler.", risk: "Tập trung vài khách hàng lớn; cạnh tranh NVIDIA (InfiniBand) và Cisco." } },
    { tier: 2, tk: "VRT", name: "Vertiv", note: "Làm mát lỏng & nguồn điện", cap: { 2021: 8, 2022: 4, 2023: 15, 2024: 48, 2025: 42, 2026: 128 }, price: { 2021: 21, 2022: 10, 2023: 40, 2024: 128, 2025: 112, 2026: 334.49 }, pe: 79, revenue2025: "$7.5B", ceo: "Giordano Albertazzi", business: { model: "Cung cấp hạ tầng vật lý data center: điện, làm mát lỏng, quản lý nhiệt.", revenue: "Bán thiết bị cộng dịch vụ bảo trì; hưởng lợi trực tiếp từ bùng nổ data center AI.", moat: "Danh mục làm mát lỏng & power đầy đủ, mạng lưới dịch vụ toàn cầu.", risk: "Phụ thuộc chu kỳ xây data center và chuỗi cung ứng." } },
    { tier: 2, tk: "SMCI", name: "Super Micro", note: "AI server GPU, phục hồi", cap: { 2021: 3, 2022: 5, 2023: 16, 2024: 45, 2025: 22, 2026: 30 }, price: { 2021: 54, 2022: 90, 2023: 288, 2024: 810, 2025: 396, 2026: 49.79 }, pe: 25, revenue2025: "$15B", ceo: "Charles Liang", business: { model: "Lắp ráp & bán server/GPU rack tùy biến nhanh theo kiểu building-block.", revenue: "Bán hệ thống server AI (rack GPU NVIDIA), biên mỏng nhưng khối lượng lớn.", moat: "Tốc độ ra sản phẩm & khả năng tùy biến cao, quan hệ chặt với NVIDIA.", risk: "Biên lợi nhuận thấp; từng vướng vấn đề kế toán/quản trị." } },
    { tier: 2, tk: "DELL", name: "Dell", note: "AI server PowerEdge", cap: { 2021: 42, 2022: 28, 2023: 35, 2024: 75, 2025: 52, 2026: 302 }, price: { 2021: 58, 2022: 39, 2023: 48, 2024: 103, 2025: 71, 2026: 465.96 }, pe: 54, revenue2025: "$102B", ceo: "Michael Dell", business: { model: "Bán PC, server, storage cộng dịch vụ; mảng ISG (server AI) đang dẫn dắt.", revenue: "ISG (server/storage, gồm server AI) cộng CSG (PC) và dịch vụ.", moat: "Quy mô, chuỗi cung ứng, quan hệ doanh nghiệp và kênh phân phối rộng.", risk: "Biên thấp ở server AI; chu kỳ PC; cạnh tranh từ các ODM." } },
    { tier: 2, tk: "ETN", name: "Eaton", note: "Power management data center", cap: { 2021: 60, 2022: 52, 2023: 70, 2024: 98, 2025: 92, 2026: 161 }, price: { 2021: 151, 2022: 130, 2023: 176, 2024: 246, 2025: 231, 2026: 413.86 }, pe: 41, revenue2025: "$24B", ceo: "Paulo Ruiz", business: { model: "Quản lý điện năng: thiết bị điện, UPS, phân phối điện cho data center & công nghiệp.", revenue: "Mảng Electrical là chủ lực (hưởng lợi điện hóa & data center); còn Aerospace, vehicle.", moat: "Danh mục điện rộng, installed base lớn, đơn hàng tồn đọng (backlog) cao.", risk: "Chu kỳ công nghiệp và rủi ro chuỗi cung ứng." } },
    { tier: 2, tk: "CEG", name: "Constellation", note: "Điện hạt nhân cho AI", cap: { 2022: 15, 2023: 22, 2024: 68, 2025: 75, 2026: 98 }, price: { 2022: 45, 2023: 66, 2024: 204, 2025: 225, 2026: 272.65 }, pe: 24, revenue2025: "$23B", ceo: "Joe Dominguez", business: { model: "Nhà sản xuất điện hạt nhân lớn nhất Mỹ, bán điện sạch nền tảng (baseload).", revenue: "Bán điện & hợp đồng dài hạn (PPA) cho doanh nghiệp/data center, ví dụ Microsoft.", moat: "Đội nhà máy hạt nhân hiện hữu — nguồn điện sạch 24/7 hiếm, đúng nhu cầu AI.", risk: "Pháp lý hạt nhân, biến động giá điện bán buôn, rủi ro vận hành nhà máy." } },
    { tier: 2, tk: "GEV", name: "GE Vernova", note: "Turbine điện, FCF tăng gấp 4", cap: { 2024: 32, 2025: 88, 2026: 260 }, price: { 2024: 120, 2025: 330, 2026: 969.67 }, pe: 28, revenue2025: "$38B", ceo: "Scott Strazik", business: { model: "Cung cấp thiết bị & dịch vụ năng lượng: turbine khí/điện, lưới điện, điện gió.", revenue: "Power (turbine khí) cộng Electrification (lưới) và Wind; thiết bị cộng dịch vụ dài hạn.", moat: "Installed base turbine khổng lồ tạo doanh thu dịch vụ; nhu cầu điện tăng vì AI.", risk: "Mảng điện gió thua lỗ; chu kỳ dự án dài." } },
    { tier: 3, tk: "MSFT", name: "Microsoft", note: "Azure AI · OpenAI partner", cap: { 2021: 2525, 2022: 1786, 2023: 2790, 2024: 3120, 2025: 3050, 2026: 3280 }, price: { 2021: 336, 2022: 238, 2023: 371, 2024: 415, 2025: 405, 2026: 441.31 }, pe: 26, revenue2025: "$245B", ceo: "Satya Nadella", business: { model: "Bán license/đăng ký phần mềm cộng cloud Azure và AI (đối tác OpenAI, Copilot).", revenue: "Intelligent Cloud (Azure), Productivity (M365), More Personal Computing — chủ yếu subscription.", moat: "Khóa chân doanh nghiệp (Windows/Office/Azure), phân phối Copilot, vốn đầu tư AI lớn.", risk: "Capex AI khổng lồ, cạnh tranh cloud, áp lực chống độc quyền." } },
    { tier: 3, tk: "GOOGL", name: "Alphabet", note: "Google Cloud +63% · Gemini", cap: { 2021: 1920, 2022: 1145, 2023: 1750, 2024: 2380, 2025: 2700, 2026: 4380 }, price: { 2021: 145, 2022: 87, 2023: 133, 2024: 181, 2025: 205, 2026: 361.85 }, pe: 26, revenue2025: "$320B", ceo: "Sundar Pichai", business: { model: "Quảng cáo (Search/YouTube) cộng Google Cloud và đăng ký; AI Gemini xuyên sản phẩm.", revenue: "Quảng cáo chiếm phần lớn; Cloud tăng nhanh; thêm subscriptions & devices.", moat: "Search thống trị, dữ liệu & hạ tầng TPU, phân phối Android/Chrome.", risk: "Phụ thuộc quảng cáo, rủi ro AI thay thế search, pháp lý chống độc quyền." } },
    { tier: 3, tk: "AMZN", name: "Amazon", note: "AWS #1 · Bedrock", cap: { 2021: 1693, 2022: 857, 2023: 1570, 2024: 2480, 2025: 2420, 2026: 2760 }, price: { 2021: 168, 2022: 85, 2023: 156, 2024: 246, 2025: 240, 2026: 256.52 }, pe: 31, revenue2025: "$590B", ceo: "Andy Jassy", business: { model: "Thương mại điện tử cộng AWS (cloud), quảng cáo và đăng ký Prime.", revenue: "Retail khối lượng lớn biên mỏng; AWS biên cao là cỗ máy lợi nhuận; quảng cáo tăng nhanh.", moat: "Quy mô logistics, AWS dẫn đầu cloud, hệ sinh thái Prime gắn kết.", risk: "Biên retail mỏng, cạnh tranh cloud, chi phí đầu tư lớn." } },
    { tier: 3, tk: "ORCL", name: "Oracle", note: "OCI GPU cluster", cap: { 2021: 205, 2022: 170, 2023: 310, 2024: 440, 2025: 490, 2026: 714 }, price: { 2021: 78, 2022: 65, 2023: 118, 2024: 168, 2025: 187, 2026: 248.15 }, pe: 40, revenue2025: "$53B", ceo: "Safra Catz", business: { model: "Phần mềm doanh nghiệp (database, ERP) chuyển dịch sang cloud OCI cho AI.", revenue: "Cloud (OCI cộng SaaS) tăng tốc, kèm license & support truyền thống.", moat: "Database bám sâu, OCI giá tốt cho training GPU, backlog hợp đồng (RPO) lớn.", risk: "Capex cho cụm GPU cao; cạnh tranh các hyperscaler lớn." } },
    { tier: 3, tk: "IBM", name: "IBM", note: "watsonx enterprise AI", cap: { 2021: 115, 2022: 128, 2023: 165, 2024: 210, 2025: 220, 2026: 301 }, price: { 2021: 128, 2022: 142, 2023: 183, 2024: 233, 2025: 244, 2026: 329.23 }, pe: 21, revenue2025: "$62B", ceo: "Arvind Krishna", business: { model: "Phần mềm (Red Hat, watsonx) cộng tư vấn (Consulting) và hạ tầng mainframe.", revenue: "Software & Consulting là trụ; Infrastructure theo chu kỳ mainframe.", moat: "Quan hệ doanh nghiệp lâu năm, hybrid cloud Red Hat, năng lực dịch vụ.", risk: "Tăng trưởng chậm; cạnh tranh trong tư vấn & cloud." } },
    { tier: 4, tk: "PLTR", name: "Palantir", note: "AIP analytics", cap: { 2021: 34, 2022: 14, 2023: 48, 2024: 172, 2025: 424, 2026: 365 }, price: { 2021: 18, 2022: 7, 2023: 24, 2024: 86, 2025: 177, 2026: 152.17 }, pe: 173, revenue2025: "$2.8B", ceo: "Alex Karp", business: { model: "Nền tảng phân tích dữ liệu/AI (Foundry, Gotham, AIP) bán cho chính phủ & doanh nghiệp.", revenue: "Hai mảng Government và Commercial; hợp đồng lớn dài hạn, mở rộng qua bootcamp AIP.", moat: "Tích hợp dữ liệu sâu, độ dính cao, uy tín trong mảng quốc phòng.", risk: "Định giá rất cao; phụ thuộc hợp đồng chính phủ; chu kỳ bán hàng dài." } },
    { tier: 4, tk: "NOW", name: "ServiceNow", note: "Enterprise AI workflow", cap: { 2021: 130, 2022: 79, 2023: 145, 2024: 219, 2025: 159, 2026: 132 }, price: { 2021: 129.77, 2022: 77.65, 2023: 141.30, 2024: 212.02, 2025: 153.19, 2026: 127.65 }, pe: 81, revenue2025: "$11B", ceo: "Bill McDermott", business: { model: "SaaS nền tảng quy trình doanh nghiệp (ITSM, HR, workflow) cộng agent AI.", revenue: "Đăng ký thuê bao theo module, mở rộng nhờ Now Assist (AI).", moat: "Nền tảng workflow trung tâm, gắn chặt quy trình, tỷ lệ giữ chân (NRR) cao.", risk: "Định giá cao; cạnh tranh; phụ thuộc chi tiêu CNTT doanh nghiệp." } },
    { tier: 4, tk: "CRM", name: "Salesforce", note: "Einstein AI platform", cap: { 2021: 250, 2022: 128, 2023: 220, 2024: 295, 2025: 248, 2026: 172 }, price: { 2021: 255, 2022: 130, 2023: 224, 2024: 300, 2025: 265, 2026: 197.83 }, pe: 22, revenue2025: "$38B", ceo: "Marc Benioff", business: { model: "SaaS CRM cộng nền tảng (Sales, Service, Data Cloud) và agent Agentforce.", revenue: "Subscription & support theo từng đám mây sản phẩm; upsell Data Cloud/AI.", moat: "CRM dẫn đầu thị phần, hệ sinh thái AppExchange, kho dữ liệu khách hàng.", risk: "Tăng trưởng chậm lại; rủi ro tích hợp thâu tóm; cạnh tranh Microsoft." } },
    { tier: 4, tk: "SNOW", name: "Snowflake", note: "Data cloud AI/ML", cap: { 2021: 85, 2022: 48, 2023: 55, 2024: 60, 2025: 77, 2026: 90 }, price: { 2021: 275, 2022: 155, 2023: 178, 2024: 194, 2025: 222, 2026: 261.14 }, pe: null, revenue2025: "$3.6B", ceo: "Sridhar Ramaswamy", business: { model: "Nền tảng dữ liệu đám mây tính phí theo tiêu dùng (consumption).", revenue: "Theo lượng tính toán/lưu trữ tiêu thụ; mở rộng sang AI/ML qua Cortex.", moat: "Tách lưu trữ-tính toán, chia sẻ dữ liệu, đa cloud; độ dính dữ liệu cao.", risk: "Mô hình tiêu dùng nhạy với tối ưu chi phí; cạnh tranh Databricks/hyperscaler." } },
    { tier: 4, tk: "DDOG", name: "Datadog", note: "AI observability", cap: { 2021: 45, 2022: 18, 2023: 30, 2024: 52, 2025: 48, 2026: 96 }, price: { 2021: 140, 2022: 56, 2023: 94, 2024: 163, 2025: 136, 2026: 271.52 }, pe: 707, revenue2025: "$3.4B", ceo: "Olivier Pomel", business: { model: "SaaS giám sát/quan sát hệ thống (observability) tính phí theo sử dụng.", revenue: "Đăng ký cộng tiêu dùng theo host/log/APM; bán chéo nhiều module.", moat: "Nền tảng all-in-one, dễ mở rộng module, độ dính cao.", risk: "Nhạy với việc khách tối ưu chi phí cloud; cạnh tranh đông đúc." } },
    { tier: 5, tk: "META", name: "Meta", note: "Llama · Advantage+", cap: { 2021: 922, 2022: 319, 2023: 1009, 2024: 1475, 2025: 1660, 2026: 1517 }, price: { 2021: 342, 2022: 118, 2023: 374, 2024: 547, 2025: 660, 2026: 597.63 }, pe: 23, revenue2025: "$170B", ceo: "Mark Zuckerberg", business: { model: "Quảng cáo nhắm mục tiêu trên Facebook/Instagram/WhatsApp cộng đầu tư AI & Reality Labs.", revenue: "Gần như toàn bộ từ quảng cáo (Family of Apps); Reality Labs đang lỗ.", moat: "Mạng lưới gần 4 tỷ người dùng, dữ liệu & công cụ quảng cáo AI (Advantage+).", risk: "Phụ thuộc quảng cáo; đốt tiền cho Metaverse/AI; quy định quyền riêng tư." } },
    { tier: 5, tk: "APP", name: "AppLovin", note: "AI quảng cáo", cap: { 2021: 20, 2022: 4, 2023: 18, 2024: 140, 2025: 228, 2026: 203 }, price: { 2021: 55, 2022: 11, 2023: 50, 2024: 389, 2025: 660, 2026: 605.63 }, pe: 53, revenue2025: "$5.7B", ceo: "Adam Foroughi", business: { model: "Nền tảng quảng cáo/đề xuất bằng AI (AXON) cho app di động, mở rộng sang e-commerce.", revenue: "Software Platform (quảng cáo AXON) biên cao là động lực; mảng game giảm dần.", moat: "Engine AI tối ưu quảng cáo hiệu quả, dữ liệu lớn về hành vi trong app.", risk: "Phụ thuộc nền tảng (Apple/Google) và độ minh bạch của số liệu." } },
    { tier: 5, tk: "CRWD", name: "CrowdStrike", note: "AI cybersecurity Falcon", cap: { 2021: 58, 2022: 25, 2023: 42, 2024: 98, 2025: 110, 2026: 196 }, price: { 2021: 256, 2022: 110, 2023: 185, 2024: 432, 2025: 469, 2026: 768.95 }, pe: null, revenue2025: "$4.5B", ceo: "George Kurtz", business: { model: "Nền tảng an ninh mạng đám mây (Falcon) theo module, đăng ký SaaS.", revenue: "Subscription theo module endpoint/cloud/identity; ARR & NRR cao.", moat: "Agent nhẹ cộng dữ liệu mối đe dọa khổng lồ, nền tảng module mở rộng dễ.", risk: "Cạnh tranh gay gắt; sự cố vận hành có thể ảnh hưởng uy tín." } },
    { tier: 5, tk: "PANW", name: "Palo Alto", note: "AI-driven security", cap: { 2021: 28, 2022: 21, 2023: 45, 2024: 118, 2025: 120, 2026: 241 }, price: { 2021: 92.79, 2022: 69.77, 2023: 147.44, 2024: 181.96, 2025: 184.20, 2026: 297.18 }, pe: 167, revenue2025: "$9.9B", ceo: "Nikesh Arora", business: { model: "An ninh mạng nền tảng (network, cloud Prisma, SOC Cortex) theo chiến lược 'platformization'.", revenue: "Đăng ký & hỗ trợ phần mềm, dịch chuyển từ phần cứng firewall sang nền tảng/AI.", moat: "Danh mục bảo mật rộng nhất, tích hợp đa nền tảng, gắn chặt doanh nghiệp.", risk: "Cạnh tranh; ưu đãi giá để gom nền tảng làm giảm biên ngắn hạn." } },
    { tier: 5, tk: "ADBE", name: "Adobe", note: "Firefly AI tools", cap: { 2021: 295, 2022: 155, 2023: 200, 2024: 210, 2025: 146, 2026: 107 }, price: { 2021: 620, 2022: 326, 2023: 420, 2024: 441, 2025: 350, 2026: 260.89 }, pe: 15, revenue2025: "$22B", ceo: "Shantanu Narayen", business: { model: "Phần mềm sáng tạo & tài liệu theo đăng ký (Creative Cloud, Document Cloud) cộng Firefly AI.", revenue: "Subscription Digital Media cộng Digital Experience (marketing).", moat: "Bộ công cụ sáng tạo tiêu chuẩn ngành; Firefly dùng dữ liệu sạch bản quyền.", risk: "AI tạo sinh đe dọa/định hình lại thị trường; cạnh tranh Canva; áp lực giá." } },
    { tier: 6, tk: "AAPL", name: "Apple", note: "Apple Intelligence on-device", cap: { 2021: 2910, 2022: 2068, 2023: 3012, 2024: 3540, 2025: 4020, 2026: 4630 }, price: { 2021: 175, 2022: 124, 2023: 181, 2024: 213, 2025: 271, 2026: 315.20 }, pe: 33, revenue2025: "$391B", ceo: "Tim Cook", business: { model: "Bán phần cứng cao cấp (iPhone…) cộng dịch vụ biên cao và Apple Intelligence on-device.", revenue: "iPhone chủ lực cộng Services (App Store, iCloud) tăng đều; thêm Mac/iPad/Wearables.", moat: "Hệ sinh thái khép kín, thương hiệu mạnh, tích hợp phần cứng-phần mềm.", risk: "Phụ thuộc iPhone & thị trường Trung Quốc; chậm hơn ở AI tạo sinh; pháp lý App Store." } },
    { tier: 6, tk: "TSLA", name: "Tesla", note: "FSD · Optimus robot", cap: { 2021: 1060, 2022: 389, 2023: 800, 2024: 1350, 2025: 1450, 2026: 1591 }, price: { 2021: 352, 2022: 123, 2023: 248, 2024: 404, 2025: 450, 2026: 423.74 }, pe: 385, revenue2025: "$96B", ceo: "Elon Musk", business: { model: "Sản xuất xe điện cộng năng lượng (lưu trữ) và tham vọng AI/robot (FSD, Optimus, robotaxi).", revenue: "Bán xe là chủ lực; Energy storage tăng nhanh; thêm phần mềm FSD & tín chỉ carbon.", moat: "Quy mô EV, dữ liệu lái tự hành, tích hợp pin/năng lượng, thương hiệu.", risk: "Biên xe giảm do cạnh tranh giá; kỳ vọng FSD/robot chưa hiện thực hóa; định giá cao." } },
    ...asiaListedCompanies,
    ...europeListedCompanies
];

for (const c of companiesData) {
    if (!c.country) c.country = c.tk === "TSM" ? "TW" : "US";
}

// Giá cuối năm 2020 (split-adjusted) ≈ giá 2021 × tỷ lệ — dùng làm mốc tăng trưởng 2020→2026.
const PRICE_2020_RATIO = {
    NVDA: 0.43, AMD: 0.54, TSLA: 0.35, SMCI: 0.37, VRT: 0.48, PLTR: 0.55, SNOW: 0.44, APP: 0.20,
    AAPL: 1.28, GOOGL: 1.08, MU: 0.95, TSM: 0.95, INTC: 0.98, MSFT: 1.0, AMZN: 1.0, META: 1.0,
    AVGO: 0.82, QCOM: 1.0, MRVL: 0.58, ANET: 0.81, DELL: 0.90, ETN: 1.0, ORCL: 0.95, IBM: 0.95,
    NOW: 0.57, CRM: 0.85, DDOG: 0.60, CRWD: 0.85, PANW: 0.75, ADBE: 1.0, CEG: 0.67,
    "981": 0.65, "688256": 0.55, BABA: 0.88, BIDU: 0.92, "0700": 0.85, NTES: 0.82,
    "0020": 0.9, "1024": 0.75, "002230": 0.78, HSAI: 0.35, CXMT: 0.52,
    ASML: 0.72, IFX: 0.78, STM: 0.8, SU: 0.85, SIE: 0.82, ERIC: 0.75, NOK: 0.7, SAP: 0.88, DSY: 0.86
};

function fillYear2020(c) {
    if (c.price[2020] != null) return;
    const baseYear = c.price[2021] != null ? 2021 : c.price[2022] != null ? 2022 : null;
    if (baseYear == null) return;
    const ratio = PRICE_2020_RATIO[c.tk] ?? (baseYear === 2022 ? 0.67 : 0.72);
    c.price[2020] = +(c.price[baseYear] * ratio).toFixed(2);
    if (c.cap[baseYear] != null) c.cap[2020] = Math.round(c.cap[baseYear] * (c.price[2020] / c.price[baseYear]));
}
for (const c of companiesData) fillYear2020(c);

export const PRIVATE_TIERS = [
    { id: 1, label: "P-Tầng 1 — Frontier Labs (mô hình nền tảng)", emoji: "🧠", color: "#f43f5e", descr: "Phòng lab xây dựng mô hình AI tiên phong" },
    { id: 2, label: "P-Tầng 2 — Hạ tầng & Compute AI", emoji: "⚙️", color: "#f97316", descr: "Data platform, GPU cloud, chip, AI factory" },
    { id: 3, label: "P-Tầng 3 — Coding & Dev Tools", emoji: "💻", color: "#8b5cf6", descr: "Agent lập trình, IDE AI, vibe coding" },
    { id: 4, label: "P-Tầng 4 — Ứng dụng & Doanh nghiệp", emoji: "🏢", color: "#10b981", descr: "Search, pháp lý, y tế, CSKH, enterprise" },
    { id: 5, label: "P-Tầng 5 — Media & Sáng tạo", emoji: "🎨", color: "#ec4899", descr: "Voice, video, nhạc, ảnh, avatar AI" },
    { id: 6, label: "P-Tầng 6 — Robotics & Physical AI", emoji: "🤖", color: "#38bdf8", descr: "Robot hình người, model điều khiển robot" }
];

export const privateCompanies = [
    { ptier: 1, name: "Anthropic", cat: "Mô hình nền tảng · Claude", val: 965, arr: "$47B", round: "Series H · $65B (5/2026)", status: "Đã nộp hồ sơ IPO", ceo: "Dario Amodei", note: "Startup giá trị nhất thế giới, vượt OpenAI; doanh thu vượt $47B/năm." },
    { ptier: 1, name: "OpenAI", cat: "Mô hình nền tảng · GPT/ChatGPT", val: 852, arr: "~$30B", round: "$122B (3/2026)", status: "Chuẩn bị IPO", ceo: "Sam Altman", note: "ChatGPT, API, Sora, Codex; SoftBank/NVIDIA/Amazon hậu thuẫn." },
    { ptier: 1, name: "xAI", cat: "Mô hình nền tảng · Grok", val: 250, arr: "—", round: "Series F · $20B", status: "Sáp nhập SpaceX · IPO ~$1.75T", ceo: "Elon Musk", note: "Hợp nhất vào SpaceX; dùng siêu máy tính Colossus." },
    { ptier: 1, name: "Thinking Machines", cat: "Mô hình nền tảng", val: 50, arr: "—", round: "Series B · $5B (Q1/2026)", status: "Stealth", ceo: "Mira Murati", note: "Cựu CTO OpenAI sáng lập; a16z dẫn vốn." },
    { ptier: 1, name: "SSI", cat: "Safe superintelligence", val: 32, arr: "Chưa có DT", round: "$2B (4/2025)", status: "Tiền sản phẩm", ceo: "Ilya Sutskever", note: "Pre-revenue; chạy trên TPU Google, ~50 nhân sự." },
    { ptier: 1, name: "Cohere", cat: "Enterprise LLM (+ Aleph Alpha)", val: 20, arr: "—", round: "Hợp nhất Aleph Alpha (4/2026)", status: "Doanh nghiệp/chủ quyền", ceo: "Aidan Gomez", note: "LLM doanh nghiệp; sáp nhập Aleph Alpha (EU)." },
    { country: "EU", ptier: 1, name: "Mistral AI", cat: "Open model · châu Âu", val: 15, arr: "—", round: "Series C · ~$2B (Q1/2026)", status: "Lab hàng đầu EU", ceo: "Arthur Mensch", note: "Open-weights; ASML đầu tư chiến lược €2B." },
    { ptier: 2, name: "Databricks", cat: "Data + AI platform", val: 134, arr: "$5.4B", round: "Series L · ~$5B (2/2026)", status: "Tư nhân", ceo: "Ali Ghodsi", note: "Tăng >65% YoY; Lakebase & Genie cho AI agent." },
    { ptier: 2, name: "Cerebras", cat: "Chip AI inference", val: 40, arr: "—", round: "IPO mục tiêu ~$40B", status: "Sắp IPO (CBRS)", ceo: "Andrew Feldman", note: "Hợp đồng inference >$10B với OpenAI tới 2028." },
    { ptier: 2, name: "Scale AI", cat: "Data labeling & eval", val: 29, arr: "—", round: "Meta mua 49% · $14.3B", status: "Meta hậu thuẫn", ceo: "Jason Droege", note: "Hạ tầng dữ liệu huấn luyện cho lab & chính phủ." },
    { ptier: 2, name: "Crusoe", cat: "AI factory / cloud", val: 10, arr: "—", round: "Series E · $1.375B", status: "Tư nhân", ceo: "Chase Lochmiller", note: "Hạ tầng AI tích hợp dọc; Crusoe Cloud." },
    { ptier: 2, name: "Lambda", cat: "GPU cloud cho dev", val: 5.9, arr: "$0.5B", round: "Series E", status: "Sắp IPO H1/2026", ceo: "Stephen Balaban", note: "Đối thủ CoreWeave; chia cụm GPU theo slice." },
    { ptier: 2, name: "Hugging Face", cat: "Hub model mã nguồn mở", val: 4.5, arr: "—", round: "Series D (2023)", status: "Tư nhân", ceo: "Clément Delangue", note: "Kho mô hình & dataset mở lớn nhất ngành." },
    { ptier: 2, name: "Together AI", cat: "Inference & training cloud", val: 3.3, arr: "—", round: "Đàm phán ~$7.5B", status: "Tư nhân", ceo: "Vipul Ved Prakash", note: "Cụm NVIDIA Blackwell; phục vụ model mở." },
    { ptier: 3, name: "Cursor (Anysphere)", cat: "AI code editor · Cursor", val: 60, arr: "$2B", round: "Series E (đàm phán)", status: "SpaceX có quyền mua $60B", ceo: "Michael Truell", note: "Cursor cán mốc $2B ARR; >50% Fortune 500 dùng." },
    { ptier: 3, name: "Cognition", cat: "Agent lập trình · Devin", val: 26, arr: "$0.49B", round: "Series D · $1B (5/2026)", status: "Tư nhân", ceo: "Scott Wu", note: "Devin · kỹ sư phần mềm AI; đã mua lại Windsurf." },
    { ptier: 3, name: "Replit", cat: "Tạo app trên trình duyệt", val: 9, arr: "$0.24B", round: "Series D · $400M (3/2026)", status: "Tư nhân", ceo: "Amjad Masad", note: "x3 định giá trong 6 tháng; mục tiêu $1B ARR." },
    { country: "EU", ptier: 3, name: "Lovable", cat: "Prompt-to-app · vibe coding", val: 6.6, arr: "$0.2B", round: "$330M (12/2025)", status: "Tư nhân (EU)", ceo: "Anton Osika", note: "Đạt $100M ARR sau 8 tháng — nhanh nhất lịch sử." },
    { ptier: 3, name: "Poolside", cat: "AI kỹ thuật phần mềm DN", val: 2.2, arr: "—", round: "Series B", status: "Tư nhân", ceo: "Jason Warner", note: "Mô hình lập trình cho doanh nghiệp lớn." },
    { ptier: 4, name: "Perplexity", cat: "AI search", val: 20, arr: "$148M", round: "Series E", status: "Cân nhắc IPO Q3-Q4/2026", ceo: "Aravind Srinivas", note: "45M người dùng/tháng; Pro tăng 6.3x YoY." },
    { ptier: 4, name: "Harvey", cat: "AI pháp lý", val: 11, arr: "$190M", round: "Series F (3/2026)", status: "Tư nhân", ceo: "Winston Weinberg", note: "Trợ lý AI cho hãng luật & pháp chế doanh nghiệp." },
    { ptier: 4, name: "Sierra", cat: "Agent CSKH doanh nghiệp", val: 10, arr: "—", round: "$350M (Q1/2026)", status: "Tư nhân", ceo: "Bret Taylor", note: "Cựu đồng CEO Salesforce; agent chăm sóc khách hàng." },
    { ptier: 4, name: "Glean", cat: "Tìm kiếm AI nội bộ DN", val: 7.2, arr: "—", round: "Series F · $150M", status: "Tư nhân", ceo: "Arvind Jain", note: "Search & AI agent trên dữ liệu doanh nghiệp." },
    { ptier: 4, name: "Abridge", cat: "AI y tế · ghi chép lâm sàng", val: 5.3, arr: "—", round: "Series E", status: "Tư nhân", ceo: "Shiv Rao", note: "Chuyển hội thoại bác sĩ-bệnh nhân thành bệnh án." },
    { ptier: 4, name: "Decagon", cat: "Agent trải nghiệm khách hàng", val: 4.5, arr: "—", round: "Series D", status: "Tư nhân", ceo: "Jesse Zhang", note: "Agent CX cho doanh nghiệp." },
    { country: "EU", ptier: 5, name: "ElevenLabs", cat: "Voice AI", val: 11, arr: "$330M", round: "Series D · $500M (2/2026)", status: "Nhắm IPO", ceo: "Mati Staniszewski", note: "Định giá x3 sau 1 năm; mở rộng sang voice agent." },
    { ptier: 5, name: "Runway", cat: "Video AI / world models", val: 5.3, arr: "$300M", round: "Series E · $315M (2/2026)", status: "Tư nhân", ceo: "Cristóbal Valenzuela", note: "Dẫn đầu video AI; chuyển hướng world models." },
    { ptier: 5, name: "Suno", cat: "Tạo nhạc AI", val: 5, arr: "$300M", round: "Đàm phán (Bond Capital)", status: "Tư nhân", ceo: "Mikey Shulman", note: "ARR tăng 404%; Spotify quan tâm đầu tư." },
    { country: "EU", ptier: 5, name: "Synthesia", cat: "Avatar AI / video DN", val: 4, arr: "—", round: "Series E · $200M", status: "70% FTSE 100 dùng", ceo: "Victor Riparbelli", note: "Avatar AI cho đào tạo & truyền thông nội bộ." },
    { ptier: 5, name: "Midjourney", cat: "Tạo ảnh AI", val: null, arr: "$500M", round: "Không gọi vốn VC", status: "Có lãi, ~40 người", ceo: "David Holz", note: "Doanh thu >$500M, không định giá VC chính thức." },
    { ptier: 6, name: "Figure AI", cat: "Robot hình người", val: 39, arr: "—", round: "Series C · $1B (5/2026)", status: "BMW triển khai sản xuất", ceo: "Brett Adcock", note: "Robot Figure 03 làm ca 20h tại nhà máy BMW." },
    { ptier: 6, name: "Skild AI", cat: "Model nền tảng cho robot", val: 14, arr: "$30M", round: "Series C · $1.4B (1/2026)", status: "Tư nhân", ceo: "Deepak Pathak", note: "Một 'bộ não' điều khiển mọi loại robot." },
    { ptier: 6, name: "Shield AI", cat: "Drone tự hành quốc phòng", val: 12.7, arr: "—", round: "Series F", status: "Quốc phòng", ceo: "Ryan Tseng", note: "Drone & máy bay tự hành cho quân sự." },
    { ptier: 6, name: "Physical Intelligence", cat: "Model điều khiển robot", val: 11, arr: "—", round: "Đàm phán $1B", status: "Tư nhân", ceo: "Karol Hausman", note: "Mô hình π0 nhận lệnh ngôn ngữ điều khiển robot." },
    { ptier: 6, name: "Nuro", cat: "Xe tự hành giao hàng", val: 6, arr: "—", round: "Series E", status: "Tư nhân", ceo: "Jiajun Zhu", note: "Cấp phép công nghệ lái tự hành L4." },
    { ptier: 6, name: "Boston Dynamics", cat: "Robot Atlas / Spot", val: 4, arr: "—", round: "Hyundai sở hữu", status: "Thuộc Hyundai", ceo: "Robert Playter", note: "Robot hình người Atlas & robot 4 chân Spot." },
    { ptier: 6, name: "Agility Robotics", cat: "Robot kho · Digit", val: 2.1, arr: "—", round: "Series C", status: "Tư nhân", ceo: "Peggy Johnson", note: "Robot Digit làm việc trong kho hàng." },
    ...asiaPrivateCompanies,
    ...europePrivateCompanies
];

for (const c of privateCompanies) {
    if (!c.country) c.country = "US";
}
applyAllAiRevenue(companiesData, privateCompanies);

export const MODEL_CATEGORIES = [
    { id: "llm", label: "🧠 LLM / Suy luận (tổng quát)", color: "#6366f1", src: "Artificial Analysis Index · LMArena Elo" },
    { id: "code", label: "💻 Lập trình (Coding)", color: "#8b5cf6", src: "SWE-bench Pro · Terminal-Bench" },
    { id: "image", label: "🎨 Tạo ảnh", color: "#ec4899", src: "Đánh giá người dùng · LMArena" },
    { id: "video", label: "🎬 Tạo video", color: "#f97316", src: "Video Arena Elo" },
    { id: "music", label: "🎵 Nhạc & âm thanh", color: "#10b981", src: "Đánh giá chuyên gia" },
    { id: "voice", label: "🗣️ Giọng nói / TTS", color: "#06b6d4", src: "TTS Arena · độ trễ" }
];

export const modelsData = [
    { cat: "llm", rank: 1, name: "Claude Opus 4.8", org: "Anthropic", flag: "🇺🇸", metric: "AA Index 61.4", open: false, note: "Dẫn đầu suy luận, lập trình & độ trung thực; context 1M." },
    { cat: "llm", rank: 2, name: "GPT-5.5", org: "OpenAI", flag: "🇺🇸", metric: "AA Index 60.2", open: false, note: "Hiệu suất token tốt, mạnh tác vụ terminal." },
    { cat: "llm", rank: 3, name: "Gemini 3.1 Pro", org: "Google DeepMind", flag: "🇺🇸", metric: "AA Index 57.2", open: false, note: "Vô địch đa phương thức & ngữ cảnh dài 1M+." },
    { cat: "llm", rank: 4, name: "Kimi K2.6", org: "Moonshot AI", flag: "🇨🇳", metric: "AA Index 54", open: true, note: "Agentic mạnh nhất, context 2M, swarm 300 sub-agent." },
    { cat: "llm", rank: 5, name: "DeepSeek V4 Pro", org: "DeepSeek", flag: "🇨🇳", metric: "BenchLM 87", open: true, note: "Frontier giá rẻ nhất; dẫn đầu bảng model TQ." },
    { cat: "llm", rank: 6, name: "ERNIE 5.1", org: "Baidu", flag: "🇨🇳", metric: "Arena Elo 1473", open: false, note: "Đa phương thức & chiều sâu tiếng Trung." },
    { cat: "llm", rank: 7, name: "Grok 4.3", org: "xAI", flag: "🇺🇸", metric: "Chuyên multi-agent", open: false, note: "Tối ưu quy trình nhiều tác tử." },
    { cat: "llm", rank: 8, name: "GLM-5.1", org: "Zhipu / Z.ai", flag: "🇨🇳", metric: "BenchLM 83", open: true, note: "Lab Trung Quốc, huấn luyện trên chip Huawei Ascend." },
    { cat: "llm", rank: 9, name: "Qwen 3.5 Max", org: "Alibaba", flag: "🇨🇳", metric: "Arena Elo 1465", open: true, note: "Họ model tải nhiều nhất Hugging Face (0.6B–397B)." },
    { cat: "llm", rank: 10, name: "Mistral 3", org: "Mistral AI", flag: "🇫🇷", metric: "AA Index 48", open: true, note: "Lab nền tảng hàng đầu châu Âu." },
    { cat: "llm", rank: 11, name: "Pangu 5.0", org: "Huawei", flag: "🇨🇳", metric: "BenchLM 80", open: false, note: "LLM doanh nghiệp & cloud; huấn luyện trên Ascend." },
    { cat: "code", rank: 1, name: "Claude Opus 4.8", org: "Anthropic", flag: "🇺🇸", metric: "SWE-bench Pro 69.2%", open: false, note: "First-pass correctness cao nhất, đa file phức tạp." },
    { cat: "code", rank: 2, name: "GLM-5.1", org: "Zhipu / Z.ai", flag: "🇨🇳", metric: "SWE-bench Pro 58.4%", open: true, note: "Open-weight dẫn đầu SWE-bench Pro, vượt GPT-5.4." },
    { cat: "code", rank: 3, name: "GPT-5.5 Codex", org: "OpenAI", flag: "🇺🇸", metric: "Terminal-Bench 78.2%", open: false, note: "Vô địch tự động hóa terminal/CLI, nhanh & gọn token." },
    { cat: "code", rank: 4, name: "DeepSeek V4 Pro", org: "DeepSeek", flag: "🇨🇳", metric: "SWE-bench Pro ~57%", open: true, note: "Backend code quy mô lớn; rẻ & inference nhanh." },
    { cat: "code", rank: 5, name: "Kimi K2.6", org: "Moonshot AI", flag: "🇨🇳", metric: "SWE-bench Verified 80.2%", open: true, note: "Phiên code tự hành 12 giờ; điều phối 300 sub-agent." },
    { cat: "code", rank: 6, name: "Gemini 3.1 Pro", org: "Google DeepMind", flag: "🇺🇸", metric: "SWE-bench 80.6%", open: false, note: "Rẻ nhất nhóm frontier, context 1M GA." },
    { cat: "code", rank: 7, name: "Qwen 3.6-Coder", org: "Alibaba", flag: "🇨🇳", metric: "Apache-2.0", open: true, note: "Dense, chạy được trên GPU phổ thông; license thoáng." },
    { cat: "image", rank: 1, name: "Nano Banana Pro (Gemini 3 Image)", org: "Google", flag: "🇺🇸", metric: "#1 Image Arena", open: false, note: "Bám prompt & chỉnh sửa ảnh tốt nhất." },
    { cat: "image", rank: 2, name: "GPT Image 2", org: "OpenAI", flag: "🇺🇸", metric: "Top tier", open: false, note: "Tạo & chỉnh ảnh theo hội thoại, render chữ tốt." },
    { cat: "image", rank: 3, name: "Seedream 4.0", org: "ByteDance", flag: "🇨🇳", metric: "Top tier", open: false, note: "Chất lượng cao, giá tốt; hệ sinh thái TikTok." },
    { cat: "image", rank: 4, name: "Midjourney V7", org: "Midjourney", flag: "🇺🇸", metric: "Thẩm mỹ hàng đầu", open: false, note: "Phong cách nghệ thuật, sáng tạo hình ảnh." },
    { cat: "image", rank: 5, name: "FLUX.2", org: "Black Forest Labs", flag: "🇩🇪", metric: "Open-weight", open: true, note: "Mô hình mở mạnh nhất, tùy biến cao." },
    { cat: "image", rank: 6, name: "Qwen-Image", org: "Alibaba", flag: "🇨🇳", metric: "Open-weight", open: true, note: "Mở, render chữ tiếng Trung/Anh tốt." },
    { cat: "video", rank: 1, name: "Seedance 2.0", org: "ByteDance", flag: "🇨🇳", metric: "Arena Elo 1269", open: false, note: "All-rounder tốt nhất: chuyển động, điều khiển camera, giá." },
    { cat: "video", rank: 2, name: "Kling 3.0 / Omni", org: "Kuaishou", flag: "🇨🇳", metric: "Arena Elo 1248", open: false, note: "Kể chuyện điện ảnh, đa cảnh, 4K native." },
    { cat: "video", rank: 3, name: "Veo 3.1", org: "Google DeepMind", flag: "🇺🇸", metric: "Cinematic + audio", open: false, note: "Chất lượng điện ảnh & âm thanh tích hợp tốt nhất." },
    { cat: "video", rank: 4, name: "Runway Gen-4.5", org: "Runway", flag: "🇺🇸", metric: "Top tier", open: false, note: "Kiểm soát camera, mạnh cho quảng cáo/marketing." },
    { cat: "video", rank: 5, name: "Hailuo 2.3", org: "MiniMax", flag: "🇨🇳", metric: "Giá rẻ", open: false, note: "Chuyển động biểu cảm, hợp social media." },
    { cat: "video", rank: 6, name: "Wan 2.7", org: "Alibaba", flag: "🇨🇳", metric: "Open-weight", open: true, note: "Mở, mạnh chỉnh sửa video & self-host." },
    { cat: "video", rank: 7, name: "Sora 2", org: "OpenAI", flag: "🇺🇸", metric: "Đã ngừng (3/2026)", open: false, note: "Từng dẫn đầu hiện thực điện ảnh; nay đã đóng." },
    { cat: "music", rank: 1, name: "Suno v5", org: "Suno", flag: "🇺🇸", metric: "Điểm 9.2", open: false, note: "Tạo trọn bài nhanh nhất, giọng hát tự nhiên." },
    { cat: "music", rank: 2, name: "Udio", org: "Udio", flag: "🇺🇸", metric: "Điểm 9.0", open: false, note: "Chỉnh sửa theo đoạn, stem; mạnh nhạc điện tử." },
    { cat: "music", rank: 3, name: "ElevenLabs Music", org: "ElevenLabs", flag: "🇺🇸", metric: "Vocal #1", open: false, note: "Giọng hát chân thực nhất; dữ liệu có bản quyền." },
    { cat: "music", rank: 4, name: "Lyria 3 (Flow Music)", org: "Google", flag: "🇺🇸", metric: "Top tier", open: false, note: "Text-to-song tích hợp Google AI Studio." },
    { cat: "voice", rank: 1, name: "ElevenLabs v3", org: "ElevenLabs", flag: "🇺🇸", metric: "Biểu cảm #1", open: false, note: "70+ ngôn ngữ, kể chuyện đa giọng tốt nhất." },
    { cat: "voice", rank: 2, name: "Gemini 3.1 Flash TTS", org: "Google", flag: "🇺🇸", metric: "Top tier", open: false, note: "Chất lượng cao cho narration dài." },
    { cat: "voice", rank: 3, name: "Cartesia Sonic 3.5", org: "Cartesia", flag: "🇺🇸", metric: "~82ms", open: false, note: "Độ trễ thấp nhất, hợp voice agent real-time." },
    { cat: "voice", rank: 4, name: "Hume Octave 2", org: "Hume AI", flag: "🇺🇸", metric: "Cảm xúc #1", open: false, note: "Truyền tải cảm xúc tốt nhất." },
    { cat: "voice", rank: 5, name: "CosyVoice 2", org: "Alibaba", flag: "🇨🇳", metric: "Open · on-device", open: true, note: "Mở, chi phí thấp, chạy trên thiết bị." },
    { cat: "voice", rank: 6, name: "Inworld Realtime TTS-2", org: "Inworld", flag: "🇺🇸", metric: "Real-time rẻ", open: false, note: "Độ trễ thấp, chi phí thấp cho hội thoại." }
];

export const PRODUCT_CATEGORIES = [
    { id: "chat", label: "💬 Trợ lý AI / Chatbot", color: "#6366f1", src: "theo người dùng (MAU/WAU)" },
    { id: "search", label: "🔎 Tìm kiếm AI", color: "#06b6d4", src: "search & nghiên cứu" },
    { id: "code", label: "💻 Lập trình / Dev", color: "#8b5cf6", src: "theo doanh thu & thị phần" },
    { id: "design", label: "🎨 Ảnh & Thiết kế", color: "#ec4899", src: "sáng tạo hình ảnh" },
    { id: "video", label: "🎬 Video & Avatar", color: "#f97316", src: "video & avatar AI" },
    { id: "audio", label: "🎵 Nhạc & Giọng nói", color: "#10b981", src: "âm thanh AI" },
    { id: "prod", label: "📈 Năng suất & Văn phòng", color: "#f59e0b", src: "productivity & office" },
    { id: "ent", label: "🏢 Doanh nghiệp & Agent", color: "#ef4444", src: "enterprise & tác tử" }
];

export const productsData = [
    { cat: "chat", rank: 1, name: "ChatGPT", org: "OpenAI", flag: "🇺🇸", metric: "~400M MAU", note: "Trợ lý phổ biến nhất, 900M WAU, 54.7% lượt truy cập web AI." },
    { cat: "chat", rank: 2, name: "Gemini", org: "Google", flag: "🇺🇸", metric: "~400–750M MAU", note: "Phân phối qua Search/Android/Chrome/Workspace; tăng nhanh nhất." },
    { cat: "chat", rank: 3, name: "Meta AI", org: "Meta", flag: "🇺🇸", metric: "~1 tỷ user", note: "Tích hợp WhatsApp, Instagram, Messenger, kính Ray-Ban." },
    { cat: "chat", rank: 4, name: "Microsoft Copilot", org: "Microsoft", flag: "🇺🇸", metric: "218–420M", note: "15M ghế trả phí M365; trợ lý xuyên hệ sinh thái Windows/Office." },
    { cat: "chat", rank: 5, name: "DeepSeek", org: "DeepSeek", flag: "🇨🇳", metric: "~97–139M MAU", note: "Chatbot TQ phổ biến nhất, miễn phí & chi phí rất thấp." },
    { cat: "chat", rank: 6, name: "Claude", org: "Anthropic", flag: "🇺🇸", metric: "~30M MAU", note: "Thiên enterprise, coding & phân tích văn bản dài; doanh thu mobile tăng mạnh." },
    { cat: "chat", rank: 7, name: "Grok", org: "xAI", flag: "🇺🇸", metric: "20–35M MAU", note: "Tích hợp trong mạng X (Twitter)." },
    { cat: "chat", rank: 8, name: "Doubao", org: "ByteDance", flag: "🇨🇳", metric: "~120M MAU", note: "Trợ lý Doubao/TikTok; tăng nhanh tại Trung Quốc." },
    { cat: "chat", rank: 9, name: "ERNIE Bot", org: "Baidu", flag: "🇨🇳", metric: "~80M MAU", note: "Ứng dụng Ernie; tích hợp search Baidu." },
    { cat: "search", rank: 1, name: "Perplexity", org: "Perplexity", flag: "🇺🇸", metric: "~22–78M MAU", note: "Tìm kiếm AI có trích dẫn nguồn, tương tác cao mỗi phiên." },
    { cat: "search", rank: 2, name: "Google AI Mode / Overviews", org: "Google", flag: "🇺🇸", metric: "Tỷ user", note: "AI tóm tắt ngay trong Google Search." },
    { cat: "search", rank: 3, name: "ChatGPT Search", org: "OpenAI", flag: "🇺🇸", metric: "Tích hợp ChatGPT", note: "Tìm kiếm web thời gian thực trong ChatGPT." },
    { cat: "search", rank: 4, name: "NotebookLM", org: "Google", flag: "🇺🇸", metric: "Phổ biến", note: "Phân tích/tổng hợp tài liệu, tạo podcast tóm tắt." },
    { cat: "code", rank: 1, name: "Cursor", org: "Anysphere", flag: "🇺🇸", metric: "$2B ARR · ~7M MAU", note: "IDE-native, dẫn đầu doanh thu; định giá ~$29B." },
    { cat: "code", rank: 2, name: "GitHub Copilot", org: "Microsoft", flag: "🇺🇸", metric: "4.7M trả phí", note: "Dẫn đầu volume (29%), hiện diện 90% Fortune 100." },
    { cat: "code", rank: 3, name: "Claude Code", org: "Anthropic", flag: "🇺🇸", metric: "46% 'most-loved'", note: "Agentic terminal mạnh nhất; ~4% commit GitHub công khai." },
    { cat: "code", rank: 4, name: "Replit Agent", org: "Replit", flag: "🇺🇸", metric: "50M user · ~$250M ARR", note: "Vibe-coding cho người không chuyên; định giá $9B." },
    { cat: "code", rank: 5, name: "Windsurf", org: "Cognition", flag: "🇺🇸", metric: "~$82M ARR", note: "Plugin đa IDE; đã sáp nhập vào Cognition." },
    { cat: "code", rank: 6, name: "Devin", org: "Cognition", flag: "🇺🇸", metric: "Định giá ~$25B", note: "Kỹ sư AI tự hành đầu tiên thương mại hóa." },
    { cat: "design", rank: 1, name: "Canva (AI)", org: "Canva", flag: "🇦🇺", metric: "200M+ user", note: "Thiết kế phổ thông + Magic Studio AI tạo ảnh/văn bản." },
    { cat: "design", rank: 2, name: "Midjourney", org: "Midjourney", flag: "🇺🇸", metric: "Thẩm mỹ #1", note: "Tạo ảnh nghệ thuật chất lượng cao nhất." },
    { cat: "design", rank: 3, name: "Adobe Firefly", org: "Adobe", flag: "🇺🇸", metric: "Tích hợp Creative Cloud", note: "AI trong Photoshop/Premiere; dữ liệu có bản quyền." },
    { cat: "design", rank: 4, name: "Dreamina", org: "ByteDance", flag: "🇨🇳", metric: "Tăng nhanh", note: "Studio tạo ảnh/video, gắn liền CapCut & TikTok." },
    { cat: "design", rank: 5, name: "Ideogram", org: "Ideogram", flag: "🇺🇸", metric: "Render chữ tốt", note: "Tạo ảnh có chữ/typography chuẩn xác." },
    { cat: "design", rank: 6, name: "Leonardo.ai", org: "Leonardo / Canva", flag: "🇦🇺", metric: "Phổ biến game/asset", note: "Tạo asset game & hình ảnh, đã thuộc Canva." },
    { cat: "video", rank: 1, name: "CapCut", org: "ByteDance", flag: "🇨🇳", metric: "500M+ user", note: "App chỉnh video AI phổ biến nhất, gắn TikTok." },
    { cat: "video", rank: 2, name: "HeyGen", org: "HeyGen", flag: "🇺🇸", metric: "~$95–100M ARR", note: "Avatar marketing/sales, tạo avatar trong 2 phút, 175+ ngôn ngữ." },
    { cat: "video", rank: 3, name: "Synthesia", org: "Synthesia", flag: "🇬🇧", metric: "240+ avatar", note: "Chuẩn vàng video đào tạo doanh nghiệp, 160+ ngôn ngữ." },
    { cat: "video", rank: 4, name: "Runway", org: "Runway", flag: "🇺🇸", metric: "Gen-4.5", note: "Sáng tạo video, kiểm soát camera; mạnh cho quảng cáo/phim." },
    { cat: "video", rank: 5, name: "Kling", org: "Kuaishou", flag: "🇨🇳", metric: "Top video app", note: "App tạo video AI điện ảnh, 4K, đa cảnh." },
    { cat: "video", rank: 6, name: "D-ID", org: "D-ID", flag: "🇮🇱", metric: "Real-time avatar", note: "Avatar hội thoại tương tác thời gian thực." },
    { cat: "audio", rank: 1, name: "Suno", org: "Suno", flag: "🇺🇸", metric: "~100M user · $2.4B", note: "Tạo nhạc AI phổ biến nhất, ra trọn bài từ prompt." },
    { cat: "audio", rank: 2, name: "ElevenLabs", org: "ElevenLabs", flag: "🇺🇸", metric: "Định giá $11B", note: "Tiêu chuẩn giọng nói AI; clone giọng & nhạc vocal chân thực." },
    { cat: "audio", rank: 3, name: "Udio", org: "Udio", flag: "🇺🇸", metric: "Production-grade", note: "Tạo nhạc chất lượng cao, chỉnh sửa theo đoạn/stem." },
    { cat: "prod", rank: 1, name: "Microsoft 365 Copilot", org: "Microsoft", flag: "🇺🇸", metric: "60% Fortune 500", note: "AI trong Word/Excel/PowerPoint/Outlook/Teams; Copilot Tasks tự hành." },
    { cat: "prod", rank: 2, name: "Notion AI", org: "Notion", flag: "🇺🇸", metric: "Workspace all-in-one", note: "Tài liệu, database, quản lý dự án + agent AI tích hợp." },
    { cat: "prod", rank: 3, name: "Gemini for Workspace", org: "Google", flag: "🇺🇸", metric: "Hàng trăm triệu ghế", note: "AI trong Gmail, Docs, Sheets, Meet." },
    { cat: "prod", rank: 4, name: "Grammarly", org: "Grammarly", flag: "🇺🇸", metric: "30M+ user/ngày", note: "Trợ lý viết & kiểm tra văn phong AI." },
    { cat: "prod", rank: 5, name: "Fireflies.ai", org: "Fireflies", flag: "🇺🇸", metric: "Trợ lý họp #1", note: "Ghi chú, tóm tắt & phân tích cuộc họp tự động." },
    { cat: "prod", rank: 6, name: "Gamma", org: "Gamma", flag: "🇺🇸", metric: "50M+ user", note: "Tạo slide/bài thuyết trình & trang web bằng AI." },
    { cat: "ent", rank: 1, name: "Glean", org: "Glean", flag: "🇺🇸", metric: "100+ connector", note: "Chuẩn mực search nội bộ doanh nghiệp, phân quyền theo ACL." },
    { cat: "ent", rank: 2, name: "Salesforce Agentforce", org: "Salesforce", flag: "🇺🇸", metric: "Top 3 enterprise", note: "Lớp agent AI cho CRM & quy trình khách hàng." },
    { cat: "ent", rank: 3, name: "Harvey", org: "Harvey AI", flag: "🇺🇸", metric: "Định giá ~$3–8B", note: "Nền tảng AI pháp lý hàng đầu: nghiên cứu, soạn thảo, hợp đồng." },
    { cat: "ent", rank: 4, name: "Sierra", org: "Sierra (Bret Taylor)", flag: "🇺🇸", metric: "CX Fortune 1000", note: "Nền tảng agent chăm sóc khách hàng cho doanh nghiệp lớn." },
    { cat: "ent", rank: 5, name: "Abridge", org: "Abridge", flag: "🇺🇸", metric: "Y tế hàng đầu", note: "AI ghi chép & tóm tắt lâm sàng cho bệnh viện." },
    { cat: "ent", rank: 6, name: "Moveworks", org: "Moveworks", flag: "🇺🇸", metric: "500+ tích hợp", note: "Agent IT service desk & tự động hóa nội bộ." }
];

// Dữ liệu cho các biểu đồ phụ (phần tổng quan dưới trang)
export const SECONDARY_CHARTS = {
    chipShare: { labels: ["NVIDIA", "Broadcom", "AMD", "Huawei Ascend", "Khác"], data: [62, 17, 9, 8, 4] },
    cloudGrowth: { labels: ["Google Cloud", "Azure", "AWS", "Alibaba Cloud"], data: [63, 40, 28, 32] },
    unicorn: { labels: ["Anthropic", "OpenAI", "ByteDance", "xAI", "Huawei"], data: [965, 852, 268, 250, 95] },
    llmIndex: { labels: ["Opus 4.8", "GPT-5.5", "Gemini 3.1", "Kimi K2.6", "DeepSeek V4"], data: [61.4, 60.2, 57.2, 54, 52] },
    chatMau: { labels: ["Meta AI", "Gemini", "ChatGPT", "Copilot", "DeepSeek", "Doubao", "Claude"], data: [1000, 575, 400, 320, 130, 120, 30] },
    codeShare: { labels: ["Cursor", "GitHub Copilot", "Claude Code", "Qwen Coder", "DeepSeek", "Khác"], data: [31, 24, 22, 9, 7, 7] }
};

// ======= ĐÁNH GIÁ HIỆU SUẤT BENCHMARK CỦA CÁC MODEL (6/2026) =======
// Các bài benchmark chính; điểm cao hơn = tốt hơn. `prev` là điểm của phiên
// bản đời trước cùng nhà phát triển, dùng để thể hiện mức cải tiến.
export const BENCHMARKS = [
    {
        id: "aa", label: "🧠 AA Intelligence Index", unit: "điểm", color: "#6366f1", maxScale: 70,
        descr: "Chỉ số trí tuệ tổng hợp (Artificial Analysis) — suy luận, kiến thức, lập trình",
        detail: {
            measures: "Chỉ số tổng hợp gộp nhiều bài thi con (suy luận, kiến thức, toán, lập trình, khoa học) thành một con số trí tuệ chung — như 'điểm IQ tổng' của model.",
            scoring: "Thang ~0–70, càng cao càng mạnh; top hiện ~60. Do Artificial Analysis tính và chuẩn hóa.",
            why: "Một con số duy nhất để so sánh nhanh các frontier model mà không cần đọc nhiều bảng riêng lẻ."
        }
    },
    {
        id: "swe", label: "💻 SWE-bench Pro", unit: "%", color: "#8b5cf6", maxScale: 100,
        descr: "Vá lỗi repo phần mềm thực tế, đa file phức tạp",
        detail: {
            measures: "Khả năng sửa lỗi phần mềm thực tế: nhận một issue GitHub thật cùng toàn bộ repo, phải sửa code nhiều file sao cho bộ test tự động pass.",
            scoring: "% số bài giải đúng. Bản 'Pro' khó hơn SWE-bench thường (repo lớn, nghiệp vụ phức tạp).",
            why: "Sát công việc lập trình thật — điều hướng codebase lớn chứ không chỉ viết hàm mẫu."
        }
    },
    {
        id: "term", label: "⌨️ Terminal-Bench", unit: "%", color: "#06b6d4", maxScale: 100,
        descr: "Tự động hóa tác vụ terminal / CLI end-to-end",
        detail: {
            measures: "Tự động hóa tác vụ trên terminal/CLI từ đầu đến cuối: chạy lệnh, cài đặt, dựng môi trường, xử lý file, gỡ lỗi.",
            scoring: "% tác vụ hoàn thành trọn vẹn (đạt trạng thái mục tiêu).",
            why: "Năng lực cốt lõi của AI agent — biết tự xoay xở trong môi trường thật, không chỉ sinh văn bản."
        }
    },
    {
        id: "gpqa", label: "🔬 GPQA Diamond", unit: "%", color: "#10b981", maxScale: 100,
        descr: "Câu hỏi khoa học trình độ tiến sĩ (Google-proof)",
        detail: {
            measures: "Câu hỏi khoa học trình độ tiến sĩ (vật lý, hóa, sinh). 'Diamond' là tập khó nhất, gọi là 'Google-proof' vì tra cứu cũng khó ra.",
            scoring: "% trả lời đúng (trắc nghiệm). Chuyên gia trong ngành đạt ~65–75%.",
            why: "Đo chiều sâu suy luận chuyên môn — không thể học vẹt hay tra cứu mà ra."
        }
    },
    {
        id: "aime", label: "➗ AIME 2026 (Toán)", unit: "%", color: "#f97316", maxScale: 100,
        descr: "Olympic toán học Mỹ — suy luận toán nhiều bước",
        detail: {
            measures: "Olympic toán Mỹ (AIME): bài toán suy luận nhiều bước, đáp án là số nguyên, không có gợi ý.",
            scoring: "% bài đúng. Hiện gần chạm trần (~99%) nên benchmark đang dần bão hòa.",
            why: "Kiểm tra lập luận toán chặt chẽ — đi sai một bước là sai cả kết quả."
        }
    },
    {
        id: "hle", label: "🎓 Humanity's Last Exam", unit: "%", color: "#ec4899", maxScale: 50,
        descr: "Bài thi khó nhất hiện nay, đa lĩnh vực chuyên sâu",
        detail: {
            measures: "Hàng nghìn câu hỏi chuyên sâu đa lĩnh vực do chuyên gia toàn cầu soạn, cố tình vượt khả năng các model hiện tại.",
            scoring: "% đúng — rất thấp (top mới ~40%), nên thang hiển thị tối đa 50%.",
            why: "Khi các benchmark cũ đã bão hòa, HLE là 'trần mới' đo khoảng cách còn lại tới chuyên gia con người."
        }
    }
];

// Bảng điểm hiện tại (Q2/2026) cho từng benchmark, kèm điểm đời trước (prev).
export const benchmarkScores = [
    // AA Intelligence Index
    { bench: "aa", rank: 1, model: "Claude Opus 4.8", org: "Anthropic", flag: "🇺🇸", score: 61.4, prev: 56.0, prevName: "Opus 4.1" },
    { bench: "aa", rank: 2, model: "GPT-5.5", org: "OpenAI", flag: "🇺🇸", score: 60.2, prev: 55.1, prevName: "GPT-5" },
    { bench: "aa", rank: 3, model: "Gemini 3.1 Pro", org: "Google DeepMind", flag: "🇺🇸", score: 57.2, prev: 52.3, prevName: "Gemini 3.0" },
    { bench: "aa", rank: 4, model: "Grok 4.3", org: "xAI", flag: "🇺🇸", score: 55.5, prev: 50.0, prevName: "Grok 4.1" },
    { bench: "aa", rank: 5, model: "Kimi K2.6", org: "Moonshot AI", flag: "🇨🇳", score: 54.0, prev: 47.0, prevName: "Kimi K2" },
    { bench: "aa", rank: 6, model: "DeepSeek V4 Pro", org: "DeepSeek", flag: "🇨🇳", score: 52.0, prev: 45.0, prevName: "DeepSeek V3.2" },
    { bench: "aa", rank: 7, model: "Qwen 3.5 Max", org: "Alibaba", flag: "🇨🇳", score: 50.0, prev: 43.0, prevName: "Qwen 3 Max" },
    { bench: "aa", rank: 8, model: "GLM-5.1", org: "Zhipu / Z.ai", flag: "🇨🇳", score: 49.0, prev: 41.0, prevName: "GLM-5" },
    { bench: "aa", rank: 9, model: "Llama 4.2 Maverick", org: "Meta", flag: "🇺🇸", score: 47.5, prev: 40.0, prevName: "Llama 4 Maverick" },
    { bench: "aa", rank: 10, model: "ERNIE 5.1", org: "Baidu", flag: "🇨🇳", score: 47.0, prev: 40.5, prevName: "ERNIE 4.5" },
    { bench: "aa", rank: 11, model: "Mistral 3", org: "Mistral AI", flag: "🇫🇷", score: 44.0, prev: 37.0, prevName: "Mistral Large 2" },
    { bench: "aa", rank: 12, model: "Pangu 5.0", org: "Huawei", flag: "🇨🇳", score: 43.0, prev: 36.0, prevName: "Pangu 4.0" },
    // SWE-bench Pro
    { bench: "swe", rank: 1, model: "Claude Opus 4.8", org: "Anthropic", flag: "🇺🇸", score: 69.2, prev: 61.5, prevName: "Opus 4.1" },
    { bench: "swe", rank: 2, model: "GLM-5.1", org: "Zhipu / Z.ai", flag: "🇨🇳", score: 58.4, prev: 49.0, prevName: "GLM-5" },
    { bench: "swe", rank: 3, model: "DeepSeek V4 Pro", org: "DeepSeek", flag: "🇨🇳", score: 57.0, prev: 48.0, prevName: "DeepSeek V3.2" },
    { bench: "swe", rank: 4, model: "GPT-5.5 Codex", org: "OpenAI", flag: "🇺🇸", score: 56.1, prev: 50.0, prevName: "GPT-5 Codex" },
    { bench: "swe", rank: 5, model: "Gemini 3.1 Pro", org: "Google DeepMind", flag: "🇺🇸", score: 54.0, prev: 46.0, prevName: "Gemini 3.0" },
    { bench: "swe", rank: 6, model: "Kimi K2.6", org: "Moonshot AI", flag: "🇨🇳", score: 52.5, prev: 44.0, prevName: "Kimi K2" },
    { bench: "swe", rank: 7, model: "Grok 4.3", org: "xAI", flag: "🇺🇸", score: 50.0, prev: 41.0, prevName: "Grok 4.1" },
    { bench: "swe", rank: 8, model: "Qwen 3.6-Coder", org: "Alibaba", flag: "🇨🇳", score: 49.0, prev: 40.0, prevName: "Qwen 3-Coder" },
    { bench: "swe", rank: 9, model: "Mistral 3", org: "Mistral AI", flag: "🇫🇷", score: 40.0, prev: 32.0, prevName: "Mistral Large 2" },
    // Terminal-Bench
    { bench: "term", rank: 1, model: "GPT-5.5 Codex", org: "OpenAI", flag: "🇺🇸", score: 78.2, prev: 69.0, prevName: "GPT-5 Codex" },
    { bench: "term", rank: 2, model: "Claude Opus 4.8", org: "Anthropic", flag: "🇺🇸", score: 74.5, prev: 66.0, prevName: "Opus 4.1" },
    { bench: "term", rank: 3, model: "Gemini 3.1 Pro", org: "Google DeepMind", flag: "🇺🇸", score: 70.1, prev: 60.0, prevName: "Gemini 3.0" },
    { bench: "term", rank: 4, model: "DeepSeek V4 Pro", org: "DeepSeek", flag: "🇨🇳", score: 63.0, prev: 52.0, prevName: "DeepSeek V3.2" },
    { bench: "term", rank: 5, model: "Kimi K2.6", org: "Moonshot AI", flag: "🇨🇳", score: 61.5, prev: 50.0, prevName: "Kimi K2" },
    { bench: "term", rank: 6, model: "Grok 4.3", org: "xAI", flag: "🇺🇸", score: 60.0, prev: 49.0, prevName: "Grok 4.1" },
    { bench: "term", rank: 7, model: "GLM-5.1", org: "Zhipu / Z.ai", flag: "🇨🇳", score: 58.0, prev: 47.0, prevName: "GLM-5" },
    { bench: "term", rank: 8, model: "Qwen 3.6-Coder", org: "Alibaba", flag: "🇨🇳", score: 55.0, prev: 44.0, prevName: "Qwen 3-Coder" },
    // GPQA Diamond
    { bench: "gpqa", rank: 1, model: "Gemini 3.1 Pro", org: "Google DeepMind", flag: "🇺🇸", score: 91.2, prev: 86.0, prevName: "Gemini 3.0" },
    { bench: "gpqa", rank: 2, model: "Claude Opus 4.8", org: "Anthropic", flag: "🇺🇸", score: 90.5, prev: 85.0, prevName: "Opus 4.1" },
    { bench: "gpqa", rank: 3, model: "GPT-5.5", org: "OpenAI", flag: "🇺🇸", score: 89.8, prev: 84.0, prevName: "GPT-5" },
    { bench: "gpqa", rank: 4, model: "Grok 4.3", org: "xAI", flag: "🇺🇸", score: 87.0, prev: 80.0, prevName: "Grok 4.1" },
    { bench: "gpqa", rank: 5, model: "DeepSeek V4 Pro", org: "DeepSeek", flag: "🇨🇳", score: 85.0, prev: 77.0, prevName: "DeepSeek V3.2" },
    { bench: "gpqa", rank: 6, model: "Kimi K2.6", org: "Moonshot AI", flag: "🇨🇳", score: 84.0, prev: 75.0, prevName: "Kimi K2" },
    { bench: "gpqa", rank: 7, model: "Qwen 3.5 Max", org: "Alibaba", flag: "🇨🇳", score: 83.0, prev: 74.0, prevName: "Qwen 3 Max" },
    { bench: "gpqa", rank: 8, model: "GLM-5.1", org: "Zhipu / Z.ai", flag: "🇨🇳", score: 82.0, prev: 72.0, prevName: "GLM-5" },
    { bench: "gpqa", rank: 9, model: "ERNIE 5.1", org: "Baidu", flag: "🇨🇳", score: 81.0, prev: 71.0, prevName: "ERNIE 4.5" },
    // AIME 2026
    { bench: "aime", rank: 1, model: "GPT-5.5", org: "OpenAI", flag: "🇺🇸", score: 99.2, prev: 96.0, prevName: "GPT-5" },
    { bench: "aime", rank: 2, model: "Claude Opus 4.8", org: "Anthropic", flag: "🇺🇸", score: 98.7, prev: 95.0, prevName: "Opus 4.1" },
    { bench: "aime", rank: 3, model: "Gemini 3.1 Pro", org: "Google DeepMind", flag: "🇺🇸", score: 98.0, prev: 94.0, prevName: "Gemini 3.0" },
    { bench: "aime", rank: 4, model: "Grok 4.3", org: "xAI", flag: "🇺🇸", score: 97.5, prev: 92.0, prevName: "Grok 4.1" },
    { bench: "aime", rank: 5, model: "DeepSeek V4 Pro", org: "DeepSeek", flag: "🇨🇳", score: 96.5, prev: 90.0, prevName: "DeepSeek V3.2" },
    { bench: "aime", rank: 6, model: "Kimi K2.6", org: "Moonshot AI", flag: "🇨🇳", score: 95.8, prev: 88.0, prevName: "Kimi K2" },
    { bench: "aime", rank: 7, model: "Qwen 3.5 Max", org: "Alibaba", flag: "🇨🇳", score: 94.0, prev: 86.0, prevName: "Qwen 3 Max" },
    { bench: "aime", rank: 8, model: "GLM-5.1", org: "Zhipu / Z.ai", flag: "🇨🇳", score: 93.0, prev: 84.0, prevName: "GLM-5" },
    // Humanity's Last Exam
    { bench: "hle", rank: 1, model: "Claude Opus 4.8", org: "Anthropic", flag: "🇺🇸", score: 41.5, prev: 32.0, prevName: "Opus 4.1" },
    { bench: "hle", rank: 2, model: "GPT-5.5", org: "OpenAI", flag: "🇺🇸", score: 40.2, prev: 30.0, prevName: "GPT-5" },
    { bench: "hle", rank: 3, model: "Gemini 3.1 Pro", org: "Google DeepMind", flag: "🇺🇸", score: 38.0, prev: 28.0, prevName: "Gemini 3.0" },
    { bench: "hle", rank: 4, model: "Grok 4.3", org: "xAI", flag: "🇺🇸", score: 34.0, prev: 24.0, prevName: "Grok 4.1" },
    { bench: "hle", rank: 5, model: "DeepSeek V4 Pro", org: "DeepSeek", flag: "🇨🇳", score: 32.0, prev: 22.0, prevName: "DeepSeek V3.2" },
    { bench: "hle", rank: 6, model: "Kimi K2.6", org: "Moonshot AI", flag: "🇨🇳", score: 30.5, prev: 20.0, prevName: "Kimi K2" },
    { bench: "hle", rank: 7, model: "Qwen 3.5 Max", org: "Alibaba", flag: "🇨🇳", score: 28.0, prev: 18.0, prevName: "Qwen 3 Max" },
    { bench: "hle", rank: 8, model: "GLM-5.1", org: "Zhipu / Z.ai", flag: "🇨🇳", score: 27.0, prev: 17.0, prevName: "GLM-5" }
];

// Tiến hóa AA Intelligence Index của các dòng model frontier theo thời gian —
// minh họa "cải tiến ra sao" qua từng quý/phiên bản.
export const BENCHMARK_TIMELINE = {
    points: ["2023 Q1", "2023 Q3", "2024 Q1", "2024 Q3", "2025 Q1", "2025 Q3", "2026 Q1", "2026 Q2"],
    series: [
        { name: "Anthropic · Claude", flag: "🇺🇸", color: "#d97706", data: [24, 28, 34, 39, 46, 53, 58, 61.4] },
        { name: "OpenAI · GPT", flag: "🇺🇸", color: "#10b981", data: [26, 30, 35, 41, 48, 54, 59, 60.2] },
        { name: "Google · Gemini", flag: "🇺🇸", color: "#3b82f6", data: [null, 22, 30, 37, 44, 51, 55, 57.2] },
        { name: "xAI · Grok", flag: "🇺🇸", color: "#a855f7", data: [null, null, 26, 34, 43, 50, 54, 55.5] },
        { name: "DeepSeek 🇨🇳", flag: "🇨🇳", color: "#ef4444", data: [null, null, null, 28, 38, 45, 50, 52] },
        { name: "Moonshot · Kimi 🇨🇳", flag: "🇨🇳", color: "#f59e0b", data: [null, null, null, null, 33, 43, 50, 54] },
        { name: "Alibaba · Qwen 🇨🇳", flag: "🇨🇳", color: "#0ea5e9", data: [null, 20, 27, 34, 42, 46, 49, 50] }
    ]
};

export const YEARS = [2020, 2021, 2022, 2023, 2024, 2025, 2026];
export const BASE_YEAR = 2020;
