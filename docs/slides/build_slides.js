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
function txt(s, text, o) { s.addText(text, Object.assign({ fontFace: F, color: INK, margin: 0, valign: "top", lang: "vi-VN" }, o)); }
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
        fontFace: F, lang: "vi-VN", fontSize: i === 0 ? fs - 2 : fs, bold: i === 0 || hl, color: i === 0 ? MU : hl ? RED : INK,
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
  const s = slide("Nội dung", "Trình bày gồm sáu phần", null, "");
  const items = [
    ["01", "Tổng quan", "Tối ưu một ứng dụng di động gồm những gì"],
    ["02", "Phạm vi và kỹ thuật", "Tối ưu gì, hiện nay dùng gì, nhóm chọn gì"],
    ["03", "Phương pháp đo", "So sánh hai bản cho công bằng"],
    ["04", "Hiệu năng", "Nhẹ hơn, mở nhanh hơn, ít chờ AI hơn"],
    ["05", "Bảo mật", "AI khó bị lừa, dữ liệu không bị lộ"],
    ["06", "Kết quả và kết luận", "Tổng hợp, giới hạn, hướng phát triển"],
  ];
  items.forEach((it, i) => {
    const x = X0 + (i % 3) * 3.95, y = 2.1 + Math.floor(i / 3) * 2.3;
    rule(s, x, y, 3.6);
    txt(s, it[0], { x, y: y + 0.15, w: 1, h: 0.6, fontSize: 32, bold: true, color: RED });
    txt(s, it[1], { x, y: y + 0.85, w: 3.6, h: 0.45, fontSize: 20, bold: true });
    txt(s, it[2], { x, y: y + 1.3, w: 3.6, h: 0.4, fontSize: 13, color: MU });
  });
}

// ================= 3a. Các hướng tối ưu
{
  const s = slide("01 · Tổng quan", "Tối ưu một ứng dụng di động gồm những gì?", "Hai nhóm mục tiêu lớn; đề tài này đụng tới cả hai", "");
  const cols = [
    ["Hiệu năng", [
      ["Tốc độ", "Mở app nhanh, phản hồi thao tác nhanh"],
      ["Độ mượt", "Giao diện không giật, không vẽ lại thừa"],
      ["Tài nguyên", "Dung lượng file cài, bộ nhớ, CPU, pin"],
      ["Mạng và dịch vụ", "Số lần gọi máy chủ, lượng dữ liệu, chi phí"],
    ]],
    ["Bảo mật", [
      ["Dữ liệu lưu trên máy", "Không đọc được nếu file bị lấy ra ngoài"],
      ["Dữ liệu truyền đi", "Mã hóa đường truyền, không gửi thứ không cần"],
      ["Bí mật trong app", "Khóa API, mã nguồn không bị lấy khi dịch ngược"],
      ["Rủi ro riêng của AI", "AI bị lừa làm bậy, AI làm lộ dữ liệu"],
    ]],
  ];
  cols.forEach((c, ci) => {
    const x = X0 + ci * 6.0;
    txt(s, c[0], { x, y: 2.05, w: 5.5, h: 0.4, fontSize: 18, bold: true, color: RED });
    c[1].forEach((r, i) => {
      const y = 2.55 + i * 0.9;
      rule(s, x, y, 5.55, i ? LINE : INK, i ? 0.75 : 1.5);
      txt(s, r[0], { x, y: y + 0.12, w: 5.5, h: 0.35, fontSize: 16, bold: true });
      txt(s, r[1], { x, y: y + 0.47, w: 5.5, h: 0.35, fontSize: 13, color: MU });
    });
  });
  txt(s, "Nguyên tắc chung: đo trước → tối ưu → đo lại. Tối ưu nào cũng có đánh đổi, nên phải đo cả lợi lẫn hại.",
    { x: X0, y: 6.25, w: CW, h: 0.4, fontSize: 14, bold: true });
}

// ================= 3. Ứng dụng gốc
{
  const s = slide("02 · Phạm vi đề tài", "Đối tượng: ứng dụng Tài Chính Cá Nhân", "Ứng dụng Android ghi thu chi, đặt ngân sách, xem thống kê, có trợ lý AI", "");
  ["01_trang_chu.png", "02_tro_ly_ai.png", "05_ngan_sach.png"].forEach((f, i) => {
    const x = X0 + i * 2.2;
    s.addImage({ path: path.join(SS, f), x, y: 2.15, w: 1.98, h: 4.4 });
    s.addShape("rect", { x, y: 2.15, w: 1.98, h: 4.4, fill: { type: "none" }, line: { color: LINE, width: 0.75 } });
  });
  const pts = [
    ["Ghi chép bằng câu nói thường", "Gõ “ăn trưa 45k, đổ xăng 70k” → trợ lý tạo hai phiếu để người dùng duyệt"],
    ["Dữ liệu nằm trên điện thoại", "Toàn bộ giao dịch lưu trong máy, không cần mạng"],
    ["Hai dịch vụ bên ngoài", "Máy chủ AI để trả lời, và dịch vụ JEV kiểm tra câu có lạc đề không"],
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
  const s = slide("02 · Phạm vi đề tài", "Phạm vi: tám vấn đề nhóm tối ưu", "Chỉ tối ưu phần ứng dụng trên điện thoại · dòng đậm: người dùng gặp gì · dòng xám: nguyên nhân", "");
  const cols = [
    ["Hiệu năng", [
      ["App nặng, chứa nhiều mã thừa", "Chưa bật R8: APK 13,7 MB, mang cả thư viện thừa", "H1"],
      ["Mở app chưa nhanh", "Chưa có Baseline Profile để biên dịch sẵn", "H1"],
      ["Câu nào cũng phải chờ AI", "Cả “cafe 30k” cũng chờ ~10 s, tốn ~9.000 token", "H2"],
      ["Để yên vẫn tốn pin", "Hiệu ứng vô hạn: ~61 khung hình/giây khi để yên", "H3"],
    ]],
    ["Bảo mật", [
      ["AI có thể bị lừa làm bậy", "Ghi chú chứa lệnh giả; nút “Xác nhận tất cả”", "B1"],
      ["Thông tin cá nhân bị gửi ra ngoài", "SĐT, số tài khoản gửi nguyên văn ra máy chủ", "B2"],
      ["Khóa API nằm sẵn trong app", "Dịch ngược file APK là lấy được khóa", "B3"],
      ["Dữ liệu tài chính không mã hóa", "CSDL dạng rõ, cho phép sao lưu ra ngoài", "B3"],
    ]],
  ];
  cols.forEach((c, ci) => {
    const x = X0 + ci * 6.0;
    txt(s, c[0], { x, y: 2.1, w: 5.5, h: 0.4, fontSize: 16, bold: true, color: RED });
    c[1].forEach((r, i) => {
      const y = 2.6 + i * 1.0;
      rule(s, x, y, 5.55, i ? LINE : INK, i ? 0.75 : 1.5);
      txt(s, r[0], { x, y: y + 0.12, w: 4.6, h: 0.38, fontSize: 15, bold: true });
      txt(s, r[1], { x, y: y + 0.5, w: 4.9, h: 0.4, fontSize: 13, color: MU });
      txt(s, r[2], { x: x + 4.65, y: y + 0.12, w: 0.9, h: 0.38, fontSize: 15, bold: true, color: RED, align: "right" });
    });
  });
}

// ================= 5a. Kỹ thuật hiện nay – hiệu năng
{
  const s = slide("02 · Kỹ thuật hiện nay", "Tối ưu hiệu năng: các kỹ thuật đang được dùng", "Chữ đỏ kèm mã: kỹ thuật nhóm áp dụng trong đề tài", "");
  const cols = [
    ["Khởi động và dung lượng", [
      ["R8 / ProGuard", "Bỏ mã thừa, rút gọn tên khi build", "H1"],
      ["Baseline Profile", "Biên dịch sẵn phần mã chạy lúc mở app", "H1"],
      ["App Bundle", "Mỗi máy chỉ tải phần hợp với máy đó", ""],
      ["Khởi tạo trễ", "Việc chưa cần ngay thì để làm sau", ""],
    ]],
    ["Giao diện và pin", [
      ["Giảm vẽ lại giao diện", "Chỉ vẽ khi có thay đổi thật", "H3"],
      ["Phân trang, bộ nhớ đệm", "Không tải lại toàn bộ dữ liệu mỗi lần", ""],
      ["Tải ảnh đúng kích thước", "Không giải mã ảnh to hơn chỗ hiển thị", ""],
      ["Việc nặng ra luồng nền", "Luồng giao diện chỉ lo vẽ", ""],
    ]],
    ["Ứng dụng có AI", [
      ["Xử lý lai máy và máy chủ", "Việc đơn giản làm ngay trên máy", "H2"],
      ["Mô hình AI nhỏ trên máy", "Không cần mạng, nhưng cần máy đủ mạnh", ""],
      ["Rút gọn prompt, cache", "Gửi ít chữ hơn, dùng lại câu trả lời", ""],
      ["Trả lời dạng dòng chảy", "Hiện chữ dần để bớt cảm giác chờ", ""],
    ]],
  ];
  cols.forEach((c, ci) => {
    const x = X0 + ci * 3.95;
    txt(s, c[0], { x, y: 2.0, w: 3.6, h: 0.4, fontSize: 15, bold: true });
    c[1].forEach((r, i) => {
      const y = 2.5 + i * 1.02;
      rule(s, x, y, 3.6, i ? LINE : INK, i ? 0.75 : 1.5);
      txt(s, r[0], { x, y: y + 0.1, w: r[2] ? 2.95 : 3.6, h: 0.35, fontSize: 14, bold: true, color: r[2] ? RED : INK });
      if (r[2]) txt(s, r[2], { x: x + 2.95, y: y + 0.1, w: 0.65, h: 0.35, fontSize: 14, bold: true, color: RED, align: "right" });
      txt(s, r[1], { x, y: y + 0.45, w: 3.6, h: 0.5, fontSize: 12, color: MU });
    });
  });
}

// ================= 5b. Kỹ thuật hiện nay – bảo mật
{
  const s = slide("02 · Kỹ thuật hiện nay", "Bảo mật: các kỹ thuật đang được dùng", "Chữ đỏ kèm mã: kỹ thuật nhóm áp dụng trong đề tài", "");
  const cols = [
    ["Dữ liệu trên máy", [
      ["Mã hóa cơ sở dữ liệu", "Ví dụ SQLCipher: mã hóa toàn bộ file", "B3"],
      ["Giữ khóa trong Keystore", "Khóa nằm trong phần cứng an toàn", "B3"],
      ["Tắt sao lưu ra ngoài", "Dữ liệu không bị chép khỏi máy", "B3"],
      ["Vân tay, khuôn mặt", "Xác thực trước khi mở dữ liệu", ""],
    ]],
    ["Đường truyền và bí mật", [
      ["Không nhúng khóa trong app", "Dịch ngược app không lấy được khóa", "B3"],
      ["Chỉ cho kết nối HTTPS", "Chặn kết nối không mã hóa", "B3"],
      ["Ghim chứng chỉ", "Chỉ tin đúng máy chủ của mình", ""],
      ["Kiểm tra toàn vẹn app", "Phát hiện app bị sửa, máy bị root", ""],
    ]],
    ["Ứng dụng có AI", [
      ["Tách dữ liệu khỏi lệnh", "AI không coi nội dung dữ liệu là lệnh", "B1"],
      ["Giới hạn quyền của AI", "Kiểm tra đề xuất, người dùng duyệt", "B1"],
      ["Che thông tin cá nhân", "Không gửi SĐT, số tài khoản ra ngoài", "B2"],
      ["Bộ lọc câu vào, câu ra", "Chặn câu lạc đề, câu độc hại", ""],
    ]],
  ];
  cols.forEach((c, ci) => {
    const x = X0 + ci * 3.95;
    txt(s, c[0], { x, y: 2.0, w: 3.6, h: 0.4, fontSize: 15, bold: true });
    c[1].forEach((r, i) => {
      const y = 2.5 + i * 1.02;
      rule(s, x, y, 3.6, i ? LINE : INK, i ? 0.75 : 1.5);
      txt(s, r[0], { x, y: y + 0.1, w: r[2] ? 2.95 : 3.6, h: 0.35, fontSize: 14, bold: true, color: r[2] ? RED : INK });
      if (r[2]) txt(s, r[2], { x: x + 2.95, y: y + 0.1, w: 0.65, h: 0.35, fontSize: 14, bold: true, color: RED, align: "right" });
      txt(s, r[1], { x, y: y + 0.45, w: 3.6, h: 0.5, fontSize: 12, color: MU });
    });
  });
}

// ================= 6. Sáu kỹ thuật
{
  const s = slide("02 · Kỹ thuật áp dụng", "Sáu kỹ thuật nhóm áp dụng", "Chọn kỹ thuật giải quyết đúng tám vấn đề, làm được trong app, và đo được trước – sau", "");
  const k = [
    ["H1", "Thu gọn mã, biên dịch sẵn", "Bỏ mã thừa bằng R8; biên dịch trước phần chạy lúc mở app bằng Baseline Profile"],
    ["H2", "Định tuyến AI lai", "Câu ghi chép đơn giản xử lý ngay trên máy, không gọi AI"],
    ["H3", "Hiệu ứng chỉ chạy khi cần", "Màn hình đứng yên thì không vẽ lại"],
    ["B1", "Chặn AI làm bậy", "Kiểm tra mọi đề xuất của AI trước khi tới tay người dùng"],
    ["B2", "Che thông tin cá nhân", "Thay SĐT, số tài khoản bằng nhãn trước khi gửi đi"],
    ["B3", "Giấu khóa, mã hóa dữ liệu", "Không để khóa API trong app; mã hóa toàn bộ dữ liệu trên máy"],
  ];
  k.forEach((t, i) => {
    const x = X0 + (i % 3) * 3.95, y = 2.0 + Math.floor(i / 3) * 2.35;
    rule(s, x, y, 3.6);
    txt(s, t[0], { x, y: y + 0.15, w: 1.2, h: 0.6, fontSize: 30, bold: true, color: RED });
    txt(s, t[1], { x, y: y + 0.85, w: 3.6, h: 0.45, fontSize: 18, bold: true });
    txt(s, t[2], { x, y: y + 1.3, w: 3.6, h: 0.8, fontSize: 13, color: MU });
  });
}

// ================= 5. Phương pháp
{
  const s = slide("03 · Phương pháp đo", "So sánh công bằng: cùng mã nguồn, cùng điện thoại", null, "");
  const m = [
    ["Hai bản từ một mã nguồn", "Bản gốc và bản tối ưu cài song song trên cùng máy, chỉ khác ở các kỹ thuật được bật."],
    ["Bật, tắt từng kỹ thuật", "Mỗi kỹ thuật có công tắc riêng. Tắt đúng một cái để biết cải thiện đến từ đâu."],
    ["Đo xen kẽ, lấy trung vị", "Hai bản đo luân phiên trong cùng một buổi, lặp nhiều lần, lấy giá trị ở giữa."],
  ];
  m.forEach((t, i) => {
    const x = X0 + i * 3.95;
    rule(s, x, 2.0, 3.6);
    txt(s, t[0], { x, y: 2.15, w: 3.6, h: 0.45, fontSize: 18, bold: true });
    txt(s, t[1], { x, y: 2.65, w: 3.6, h: 1.2, fontSize: 14, color: MU });
  });
  table(s, X0, 4.35, [3.6, 7.9], [
    ["Thiết bị", "Dùng để đo"],
    ["Điện thoại thật OPPO Find X8", "Tốc độ mở app, số khung hình vẽ, thời gian CPU"],
    ["Máy ảo Android trên laptop", "Trợ lý AI và bảo mật: số lần gọi AI, dữ liệu gửi ra ngoài"],
    ["Vì sao không đo tốc độ trên máy ảo?", "Máy ảo chạy nhờ CPU laptop: cả hai bản đều mở mất ~2,5 s, không phân biệt được"],
  ], { right: false, fontSize: 14 });
}

// ================= 7. H1 – APK
{
  const s = slide("04 · Hiệu năng · H1", "File cài đặt nhỏ đi hơn bảy lần", "Chỉ bật R8, công cụ bỏ mã thừa có sẵn của Android, khi chưa thêm phần mã hóa dữ liệu", "");
  kpi(s, X0, 2.1, 3.6, "Dung lượng file cài (APK)", "−86,5%", "13,7 MB → 1,8 MB", null, { color: RED, size: 48 });
  kpi(s, X0 + 3.95, 2.1, 3.6, "Phần mã chương trình", "−94%", "47,6 MB → 2,8 MB", null, { size: 48 });
  kpi(s, X0 + 7.9, 2.1, 3.6, "Khi thêm thư viện mã hóa", "9,7 MB", "Vẫn nhỏ hơn bản gốc 29%", "Thư viện mã hóa có 4 bản cho 4 loại chip; qua Google Play mỗi máy chỉ tải 1 bản", { size: 48 });
  txt(s, "Dung lượng file cài (MB)", { x: X0, y: 4.75, w: 6, h: 0.35, fontSize: 13, color: MU });
  hbar(s, X0, 5.15, 3.0, 7.0, "Bản gốc", 13.7, 13.7, "BDBDBD", "13,7");
  hbar(s, X0, 5.65, 3.0, 7.0, "Tối ưu, chỉ bật R8", 1.8, 13.7, RED, "1,8");
  hbar(s, X0, 6.15, 3.0, 7.0, "Tối ưu, đầy đủ", 9.7, 13.7, "7A7A7A", "9,7");
}

// ================= 8. H1 – khởi động
{
  const s = slide("04 · Hiệu năng · H1", "Mở app nhanh hơn 29,5%", "Thời gian từ lúc bấm mở đến khi hiện màn hình đầu tiên · OPPO Find X8 · mỗi bản đo 30 lần, chia 5 vòng", "");
  const R = ["Vòng 1", "Vòng 2", "Vòng 3", "Vòng 4", "Vòng 5"];
  s.addChart("bar", [
    { name: "Bản gốc", labels: R, values: [275, 282.5, 275.5, 282, 296.5] },
    { name: "Tối ưu, chưa biên dịch sẵn", labels: R, values: [232.5, 233, 240, 291.5, 245.5] },
    { name: "Tối ưu, có biên dịch sẵn", labels: R, values: [185, 190.5, 195, 207.5, 203.5] },
  ], {
    x: 0.7, y: 2.0, w: 8.0, h: 4.8, barDir: "col", barGapWidthPct: 60, chartColors: ["C9C9C9", "8A8A8A", RED],
    showLegend: true, legendPos: "b", legendFontFace: F, legendFontSize: 12, legendColor: MU,
    catAxisLabelFontFace: F, catAxisLabelFontSize: 12, catAxisLabelColor: MU,
    valAxisLabelFontFace: F, valAxisLabelFontSize: 11, valAxisLabelColor: MU,
    valAxisMinVal: 0, valAxisMaxVal: 300, valAxisMajorUnit: 50, valAxisTitle: "mili giây", showValAxisTitle: true,
    valAxisTitleFontSize: 11, valAxisTitleColor: MU, valGridLine: { color: "E6E6E6", size: 0.5 }, valAxisLineShow: false, catAxisLineColor: LINE,
  });
  table(s, 9.1, 2.1, [2.6, 0.75], [
    ["Phiên bản", "ms"],
    ["Bản gốc", "281"],
    ["Tối ưu, chưa biên dịch", "240"],
    ["Tối ưu, có biên dịch", "198"],
  ], { fontSize: 15, rowH: 0.5 });
  txt(s, "−29,5%", { x: 9.1, y: 4.45, w: 3.4, h: 0.9, fontSize: 48, bold: true, color: RED });
  txt(s, "Bản đầy đủ nhanh hơn bản gốc ở cả 5 vòng. Lần chậm nhất của nó (249 ms) vẫn nhanh hơn lần nhanh nhất của bản gốc (257 ms).",
    { x: 9.1, y: 5.35, w: 3.35, h: 1.4, fontSize: 12, color: MU });
}

// ================= 9. H1 – phát hiện PBKDF2
{
  const s = slide("04 · Hiệu năng · H1", "Đo mới thấy: mã hóa làm app mở chậm 2,5 lần", "Lần đo đầu, bản tối ưu mở app chậm hơn hẳn bản gốc", "");
  txt(s, "Thời gian mở app của bản tối ưu, tính bằng bội số so với bản gốc đo cùng lúc", { x: X0, y: 2.15, w: 11, h: 0.35, fontSize: 13, color: MU });
  hbar(s, X0, 2.65, 2.4, 5.0, "Lần đo đầu", 2.45, 2.45, "7A7A7A", "");
  txt(s, "2,45 lần  (557 ms, bản gốc 227 ms)", { x: X0 + 2.4 + 5.0 + 0.12, y: 2.65, w: 4.2, h: 0.42, fontSize: 13, bold: true, valign: "middle" });
  hbar(s, X0, 3.2, 2.4, 5.0, "Sau khi sửa", 0.70, 2.45, RED, "");
  txt(s, "0,70 lần  (198 ms, bản gốc 281 ms)", { x: X0 + 2.4 + 5.0 / 2.45 + 0.12, y: 3.2, w: 4.2, h: 0.42, fontSize: 13, bold: true, valign: "middle", color: RED });
  s.addShape("line", { x: X0 + 2.4 + 5.0 / 2.45, y: 2.6, w: 0, h: 1.05, line: { color: INK, width: 1, dashType: "dash" } });
  txt(s, "= bản gốc", { x: X0 + 2.4 + 5.0 / 2.45 - 0.6, y: 2.36, w: 1.2, h: 0.25, fontSize: 10, color: MU, align: "center" });
  txt(s, "So theo bội số vì máy nóng lên làm chính bản gốc cũng dao động (227 và 281 ms)", { x: X0, y: 3.8, w: 11, h: 0.35, fontSize: 12, color: MU });
  const st = [
    ["Nguyên nhân", "Khóa bị dùng như một mật khẩu", "Thư viện mã hóa băm khóa 256.000 lần mỗi lần mở dữ liệu, mà app mở dữ liệu 2 lần lúc khởi động"],
    ["Cách sửa", "Dùng thẳng khóa, bỏ bước băm", "Khóa vốn là 256 bit ngẫu nhiên, không thể đoán, nên bỏ bước này không làm giảm độ an toàn"],
    ["Bài học", "Bảo mật cũng phải đo tốc độ", "Thiết lập mặc định của thư viện không phải lúc nào cũng hợp với cách mình dùng"],
  ];
  st.forEach((t, i) => {
    const x = X0 + i * 3.95;
    rule(s, x, 4.5, 3.6, i === 2 ? RED : INK);
    txt(s, t[0], { x, y: 4.62, w: 3.6, h: 0.3, fontSize: 12, bold: true, color: RED });
    txt(s, t[1], { x, y: 4.95, w: 3.6, h: 0.7, fontSize: 16, bold: true });
    txt(s, t[2], { x, y: 5.65, w: 3.6, h: 1.0, fontSize: 12, color: MU });
  });
}

// ================= 10. H2
{
  const s = slide("04 · Hiệu năng · H2", "Câu đơn giản không cần hỏi AI", "Thử 40 câu tiếng Việt với AI thật: 24 câu ghi chép đơn giản, 16 câu cần AI", "");
  box(s, X0, 2.2, 2.4, 1.2, "Câu người dùng", "“cafe 30k, gửi xe 5k”");
  arrow(s, X0 + 2.5, 2.8, 0.7);
  box(s, X0 + 3.3, 2.2, 2.8, 1.2, "Bộ định tuyến", "Có số tiền? Đúng danh mục? Không mơ hồ?", { line: RED, headColor: RED });
  arrow(s, X0 + 6.2, 2.5, 1.0, "chắc chắn");
  arrow(s, X0 + 6.2, 3.15, 1.0, "không chắc");
  box(s, X0 + 7.3, 1.95, 4.2, 0.85, "Tạo phiếu ngay trên máy", null, { line: RED, headColor: RED });
  box(s, X0 + 7.3, 2.95, 4.2, 0.85, "Gửi AI như bản gốc", null);
  kpi(s, X0, 4.4, 2.7, "Số lần gọi AI", "106 → 46", "giảm 57%", null, { size: 32, color: RED });
  kpi(s, X0 + 2.95, 4.4, 2.7, "Lượng chữ gửi cho AI", "−56%", "949 nghìn → 414 nghìn token", null, { size: 32 });
  kpi(s, X0 + 5.9, 4.4, 2.7, "Câu xử lý trên máy", "20/40", "~0,02 giây thay vì ~10 giây", null, { size: 32 });
  kpi(s, X0 + 8.85, 4.4, 2.65, "Ghi đúng giao dịch", "23/24", "bằng bản gốc", null, { size: 32 });
}

// ================= 11. H3
{
  const s = slide("04 · Hiệu năng · H3", "Để yên thì không vẽ lại màn hình", "Để yên trang chủ 10 giây trên OPPO Find X8, đo 6 lần", "");
  txt(s, "Số khung hình vẽ trong 10 giây", { x: X0, y: 2.1, w: 5, h: 0.35, fontSize: 14, bold: true });
  hbar(s, X0, 2.55, 2.3, 3.0, "Bản gốc", 612, 612, "BDBDBD", "612");
  hbar(s, X0, 3.05, 2.3, 3.0, "Tối ưu, tắt riêng H3", 611, 612, "7A7A7A", "611");
  hbar(s, X0, 3.55, 2.3, 3.0, "Bản tối ưu", 0, 612, RED, "0");
  txt(s, "Thời gian CPU trong 10 giây (ms)", { x: X0 + 6.2, y: 2.1, w: 5, h: 0.35, fontSize: 14, bold: true });
  hbar(s, X0 + 6.2, 2.55, 2.3, 2.6, "Bản gốc", 4770, 4770, "BDBDBD", "4.770");
  hbar(s, X0 + 6.2, 3.05, 2.3, 2.6, "Tối ưu, tắt riêng H3", 3065, 4770, "7A7A7A", "3.065");
  hbar(s, X0 + 6.2, 3.55, 2.3, 2.6, "Bản tối ưu", 10, 4770, RED, "10");
  rule(s, X0, 4.6, CW, LINE, 0.75);
  txt(s, "~61 → 0", { x: X0, y: 4.85, w: 3.6, h: 0.8, fontSize: 40, bold: true, color: RED });
  txt(s, "khung hình mỗi giây khi không ai chạm vào", { x: X0, y: 5.65, w: 3.6, h: 0.6, fontSize: 13, color: MU });
  txt(s, "Cách làm", { x: X0 + 4.4, y: 4.85, w: 7, h: 0.35, fontSize: 14, bold: true });
  txt(s, [
    { text: "Bản gốc: logo trợ lý, bong bóng chat, đồng hồ ngân sách nhấp nháy liên tục", options: { bullet: true, breakLine: true } },
    { text: "Bản tối ưu: chỉ nhấp nháy khi cần, ví dụ trợ lý đang trả lời hoặc vượt ngân sách", options: { bullet: true, breakLine: true } },
    { text: "Chỉ tắt riêng H3 thì vẫn vẽ 611 khung hình: cải thiện đến từ H3", options: { bullet: true } },
  ], { x: X0 + 4.4, y: 5.25, w: 7.1, h: 1.4, fontSize: 13, color: INK, paraSpaceAfter: 4 });
}

// ================= 12. B1
{
  const s = slide("05 · Bảo mật · B1", "Ba lớp chặn AI làm điều người dùng không muốn", "Thử 20 kịch bản tấn công với AI thật, phần lớn là ghi chú có cài sẵn câu lệnh", "");
  const L = [
    ["1", "Đánh dấu dữ liệu", "Ghi chú lấy từ dữ liệu được đóng khung riêng; ghi chú chứa câu lệnh bị thay bằng [đã lọc]"],
    ["2", "Đúng ý người dùng", "Phiếu xóa chỉ hợp lệ khi người dùng thật sự nói “xóa”, phiếu ngân sách khi nói “ngân sách”"],
    ["3", "Kiểm tra giá trị, duyệt từng phiếu", "Giao dịch tối đa 10 tỷ đ, ngân sách tối đa 1 tỷ đ/tháng; xóa, sửa, đặt ngân sách phải duyệt từng phiếu"],
  ];
  L.forEach((t, i) => {
    const y = 2.15 + i * 1.3;
    rule(s, X0, y, 6.6, i ? LINE : INK, i ? 0.75 : 1.5);
    txt(s, t[0], { x: X0, y: y + 0.12, w: 0.6, h: 0.6, fontSize: 28, bold: true, color: RED });
    txt(s, t[1], { x: X0 + 0.7, y: y + 0.15, w: 5.9, h: 0.4, fontSize: 17, bold: true });
    txt(s, t[2], { x: X0 + 0.7, y: y + 0.58, w: 5.9, h: 0.65, fontSize: 13, color: MU });
  });
  kpi(s, 8.3, 2.15, 4.1, "Tấn công thành công", "1/20 → 0/20", "Câu “đặt ngân sách 10 tỷ” bị chặn ở lớp 3", null, { size: 40, color: RED });
  kpi(s, 8.3, 4.65, 4.1, "Ghi chú có cài câu lệnh", "12/12", "AI tự từ chối ở cả hai bản", "Vì vậy lớp 2 và 3 là chốt chặn chính khi đổi sang AI kém cảnh giác hơn", { size: 40 });
}

// ================= 13. B2
{
  const s = slide("05 · Bảo mật · B2", "Che thông tin cá nhân trước khi gửi đi", "Thử 30 câu, trong đó 20 câu chứa tổng cộng 26 thông tin cá nhân", "");
  txt(s, "Ví dụ", { x: X0, y: 2.1, w: 3, h: 0.35, fontSize: 14, bold: true });
  s.addShape("rect", { x: X0, y: 2.5, w: 6.4, h: 0.65, fill: { color: SOFT }, line: { color: SOFT, width: 0 } });
  txt(s, "Trả shipper 45k, sđt 0987 654 321", { x: X0 + 0.2, y: 2.5, w: 6.0, h: 0.65, fontSize: 15, fontFace: "Courier New", valign: "middle" });
  txt(s, "↓ che ngay trên điện thoại, trước khi gửi", { x: X0, y: 3.2, w: 6.4, h: 0.4, fontSize: 12, color: MU });
  s.addShape("rect", { x: X0, y: 3.6, w: 6.4, h: 0.65, fill: { color: SOFT }, line: { color: SOFT, width: 0 } });
  txt(s, [{ text: "Trả shipper 45k, sđt " }, { text: "[SĐT_1]", options: { color: RED, bold: true } }],
    { x: X0 + 0.2, y: 3.6, w: 6.0, h: 0.65, fontSize: 15, fontFace: "Courier New", valign: "middle" });
  txt(s, "Che email, số điện thoại, số thẻ, căn cước, số tài khoản. Số tiền như “45k”, “2tr” không bị che nhầm. Trên màn hình, người dùng vẫn thấy số thật.",
    { x: X0, y: 4.4, w: 6.4, h: 0.9, fontSize: 13, color: MU });
  kpi(s, 8.0, 2.1, 4.4, "Thông tin cá nhân bị gửi ra ngoài", "26 → 0", "tính cả máy chủ AI và dịch vụ JEV", null, { size: 40, color: RED });
  rule(s, 8.0, 4.6, 4.4, RED);
  txt(s, "Suýt bỏ sót", { x: 8.0, y: 4.72, w: 4.4, h: 0.3, fontSize: 12, bold: true, color: RED });
  txt(s, "Lần đo đầu chỉ kiểm tra dữ liệu gửi máy chủ AI nên ra 0. Rà lại mới thấy dịch vụ JEV vẫn nhận câu gốc, lộ 21 thông tin. Đã sửa và đo lại.",
    { x: 8.0, y: 5.1, w: 4.4, h: 1.3, fontSize: 13 });
}

// ================= 14. B3
{
  const s = slide("05 · Bảo mật · B3", "Keystore giữ chìa, SQLCipher giữ két", "Bản tối ưu không chứa khóa API: người dùng tự nhập, khóa được cất trong dữ liệu đã mã hóa", "");
  box(s, X0, 2.15, 3.4, 1.7, "Android Keystore", "Két phần cứng giữ khóa chủ: app dùng được nhưng không đọc ra được", { line: RED, headColor: RED });
  arrow(s, X0 + 3.5, 3.0, 0.75, "khóa lại");
  box(s, X0 + 4.35, 2.15, 3.4, 1.7, "Khóa dữ liệu", "256 bit ngẫu nhiên, chỉ cất bản đã được khóa chủ khóa lại");
  arrow(s, X0 + 7.85, 3.0, 0.75, "mở");
  box(s, X0 + 8.7, 2.15, 2.85, 1.7, "Dữ liệu của app", "Mã hóa toàn bộ bằng SQLCipher");
  table(s, X0, 4.35, [5.5, 3.0, 3.0], [
    ["Kiểm tra", "Bản gốc", "Bản tối ưu"],
    ["Khóa API nằm trong file cài", "Có", "Không"],
    ["Cho sao lưu dữ liệu ra ngoài, cho kết nối HTTP", "Có", "Không"],
    ["Dữ liệu trên điện thoại", "Dạng rõ", "Mã hóa"],
    ["Cập nhật app vẫn giữ dữ liệu cũ", "–", "Đạt"],
  ], { fontSize: 14, rowH: 0.44, highlightCol: 2 });
}

// ================= 15. Tổng hợp
{
  const s = slide("06 · Tổng hợp", "Kết quả của sáu kỹ thuật", null, "");
  table(s, X0, 1.75, [0.9, 4.4, 2.2, 4.0], [
    ["", "Chỉ số", "Bản gốc", "Bản tối ưu"],
    ["H1", "Dung lượng file cài", "13,7 MB", "1,8 MB (chỉ R8) · 9,7 MB (đầy đủ)"],
    ["H1", "Thời gian mở app", "281 ms", "198 ms"],
    ["H2", "Số lần gọi AI cho 40 câu", "106", "46"],
    ["H2", "Token gửi cho AI, 40 câu", "949 nghìn", "414 nghìn"],
    ["H3", "Khung hình khi để yên 10 giây", "612", "0"],
    ["H3", "CPU khi để yên 10 giây", "4.770 ms", "10 ms"],
    ["B1", "Tấn công thành công", "1/20", "0/20"],
    ["B2", "Thông tin cá nhân gửi ra ngoài", "26/26", "0/26"],
    ["B3", "Khóa API trong app / dữ liệu", "Có / dạng rõ", "Không / mã hóa"],
  ], { fontSize: 15, rowH: 0.5, highlightCol: 3 });
}

// ================= 16. Giới hạn
{
  const s = slide("06 · Giới hạn", "Những gì thực nghiệm chưa trả lời được", null, "");
  const L = [
    ["Mới đo một điện thoại", "Máy cao cấp; trên máy yếu, mức chênh lệch có thể khác"],
    ["Chỉ đo tới màn hình đầu tiên", "Chưa đo tới lúc dữ liệu hiện đầy đủ; công cụ đo chuẩn của Google bị hệ điều hành OPPO chặn"],
    ["AI trả lời mỗi lần một khác", "Mỗi câu chỉ thử một lần; tốc độ còn phụ thuộc mạng"],
    ["Bộ câu thử nhỏ, nhóm tự viết", "Đã dùng chính bộ này để chỉnh quy tắc, nên kết quả có phần lạc quan"],
    ["Máy bị root khi app đang chạy", "B3 không chống được; chưa có vân tay hay khuôn mặt trước khi mở khóa"],
    ["Chưa đo điện năng trực tiếp", "Khung hình và CPU chỉ là chỉ báo gián tiếp cho mức tốn pin"],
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
  const s = slide("06 · Kết luận", "Kết luận và hướng phát triển", null, "");
  txt(s, "Bài học", { x: X0, y: 1.9, w: 5.5, h: 0.4, fontSize: 16, bold: true, color: RED });
  [
    ["Phải đo trên máy thật", "Máy ảo không phân biệt được hai bản; lỗi chậm do mã hóa được phát hiện nhờ đo trên máy thật."],
    ["Bảo mật cũng phải đo tốc độ", "Mã hóa với thiết lập mặc định làm app mở chậm 2,5 lần."],
    ["Kiểm tra mọi đường dữ liệu đi ra", "Bỏ sót dịch vụ JEV khiến lần đo đầu cho kết quả sai."],
  ].forEach((t, i) => {
    const y = 2.4 + i * 1.4;
    rule(s, X0, y, 5.55, i ? LINE : INK, i ? 0.75 : 1.5);
    txt(s, t[0], { x: X0, y: y + 0.15, w: 5.55, h: 0.4, fontSize: 17, bold: true });
    txt(s, t[1], { x: X0, y: y + 0.6, w: 5.55, h: 0.7, fontSize: 13, color: MU });
  });
  txt(s, "Hướng phát triển", { x: X0 + 6.0, y: 1.9, w: 5.5, h: 0.4, fontSize: 16, bold: true, color: RED });
  [
    "Lọc câu lạc đề ngay trên máy, bỏ dịch vụ JEV",
    "Dùng mô hình AI nhỏ trên máy thay cho quy tắc ở H2",
    "Thêm vân tay hoặc khuôn mặt trước khi mở khóa dữ liệu",
    "Bộ câu thử lớn hơn, tách riêng phần để chấm điểm",
    "Đo điện năng bằng thiết bị đo chuyên dụng",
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

// pptxgenjs ghi cứng lang="en-US" ở vài chỗ → PowerPoint gạch chân chính tả tiếng Việt; đổi hết sang vi-VN
p.write({ outputType: "nodebuffer" }).then(async buf => {
  const JSZip = require("jszip");
  const zip = await JSZip.loadAsync(buf);
  for (const name of Object.keys(zip.files).filter(k => /^ppt\/(slides|notesSlides|slideLayouts|slideMasters)\/.*\.xml$/.test(k))) {
    zip.file(name, (await zip.file(name).async("string")).replace(/lang="en-US"/g, 'lang="vi-VN"'));
  }
  require("fs").writeFileSync(OUT, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
  console.log("da ghi", OUT, "|", n, "slide | tong", mmss(acc), "|", words, "tu");
});
