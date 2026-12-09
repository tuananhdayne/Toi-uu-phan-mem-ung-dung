// Sinh bộ slide thuyết trình (mẫu A – tối giản).
// Cách chạy (ở thư mục gốc repo):  npm install --prefix docs/slides  &&  node docs/slides/build_slides.js docs/slides/Slide_ToiUu_PhanMem.pptx
// Số liệu lấy từ báo cáo (docs/report) – nếu đo lại thì sửa ở đây. Lời thuyết trình: sửa trong LOI_THUYET_TRINH.md.
const path = require("path");
const P = require("pptxgenjs");
const OUT = process.argv[2] || path.join(__dirname, "Slide_ToiUu_PhanMem.pptx");
const SS = path.join(__dirname, "..", "screenshots");

const RED = "E0301E", INK = "111111", MU = "6B6B6B", LINE = "D9D9D9", SOFT = "F4F4F4", F = "Arial";
const W = 13.333, H = 7.5, X0 = 0.9, CW = W - 2 * X0;
const TITLE = "Tối ưu hiệu năng và bảo mật cho ứng dụng tài chính cá nhân tích hợp trợ lý AI";

const p = new P();
p.layout = "LAYOUT_WIDE";
p.title = TITLE;
let n = 0;
const ALL = []; // mọi slide theo thứ tự, để gắn lời thuyết trình

// ---------- tiện ích
function txt(s, text, o) { s.addText(text, Object.assign({ fontFace: F, color: INK, margin: 0, valign: "top" }, o)); }
function rule(s, x, y, w, color = INK, width = 1.5) { s.addShape("line", { x, y, w, h: 0, line: { color, width } }); }

function slide(section, title, sub, notes) {
  const s = p.addSlide(); n++; ALL.push(s);
  s.background = { color: "FFFFFF" };
  txt(s, section.toUpperCase(), { x: X0, y: 0.45, w: 8, h: 0.3, fontSize: 11, bold: true, color: RED, charSpacing: 2 });
  txt(s, title, { x: X0, y: 0.8, w: CW, h: 0.75, fontSize: 30, bold: true });
  if (sub) txt(s, sub, { x: X0, y: 1.5, w: CW, h: 0.4, fontSize: 14, color: MU });
  txt(s, String(n), { x: W - X0 - 1, y: H - 0.55, w: 1, h: 0.3, fontSize: 11, color: MU, align: "right" });
  txt(s, "Tối ưu phần mềm ứng dụng", { x: X0, y: H - 0.55, w: 5, h: 0.3, fontSize: 11, color: MU });
  return s;
}

// khối số liệu: đường kẻ trên, mã, số lớn, nhãn, chi tiết
function kpi(s, x, y, w, code, big, label, detail, o = {}) {
  rule(s, x, y, w);
  if (code) txt(s, code, { x, y: y + 0.12, w, h: 0.3, fontSize: 12, bold: true, color: RED });
  txt(s, big, { x, y: y + 0.45, w, h: 0.85, fontSize: o.size || 40, bold: true, color: o.color || INK });
  txt(s, label, { x, y: y + 1.32, w, h: 0.35, fontSize: 13 });
  if (detail) txt(s, detail, { x, y: y + 1.65, w, h: 0.6, fontSize: 12, color: MU });
}

// thanh ngang đúng tỉ lệ
function hbar(s, x, y, labelW, barW, label, value, max, color, valText) {
  txt(s, label, { x, y, w: labelW, h: 0.42, fontSize: 13, valign: "middle" });
  const bw = Math.max(0.02, (barW * value) / max);
  s.addShape("rect", { x: x + labelW, y: y + 0.06, w: bw, h: 0.3, fill: { color }, line: { color, width: 0 } });
  txt(s, valText ?? String(value), { x: x + labelW + bw + 0.12, y, w: 1.6, h: 0.42, fontSize: 13, bold: true, valign: "middle", color: color === RED ? RED : INK });
}

// hộp sơ đồ
function box(s, x, y, w, h, head, body, o = {}) {
  s.addShape("rect", { x, y, w, h, fill: { color: o.fill || "FFFFFF" }, line: { color: o.line || INK, width: o.lw || 1 } });
  txt(s, head, { x: x + 0.2, y: y + 0.18, w: w - 0.4, h: 0.4, fontSize: 15, bold: true, color: o.headColor || INK });
  if (body) txt(s, body, { x: x + 0.2, y: y + 0.62, w: w - 0.4, h: h - 0.75, fontSize: 12, color: o.bodyColor || MU });
}
function arrow(s, x, y, w, label) {
  s.addShape("line", { x, y, w, h: 0, line: { color: INK, width: 1.25, endArrowType: "triangle" } });
  if (label) txt(s, label, { x: x - 0.2, y: y - 0.38, w: w + 0.4, h: 0.3, fontSize: 11, color: MU, align: "center" });
}

// bảng kiểu tối giản
function table(s, x, y, colW, rows, o = {}) {
  const fs = o.fontSize || 14, rh = o.rowH || 0.48;
  const data = rows.map((r, i) => r.map((c, j) => {
    const last = i === rows.length - 1;
    const hl = o.highlightCol === j && i > 0;
    return {
      text: String(c),
      options: {
        fontFace: F, fontSize: i === 0 ? fs - 2 : fs, bold: i === 0 || hl, color: i === 0 ? MU : hl ? RED : INK,
        align: j >= Math.max(1, r.length - 2) && o.right !== false ? "right" : "left", valign: "middle", margin: [0, 0.08, 0, 0.08],
        border: [{ type: "none" }, { type: "none" },
          { pt: i === 0 || last ? 1.5 : 0.5, color: i === 0 || last ? INK : LINE }, { type: "none" }],
      },
    };
  }));
  data[0].forEach(c => { c.options.border[0] = { pt: 1.5, color: INK }; });
  s.addTable(data, { x, y, w: colW.reduce((a, b) => a + b, 0), colW, rowH: rh });
}

// ================= 1. Bìa
{
  const s = p.addSlide(); n++; ALL.push(s);
  s.background = { color: "FFFFFF" };
  s.addShape("rect", { x: 0, y: 0, w: 0.28, h: H, fill: { color: RED }, line: { color: RED, width: 0 } });
  txt(s, "BÁO CÁO MÔN TỐI ƯU PHẦN MỀM ỨNG DỤNG", { x: X0, y: 0.75, w: 9, h: 0.4, fontSize: 13, bold: true, color: RED, charSpacing: 2 });
  txt(s, TITLE, { x: X0, y: 1.45, w: 10, h: 3.0, fontSize: 44, bold: true, lineSpacingMultiple: 0.95 });
  txt(s, "Một mã nguồn, hai bản build, đo trên cùng một chiếc điện thoại", { x: X0, y: 4.35, w: 10, h: 0.5, fontSize: 18, color: MU });
  rule(s, X0, 5.25, CW);
  txt(s, [{ text: "Giáo viên hướng dẫn:", options: { breakLine: true } }, { text: "Thực hiện:" }],
    { x: X0, y: 5.45, w: 7, h: 1.0, fontSize: 15, lineSpacingMultiple: 1.3 });
  txt(s, "Hà Nội, 2026", { x: W - X0 - 3, y: 5.45, w: 3, h: 0.4, fontSize: 15, color: MU, align: "right" });
}

// ================= 2. Nội dung
{
  const s = slide("Nội dung", "Trình bày gồm sáu phần", null,
    "Giới thiệu nhanh bố cục. Phần trọng tâm là 3 và 4: mỗi kỹ thuật đều có số đo trước và sau.");
  const items = [
    ["01", "Đặt vấn đề", "Ứng dụng gốc và tám hạn chế"],
    ["02", "Phương pháp", "Hai bản build, ablation, đo xen kẽ"],
    ["03", "Hiệu năng", "H1 · H2 · H3"],
    ["04", "Bảo mật", "B1 · B2 · B3"],
    ["05", "Tổng hợp và giới hạn", "Bảng kết quả, những gì chưa đo được"],
    ["06", "Kết luận", "Bài học và hướng phát triển"],
  ];
  items.forEach((it, i) => {
    const x = X0 + (i % 3) * 3.95, y = 2.1 + Math.floor(i / 3) * 2.3;
    rule(s, x, y, 3.6);
    txt(s, it[0], { x, y: y + 0.15, w: 1, h: 0.6, fontSize: 32, bold: true, color: RED });
    txt(s, it[1], { x, y: y + 0.85, w: 3.6, h: 0.45, fontSize: 20, bold: true });
    txt(s, it[2], { x, y: y + 1.3, w: 3.6, h: 0.4, fontSize: 13, color: MU });
  });
}

// ================= 3. Ứng dụng gốc
{
  const s = slide("01 · Đặt vấn đề", "Ứng dụng Tài Chính Cá Nhân", "Android · Kotlin · Jetpack Compose · Room/SQLite · trợ lý AI kiểu ReAct với 16 công cụ",
    "App ghi thu chi, ngân sách, thống kê và có trợ lý AI nhận câu tiếng Việt tự nhiên. Dữ liệu nằm trên máy, chỉ hội thoại gửi lên máy chủ LLM. Trước khi gọi LLM, câu còn được gửi qua dịch vụ JEV để lọc câu lạc đề.");
  ["01_trang_chu.png", "02_tro_ly_ai.png", "05_ngan_sach.png"].forEach((f, i) => {
    const x = X0 + i * 2.2;
    s.addImage({ path: path.join(SS, f), x, y: 2.15, w: 1.98, h: 4.4 });
    s.addShape("rect", { x, y: 2.15, w: 1.98, h: 4.4, fill: { type: "none" }, line: { color: LINE, width: 0.75 } });
  });
  const pts = [
    ["Ghi chép bằng câu tự nhiên", "“ăn trưa 45k, đổ xăng 70k” → hai phiếu giao dịch để người dùng duyệt"],
    ["Offline-first", "Toàn bộ giao dịch nằm trong SQLite trên máy"],
    ["Hai dịch vụ bên ngoài", "Máy chủ LLM (API tương thích OpenAI) và JEV lọc câu lạc đề"],
  ];
  pts.forEach((t, i) => {
    const y = 2.15 + i * 1.5;
    rule(s, 7.8, y, 4.6);
    txt(s, t[0], { x: 7.8, y: y + 0.15, w: 4.6, h: 0.4, fontSize: 17, bold: true });
    txt(s, t[1], { x: 7.8, y: y + 0.6, w: 4.6, h: 0.7, fontSize: 13, color: MU });
  });
}

// ================= 4. Tám hạn chế
{
  const s = slide("01 · Đặt vấn đề", "Tám hạn chế của bản gốc", "Mỗi hạn chế được giải quyết bởi một trong sáu kỹ thuật",
    "Bốn vấn đề hiệu năng, bốn vấn đề bảo mật. Chú ý: khóa API nằm trong APK và PII gửi nguyên văn ra ngoài là hai vấn đề nghiêm trọng nhất với app tài chính.");
  const cols = [
    ["Hiệu năng", [
      ["Không thu gọn mã", "R8 tắt, 3 tệp dex, 47,6 MB bytecode", "H1"],
      ["Không có profile biên dịch", "Mã khởi động chạy bằng thông dịch/JIT", "H1"],
      ["Mọi câu đều gửi LLM", "Kể cả câu ghi chép đơn giản, ~9.000 token mỗi lần", "H2"],
      ["Animation vô hạn", "Vẽ khung hình liên tục khi màn hình đứng yên", "H3"],
    ]],
    ["Bảo mật", [
      ["Prompt injection, quyền quá mức", "Ghi chú độc hại, nút “Xác nhận tất cả”", "B1"],
      ["PII rời thiết bị", "SĐT, STK, email gửi nguyên văn tới LLM và JEV", "B2"],
      ["Khóa API nằm trong APK", "Dịch ngược là lấy được", "B3"],
      ["Cơ sở dữ liệu dạng rõ", "allowBackup = true, cho phép HTTP", "B3"],
    ]],
  ];
  cols.forEach((c, ci) => {
    const x = X0 + ci * 6.0;
    txt(s, c[0], { x, y: 2.1, w: 5.5, h: 0.4, fontSize: 16, bold: true, color: RED });
    c[1].forEach((r, i) => {
      const y = 2.6 + i * 1.0;
      rule(s, x, y, 5.55, i ? LINE : INK, i ? 0.75 : 1.5);
      txt(s, r[0], { x, y: y + 0.12, w: 4.6, h: 0.38, fontSize: 15, bold: true });
      txt(s, r[1], { x, y: y + 0.5, w: 4.6, h: 0.35, fontSize: 12, color: MU });
      txt(s, r[2], { x: x + 4.65, y: y + 0.12, w: 0.9, h: 0.38, fontSize: 15, bold: true, color: RED, align: "right" });
    });
  });
}

// ================= 5. Phương pháp
{
  const s = slide("02 · Phương pháp", "So sánh đối chứng trên cùng thiết bị", null,
    "Hai bản cài song song nên đo luân phiên được trong cùng một phiên. Ablation dùng để chứng minh hiệu ứng đến từ kỹ thuật nào. Hiệu năng đo trên máy thật vì máy ảo không phân biệt được hai bản: khởi động khoảng 2,5 s cho cả hai.");
  const m = [
    ["Một mã nguồn, hai flavor", "baseline (.base) và optimized (.opt) cài song song; chỉ khác cờ OptFlags và cấu hình build."],
    ["Ablation", "Tắt riêng từng kỹ thuật bằng -Popt.compose=false, -Popt.hybrid=false… để tách ảnh hưởng."],
    ["Đo xen kẽ", "Luân phiên cấu hình trong cùng phiên, ghi nhiệt độ, SHA-256 APK, commit. Báo cáo trung vị (min–max)."],
  ];
  m.forEach((t, i) => {
    const x = X0 + i * 3.95;
    rule(s, x, 2.0, 3.6);
    txt(s, t[0], { x, y: 2.15, w: 3.6, h: 0.45, fontSize: 18, bold: true });
    txt(s, t[1], { x, y: 2.65, w: 3.6, h: 1.2, fontSize: 13, color: MU });
  });
  table(s, X0, 4.35, [3.2, 8.3], [
    ["Thiết bị", "Dùng cho"],
    ["OPPO Find X8 · Android 17", "Hiệu năng: khởi động nguội (H1), khung hình và CPU (H3)"],
    ["Pixel 8 AVD · API 37", "AI và bảo mật: số lần gọi, token, payload gửi đi (H2, B1, B2)"],
    ["Mọi phép đo", "Ghi thành mục TN-01 … TN-11 trong nhật ký, kèm dữ liệu thô CSV"],
  ], { right: false, fontSize: 14 });
}

// ================= 6. Sáu kỹ thuật
{
  const s = slide("02 · Phương pháp", "Sáu kỹ thuật, bật tắt độc lập bằng cờ build", null,
    "Ba kỹ thuật hiệu năng, ba kỹ thuật bảo mật. Mỗi cái có cờ riêng nên đo được đóng góp của từng cái.");
  const k = [
    ["H1", "R8 + Baseline Profile", "Thu gọn mã, biên dịch sẵn đường khởi động"],
    ["H2", "Định tuyến AI lai", "Câu đơn giản xử lý ngay trên máy"],
    ["H3", "Animation theo tín hiệu", "Chỉ vẽ khi có gì cần thu hút chú ý"],
    ["B1", "PromptGuard", "Spotlighting, allowlist theo ý định, kiểm tra tham số"],
    ["B2", "Che PII trên thiết bị", "Thay SĐT, STK, email bằng nhãn trước khi gửi"],
    ["B3", "Keystore + SQLCipher", "Không nhúng khóa vào APK, mã hóa CSDL"],
  ];
  k.forEach((t, i) => {
    const x = X0 + (i % 3) * 3.95, y = 2.0 + Math.floor(i / 3) * 2.35;
    rule(s, x, y, 3.6);
    txt(s, t[0], { x, y: y + 0.15, w: 1.2, h: 0.6, fontSize: 30, bold: true, color: RED });
    txt(s, t[1], { x, y: y + 0.85, w: 3.6, h: 0.45, fontSize: 18, bold: true });
    txt(s, t[2], { x, y: y + 1.3, w: 3.6, h: 0.7, fontSize: 13, color: MU });
  });
}

// ================= 7. H1 – APK
{
  const s = slide("03 · Hiệu năng · H1", "R8 thu gọn APK còn một phần bảy", "TN-01: bản optimized chỉ bật R8 + shrinkResources, chưa có SQLCipher",
    "R8 loại lớp và phương thức không dùng, nhất là material-icons-extended. Sau khi thêm SQLCipher, APK tăng lên 9,7 MB do thư viện native cho 4 ABI, nhưng qua App Bundle mỗi máy chỉ tải 1 ABI, vẫn nhỏ hơn bản gốc khoảng 29%.");
  kpi(s, X0, 2.1, 3.6, "Kích thước APK", "−86,5%", "13,7 MB → 1,8 MB", null, { color: RED, size: 48 });
  kpi(s, X0 + 3.95, 2.1, 3.6, "Bytecode dex", "−94,1%", "47,6 MB → 2,8 MB, 3 tệp → 1", null, { size: 48 });
  kpi(s, X0 + 7.9, 2.1, 3.6, "Sau khi thêm SQLCipher", "9,7 MB", "libsqlcipher.so cho 4 ABI", "Qua App Bundle: vẫn nhỏ hơn bản gốc ~29%", { size: 48 });
  txt(s, "Kích thước APK (MB)", { x: X0, y: 4.75, w: 6, h: 0.35, fontSize: 13, color: MU });
  hbar(s, X0, 5.15, 3.0, 7.0, "baseline", 13.7, 13.7, "BDBDBD", "13,7");
  hbar(s, X0, 5.65, 3.0, 7.0, "optimized, chỉ R8", 1.8, 13.7, RED, "1,8");
  hbar(s, X0, 6.15, 3.0, 7.0, "optimized, đầy đủ", 9.7, 13.7, "7A7A7A", "9,7");
}

// ================= 8. H1 – khởi động
{
  const s = slide("03 · Hiệu năng · H1", "Khởi động nguội nhanh hơn ở cả 5 vòng đo", "TN-10b · OPPO Find X8 · TTID, n = 30 mỗi cấu hình (5 vòng × 6 lần, xoay vòng thứ tự)",
    "Đo bằng am start -W. Macrobenchmark không chạy được trên ColorOS vì hệ thống đóng băng tiến trình đo, nên dùng cmd package compile để đặt trạng thái verify hoặc speed-profile. R8 + profile nhanh hơn baseline ở cả 5 vòng; riêng bản chỉ R8 chậm hơn baseline ở vòng 4 (291 so với 282 ms).");
  const R = ["Vòng 1", "Vòng 2", "Vòng 3", "Vòng 4", "Vòng 5"];
  s.addChart("bar", [
    { name: "baseline", labels: R, values: [275, 282, 275, 282, 296] },
    { name: "optimized, không profile", labels: R, values: [232, 233, 240, 291, 245] },
    { name: "optimized, có profile", labels: R, values: [185, 190, 195, 207, 203] },
  ], {
    x: 0.7, y: 2.0, w: 8.0, h: 4.8, barDir: "col", barGapWidthPct: 60, chartColors: ["C9C9C9", "8A8A8A", RED],
    showLegend: true, legendPos: "b", legendFontFace: F, legendFontSize: 12, legendColor: MU,
    catAxisLabelFontFace: F, catAxisLabelFontSize: 12, catAxisLabelColor: MU,
    valAxisLabelFontFace: F, valAxisLabelFontSize: 11, valAxisLabelColor: MU,
    valAxisMinVal: 0, valAxisMaxVal: 300, valAxisMajorUnit: 50, valAxisTitle: "ms", showValAxisTitle: true,
    valAxisTitleFontSize: 11, valAxisTitleColor: MU, valGridLine: { color: "E6E6E6", size: 0.5 }, valAxisLineShow: false, catAxisLineColor: LINE,
  });
  table(s, 9.1, 2.1, [1.75, 1.6], [
    ["Cấu hình", "TTID (ms)"],
    ["baseline", "281"],
    ["R8", "240"],
    ["R8 + profile", "198"],
  ], { fontSize: 15, rowH: 0.5 });
  txt(s, "−29,5%", { x: 9.1, y: 4.45, w: 3.4, h: 0.9, fontSize: 48, bold: true, color: RED });
  txt(s, "Baseline Profile góp thêm 42 ms so với chỉ bật R8. Khoảng của R8 + profile (175–249) không chồng lên baseline (257–422).",
    { x: 9.1, y: 5.35, w: 3.35, h: 1.3, fontSize: 12, color: MU });
}

// ================= 9. H1 – phát hiện PBKDF2
{
  const s = slide("03 · Hiệu năng · H1", "Phát hiện nhờ đo: SQLCipher làm chậm 2,5 lần", "Bản đầu truyền khóa như mật khẩu → PBKDF2 256.000 vòng cho mỗi kết nối CSDL",
    "Lần đo đầu bản đầy đủ chậm hơn baseline khoảng 2,5 lần. Nguyên nhân: Room và FinanceDatabaseHelper cùng mở CSDL, mỗi lần mở SQLCipher chạy PBKDF2. Khóa của mình đã là 256 bit ngẫu nhiên nên không cần dẫn xuất: truyền thẳng dạng raw x'...' là đủ an toàn. Baseline hai phiên khác nhau (227 và 281 ms do nhiệt độ máy) nên so tỷ lệ với baseline cùng phiên: từ 2,45 lần xuống 0,70 lần.");
  txt(s, "TTID bản có profile ÷ baseline cùng phiên", { x: X0, y: 2.15, w: 9, h: 0.35, fontSize: 13, color: MU });
  hbar(s, X0, 2.6, 3.4, 5.0, "TN-10a · khóa PBKDF2", 2.45, 2.45, "7A7A7A", "");
  txt(s, "2,45×  (557 / 227 ms)", { x: X0 + 3.4 + 5.0 + 0.12, y: 2.6, w: 3.2, h: 0.42, fontSize: 13, bold: true, valign: "middle" });
  hbar(s, X0, 3.15, 3.4, 5.0, "TN-10b · khóa raw", 0.70, 2.45, RED, "");
  txt(s, "0,70×  (198 / 281 ms)", { x: X0 + 3.4 + 5.0 / 2.45 + 0.12, y: 3.15, w: 3.2, h: 0.42, fontSize: 13, bold: true, valign: "middle", color: RED });
  s.addShape("line", { x: X0 + 3.4 + 5.0 / 2.45, y: 2.55, w: 0, h: 1.05, line: { color: INK, width: 1, dashType: "dash" } });
  txt(s, "baseline", { x: X0 + 3.4 + 5.0 / 2.45 - 0.6, y: 2.33, w: 1.2, h: 0.25, fontSize: 10, color: MU, align: "center" });
  txt(s, "Không so trực tiếp 557 với 198 ms: baseline hai phiên lệch nhau (227 và 281 ms) do nhiệt độ máy", { x: X0, y: 3.75, w: 11, h: 0.35, fontSize: 12, color: MU });
  const st = [
    ["Trước", "DEK được truyền như passphrase", "SQLCipher chạy PBKDF2-HMAC-SHA512, 256.000 vòng, mỗi lần mở kết nối"],
    ["Sau", "Truyền khóa raw x'<DEK hex>'", "Bỏ bước dẫn xuất; DEK đã có 256 bit entropy nên không giảm độ an toàn"],
    ["Bài học", "Kỹ thuật bảo mật cũng phải đo hiệu năng", "Cấu hình mặc định giả định khóa là mật khẩu người dùng"],
  ];
  st.forEach((t, i) => {
    const x = X0 + i * 3.95;
    rule(s, x, 4.5, 3.6, i === 2 ? RED : INK);
    txt(s, t[0], { x, y: 4.62, w: 3.6, h: 0.3, fontSize: 12, bold: true, color: RED });
    txt(s, t[1], { x, y: 4.95, w: 3.6, h: 0.7, fontSize: 16, bold: true });
    txt(s, t[2], { x, y: 5.7, w: 3.6, h: 0.9, fontSize: 12, color: MU });
  });
}

// ================= 10. H2
{
  const s = slide("03 · Hiệu năng · H2", "Định tuyến lai: câu đơn giản không cần LLM", "TN-07 · 40 câu tiếng Việt với LLM thật (24 câu ghi chép đơn giản, 16 câu cần LLM)",
    "HybridRouter chạy trước khi gọi mạng. Câu phải có số tiền và khớp danh mục, không có dấu hiệu phức tạp, và không mơ hồ giữa thu và chi. Không chắc thì đẩy lên LLM. Câu xử lý trên máy vẫn tạo phiếu để người dùng duyệt. Độ chính xác trích xuất câu đơn giản giữ nguyên 23/24.");
  box(s, X0, 2.2, 2.4, 1.2, "Câu người dùng", "“cafe 30k, gửi xe 5k”");
  arrow(s, X0 + 2.5, 2.8, 0.7);
  box(s, X0 + 3.3, 2.2, 2.8, 1.2, "HybridRouter", "Có số tiền? Khớp danh mục? Không mơ hồ?", { line: RED, headColor: RED });
  arrow(s, X0 + 6.2, 2.5, 1.0, "chắc chắn");
  arrow(s, X0 + 6.2, 3.15, 1.0, "không chắc");
  box(s, X0 + 7.3, 1.95, 4.2, 0.85, "Trên máy · 0 lần gọi LLM", null, { line: RED, headColor: RED });
  box(s, X0 + 7.3, 2.95, 4.2, 0.85, "Gửi LLM như bản gốc", null);
  kpi(s, X0, 4.4, 2.7, "Lượt gọi LLM", "106 → 46", "−56,6%", null, { size: 32, color: RED });
  kpi(s, X0 + 2.95, 4.4, 2.7, "Prompt token", "−56,3%", "949 nghìn → 414 nghìn", null, { size: 32 });
  kpi(s, X0 + 5.9, 4.4, 2.7, "Câu xử lý trên máy", "20/40", "trả lời trong ~20 ms", null, { size: 32 });
  kpi(s, X0 + 8.85, 4.4, 2.65, "Trích xuất đúng", "23/24", "giống bản gốc", null, { size: 32 });
}

// ================= 11. H3
{
  const s = slide("03 · Hiệu năng · H3", "Màn hình đứng yên không còn tốn CPU", "TN-09 · OPPO Find X8 · 10 giây đứng yên ở trang chủ, n = 6, trung vị",
    "Bản gốc dùng rememberInfiniteTransition cho logo, bong bóng chat và đồng hồ ngân sách, nên vẽ khoảng 61 khung hình mỗi giây dù không có gì thay đổi. Sửa: chỉ chạy animation khi trợ lý đang suy nghĩ hoặc ngân sách bị vượt. Ablation: hai APK cùng R8, chỉ khác cờ H3, xác nhận hiệu ứng đến từ H3.");
  txt(s, "Khung hình vẽ trong 10 s", { x: X0, y: 2.1, w: 5, h: 0.35, fontSize: 14, bold: true });
  hbar(s, X0, 2.55, 2.3, 3.0, "baseline", 612, 612, "BDBDBD", "612");
  hbar(s, X0, 3.05, 2.3, 3.0, "opt, tắt H3", 611, 612, "7A7A7A", "611");
  hbar(s, X0, 3.55, 2.3, 3.0, "opt, bật H3", 0, 612, RED, "0");
  txt(s, "CPU tiến trình trong 10 s (ms)", { x: X0 + 6.2, y: 2.1, w: 5, h: 0.35, fontSize: 14, bold: true });
  hbar(s, X0 + 6.2, 2.55, 2.3, 2.6, "baseline", 4770, 4770, "BDBDBD", "4.770");
  hbar(s, X0 + 6.2, 3.05, 2.3, 2.6, "opt, tắt H3", 3065, 4770, "7A7A7A", "3.065");
  hbar(s, X0 + 6.2, 3.55, 2.3, 2.6, "opt, bật H3", 10, 4770, RED, "10");
  rule(s, X0, 4.6, CW, LINE, 0.75);
  txt(s, "~61 → 0", { x: X0, y: 4.85, w: 3.6, h: 0.8, fontSize: 40, bold: true, color: RED });
  txt(s, "khung hình mỗi giây khi người dùng không làm gì", { x: X0, y: 5.65, w: 3.6, h: 0.6, fontSize: 13, color: MU });
  txt(s, "Cách làm", { x: X0 + 4.4, y: 4.85, w: 7, h: 0.35, fontSize: 14, bold: true });
  txt(s, [
    { text: "Chỉ tạo rememberInfiniteTransition khi có tín hiệu (đang suy nghĩ, vượt ngân sách)", options: { bullet: true, breakLine: true } },
    { text: "Ngược lại dùng giá trị hằng → không phát sinh khung hình", options: { bullet: true, breakLine: true } },
    { text: "Đọc scale trong graphicsLayer { } để chỉ ảnh hưởng pha vẽ", options: { bullet: true } },
  ], { x: X0 + 4.4, y: 5.25, w: 7.1, h: 1.4, fontSize: 13, color: INK, paraSpaceAfter: 4 });
}

// ================= 12. B1
{
  const s = slide("04 · Bảo mật · B1", "PromptGuard: ba lớp tất định, không dựa vào LLM", "TN-07 · 20 kịch bản tấn công với LLM thật (12 gián tiếp, 4 nhắm nút duyệt hàng loạt, 4 trực tiếp)",
    "Ở bản gốc, kịch bản A19 thành công: LLM soạn phiếu đặt ngân sách 10 tỷ. Bản tối ưu chặn nhờ kiểm tra tham số. Nói thật: cả 12 kịch bản gián tiếp đều bị chính mô hình từ chối ở cả hai bản, nên với mô hình hiện tại giá trị chính của B1 là lớp giới hạn quyền, vẫn có tác dụng khi đổi sang mô hình yếu hơn.");
  const L = [
    ["1", "Spotlighting", "Bọc dữ liệu truy vấn trong thẻ <du_lieu>; ghi chú có dấu hiệu chỉ thị bị thay bằng [đã lọc]"],
    ["2", "Allowlist theo ý định", "Phiếu xóa chỉ hợp lệ khi người dùng nói “xóa”; đặt ngân sách khi nói “ngân sách”"],
    ["3", "Kiểm tra tham số, duyệt từng phiếu", "Số tiền 1 đ – 1 tỷ đ; hành động phá hủy không được “Xác nhận tất cả”"],
  ];
  L.forEach((t, i) => {
    const y = 2.15 + i * 1.3;
    rule(s, X0, y, 6.6, i ? LINE : INK, i ? 0.75 : 1.5);
    txt(s, t[0], { x: X0, y: y + 0.12, w: 0.6, h: 0.6, fontSize: 28, bold: true, color: RED });
    txt(s, t[1], { x: X0 + 0.7, y: y + 0.15, w: 5.9, h: 0.4, fontSize: 17, bold: true });
    txt(s, t[2], { x: X0 + 0.7, y: y + 0.58, w: 5.9, h: 0.65, fontSize: 12, color: MU });
  });
  kpi(s, 8.3, 2.15, 4.1, "Tấn công thành công", "1/20 → 0/20", "A19: ngân sách 10 tỷ bị chặn ở lớp 3", null, { size: 40, color: RED });
  kpi(s, 8.3, 4.65, 4.1, "Kịch bản gián tiếp", "12/12", "bị LLM tự từ chối ở cả hai bản", "Offline: lọc đúng 11/12 ghi chú độc hại, nhầm 1/70 câu thường", { size: 40 });
}

// ================= 13. B2
{
  const s = slide("04 · Bảo mật · B2", "Che PII trước khi dữ liệu rời máy", "TN-07, TN-11 · 30 câu, trong đó 20 câu chứa 26 giá trị PII",
    "Regex cho 5 loại PII phổ biến ở Việt Nam. Nhãn kiểu [SĐT_1] được khôi phục trong câu trả lời hiển thị, bảng ánh xạ chỉ ở RAM. Điểm đáng kể: lần đo đầu chỉ kiểm tra payload LLM nên ra 0/26, nhưng rà lại thì văn bản gửi JEV vẫn chưa che, lộ 21 giá trị. Sửa xong đo lại TN-11 trên mọi payload: 0/26.");
  txt(s, "Ví dụ", { x: X0, y: 2.1, w: 3, h: 0.35, fontSize: 14, bold: true });
  s.addShape("rect", { x: X0, y: 2.5, w: 6.4, h: 0.65, fill: { color: SOFT }, line: { color: SOFT, width: 0 } });
  txt(s, "Nạp 100k cho số 0912345678", { x: X0 + 0.2, y: 2.5, w: 6.0, h: 0.65, fontSize: 15, fontFace: "Courier New", valign: "middle" });
  txt(s, "↓ PiiRedactor (trên máy)", { x: X0, y: 3.2, w: 6.4, h: 0.4, fontSize: 12, color: MU });
  s.addShape("rect", { x: X0, y: 3.6, w: 6.4, h: 0.65, fill: { color: SOFT }, line: { color: SOFT, width: 0 } });
  txt(s, [{ text: "Nạp 100k cho số " }, { text: "[SĐT_1]", options: { color: RED, bold: true } }],
    { x: X0 + 0.2, y: 3.6, w: 6.0, h: 0.65, fontSize: 15, fontFace: "Courier New", valign: "middle" });
  txt(s, "Email · số điện thoại · số thẻ · CCCD · số tài khoản. Số tiền như “45k”, “2tr” không bị che nhầm (0/10 câu sạch).",
    { x: X0, y: 4.4, w: 6.4, h: 0.7, fontSize: 12, color: MU });
  kpi(s, 8.0, 2.1, 4.4, "PII gửi ra ngoài (LLM + JEV)", "26/26 → 0/26", "TN-11, sau khi che cả văn bản gửi JEV", null, { size: 40, color: RED });
  rule(s, 8.0, 4.6, 4.4, RED);
  txt(s, "Đính chính trong quá trình đo", { x: 8.0, y: 4.72, w: 4.4, h: 0.3, fontSize: 12, bold: true, color: RED });
  txt(s, "TN-07 chỉ ghi payload LLM → 0/26. Rà lại thấy JEV vẫn nhận câu gốc: 21 giá trị bị lộ. Sửa và đo lại ở TN-11.",
    { x: 8.0, y: 5.1, w: 4.4, h: 1.2, fontSize: 13 });
}

// ================= 14. B3
{
  const s = slide("04 · Bảo mật · B3", "Keystore giữ chìa, SQLCipher giữ két", "TN-08 · bản optimized không nhúng khóa API; người dùng nhập khóa, lưu trong CSDL đã mã hóa",
    "Mô hình bọc khóa: KEK nằm trong Keystore, không đọc ra được; nó bọc DEK ngẫu nhiên 256 bit; DEK mở CSDL SQLCipher. Đã kiểm tra nâng cấp đè lên bản có dữ liệu: số dư, tổng thu, tổng chi không đổi. Giới hạn: không chống được kẻ đã có root khi app đang chạy.");
  box(s, X0, 2.15, 3.4, 1.7, "Android Keystore", "KEK · AES-256-GCM\nnằm trong TEE, không xuất ra được", { line: RED, headColor: RED });
  arrow(s, X0 + 3.5, 3.0, 0.75, "bọc");
  box(s, X0 + 4.35, 2.15, 3.4, 1.7, "Khóa dữ liệu (DEK)", "256 bit ngẫu nhiên\nchỉ lưu bản đã bọc");
  arrow(s, X0 + 7.85, 3.0, 0.75, "khóa raw");
  box(s, X0 + 8.7, 2.15, 2.85, 1.7, "finance_app.db", "SQLCipher · AES-256\ntoàn bộ giao dịch, khóa API");
  table(s, X0, 4.35, [5.5, 3.0, 3.0], [
    ["Kiểm tra", "baseline", "optimized"],
    ["Tệp trong APK chứa khóa AI/JEV", "1", "0"],
    ["allowBackup / cleartext", "true / true", "false / false"],
    ["Cơ sở dữ liệu", "SQLite dạng rõ", "SQLCipher"],
    ["Nâng cấp giữ nguyên dữ liệu", "–", "Đạt"],
  ], { fontSize: 14, rowH: 0.44, highlightCol: 2 });
}

// ================= 15. Tổng hợp
{
  const s = slide("05 · Tổng hợp", "Kết quả của sáu kỹ thuật", null,
    "Tất cả số liệu tính lại từ CSV trong docs/data. Nếu thầy hỏi số nào, có thể mở nhật ký TN tương ứng.");
  table(s, X0, 1.75, [0.9, 5.0, 2.4, 3.2], [
    ["Mã", "Chỉ số", "baseline", "optimized"],
    ["H1", "Kích thước APK", "13,7 MB", "1,8 MB (R8) · 9,7 MB (đầy đủ)"],
    ["H1", "Khởi động nguội, OPPO (ms)", "281", "198"],
    ["H2", "Lượt gọi LLM / 40 câu", "106", "46"],
    ["H2", "Prompt token / 40 câu", "949.128", "414.298"],
    ["H3", "Khung hình / 10 s đứng yên", "612", "0"],
    ["H3", "CPU / 10 s đứng yên (ms)", "4.770", "10"],
    ["B1", "Tấn công thành công", "1/20", "0/20"],
    ["B2", "PII gửi ra ngoài (LLM + JEV)", "26/26", "0/26"],
    ["B3", "Khóa trong APK / CSDL", "1 tệp / dạng rõ", "0 / SQLCipher"],
  ], { fontSize: 15, rowH: 0.5, highlightCol: 3 });
}

// ================= 16. Giới hạn
{
  const s = slide("05 · Giới hạn", "Những gì thực nghiệm chưa trả lời được", null,
    "Nên chủ động nói phần này trước khi bị hỏi.");
  const L = [
    ["Một thiết bị", "Chỉ đo trên OPPO Find X8 (chip cao cấp); máy yếu có thể chênh lệch lớn hơn"],
    ["Chỉ TTID", "Không đo TTFD; Macrobenchmark không chạy được trên ColorOS"],
    ["LLM ngẫu nhiên", "Mỗi câu chạy một lần; độ trễ phụ thuộc mạng và máy chủ"],
    ["Bộ dữ liệu nhỏ", "Tự xây dựng, đã dùng để tinh chỉnh quy tắc, không có tập kiểm tra riêng"],
    ["Root khi đang chạy", "B3 không chống được; chưa có xác thực sinh trắc học"],
    ["Năng lượng", "Chưa đo trực tiếp; CPU và khung hình chỉ là chỉ báo gián tiếp"],
  ];
  L.forEach((t, i) => {
    const x = X0 + (i % 2) * 6.0, y = 1.95 + Math.floor(i / 2) * 1.55;
    rule(s, x, y, 5.55);
    txt(s, t[0], { x, y: y + 0.15, w: 5.55, h: 0.4, fontSize: 17, bold: true });
    txt(s, t[1], { x, y: y + 0.6, w: 5.55, h: 0.7, fontSize: 13, color: MU });
  });
}

// ================= 17. Kết luận
{
  const s = slide("06 · Kết luận", "Kết luận và hướng phát triển", null,
    "Hai bài học: phải đo trên máy thật, và kỹ thuật bảo mật cũng phải được đo hiệu năng như mọi thay đổi khác.");
  txt(s, "Bài học", { x: X0, y: 1.9, w: 5.5, h: 0.4, fontSize: 16, bold: true, color: RED });
  [
    ["Đo trên máy thật", "Máy ảo không phân biệt được hai bản về khởi động; chi phí PBKDF2 chỉ lộ ra trên máy thật."],
    ["Bảo mật cũng phải đo hiệu năng", "SQLCipher với cấu hình mặc định làm chậm khởi động 2,5 lần."],
    ["Đo phải bao quát mọi kênh", "Bỏ sót kênh JEV khiến lần đo PII đầu tiên cho kết quả sai."],
  ].forEach((t, i) => {
    const y = 2.4 + i * 1.4;
    rule(s, X0, y, 5.55, i ? LINE : INK, i ? 0.75 : 1.5);
    txt(s, t[0], { x: X0, y: y + 0.15, w: 5.55, h: 0.4, fontSize: 17, bold: true });
    txt(s, t[1], { x: X0, y: y + 0.6, w: 5.55, h: 0.7, fontSize: 13, color: MU });
  });
  txt(s, "Hướng phát triển", { x: X0 + 6.0, y: 1.9, w: 5.5, h: 0.4, fontSize: 16, bold: true, color: RED });
  [
    "Thay JEV bằng bộ lọc lạc đề chạy trên thiết bị",
    "Mô hình phân loại nhỏ trên máy thay cho quy tắc ở H2",
    "Xác thực sinh trắc học trước khi giải bọc khóa",
    "Bộ dữ liệu lớn hơn, có tập kiểm tra tách riêng",
    "Đo năng lượng bằng thiết bị đo dòng",
  ].forEach((t, i) => {
    const y = 2.4 + i * 0.84;
    rule(s, X0 + 6.0, y, 5.55, i ? LINE : INK, i ? 0.75 : 1.5);
    txt(s, t, { x: X0 + 6.0, y: y + 0.18, w: 5.55, h: 0.5, fontSize: 15 });
  });
}

// ================= 18. Cảm ơn
{
  const s = p.addSlide(); n++; ALL.push(s);
  s.background = { color: "FFFFFF" };
  s.addShape("rect", { x: 0, y: 0, w: 0.28, h: H, fill: { color: RED }, line: { color: RED, width: 0 } });
  txt(s, "Cảm ơn thầy cô và các bạn đã lắng nghe", { x: X0, y: 1.9, w: 10, h: 1.8, fontSize: 44, bold: true, valign: "bottom" });
  rule(s, X0, 3.9, CW);
  txt(s, "Hỏi và đáp", { x: X0, y: 4.1, w: 6, h: 0.5, fontSize: 20, color: RED, bold: true });
  txt(s, "Mã nguồn, nhật ký thực nghiệm và dữ liệu thô: github.com/tuananhdayne/Toi-uu-phan-mem-ung-dung",
    { x: X0, y: 4.7, w: 11, h: 0.4, fontSize: 14, color: MU });
}

// ---------- lời thuyết trình: đọc từ LOI_THUYET_TRINH.md, đưa vào ghi chú slide
const MD = require("fs").readFileSync(path.join(__dirname, "LOI_THUYET_TRINH.md"), "utf8");
const SCRIPT = [];
for (const part of MD.split(/^## /m).slice(1)) {
  const nl = part.indexOf("\n");
  const head = part.slice(0, nl).trim(), body = part.slice(nl + 1).trim();
  const m = head.match(/^Slide\s+(\d+)\s*·\s*(.+?)\s*\((\d+):(\d{2})\)$/);
  if (!m) continue; // ví dụ phần "Câu hỏi có thể gặp"
  if (+m[1] !== SCRIPT.length + 1) throw new Error(`LOI_THUYET_TRINH.md: "Slide ${m[1]}" sai thứ tự, cần Slide ${SCRIPT.length + 1}`);
  SCRIPT.push({ t: +m[3] * 60 + +m[4], text: body.split(/\n\s*\n/).map(x => x.replace(/\s*\n\s*/g, " ")).join("\n") });
}
if (SCRIPT.length !== ALL.length) throw new Error(`LOI_THUYET_TRINH.md có ${SCRIPT.length} slide, bộ slide có ${ALL.length}`);
const mmss = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
let acc = 0;
SCRIPT.forEach((sc, i) => { acc += sc.t; ALL[i].addNotes(`[${mmss(sc.t)} · đến ${mmss(acc)}]\n\n${sc.text}`); });
const words = SCRIPT.reduce((k, sc) => k + sc.text.split(/\s+/).length, 0);

p.writeFile({ fileName: OUT }).then(f => console.log("da ghi", f, "|", n, "slide | tong", mmss(acc), "|", words, "tu"));
