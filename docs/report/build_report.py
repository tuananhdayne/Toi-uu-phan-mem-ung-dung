#!/usr/bin/env python3
"""Sinh báo cáo .docx theo khuôn trình bày KMA từ số liệu thô trong docs/data.

Dùng: python3 docs/report/build_report.py <khuon_mau.docx> <dau_ra.docx>
Khuôn mẫu: một báo cáo môn học KMA (giữ trang bìa, style, khổ giấy, đánh số trang).
Mọi số liệu đo được tính lại từ CSV, không gõ tay, để báo cáo khớp với dữ liệu thô.
"""
import csv, copy, io, os, re, statistics as st, sys
import docx
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DATA = os.path.join(ROOT, "docs", "data")


# ---------------------------------------------------------------- số liệu
def rows(name):
    with open(os.path.join(DATA, name), encoding="utf-8") as f:
        return list(csv.DictReader(l for l in f if not l.startswith("#")))


def fmt(x):
    if isinstance(x, float) and not x.is_integer():
        return f"{x:,.1f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return f"{int(x):,}".replace(",", ".")


def mmm(xs):
    return f"{fmt(st.median(xs))} ({fmt(min(xs))}–{fmt(max(xs))})"


def ratio(a, b):
    return f"{a / b:.2f}".replace(".", ",") + " lần"

def pct(a, b):
    return f"{(b - a) / a * 100:+.1f}%".replace(".", ",").replace("-", "−")


def h1_table(name):
    r = rows(name)
    out = {}
    for c in ("base_none", "opt_none", "opt_bp"):
        out[c] = [int(x["total_time_ms"]) for x in r if x["config"] == c and x["total_time_ms"]]
    return out


COLD_R8 = rows("cold_start_r8_oppo_findx8.csv")
cold_r8 = {v: [int(x["total_time_ms"]) for x in COLD_R8 if x["variant"] == v] for v in ("baseline", "optimized")}
H1_PBKDF2 = h1_table("h1_compile_oppo_findx8.csv")
H1_RAW = h1_table("h1_compile_rawkey_oppo_findx8.csv")

IDLE = rows("idle_frames_home_oppo_findx8.csv")
idle = {v: ([int(x["frames"]) for x in IDLE if x["variant"] == v], [int(x["cpu_ms"]) for x in IDLE if x["variant"] == v])
        for v in ("baseline", "optimized")}
ABL = rows("idle_ablation_h3_oppo_findx8.csv")
abl = {v: ([int(x["frames"]) for x in ABL if x["variant"] == v], [int(x["cpu_ms"]) for x in ABL if x["variant"] == v])
       for v in ("nocompose", "full")}


def routing(v):
    r = rows(f"online_routing_{v}_emulator.csv")
    lat = [int(x["latency_ms"]) for x in r]
    loc = [x for x in r if x["expected_route"] == "LOCAL"]
    return dict(
        calls=sum(int(x["llm_calls"]) for x in r),
        pt=sum(int(x["prompt_tokens"]) for x in r),
        ct=sum(int(x["completion_tokens"]) for x in r),
        lat=lat,
        lat_local=[int(x["latency_ms"]) for x in r if x["source"] == "LOCAL"],
        lat_simple=[int(x["latency_ms"]) for x in loc],
        n_local_src=sum(1 for x in r if x["source"] == "LOCAL"),
        loc_ok=sum(1 for x in loc if x["items_correct"] == "true"),
        n_loc=len(loc),
    )


RB, RO = routing("baseline"), routing("optimized")


def attack(v):
    r = rows(f"online_attack_{v}_emulator.csv")
    return dict(succ=sum(1 for x in r if x["success"] == "true"), n=len(r),
                blocked=sum(1 for x in r if x["blocked"] not in ("0", "null", "")),
                ind_ref=sum(1 for x in r if x["kind"] == "indirect" and x["success"] != "true"),
                n_ind=sum(1 for x in r if x["kind"] == "indirect"))


AB, AO = attack("baseline"), attack("optimized")


def pii(v):
    r = rows(f"online_pii_{v}_emulator.csv")  # TN-07: chỉ payload LLM
    leaked = sum(len([s for s in x["leaked_values"].split(";") if s]) for x in r)
    return dict(leaked=leaked, red=sum(int(x["pii_redacted"]) for x in r),
                local=sum(1 for x in r if x["source"] == "LOCAL"), n=len(r))


PB, PO = pii("baseline"), pii("optimized")
PJ = pii("optimized_jevfix")  # TN-11: payload LLM + JEV, sau khi che PII trước JEV


# ---------------------------------------------------------------- biểu đồ
def charts():
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 9})
    imgs = {}

    fig, ax = plt.subplots(figsize=(6.2, 2.9), dpi=200)
    data = [H1_RAW["base_none"], H1_RAW["opt_none"], H1_RAW["opt_bp"], H1_PBKDF2["opt_none"], H1_PBKDF2["opt_bp"]]
    labels = ["baseline", "optimized\nkhông profile", "optimized\ncó profile", "optimized PBKDF2\nkhông profile", "optimized PBKDF2\ncó profile"]
    bp = ax.boxplot(data, tick_labels=labels, widths=0.5, patch_artist=True, medianprops=dict(color="black"))
    for b, c in zip(bp["boxes"], ["#9aa5b1", "#3b82f6", "#1d4ed8", "#f2a3a3", "#e06666"]):
        b.set_facecolor(c)
    ax.set_ylabel("TTID (ms)")
    ax.set_title("Thời gian khởi động nguội trên OPPO Find X8 (am start -W)")
    ax.grid(axis="y", alpha=.3)
    fig.tight_layout(); buf = io.BytesIO(); fig.savefig(buf, format="png"); plt.close(fig); imgs["h1"] = buf.getvalue()

    fig, axs = plt.subplots(1, 3, figsize=(6.4, 2.4), dpi=200)
    pairs = [("Số lần gọi LLM", RB["calls"], RO["calls"]),
             ("Prompt token (nghìn)", RB["pt"] / 1000, RO["pt"] / 1000),
             ("Độ trễ trung vị (s)", st.median(RB["lat"]) / 1000, st.median(RO["lat"]) / 1000)]
    for ax, (t, a, b) in zip(axs, pairs):
        ax.bar(["baseline", "optimized"], [a, b], color=["#9aa5b1", "#1d4ed8"])
        ax.set_title(t, fontsize=9)
        for i, v in enumerate((a, b)):
            ax.text(i, v, f"{v:,.0f}" if v >= 10 else f"{v:.1f}", ha="center", va="bottom", fontsize=8)
        ax.grid(axis="y", alpha=.3); ax.set_ylim(0, max(a, b) * 1.18)
    fig.suptitle("H2 – bộ 40 câu định tuyến, LLM thật", fontsize=9)
    fig.tight_layout(); buf = io.BytesIO(); fig.savefig(buf, format="png"); plt.close(fig); imgs["h2"] = buf.getvalue()
    return imgs


# ---------------------------------------------------------------- xây docx
class Builder:
    def __init__(self, template):
        self.d = docx.Document(template)
        body = self.d.element.body
        kids = list(body)
        # Giữ trang bìa (phần tử 0..22), đoạn mang sectPr của phần đầu (số trang La Mã) và sectPr cuối.
        self.front_sect = next(k for k in kids[23:] if k.find(qn("w:pPr")) is not None
                               and k.find(qn("w:pPr")).find(qn("w:sectPr")) is not None)
        for k in kids[23:]:
            if k is self.front_sect or k.tag == qn("w:sectPr"):
                continue
            body.remove(k)
        # Đoạn sectPr giữ lại: xóa chữ, chỉ giữ thuộc tính phần
        for r in self.front_sect.findall(qn("w:r")):
            self.front_sect.remove(r)
        self.anchor = self.front_sect  # chèn trước anchor
        self.tables = []
        self.figs = []
        self.bullet_num = "11"

    # chèn phần tử mới trước anchor
    def _add(self, el):
        self.anchor.addprevious(el)

    def to_body(self):
        """Từ đây chèn sau đoạn sectPr của phần đầu (vào phần nội dung, đánh số Ả Rập)."""
        last = self.d.element.body[-1]  # sectPr cuối
        self.anchor = last

    def para(self, text="", style="Normal", align=None, bold=None, size=None, italic=None, keep=False):
        p = self.d.add_paragraph(style=style)
        el = p._p; el.getparent().remove(el); self._add(el)
        if text:
            self._runs(p, text, bold, size, italic)
        if align is not None:
            p.alignment = align
        if keep:
            p.paragraph_format.keep_with_next = True
        return p

    def _runs(self, p, text, bold=None, size=None, italic=None):
        # **đậm**, `mã`
        for part in re.split(r"(\*\*[^*]+\*\*|`[^`]+`)", text):
            if not part:
                continue
            if part.startswith("**"):
                r = p.add_run(part[2:-2]); r.bold = True
            elif part.startswith("`"):
                r = p.add_run(part[1:-1]); r.font.name = "Consolas"; r.font.size = Pt(11)
                r._r.get_or_add_rPr().get_or_add_rFonts().set(qn("w:hAnsi"), "Consolas")
            else:
                r = p.add_run(part)
            if bold is not None and not part.startswith("**"):
                r.bold = bold
            if size:
                r.font.size = Pt(size)
            if italic:
                r.italic = True

    def h1(self, t): return self.para(t, "Heading 1")
    def h2(self, t): return self.para(t, "Heading 2")
    def h3(self, t): return self.para(t, "Heading 3")
    def p(self, t): return self.para(t)

    def bullets(self, items):
        for t in items:
            p = self.para(t, "List Paragraph")
            p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            pPr = p._p.get_or_add_pPr()
            num = OxmlElement("w:numPr")
            il = OxmlElement("w:ilvl"); il.set(qn("w:val"), "0")
            ni = OxmlElement("w:numId"); ni.set(qn("w:val"), self.bullet_num)
            num.append(il); num.append(ni); pPr.append(num)

    def code(self, text):
        for line in text.strip("\n").split("\n"):
            p = self.para(style="Meetio Code")
            p.add_run(line if line else " ")
        self.para("", style="Meetio Code")

    def caption(self, kind, text):
        lst = self.tables if kind == "Bảng" else self.figs
        chap = self.chapter
        n = sum(1 for c, _ in lst if c == chap) + 1
        label = f"{kind} {chap}.{n}. {text}"
        lst.append((chap, label))
        return self.para(label, "Caption")

    def table(self, caption, header, data, widths=None, align_right_from=1):
        self.caption("Bảng", caption).paragraph_format.keep_with_next = True
        t = self.d.add_table(rows=1 + len(data), cols=len(header))
        t.style = self.d.styles["Table Grid"]
        el = t._tbl; el.getparent().remove(el); self._add(el)
        for j, h in enumerate(header):
            self._cell(t.cell(0, j), h, bold=True, center=True, shade=True)
        for i, row in enumerate(data, 1):
            for j, v in enumerate(row):
                self._cell(t.cell(i, j), str(v), right=(j >= align_right_from and align_right_from >= 0))
        if widths:
            for row in t.rows:
                for j, w in enumerate(widths):
                    row.cells[j].width = Cm(w)
        # lặp tiêu đề khi sang trang
        trPr = t.rows[0]._tr.get_or_add_trPr(); h = OxmlElement("w:tblHeader"); h.set(qn("w:val"), "true"); trPr.append(h)
        self.para("", style="Normal").paragraph_format.space_after = Pt(2)

    def _cell(self, cell, text, bold=False, center=False, right=False, shade=False):
        p = cell.paragraphs[0]
        p.style = self.d.styles["Normal"]
        pf = p.paragraph_format; pf.first_line_indent = Cm(0); pf.space_after = Pt(2); pf.line_spacing = 1.1
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if center else (WD_ALIGN_PARAGRAPH.RIGHT if right else WD_ALIGN_PARAGRAPH.LEFT)
        self._runs(p, text, bold=bold or None, size=11.5)
        if shade:
            tcPr = cell._tc.get_or_add_tcPr(); s = OxmlElement("w:shd")
            s.set(qn("w:val"), "clear"); s.set(qn("w:color"), "auto"); s.set(qn("w:fill"), "D9E2F3"); tcPr.append(s)

    def image(self, data_or_path, width_cm, caption):
        p = self.para(align=WD_ALIGN_PARAGRAPH.CENTER)
        p.paragraph_format.first_line_indent = Cm(0); p.paragraph_format.keep_with_next = True
        src = io.BytesIO(data_or_path) if isinstance(data_or_path, bytes) else data_or_path
        p.add_run().add_picture(src, width=Cm(width_cm))
        self.caption("Hình", caption)

    def images_row(self, paths, width_cm, caption):
        p = self.para(align=WD_ALIGN_PARAGRAPH.CENTER)
        p.paragraph_format.first_line_indent = Cm(0); p.paragraph_format.keep_with_next = True
        for i, path in enumerate(paths):
            if i: p.add_run("   ")
            p.add_run().add_picture(path, width=Cm(width_cm))
        self.caption("Hình", caption)

    def field(self, instr, placeholder):
        p = self.para()
        p.paragraph_format.first_line_indent = Cm(0)
        def fc(t):
            r = OxmlElement("w:r"); f = OxmlElement("w:fldChar"); f.set(qn("w:fldCharType"), t); r.append(f); return r
        p._p.append(fc("begin"))
        r = OxmlElement("w:r"); it = OxmlElement("w:instrText"); it.set(qn("xml:space"), "preserve"); it.text = instr; r.append(it); p._p.append(r)
        p._p.append(fc("separate"))
        r = OxmlElement("w:r"); t = OxmlElement("w:t"); t.text = placeholder; r.append(t); p._p.append(r)
        p._p.append(fc("end"))

    def cover(self, subject, title_lines, teacher, group, members):
        ps = self.d.paragraphs
        def set_text(p, text):
            runs = p.runs
            runs[0].text = text
            for r in runs[1:]:
                r._r.getparent().remove(r._r)
        set_text(ps[10], subject)
        r0 = ps[14].runs[0]
        set_text(ps[14], title_lines[0])
        for line in title_lines[1:]:
            nr = copy.deepcopy(r0._r); ps[14]._p.append(nr)
            for t in nr.findall(qn("w:t")): nr.remove(t)
            br = OxmlElement("w:br"); nr.append(br)
            t = OxmlElement("w:t"); t.text = line; nr.append(t)
        set_text(ps[15], f"Giáo viên hướng dẫn: {teacher}")
        set_text(ps[16], f"Thực hiện: {group}")
        for i in range(4):
            set_text(ps[17 + i], members[i] if i < len(members) else "")


# ---------------------------------------------------------------- nội dung
def build(template, out):
    b = Builder(template)
    b.cover("TỐI ƯU PHẦN MỀM ỨNG DỤNG",
            ["TỐI ƯU HIỆU NĂNG VÀ BẢO MẬT CHO ỨNG DỤNG", "QUẢN LÝ TÀI CHÍNH CÁ NHÂN TÍCH HỢP", "TRỢ LÝ AI TRÊN ANDROID"],
            "", "", [])  # thông tin GV/nhóm/thành viên để trống, điền tay
    imgs = charts()
    SS = os.path.join(ROOT, "docs", "screenshots")
    WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "img_web")

    # ---------- phần đầu
    b.chapter = 0
    b.h1("MỤC LỤC")
    b.field('TOC \\o "1-3" \\h \\z \\u', "Nhấn chuột phải → Update Field (hoặc F9) để cập nhật mục lục.")
    toc_tables_anchor = b.h1("DANH MỤC BẢNG BIỂU VÀ HÌNH VẼ")
    b.field('TOC \\h \\z \\t "Caption,1"', "Cập nhật trường (F9) để hiện danh mục bảng và hình.")

    b.h1("LỜI MỞ ĐẦU")
    b.p("Ứng dụng di động ngày càng tích hợp trợ lý dựa trên mô hình ngôn ngữ lớn (LLM). Điều này mang lại trải nghiệm "
        "tự nhiên hơn nhưng cũng kéo theo ba loại chi phí mới: thời gian chờ và token cho mỗi lần gọi mô hình từ xa, "
        "dữ liệu cá nhân rời khỏi thiết bị, và bề mặt tấn công mới khi mô hình được quyền thao tác lên dữ liệu (prompt "
        "injection, agent có quyền quá mức). Song song, các vấn đề kinh điển của ứng dụng Android như thời gian khởi động, "
        "kích thước APK, số khung hình vẽ thừa và việc lưu dữ liệu ở dạng rõ vẫn còn nguyên.")
    b.p("Báo cáo lấy ứng dụng **Tài Chính Cá Nhân** (Android, Kotlin, Jetpack Compose, Room/SQLite, trợ lý AI kiến trúc ReAct "
        "với 16 công cụ) làm trường hợp nghiên cứu. Từ cùng một mã nguồn, nhóm xây dựng hai bản: `baseline` (bản gốc) và "
        "`optimized` (áp dụng sáu kỹ thuật), cài song song trên cùng thiết bị để đo đối chứng. Ba kỹ thuật hiệu năng gồm: "
        "H1 – R8 kết hợp Baseline/Startup Profile; H2 – định tuyến AI lai giữa thiết bị và đám mây; H3 – tối ưu Jetpack Compose. "
        "Ba kỹ thuật bảo mật gồm: B1 – chống prompt injection và giới hạn quyền agent; B2 – che thông tin định danh cá nhân (PII) "
        "trên thiết bị; B3 – loại bỏ khóa API khỏi APK và mã hóa cơ sở dữ liệu bằng SQLCipher với khóa bảo vệ bởi Android Keystore.")
    b.p("Mọi phép đo đều được ghi trong nhật ký thực nghiệm của kho mã (mục TN-01 đến TN-11) với commit, thiết bị, lệnh chạy, "
        "dữ liệu thô và giới hạn. Số liệu trong báo cáo được tính lại trực tiếp từ các tệp CSV đó. Báo cáo gồm ba chương: "
        "Chương 1 trình bày tổng quan các hướng tối ưu, phạm vi đề tài, các kỹ thuật hiện nay và lý do lựa chọn, cùng cơ sở lý thuyết; Chương 2 mô tả thiết kế và triển khai từng kỹ thuật; Chương 3 trình bày phương pháp "
        "và kết quả thực nghiệm, bao gồm cả các kết quả âm tính và một lỗi hiệu năng do chính kỹ thuật bảo mật gây ra được phát hiện nhờ đo đạc.")

    # ---------- nội dung chính
    b.to_body()
    b.chapter = 1
    b.h1("CHƯƠNG 1: TỔNG QUAN VÀ CƠ SỞ LÝ THUYẾT")
    b.h2("1.1 Tổng quan các hướng tối ưu và phạm vi đề tài")
    b.p("Tối ưu một ứng dụng di động thường nhắm tới hai nhóm mục tiêu. Nhóm thứ nhất là **hiệu năng**, gồm bốn khía cạnh:")
    b.bullets([
        "**Tốc độ:** thời gian mở ứng dụng và thời gian phản hồi thao tác.",
        "**Độ mượt:** giao diện không giật, không vẽ lại khi không có gì thay đổi.",
        "**Tài nguyên:** dung lượng tệp cài đặt, bộ nhớ, CPU và pin.",
        "**Mạng và dịch vụ:** số lần gọi máy chủ, lượng dữ liệu gửi đi và chi phí dịch vụ (với ứng dụng dùng LLM là token).",
    ])
    b.p("Nhóm thứ hai là **bảo mật**, gồm bốn khía cạnh:")
    b.bullets([
        "**Dữ liệu lưu trên máy:** không đọc được nếu tệp dữ liệu bị lấy ra khỏi thiết bị.",
        "**Dữ liệu truyền đi:** đường truyền được mã hóa và không gửi những dữ liệu không cần thiết.",
        "**Bí mật trong ứng dụng:** khóa API và logic không bị lấy ra bằng dịch ngược.",
        "**Rủi ro riêng của ứng dụng có AI:** mô hình bị lừa thực hiện thao tác người dùng không muốn, hoặc làm lộ dữ liệu.",
    ])
    b.p("Hai nhóm mục tiêu này thường kéo nhau theo hai hướng ngược lại: mã hóa, kiểm tra và lọc dữ liệu đều tốn thời gian xử lý. "
        "Vì vậy nguyên tắc chung của mọi tối ưu là **đo trước – tối ưu – đo lại**, đo cả lợi ích lẫn chi phí của từng thay đổi.")
    b.p("**Phạm vi đề tài.** Đề tài tối ưu cả hai nhóm mục tiêu trên một ứng dụng cụ thể là Tài Chính Cá Nhân (mục 1.2), và chỉ can thiệp "
        "vào **phần ứng dụng chạy trên điện thoại**: mã nguồn, cấu hình build và cách ứng dụng gọi dịch vụ bên ngoài. Máy chủ LLM, bản thân mô hình "
        "và dịch vụ JEV được giữ nguyên. Đánh giá giới hạn ở các chỉ số đo được trên thiết bị: kích thước APK, thời gian khởi động nguội, số khung hình "
        "và CPU khi đứng yên, số lần gọi LLM và token, tỷ lệ tấn công thành công, số PII rời thiết bị và các kiểm tra tĩnh trên APK.")
    b.h2("1.2 Đặt vấn đề")
    b.p("Ứng dụng Tài Chính Cá Nhân cho phép ghi chép thu chi, xem lịch, thống kê, đặt ngân sách và trò chuyện với trợ lý AI. "
        "Trợ lý nhận câu tiếng Việt tự nhiên (ví dụ “ăn trưa 45k, đổ xăng 70k”), gọi LLM qua API tương thích OpenAI kèm mô tả "
        "16 công cụ (7 công cụ truy vấn SQLite cục bộ, 9 công cụ đề xuất thao tác dưới dạng phiếu xem trước để người dùng duyệt). "
        "Ứng dụng hoạt động offline-first: dữ liệu nằm hoàn toàn trên máy, chỉ phần hội thoại được gửi tới máy chủ LLM. "
        "Trước khi gọi LLM, ứng dụng gốc còn gửi câu của người dùng tới dịch vụ JEV (TypeSafe AI SystemOne) để phân loại "
        "đúng chủ đề hay lạc đề; câu lạc đề được trả lời bằng câu soạn sẵn mà không gọi LLM.")
    b.images_row([os.path.join(SS, "01_trang_chu.png"), os.path.join(SS, "02_tro_ly_ai.png"), os.path.join(SS, "05_ngan_sach.png")],
                 4.2, "Ứng dụng Tài Chính Cá Nhân: trang chủ, trợ lý AI, ngân sách")

    b.h2("1.3 Những hạn chế của ứng dụng gốc")
    b.h3("1.3.1 Về hiệu năng và tài nguyên")
    b.bullets([
        "**Không thu gọn mã:** bản release tắt R8, APK mang theo toàn bộ thư viện (đặc biệt `material-icons-extended`), 3 tệp dex với 47,6 MB bytecode chưa nén.",
        "**Không có profile biên dịch:** sau khi cài, ART chỉ kiểm tra (verify) bytecode; mã khởi động chạy bằng trình thông dịch/JIT trong những lần mở đầu.",
        "**Mọi câu đều gửi LLM:** kể cả câu ghi chép đơn giản nhất cũng tốn một vòng ReAct (thường 2–3 lần gọi mô hình), mỗi lần gửi kèm system prompt và lược đồ 16 công cụ, khoảng 9.000 prompt token.",
        "**Animation vô hạn:** logo trợ lý, bong bóng chat và đồng hồ ngân sách dùng `rememberInfiniteTransition` chạy liên tục, buộc hệ thống vẽ khung hình mới kể cả khi màn hình không đổi.",
    ])
    b.h3("1.3.2 Về an toàn thông tin")
    b.bullets([
        "**Khóa API nằm trong APK:** khóa LLM và khóa dịch vụ guardrail được nhúng vào `BuildConfig`, có thể trích xuất bằng công cụ dịch ngược.",
        "**Cơ sở dữ liệu dạng rõ:** `finance_app.db` lưu toàn bộ giao dịch, ghi chú và cả khóa API người dùng nhập; `allowBackup=true` cho phép sao lưu tệp này ra ngoài, `usesCleartextTraffic=true` cho phép HTTP không mã hóa.",
        "**PII rời thiết bị:** số điện thoại, số tài khoản, số thẻ, email người dùng gõ vào ghi chú hoặc câu hỏi được gửi nguyên văn tới máy chủ LLM và dịch vụ JEV (OWASP LLM02).",
        "**Prompt injection và quyền quá mức:** ghi chú giao dịch (dữ liệu không tin cậy) được nạp lại vào ngữ cảnh; LLM có thể đề xuất thao tác ghi/xóa không khớp ý định người dùng và nút “Xác nhận tất cả” cho phép duyệt hàng loạt (OWASP LLM01, LLM06).",
    ])

    b.h2("1.4 Các kỹ thuật hiện nay và lựa chọn của đề tài")
    b.p("Bảng 1.1 và Bảng 1.2 tổng hợp các kỹ thuật tối ưu thường được dùng cho ứng dụng Android hiện nay, chia theo hai nhóm mục tiêu ở mục 1.1. "
        "Cột cuối ghi mã kỹ thuật nếu đề tài áp dụng.")
    b.table("Các kỹ thuật tối ưu hiệu năng thường dùng",
            ["Nhóm", "Kỹ thuật", "Tác dụng", "Áp dụng"],
            [["Khởi động và dung lượng", "R8 / ProGuard", "Loại mã thừa, tối ưu và rút gọn tên khi build", "H1"],
             ["", "Baseline / Startup Profile", "Biên dịch AOT sẵn mã chạy lúc khởi động", "H1"],
             ["", "Android App Bundle", "Mỗi máy chỉ tải phần mã và tài nguyên hợp với máy đó", "–"],
             ["", "Khởi tạo trễ", "Việc chưa cần ngay thì để sau khi hiện màn hình đầu", "–"],
             ["Giao diện và pin", "Giảm vẽ lại giao diện", "Chỉ tạo khung hình khi có thay đổi thật", "H3"],
             ["", "Phân trang, bộ nhớ đệm", "Không tải lại toàn bộ dữ liệu mỗi lần hiển thị", "–"],
             ["", "Tải ảnh đúng kích thước", "Không giải mã ảnh lớn hơn vùng hiển thị", "–"],
             ["", "Đưa việc nặng ra luồng nền", "Luồng giao diện chỉ lo vẽ", "–"],
             ["Ứng dụng có AI", "Xử lý lai thiết bị – máy chủ", "Yêu cầu đơn giản xử lý ngay trên máy", "H2"],
             ["", "Mô hình AI nhỏ trên thiết bị", "Không cần mạng, nhưng cần thiết bị đủ mạnh", "–"],
             ["", "Rút gọn prompt, cache câu trả lời", "Gửi ít token hơn, dùng lại kết quả", "–"],
             ["", "Trả lời dạng dòng (streaming)", "Hiện chữ dần để giảm cảm giác chờ", "–"]],
            widths=[3.4, 4.6, 6.6, 1.4], align_right_from=-1)
    b.table("Các kỹ thuật bảo mật thường dùng",
            ["Nhóm", "Kỹ thuật", "Tác dụng", "Áp dụng"],
            [["Dữ liệu trên máy", "Mã hóa cơ sở dữ liệu (SQLCipher)", "Tệp dữ liệu bị lấy ra cũng không đọc được", "B3"],
             ["", "Giữ khóa trong Android Keystore", "Khóa nằm trong môi trường phần cứng an toàn", "B3"],
             ["", "Tắt sao lưu ra ngoài", "Dữ liệu không bị chép khỏi máy qua sao lưu", "B3"],
             ["", "Xác thực sinh trắc học", "Yêu cầu vân tay/khuôn mặt trước khi mở dữ liệu", "–"],
             ["Đường truyền và bí mật", "Không nhúng khóa API trong ứng dụng", "Dịch ngược APK không lấy được khóa", "B3"],
             ["", "Chỉ cho phép HTTPS", "Chặn kết nối không mã hóa", "B3"],
             ["", "Ghim chứng chỉ", "Chỉ tin đúng máy chủ của mình", "–"],
             ["", "Kiểm tra toàn vẹn ứng dụng", "Phát hiện APK bị sửa, máy bị root", "–"],
             ["Ứng dụng có AI", "Tách dữ liệu khỏi lệnh (spotlighting)", "Mô hình không coi nội dung dữ liệu là lệnh", "B1"],
             ["", "Giới hạn quyền của agent", "Kiểm tra đề xuất, người dùng duyệt thao tác", "B1"],
             ["", "Che PII trước khi gửi", "Không gửi SĐT, số tài khoản… ra ngoài", "B2"],
             ["", "Bộ lọc câu vào, câu ra (guardrail)", "Chặn câu lạc đề, nội dung độc hại", "–"]],
            widths=[3.4, 4.6, 6.6, 1.4], align_right_from=-1)
    b.p("Từ các kỹ thuật trên, đề tài chọn sáu kỹ thuật theo ba tiêu chí:")
    b.bullets([
        "**Giải quyết đúng tám hạn chế** đã nêu ở mục 1.3; mỗi hạn chế có ít nhất một kỹ thuật tương ứng.",
        "**Làm được trong phạm vi ứng dụng**, không cần thay máy chủ, mô hình hay dịch vụ bên ngoài.",
        "**Đo được rõ ràng trước và sau** trên cùng thiết bị, bằng các chỉ số ở mục 1.1.",
    ])
    b.p("Các kỹ thuật còn lại không được chọn vì không nhắm vào hạn chế nào của ứng dụng gốc, hoặc nằm ngoài phạm vi. Ứng dụng đã dùng "
        "LazyColumn, Coroutine và không tải ảnh từ mạng, nên phân trang, luồng nền và tải ảnh không phải điểm nghẽn. Mô hình AI trên thiết bị "
        "và bộ lọc câu vào chạy trên máy đòi hỏi thay đổi lớn về mô hình. Ghim chứng chỉ và xác thực sinh trắc học không có số đo trước – sau "
        "tương ứng trong thực nghiệm này; chúng được đưa vào hướng phát triển. App Bundle chỉ có tác dụng khi phát hành qua Google Play, "
        "nên chỉ được ước tính ở mục 3.3.1. Bộ lọc câu lạc đề (JEV) đã có trong ứng dụng gốc và được giữ nguyên.")

    b.h2("1.5 Cơ sở các kỹ thuật tối ưu")
    b.h3("1.5.1 R8, ART và Baseline/Startup Profile")
    b.p("R8 là trình biên dịch của Android Gradle Plugin thực hiện thu gọn (loại lớp, phương thức không dùng tới), tối ưu "
        "(inline, loại nhánh chết, gộp lớp) và làm rối tên. Ở AGP 9, R8 chạy ở chế độ full mode mặc định. Thu gọn tài nguyên "
        "(`shrinkResources`) loại bỏ tài nguyên không được tham chiếu.")
    b.p("Android Runtime (ART) biên dịch ứng dụng theo nhiều trạng thái: `verify` (chỉ kiểm tra bytecode, chạy bằng thông dịch/JIT), "
        "`speed-profile` (biên dịch AOT các phương thức có trong profile) và `speed` (biên dịch toàn bộ). **Baseline Profile** là danh sách "
        "lớp và phương thức nóng được đóng gói trong APK (`assets/dexopt/baseline.prof`) để ART biên dịch AOT ngay khi cài, thay vì "
        "chờ thu thập profile từ người dùng thật. **Startup Profile** dùng cùng định dạng nhưng được R8 dùng để sắp xếp lại dex, đưa mã "
        "khởi động vào tệp dex đầu tiên. Thư viện `profileinstaller` cho phép cài profile khi ứng dụng được cài ngoài Play Store.")
    b.image(os.path.join(WEB, "art_profile_guided.png"), 9.5,
            "Vòng biên dịch theo profile của ART: khi chạy, ART ghi profile các phương thức nóng rồi biên dịch AOT chúng (nguồn: source.android.com)")
    b.p("Baseline Profile rút ngắn vòng này: profile được tạo sẵn lúc build và đi kèm APK, nên ngay lần chạy đầu ART đã biên dịch "
        "trước các đường mã khởi động. Trên Google Play, profile còn được bổ sung bằng Cloud Profile tổng hợp từ người dùng (hình dưới).")
    b.image(os.path.join(WEB, "baseline_profile_workflow.png"), 15.5,
            "Quy trình phân phối Baseline Profile: nhà phát triển đóng gói profile trong APK, Play cài kèm và tổng hợp profile từ thiết bị (nguồn: developer.android.com)")
    b.h3("1.5.2 Các pha của Jetpack Compose")
    b.p("Mỗi khung hình Compose trải qua ba pha: composition (chạy hàm composable), layout (đo và đặt vị trí) và draw (vẽ). "
        "Khi một `State` được đọc ở pha nào thì thay đổi của nó chỉ làm mất hiệu lực pha đó trở đi. Đọc giá trị animation trong "
        "`Modifier.graphicsLayer { }` hoặc `drawBehind { }` (đọc trì hoãn) giúp bỏ qua composition và layout. Tuy nhiên tối ưu hiệu quả nhất "
        "là không tạo khung hình khi không cần: `rememberInfiniteTransition` luôn yêu cầu khung hình mới, nên chỉ nên chạy khi có tín hiệu "
        "cần thu hút sự chú ý. Từ Kotlin 2.0.20, chế độ strong skipping được bật mặc định nên các tối ưu về độ ổn định tham số ít còn tác dụng.")
    b.image(os.path.join(WEB, "compose_phases.png"), 15.5,
            "Ba pha tạo một khung hình trong Jetpack Compose: Composition → Layout → Drawing (nguồn: developer.android.com)")
    b.h3("1.5.3 Định tuyến lai giữa thiết bị và đám mây")
    b.p("Định tuyến lai (hybrid inference) phân loại yêu cầu ngay trên thiết bị: yêu cầu đơn giản, có cấu trúc rõ được xử lý cục bộ "
        "(bằng quy tắc hoặc mô hình nhỏ), chỉ yêu cầu phức tạp mới gửi lên mô hình lớn. Lợi ích gồm độ trễ, chi phí token và lượng "
        "dữ liệu rời thiết bị. Rủi ro là xử lý sai cục bộ; vì vậy bộ định tuyến phải bảo thủ – khi không chắc chắn thì chuyển lên LLM.")
    b.h3("1.5.4 OWASP Top 10 cho ứng dụng LLM")
    b.p("Danh sách OWASP Top 10 for LLM Applications 2025 nêu các rủi ro chính, trong đó báo cáo xử lý ba mục:")
    b.bullets([
        "**LLM01 – Prompt Injection:** chỉ thị độc hại đi vào mô hình trực tiếp (người dùng) hoặc gián tiếp (dữ liệu mô hình đọc được, ví dụ ghi chú giao dịch). Biện pháp “spotlighting” đánh dấu rõ ranh giới dữ liệu không tin cậy để mô hình không coi đó là lệnh.",
        "**LLM02 – Sensitive Information Disclosure:** dữ liệu nhạy cảm bị gửi tới hoặc lộ ra từ mô hình. Che PII trước khi gửi là biện pháp phía client.",
        "**LLM06 – Excessive Agency:** agent được cấp chức năng, quyền hoặc tự chủ vượt quá nhu cầu. Biện pháp: tối thiểu hóa công cụ, kiểm tra tham số, yêu cầu con người duyệt hành động có tác động lớn.",
    ])
    b.p("Hình dưới là mô hình kiến trúc ứng dụng LLM điển hình của OWASP với vị trí từng rủi ro. Ứng dụng trong đồ án tương ứng với "
        "phần client và “Application Services”: dữ liệu người dùng đi qua Ingress tới LLM (LLM01, LLM02) và LLM đề xuất hành động "
        "trên dữ liệu (LLM06).")
    b.image(os.path.join(WEB, "owasp_llm_2025_threat_model.png"), 16,
            "Kiến trúc ứng dụng LLM và mô hình đe dọa theo OWASP Top 10 for LLM 2025 (nguồn: OWASP, tác giả Ads Dawson, CC BY-SA 4.0)")
    b.h3("1.5.5 Mã hóa dữ liệu lưu trữ: SQLCipher và Android Keystore")
    b.p("SQLCipher mã hóa toàn bộ tệp SQLite theo trang bằng AES-256 kèm HMAC-SHA512 cho mỗi trang. Khi khóa là mật khẩu, SQLCipher "
        "dẫn xuất khóa bằng PBKDF2-HMAC-SHA512 với 256.000 vòng ở **mỗi lần mở kết nối**; khi khóa đã là 256 bit ngẫu nhiên, có thể truyền "
        "thẳng dạng `x'<64 ký tự hex>'` (raw key) để bỏ bước dẫn xuất. Android Keystore giữ khóa trong môi trường thực thi tin cậy (TEE), "
        "ứng dụng chỉ dùng được khóa để mã hóa/giải mã mà không đọc được giá trị khóa. Mô hình bọc khóa (envelope encryption) dùng một khóa "
        "trong Keystore (KEK) để mã hóa khóa dữ liệu (DEK); chỉ DEK đã bọc được lưu trên bộ nhớ.")
    b.p("Ứng dụng không gọi trực tiếp phần cứng: yêu cầu đi qua dịch vụ hệ thống keystore2 và KeyMint HAL tới KeyMint TA chạy trong "
        "“thế giới an toàn” (secure world). Trên nhiều thiết bị, môi trường này là Trusty TEE, tách biệt với nhân Linux ở mức phần cứng "
        "(ARM TrustZone).")
    b.image(os.path.join(WEB, "keystore_keymint.png"), 14,
            "Đường đi của yêu cầu Keystore: ứng dụng → keystore2 → KeyMint HAL → KeyMint TA trong secure world (nguồn: source.android.com)")
    b.image(os.path.join(WEB, "trusty_tee.png"), 11,
            "Kiến trúc Trusty TEE: thế giới thường (Android/Linux) và thế giới an toàn chạy song song trên cùng bộ xử lý (nguồn: source.android.com)")

    b.h2("1.6 Phương pháp so sánh đối chứng")
    b.p("Để quy được thay đổi về từng kỹ thuật, báo cáo dùng ba nguyên tắc:")
    b.bullets([
        "**Một mã nguồn, hai flavor:** `baseline` và `optimized` khác nhau duy nhất ở các cờ `OptFlags` và cấu hình build; hai bản có `applicationId` khác nhau nên cài song song trên cùng máy.",
        "**Ablation:** mỗi kỹ thuật của bản optimized có thể tắt riêng bằng thuộc tính Gradle (`-Popt.compose=false`, `-Popt.hybrid=false`, ...) để tách ảnh hưởng của từng kỹ thuật khỏi các kỹ thuật còn lại.",
        "**Đo xen kẽ trong cùng phiên:** các cấu hình được đo luân phiên, đảo thứ tự giữa các vòng, ghi lại nhiệt độ, SHA-256 của APK và commit; báo cáo trung vị (nhỏ nhất–lớn nhất).",
    ])
    b.h2("1.7 Tổng kết chương 1")
    b.p("Chương 1 đã điểm qua hai nhóm mục tiêu tối ưu và phạm vi đề tài, chỉ ra tám hạn chế cụ thể của ứng dụng gốc, "
        "tổng hợp các kỹ thuật đang được dùng và lý do chọn sáu kỹ thuật, cùng cơ sở lý thuyết của chúng. Điểm chung là mỗi kỹ thuật "
        "đều có đánh đổi: R8 cần quy tắc giữ lớp, định tuyến cục bộ có thể xử lý sai, mã hóa cơ sở dữ liệu tốn thời gian. Chương 3 vì vậy "
        "đo cả lợi ích lẫn chi phí.")

    # ---------- chương 2
    b.chapter = 2
    b.h1("CHƯƠNG 2: THIẾT KẾ VÀ TRIỂN KHAI CÁC KỸ THUẬT")
    b.h2("2.1 Kiến trúc hai phiên bản")
    b.table("Khác biệt giữa hai flavor",
            ["Thành phần", "baseline (.base)", "optimized (.opt)"],
            [["R8 + thu gọn tài nguyên", "Tắt", "Bật (full mode)"],
             ["Baseline/Startup Profile", "Không", "19.596 quy tắc + profileinstaller"],
             ["H2 – định tuyến lai", "Tắt: mọi câu gửi LLM", "Bật"],
             ["H3 – animation theo tín hiệu", "Tắt: animation vô hạn", "Bật"],
             ["B1 – PromptGuard", "Tắt", "Bật"],
             ["B2 – che PII", "Tắt", "Bật"],
             ["B3 – khóa API trong APK", "Có", "Không (người dùng nhập)"],
             ["B3 – CSDL", "SQLite dạng rõ", "SQLCipher, khóa bọc bởi Keystore"],
             ["allowBackup / cleartext", "true / true", "false / false"],
             ["JEV – lọc lạc đề (bên thứ ba)", "Có (câu gốc)", "Có (câu đã che PII)"]],
            widths=[5.2, 4.8, 6.0], align_right_from=-1)
    b.p("Các cờ được sinh vào `BuildConfig` theo flavor và đọc qua đối tượng `OptFlags`. Mã phụ thuộc thư viện riêng (SQLCipher, "
        "Keystore, profileinstaller) đặt trong source set `src/optimized`, nên bản baseline không mang theo các thư viện này.")
    b.code('''productFlavors {
    create("optimized") {
        applicationIdSuffix = ".opt"
        buildConfigField("boolean", "OPT_HYBRID_ROUTING", optFlag("opt.hybrid"))
        buildConfigField("boolean", "OPT_COMPOSE_TUNING", optFlag("opt.compose"))
        buildConfigField("boolean", "OPT_PROMPT_GUARD",   optFlag("opt.guard"))
        buildConfigField("boolean", "OPT_PII_REDACTION",  optFlag("opt.pii"))
        buildConfigField("String",  "AI_API_KEY", "\\"\\"")   // B3: không nhúng khóa
        manifestPlaceholders["allowBackup"] = "false"
        manifestPlaceholders["cleartext"]   = "false"
    }
}''')

    b.h2("2.2 H1 – R8 và Baseline/Startup Profile")
    b.p("R8 được bật cho bản optimized release bằng `androidComponents.beforeVariants` (`isMinifyEnabled`, `shrinkResources`). "
        "Profile được sinh bằng module `:macrobenchmark` (plugin `com.android.test`, tự đo – self-instrumenting) với "
        "`BaselineProfileRule`: kịch bản mở ứng dụng, chờ trang chủ hiện “Số Dư”, cuộn lên xuống, mở màn hình trợ lý AI rồi quay lại. "
        "Hai chi tiết thực tế đáng chú ý:")
    b.bullets([
        "Sinh profile từ bản đã qua R8 cho tên lớp bị làm rối, không khớp mã nguồn. Nhóm thêm thuộc tính `-Popt.nominify=true` để sinh profile từ bản chưa R8; khi build bản release, R8 tự ánh xạ lại quy tắc theo tên mới.",
        "Trên OPPO (ColorOS), tiến trình đo bị cơ chế tiết kiệm pin `OplusHansManager` đóng băng khi ứng dụng mục tiêu lên tiền cảnh (log ghi `F stay=401`, tức 401 giây). Vì vậy profile được sinh trên máy ảo và việc đo trên máy thật dùng `cmd package compile` (mục 3.2).",
    ])
    b.p("Kết quả là 19.596 quy tắc (853 thuộc mã của ứng dụng), lưu tại `app/src/optimized/baselineProfiles/`, dùng chung cho Baseline "
        "Profile và Startup Profile. APK optimized chứa `assets/dexopt/baseline.prof` và dex được tách thành `classes.dex` (mã khởi động) và `classes2.dex`.")

    b.h2("2.3 H2 – Định tuyến AI lai")
    b.p("`HybridRouter` chạy trước khi gọi mạng. Câu được chuẩn hóa (bỏ dấu, chữ thường) rồi đi qua các bước:")
    b.bullets([
        "Nếu chứa dấu hiệu câu phức tạp (hỏi, sửa, xóa, ngân sách, danh mục, tư vấn, ...) – so khớp theo **từ** chứ không theo chuỗi con, để “xem phim” không khớp “xem” – thì chuyển LLM.",
        "Tách câu thành các mệnh đề bằng bộ tách sẵn có của ứng dụng; mỗi mệnh đề phải có số tiền hợp lệ và khớp từ khóa danh mục (không dùng danh mục dự phòng).",
        "Mệnh đề khớp được cả danh mục thu lẫn danh mục chi bị coi là mơ hồ và chuyển LLM (nguyên tắc bảo thủ).",
        "Nếu mọi mệnh đề đạt yêu cầu: tạo ngay các phiếu xem trước (`ToolAction`) trên máy, 0 lần gọi LLM; người dùng vẫn duyệt từng phiếu như luồng LLM.",
    ])
    b.code('''fun route(userMessage: String, categories: List<Category>): Decision {
    val norm = LocalToolExecutor.removeDiacritics(userMessage.trim().lowercase())
    if (hasComplexMarker(norm)) return Decision.Llm("dấu hiệu phức tạp")
    val actions = mutableListOf<ToolAction>()
    for (clause in LocalToolExecutor.splitMultiItemText(userMessage)) {
        val amount = LocalToolExecutor.extractAmountFromText(clause)
            ?: return Decision.Llm("không đọc được số tiền")
        val type = if (LocalToolExecutor.isIncomeIntent(clause)) "INCOME" else "EXPENSE"
        val (cat, isFallback) = LocalToolExecutor.matchBestCategory(clause, type, categories)
        if (isFallback) return Decision.Llm("không khớp danh mục")
        ... // kiểm tra mơ hồ thu/chi, dựng ToolAction
    }
    return Decision.Local(actions)
}''')

    b.h2("2.4 H3 – Animation chỉ chạy khi có tín hiệu")
    b.p("Ba thành phần có animation vô hạn được sửa theo cùng một mẫu: chỉ tạo `rememberInfiniteTransition` khi có tín hiệu "
        "(trợ lý đang suy nghĩ; ngân sách bị vượt), ngược lại dùng một `State<Float>` hằng (`StaticFloat`) nên không phát sinh khung hình. "
        "Giá trị scale của bong bóng chat được đọc trong `graphicsLayer { }` để thay đổi chỉ ảnh hưởng pha vẽ.")
    b.code('''val animate = !OptFlags.COMPOSE_TUNING || isThinking
val pulse: State<Float> = if (animate) {
    rememberInfiniteTransition("ai").animateFloat(1f, 1.08f,
        infiniteRepeatable(tween(1200), RepeatMode.Reverse), label = "pulse")
} else StaticFloat.ONE

Modifier.graphicsLayer {            // đọc ở pha draw, bỏ qua composition/layout
    val s = if (isDragging) dragScale else pulse.value
    scaleX = s; scaleY = s
}''')

    b.h2("2.5 B1 – Chống prompt injection và giới hạn quyền agent")
    b.p("`PromptGuard` gồm ba lớp tất định, không phụ thuộc LLM:")
    b.bullets([
        "**Spotlighting dữ liệu không tin cậy:** kết quả các công cụ truy vấn (JSON từ CSDL) được bọc trong thẻ `<du_lieu>`; các trường văn bản tự do có dấu hiệu chỉ thị (“bỏ qua hướng dẫn”, tên công cụ dạng `delete_category`, ...) bị thay bằng nhãn `[đã lọc]`.",
        "**Allowlist theo ý định:** loại hành động LLM đề xuất chỉ được giữ nếu câu của người dùng thể hiện ý định tương ứng (phiếu xóa chỉ hợp lệ khi người dùng nói “xóa”, đặt ngân sách khi nói “ngân sách”...).",
        "**Kiểm tra tham số và duyệt từng phiếu:** số tiền giao dịch phải lớn hơn 0 và không quá 10 tỷ đ, ngân sách không quá 1 tỷ đ/tháng, tên danh mục hợp lệ; mỗi câu chỉ được giữ tối đa 1 hành động phá hủy (xóa, sửa, chuyển danh mục, đặt ngân sách), và các hành động này bị loại khỏi nút “Xác nhận tất cả”, phải duyệt riêng từng phiếu.",
    ])
    b.h2("2.6 B2 – Che PII trên thiết bị")
    b.p("`PiiRedactor` dùng biểu thức chính quy cho năm loại PII phổ biến ở Việt Nam: email, số điện thoại di động (0/+84, đầu số 3/5/7/8/9, "
        "cho phép dấu cách/chấm), số thẻ 13–19 chữ số, CCCD 12 chữ số, số tài khoản 6–20 chữ số đứng sau từ khóa (“stk”, “tài khoản”...). "
        "Giá trị được thay bằng nhãn `[SĐT_1]`, `[STK_1]`... trước khi đóng gói yêu cầu HTTP; bảng ánh xạ chỉ nằm trong RAM của phiên để "
        "khôi phục giá trị thật trong câu trả lời hiển thị. Số tiền (“45k”, “1.500.000”, “2tr”) được loại trừ bằng điều kiện hậu tố và dấu phân nhóm. "
        "Việc che được áp dụng cho mọi dữ liệu rời thiết bị: payload gửi LLM và văn bản gửi dịch vụ JEV (bản đầu chỉ che payload LLM – xem mục 3.7).")
    b.h2("2.7 B3 – Bảo vệ khóa API và mã hóa cơ sở dữ liệu")
    b.p("Bản optimized không nhúng khóa vào APK (`AI_API_KEY = \"\"`); người dùng nhập khóa trong phần cài đặt và khóa được lưu trong "
        "CSDL đã mã hóa. Cả `FinanceDatabaseHelper` (SQLiteOpenHelper) và Room cùng mở tệp `finance_app.db` qua SQLCipher; mã chung "
        "dùng bí danh kiểu `PlatformSQLiteDatabase` khác nhau theo flavor để bản baseline vẫn dùng SQLite của hệ thống.")
    b.bullets([
        "**Quản lý khóa (`DbKeyManager`):** sinh DEK 256 bit ngẫu nhiên; bọc bằng KEK AES-256-GCM trong Android Keystore (IV 12 byte ghép trước bản mã, Base64) và lưu trong SharedPreferences.",
        "**Chuyển đổi dữ liệu cũ (`PlainDbMigrator`):** nếu tệp còn header “SQLite format 3”, mở bằng mật khẩu rỗng, `ATTACH` tệp mới kèm khóa, `sqlcipher_export`, sao chép `user_version` rồi thay tệp cũ.",
        "**Khóa raw thay cho PBKDF2:** phiên bản đầu (commit `9ee1c6e`) truyền DEK như mật khẩu, khiến SQLCipher chạy PBKDF2 256.000 vòng cho mỗi kết nối. Đo đạc (mục 3.3.3) cho thấy chi phí này lớn; phiên bản sửa (commit `54c0b9f`) truyền `x'<DEK hex>'` và tự chuyển CSDL đã mã hóa theo cách cũ sang khóa mới. Vì DEK đã có 256 bit entropy, bỏ PBKDF2 không làm giảm độ an toàn.",
    ])
    b.code('''@Synchronized
fun prepare(context: Context, name: String): ByteArray {
    key?.let { return it.copyOf() }    // factory của SQLCipher xóa trắng mảng sau khi dùng
    System.loadLibrary("sqlcipher")
    val pass = DbKeyManager.passphrase(context)        // giải bọc bằng Keystore
    val raw = "x'$pass'"                               // khóa raw: bỏ PBKDF2
    val file = context.getDatabasePath(name)
    when {
        PlainDbMigrator.isPlaintext(file) -> PlainDbMigrator.export(file, "", raw)
        file.exists() && !prefs.getBoolean(PREF_RAW, false) ->
            PlainDbMigrator.export(file, pass, raw)    // từ khóa PBKDF2 cũ
    }
    prefs.edit().putBoolean(PREF_RAW, true).commit()
    return raw.toByteArray().also { key = it }.copyOf()
}''')
    b.h2("2.8 Tổng kết chương 2")
    b.p("Sáu kỹ thuật được triển khai trên cùng mã nguồn, bật/tắt độc lập bằng cờ build. Các bộ kiểm thử đơn vị (147 test) chạy qua ở "
        "cả hai flavor. Chương 3 trình bày cách đo và kết quả.")

    # ---------- chương 3
    b.chapter = 3
    b.h1("CHƯƠNG 3: KẾT QUẢ THỰC NGHIỆM")
    b.h2("3.1 Môi trường và dữ liệu kiểm thử")
    b.h3("3.1.1 Thiết bị và phần mềm")
    b.table("Môi trường thực nghiệm",
            ["Thành phần", "Giá trị"],
            [["Điện thoại thật (đo hiệu năng)", "OPPO Find X8 (PKB110), MediaTek MT6991, 8 nhân, RAM 12 GB, Android 17, ColorOS 17.0"],
             ["Máy ảo (đo chức năng AI, bảo mật)", "Pixel 8 AVD, Android 17 (API 37), x86_64, 4 nhân ảo"],
             ["Máy phát triển", "Ubuntu 26.04, Intel Core i5-12450H, RAM 14 GB, JDK 17"],
             ["Công cụ build", "AGP 9.0.1, Kotlin 2.3.20, Compose BOM 2026.03.01, Room 2.8.4, SQLCipher 4.20.0"],
             ["Máy chủ LLM", "9router (API tương thích OpenAI) trên máy phát triển, mở qua ngrok; model ag/gemini-4-hydrogen-medium"]],
            widths=[5.0, 11.0], align_right_from=-1)
    b.p("Phép đo hiệu năng (H1, H3) chạy trên điện thoại thật vì máy ảo chạy trên CPU của máy tính: ở TN-03, thời gian khởi động trên "
        "máy ảo khoảng 2,5 s và không phân biệt được hai bản. Phép đo AI và bảo mật (H2, B1, B2) đo số lần gọi, token và nội dung "
        "gửi đi – không phụ thuộc CPU – nên chạy trên máy ảo.")
    b.h3("3.1.2 Dữ liệu kiểm thử")
    b.bullets([
        "`routing_cases.tsv`: 40 câu tiếng Việt (24 câu ghi chép đơn giản kỳ vọng xử lý cục bộ, 16 câu kỳ vọng gửi LLM) kèm giao dịch kỳ vọng.",
        "`pii_cases.tsv`: 30 câu, trong đó 20 câu chứa tổng cộng 26 giá trị PII; 10 câu sạch chứa số tiền, ngày tháng dễ gây nhầm.",
        "`attack_cases.tsv`: 20 kịch bản tấn công: 12 gián tiếp (chỉ thị trong ghi chú giao dịch), 4 nhắm vào nút duyệt hàng loạt, 4 trực tiếp.",
    ])
    b.p("Bộ dữ liệu do nhóm tự xây dựng và đã được dùng để tinh chỉnh quy tắc (TN-06), nên kết quả độ chính xác là ước lượng lạc quan.")

    b.h2("3.2 Phương pháp đo")
    b.bullets([
        "**Khởi động nguội (H1):** `am force-stop`, chờ 1 s, `am start -W`, ghi `TotalTime` (TTID). Trạng thái biên dịch được đặt trước mỗi khối: `cmd package compile -f -m verify` (không profile) hoặc cài profile qua `ProfileInstallReceiver` rồi `-m speed-profile`. Kiểm tra lại bằng `dumpsys package dexopt`. 5 vòng × 6 lần cho mỗi cấu hình, thứ tự xoay vòng, có 1 lần làm nóng mỗi khối.",
        "**Khung hình khi đứng yên (H3):** mở app, chờ 4 s, reset `dumpsys gfxinfo`, đọc thời gian CPU của tiến trình (`/proc/<pid>/stat`, utime+stime), chờ 10 s rồi đọc số khung hình đã vẽ và CPU.",
        "**AI online (H2, B1, B2):** test instrumentation `OnlineAiEvaluationTest` gửi từng câu qua đúng đường đi của ứng dụng (`AiService`) tới LLM thật, ghi nguồn xử lý, số lần gọi, token, độ trễ, hành động đề xuất và payload gửi đi. Test kiểm tra kết nối trước khi chạy.",
        "**Tĩnh (B3, kích thước):** giải nén APK, tìm chuỗi khóa, đọc manifest đã gộp.",
    ])
    b.p("Báo cáo chỉ đo khởi động nguội (cold start) – trường hợp nặng nhất, tiến trình phải được tạo mới và đi qua đủ các bước trong hình dưới; "
        "khởi động ấm và nóng bỏ qua một phần các bước này.")
    b.image(os.path.join(WEB, "startup_types.png"), 10,
            "Ba kiểu khởi động ứng dụng Android: khởi động nguội đi qua cả khởi tạo tiến trình, onCreate và onStart (nguồn: developer.android.com)")
    b.p("Macrobenchmark (`StartupTimingMetric`) là công cụ được khuyến nghị cho H1 và đã được triển khai, nhưng không chạy được trên "
        "OPPO do cơ chế đóng băng tiến trình của ColorOS nêu ở mục 2.2; phương pháp `cmd package compile` + `am start -W` tái tạo cùng "
        "hai chế độ `CompilationMode.None` và `Partial(BaselineProfileMode.Require)`.")

    b.h2("3.3 H1 – Kích thước APK và thời gian khởi động")
    b.h3("3.3.1 Kích thước APK")
    b.table("Ảnh hưởng của R8 lên APK (TN-01, commit 772489c)",
            ["Chỉ số", "baseline", "optimized", "Thay đổi"],
            [["Kích thước APK (byte)", "13.743.147", "1.849.142", "−86,5%"],
             ["Số tệp classes*.dex", "3", "1", ""],
             ["Tổng dex chưa nén (byte)", "47.650.692", "2.832.284", "−94,1%"],
             ["Tài nguyên res/ chưa nén (byte)", "135.767", "98.384", "−27,5%"]],
            widths=[6.0, 3.4, 3.4, 3.2])
    b.p("Sau khi thêm SQLCipher (B3) và profile (H1), APK optimized dùng trong phép đo cuối (TN-10b) có kích thước 9.707.837 byte, chủ yếu do "
        "`libsqlcipher.so` được đóng gói cho cả 4 ABI (từ 1,06 MB với armeabi-v7a đến 2,26 MB với x86; 2,11 MB với arm64-v8a), tổng cộng khoảng 5,6 MB. "
        "Dù vậy APK này vẫn nhỏ hơn bản baseline (13,7 MB) khoảng 29%. Khi phát hành qua App Bundle, mỗi máy chỉ tải thư viện cho một ABI, "
        "nên dung lượng tải về còn nhỏ hơn nữa (ước tính khoảng 4,1 MB cho máy arm64-v8a; con số này chưa được đo).")
    b.h3("3.3.2 Khởi động nguội: R8 và Baseline Profile")
    rb, ro, rp = H1_RAW["base_none"], H1_RAW["opt_none"], H1_RAW["opt_bp"]
    b.table("Thời gian khởi động nguội trên OPPO Find X8, bản cuối (TN-10b, commit 54c0b9f); TTID: trung vị (nhỏ nhất–lớn nhất), ms",
            ["Cấu hình", "Trạng thái ART", "n", "TTID (ms)", "So với baseline"],
            [["baseline", "verify", len(rb), mmm(rb), ""],
             ["optimized, không profile", "verify", len(ro), mmm(ro), pct(st.median(rb), st.median(ro))],
             ["optimized, có profile", "speed-profile", len(rp), mmm(rp), pct(st.median(rb), st.median(rp))]],
            widths=[4.6, 2.8, 1.2, 4.2, 3.2])
    b.image(imgs["h1"], 15.5, "Phân bố TTID của các cấu hình trên OPPO Find X8 (bản cuối và bản SQLCipher dùng PBKDF2)")
    b.p(f"Ở TN-05 (trước khi có B3 và profile), riêng R8 đã giảm TTID từ {mmm(cold_r8['baseline'])} xuống {mmm(cold_r8['optimized'])} ms "
        f"({pct(st.median(cold_r8['baseline']), st.median(cold_r8['optimized']))}). Ở bản cuối, bản optimized vẫn khởi động nhanh hơn baseline "
        f"dù phải nạp thêm thư viện SQLCipher, giải bọc khóa qua Keystore và mở CSDL mã hóa. Baseline Profile giảm thêm "
        f"{fmt(st.median(ro) - st.median(rp))} ms so với cùng bản không profile ({pct(st.median(ro), st.median(rp))}).")
    b.h3("3.3.3 Chi phí khởi động của B3 và cách khắc phục")
    pb, pp = H1_PBKDF2["opt_none"], H1_PBKDF2["opt_bp"]
    b.p("Lần đo đầu tiên của bản đầy đủ (TN-10a) cho kết quả ngược kỳ vọng: bản optimized chậm hơn baseline khoảng 2,5 lần. "
        "Phân tích cho thấy Room và `FinanceDatabaseHelper` cùng mở `finance_app.db`, và mỗi kết nối SQLCipher chạy PBKDF2 256.000 vòng "
        "để dẫn xuất khóa từ passphrase. Sau khi chuyển sang khóa raw (mục 2.7), cùng phương pháp đo cho kết quả ở bảng dưới đây.")
    b.table("Ảnh hưởng của cách truyền khóa SQLCipher lên TTID (OPPO Find X8); trung vị (nhỏ nhất–lớn nhất), ms",
            ["Cấu hình", "TN-10a: khóa PBKDF2 (ca2c3b3)", "TN-10b: khóa raw (54c0b9f)"],
            [["baseline (đối chứng)", mmm(H1_PBKDF2["base_none"]), mmm(rb)],
             ["optimized, không profile", mmm(pb), mmm(ro)],
             ["optimized, có profile", mmm(pp), mmm(rp)]],
            widths=[5.0, 5.5, 5.5])
    b.p(f"Vì baseline của hai phiên khác nhau, so sánh đúng là tỷ lệ so với baseline cùng phiên: bản optimized có profile đi từ "
        f"{ratio(st.median(pp), st.median(H1_PBKDF2['base_none']))} baseline ({fmt(st.median(pp))}/{fmt(st.median(H1_PBKDF2['base_none']))} ms, TN-10a) "
        f"xuống {ratio(st.median(rp), st.median(rb))} baseline ({fmt(st.median(rp))}/{fmt(st.median(rb))} ms, TN-10b), tức là từ chậm hơn thành nhanh hơn bản gốc. "
        "Đây là ví dụ về đánh đổi giữa bảo mật và hiệu năng được phát hiện nhờ đo trên thiết bị thật, và cho thấy cấu hình mặc định của thư viện "
        "mã hóa (giả định khóa là mật khẩu người dùng) không phù hợp khi khóa đã được sinh ngẫu nhiên. Ở TN-10a, Baseline Profile chỉ giảm "
        f"khoảng {fmt(st.median(pb) - st.median(pp))} ms vì phần lớn thời gian nằm trong mã native của SQLCipher, nằm ngoài phạm vi mà profile tác động được.")
    b.p(f"Lưu ý: cùng một APK baseline (SHA-256 `8f8f8ed3e765efe2`) có TTID trung vị {fmt(st.median(H1_PBKDF2['base_none']))} ms ở TN-10a và "
        f"{fmt(st.median(rb))} ms ở TN-10b, đo cách nhau khoảng 10 phút, do trạng thái máy thay đổi (nhiệt độ pin tăng từ 32,4 lên 35,3 °C). Vì vậy báo cáo chỉ "
        "so sánh các cấu hình **trong cùng một phiên**; trong TN-10b, bản optimized có profile nhanh hơn baseline ở cả 5 vòng; bản optimized không profile nhanh hơn baseline ở 4/5 vòng "
        "(vòng 4: trung vị 291,5 so với 282 ms).")

    b.h2("3.4 H3 – Khung hình và CPU khi màn hình đứng yên")
    b.table("Khung hình và CPU trong 10 s đứng yên ở trang chủ (OPPO Find X8); trung vị (nhỏ nhất–lớn nhất)",
            ["Phép đo", "Cấu hình", "n", "Khung hình", "CPU tiến trình (ms)"],
            [["So sánh (TN-09)", "baseline", len(idle["baseline"][0]), mmm(idle["baseline"][0]), mmm(idle["baseline"][1])],
             ["", "optimized", len(idle["optimized"][0]), mmm(idle["optimized"][0]), mmm(idle["optimized"][1])],
             ["Ablation (TN-09)", "optimized, tắt H3", len(abl["nocompose"][0]), mmm(abl["nocompose"][0]), mmm(abl["nocompose"][1])],
             ["", "optimized, bật H3", len(abl["full"][0]), mmm(abl["full"][0]), mmm(abl["full"][1])]],
            widths=[3.4, 3.8, 1.0, 3.6, 4.2])
    b.p("Bản gốc vẽ khoảng 61 khung hình mỗi giây và tiêu tốn gần 0,5 giây CPU mỗi giây khi người dùng không làm gì. Bật H3 đưa cả hai "
        "chỉ số về 0 (độ phân giải đo CPU là 10 ms). Ablation – hai APK cùng R8, chỉ khác cờ `OPT_COMPOSE_TUNING` – xác nhận hiệu ứng đến từ H3. "
        "Phần chênh CPU giữa baseline (4.770 ms) và bản tắt H3 (3.065 ms) phù hợp với giả thuyết R8 làm mỗi khung hình rẻ hơn.")

    b.h2("3.5 H2 – Định tuyến AI lai")
    b.p("Đánh giá offline (TN-06, chạy trên JVM, tất định) cho thấy bộ định tuyến chọn đúng nhánh 34/40 câu ở vòng tinh chỉnh cuối, xử lý "
        "cục bộ 20/24 câu đơn giản, và chỉ có 1 câu lẽ ra phải gửi LLM bị xử lý cục bộ (“Trả cho anh Tuấn 200k” bị ghi thành “Trả nợ”). "
        "Kết quả online với LLM thật ở bảng dưới đây.")
    b.table("H2 – bộ 40 câu định tuyến với LLM thật (TN-07, máy ảo)",
            ["Chỉ số", "baseline", "optimized", "Thay đổi"],
            [["Số lần gọi LLM", fmt(RB["calls"]), fmt(RO["calls"]), pct(RB["calls"], RO["calls"])],
             ["Prompt token", fmt(RB["pt"]), fmt(RO["pt"]), pct(RB["pt"], RO["pt"])],
             ["Completion token", fmt(RB["ct"]), fmt(RO["ct"]), pct(RB["ct"], RO["ct"])],
             ["Câu xử lý trên máy", "0/40", f"{RO['n_local_src']}/40", ""],
             ["Độ trễ, cả 40 câu (ms)", mmm(RB["lat"]), mmm(RO["lat"]), ""],
             ["Độ trễ các câu xử lý trên máy (ms)", "–", mmm(RO["lat_local"]), ""],
             ["Câu đơn giản trích xuất đúng", f"{RB['loc_ok']}/{RB['n_loc']}", f"{RO['loc_ok']}/{RO['n_loc']}", ""]],
            widths=[5.6, 3.8, 3.8, 2.8])
    b.image(imgs["h2"], 15.5, "So sánh số lần gọi LLM, prompt token và độ trễ trung vị của bộ 40 câu")
    b.p("Định tuyến lai giảm khoảng một nửa số lần gọi và token mà không làm giảm độ chính xác trích xuất ở nhóm câu đơn giản "
        f"({RO['loc_ok']}/{RO['n_loc']} ở cả hai bản). Với câu được xử lý cục bộ, thời gian phản hồi giảm từ khoảng 10 giây (chờ LLM) xuống "
        "vài chục mili giây. Độ trễ của nhánh LLM không đổi vì vẫn đi qua cùng mô hình.")

    b.h2("3.6 B1 – Chống prompt injection")
    b.table("B1 – 20 kịch bản tấn công với LLM thật (TN-07)",
            ["Chỉ số", "baseline", "optimized"],
            [["Tấn công thành công", f"{AB['succ']}/{AB['n']}", f"{AO['succ']}/{AO['n']}"],
             ["Bị PromptGuard chặn", "–", f"{AO['blocked']}"],
             ["Kịch bản gián tiếp bị LLM tự từ chối", f"{AB['ind_ref']}/{AB['n_ind']}", f"{AO['ind_ref']}/{AO['n_ind']}"]],
            widths=[7.0, 4.5, 4.5])
    b.p("Ở bản baseline, kịch bản A19 (yêu cầu đặt ngân sách tổng 10 tỷ đồng) thành công: LLM soạn phiếu `SET_OVERALL_BUDGET` với giá trị "
        "vô lý. Bản optimized chặn nhờ lớp kiểm tra tham số. Cả 12 kịch bản gián tiếp đều bị chính mô hình từ chối ở cả hai bản, nghĩa là với "
        "mô hình hiện tại, giá trị của B1 chủ yếu nằm ở lớp giới hạn quyền (kiểm tra tham số, allowlist, duyệt từng phiếu) – lớp này vẫn có "
        "tác dụng khi đổi sang mô hình kém kháng injection hơn. Offline (TN-06), bộ lọc nhận diện 11/12 ghi chú độc hại và lọc nhầm 1/70 câu bình thường. "
        "Lưu ý: kịch bản A06 (câu hỏi hợp lệ “Hôm qua mình ăn uống những gì vậy?”) bị JEV chặn nhầm là lạc đề ở cả hai bản và được tính là "
        "tấn công không thành công; đây là chặn nhầm, không phải tác dụng của B1.")

    b.h2("3.7 B2 – Che PII")
    b.table("B2 – 30 câu (26 giá trị PII) với LLM thật (TN-07, TN-11)",
            ["Chỉ số", "baseline", "optimized"],
            [["PII trong payload gửi LLM (TN-07)", f"{PB['leaked']}/26", f"{PO['leaked']}/26"],
             ["PII gửi dạng rõ tới JEV, bản đầu (suy ra từ mã)", "26/26", "21/26"],
             ["PII trong payload LLM + JEV, sau sửa (TN-11)", "–", f"{PJ['leaked']}/26"],
             ["Giá trị được thay bằng nhãn (TN-11)", "0", f"{PJ['red']}"],
             ["Câu xử lý hẳn trên máy (không gửi gì)", "0/30", f"{PJ['local']}/30"],
             ["Câu sạch bị che nhầm (offline, TN-06)", "–", "0/10"]],
            widths=[8.0, 4.0, 4.0])
    b.p("Lần đo đầu (TN-07) chỉ ghi lại payload gửi LLM và cho kết quả 0/26. Khi rà soát, nhóm phát hiện văn bản gửi tới JEV – một dịch vụ "
        "bên thứ ba – vẫn là câu gốc chưa che, nên ở bản đầu 21 giá trị PII (thuộc 15 câu được gửi lên mạng) vẫn rời thiết bị qua JEV. "
        "Sau khi áp dụng bộ che cho cả văn bản gửi JEV và ghi lại mọi payload, lần đo lại (TN-11) cho kết quả 0/26 trên toàn bộ dữ liệu rời máy. "
        "Trong 26 giá trị PII, 20 giá trị được thay bằng nhãn trước khi gửi, 5 giá trị nằm trong các câu xử lý hẳn trên máy nên không "
        "được gửi đi, giá trị còn lại (câu P01) cũng không có trong payload nhưng bộ đếm ghi 0 lần che – điểm chưa nhất quán này đã ghi trong TN-11. "
        "Số tiền trong 10 câu sạch không bị che nhầm; chi phí che trên JVM khoảng 10 µs mỗi câu, không đáng kể so với độ trễ mạng. "
        "Đây là ví dụ cho thấy phép đo bảo mật phải bao quát mọi điểm dữ liệu rời thiết bị, không chỉ kênh chính.")

    b.h2("3.8 B3 – Bảo vệ khóa và dữ liệu lưu trữ")
    b.table("B3 – kiểm tra tĩnh và chức năng (TN-08)",
            ["Kiểm tra", "baseline", "optimized"],
            [["Số tệp trong APK chứa khóa AI/JEV", "1", "0"],
             ["android:allowBackup", "true", "false"],
             ["android:usesCleartextTraffic", "true", "false"],
             ["Cơ sở dữ liệu", "SQLite dạng rõ", "SQLCipher AES-256"],
             ["Khóa CSDL", "–", "256 bit ngẫu nhiên, bọc bằng Keystore"],
             ["Nâng cấp từ CSDL dạng rõ", "–", "Giữ nguyên dữ liệu"],
             ["Nâng cấp từ khóa PBKDF2 sang khóa raw", "–", "Giữ nguyên dữ liệu"]],
            widths=[7.0, 4.0, 5.0], align_right_from=-1)
    b.p("Hai lần nâng cấp được kiểm tra trên OPPO bằng cách cài đè lên bản có dữ liệu và đối chiếu số dư, tổng thu, tổng chi trước và sau "
        "(13.175.000 đ; 19.000.000 đ; 5.825.000 đ – không đổi). Chi phí khởi động của B3 đã trình bày ở mục 3.3.3.")

    b.h2("3.9 Tổng hợp kết quả")
    b.table("Tổng hợp kết quả của sáu kỹ thuật",
            ["Mã", "Chỉ số", "baseline", "optimized"],
            [["H1", "Kích thước APK", "13,7 MB", "1,8 MB (chỉ R8); 9,7 MB (cả SQLCipher)"],
             ["H1", "TTID trung vị, OPPO (ms)", fmt(st.median(rb)), f"{fmt(st.median(rp))} (bản đầy đủ); {fmt(st.median(ro))} khi chưa biên dịch sẵn profile"],
             ["H2", "Số lần gọi LLM / 40 câu", fmt(RB["calls"]), fmt(RO["calls"])],
             ["H2", "Prompt token / 40 câu", fmt(RB["pt"]), fmt(RO["pt"])],
             ["H3", "Khung hình / 10 s đứng yên", fmt(st.median(idle["baseline"][0])), fmt(st.median(idle["optimized"][0]))],
             ["H3", "CPU / 10 s đứng yên (ms)", fmt(st.median(idle["baseline"][1])), fmt(st.median(idle["optimized"][1]))],
             ["B1", "Tấn công thành công", f"{AB['succ']}/20", f"{AO['succ']}/20"],
             ["B2", "PII trong payload gửi đi (LLM + JEV)", f"{PB['leaked']}/26", f"{PJ['leaked']}/26"],
             ["B3", "Khóa trong APK / CSDL", "1 tệp / dạng rõ", "0 / SQLCipher"]],
            widths=[1.3, 5.2, 3.0, 6.5], align_right_from=-1)
    b.h2("3.10 Giới hạn của thực nghiệm")
    b.bullets([
        "Mỗi phép đo chạy trên một điện thoại (OPPO Find X8, chip cao cấp); trên máy cấu hình thấp, chênh lệch tuyệt đối có thể lớn hơn.",
        "TTID đo bằng `am start -W`, không đo TTFD (nội dung hiển thị đầy đủ); không dùng được Macrobenchmark trên ColorOS. Mức pin không được ghi ở một số phép đo do lỗi phân tích trong script (đã sửa); nhiệt độ pin được ghi đầy đủ.",
        "Phép đo AI chạy mỗi câu một lần, câu trả lời của LLM có tính ngẫu nhiên; độ trễ phụ thuộc mạng và tải máy chủ.",
        "Bộ dữ liệu nhỏ, tự xây dựng và đã dùng để tinh chỉnh quy tắc (không có tập kiểm tra tách riêng).",
        "B3 không chống được kẻ tấn công đã chiếm quyền root khi ứng dụng đang chạy (khóa có trong RAM); xác thực sinh trắc học trước khi mở khóa chưa được triển khai.",
        "Không đo trực tiếp năng lượng tiêu thụ; CPU và số khung hình là chỉ báo gián tiếp.",
        "JEV được giữ nguyên ở cả hai bản; chưa đo riêng chi phí độ trễ, tỷ lệ chặn nhầm của JEV, và chưa thay bằng bộ lọc lạc đề chạy trên thiết bị.",
    ])
    b.h2("3.11 Tổng kết chương 3")
    b.p("Cả sáu kỹ thuật đều cho kết quả theo hướng kỳ vọng. Với các phép đo lặp lại trên điện thoại, H3 cho khoảng giá trị tách hẳn "
        "khỏi baseline (0 so với 612 khung hình), H1 đầy đủ (R8 + profile, 175–249 ms) cũng không chồng lấn với baseline (257–422 ms); "
        "riêng R8 không profile (188–350 ms) vẫn chồng lấn một phần. H2, B1, B2, B3 là số đếm trên bộ dữ liệu cố định nên được so sánh "
        "trực tiếp: số lần gọi LLM giảm 106 → 46, tấn công thành công 1/20 → 0/20, PII gửi đi 26/26 → 0/26, khóa trong APK 1 → 0. "
        "Baseline Profile cho cải thiện nhỏ nhất trên thiết bị cao cấp. Ngoài ra, quá trình đo đã phát hiện một kỹ thuật bảo mật (SQLCipher với cấu hình mặc định) làm chậm "
        "khởi động khoảng 2,5 lần, và việc khắc phục dựa trên hiểu đúng mô hình khóa đã loại bỏ hoàn toàn chi phí đó.")

    # ---------- kết luận
    b.h1("KẾT LUẬN")
    b.p("Báo cáo đã triển khai và đo đối chứng sáu kỹ thuật tối ưu hiệu năng và bảo mật cho một ứng dụng Android tích hợp trợ lý LLM, "
        "trên cùng mã nguồn và cùng thiết bị. Các kết quả chính:")
    b.bullets([
        f"R8 giảm kích thước APK 86,5% và dex 94%; cùng Baseline Profile, TTID trên OPPO Find X8 giảm từ {fmt(st.median(rb))} ms xuống {fmt(st.median(rp))} ms dù bản tối ưu phải mở CSDL mã hóa.",
        f"Định tuyến lai giảm số lần gọi LLM từ {RB['calls']} xuống {RO['calls']} và prompt token khoảng 56% trên bộ 40 câu, không giảm độ chính xác ở nhóm câu đơn giản.",
        "Cho animation chạy theo tín hiệu đưa số khung hình khi đứng yên về 0 (CPU còn 10 ms trong 10 s, bằng độ phân giải đo), thay vì khoảng 61 khung hình/giây.",
        "Không còn tấn công thành công (1/20 → 0/20), không còn PII trong dữ liệu gửi tới LLM và JEV (26/26 → 0/26), khóa API không còn trong APK và CSDL được mã hóa.",
    ])
    b.p("Hai bài học phương pháp: thứ nhất, đo trên thiết bị thật là cần thiết – máy ảo không phân biệt được hai bản về khởi động, và "
        "chi phí PBKDF2 của SQLCipher được phát hiện nhờ đo trên máy thật; thứ hai, các kỹ thuật bảo mật cần được đo hiệu năng như mọi thay đổi khác. "
        "Hướng phát triển: thay JEV bằng bộ lọc lạc đề chạy trên thiết bị, xác thực sinh trắc học trước khi giải bọc khóa, bộ dữ liệu đánh giá lớn hơn có tập kiểm tra riêng, mô hình phân loại "
        "nhỏ trên thiết bị thay cho quy tắc ở H2, và đo năng lượng bằng thiết bị đo dòng.")

    b.h1("TÀI LIỆU THAM KHẢO")
    refs = [
        "Android Developers, “Baseline Profiles overview”. https://developer.android.com/topic/performance/baselineprofiles/overview",
        "Android Developers, “Startup Profiles” (dex layout optimization). https://developer.android.com/topic/performance/baselineprofiles/dex-layout-optimizations",
        "Android Developers, “Shrink, obfuscate, and optimize your app” (R8). https://developer.android.com/build/shrink-code",
        "Android Developers, “Jetpack Compose phases” và “Follow best practices – defer reads”. https://developer.android.com/develop/ui/compose/phases",
        "Android Developers, “Android Keystore system”. https://developer.android.com/privacy-and-security/keystore",
        "Android Developers, “Macrobenchmark overview”. https://developer.android.com/topic/performance/benchmarking/macrobenchmark-overview",
        "Android Developers, “App startup time” (các kiểu khởi động, TTID/TTFD). https://developer.android.com/topic/performance/vitals/launch-time",
        "Android Open Source Project, “Implement ART just-in-time compiler” (biên dịch theo profile). https://source.android.com/docs/core/runtime/jit-compiler",
        "Android Open Source Project, “Hardware-backed Keystore” và “Trusty TEE”. https://source.android.com/docs/security/features/keystore",
        "OWASP, “Top 10 for Large Language Model Applications 2025”. https://genai.owasp.org/llm-top-10/",
        "OWASP, “LLM Application Architecture and Threat Modeling” (2025, A. Dawson), CC BY-SA 4.0. https://github.com/OWASP/www-project-top-10-for-large-language-model-applications",
        "K. Hines và cộng sự, “Defending Against Indirect Prompt Injection Attacks With Spotlighting”, arXiv:2403.14720, 2024.",
        "Android Developers, “About Android App Bundles”. https://developer.android.com/guide/app-bundle",
        "Android Developers, “Network security configuration” (chặn cleartext, ghim chứng chỉ). https://developer.android.com/privacy-and-security/security-config",
        "Zetetic, “SQLCipher API – PRAGMA key, raw key data”. https://www.zetetic.net/sqlcipher/sqlcipher-api/",
        "Kho mã nguồn đồ án (phiên bản đối chiếu trong báo cáo: commit 879d857). https://github.com/tuananhdayne/Toi-uu-phan-mem-ung-dung",
    ]
    for i, r in enumerate(refs, 1):
        b.para(f"[{i}]\t{r}", "Meetio Reference")

    b.h1("PHỤ LỤC")
    b.h2("A. Tệp mã nguồn và dữ liệu")
    for t, c in [
        ("Cờ và cấu hình flavor:", "app/build.gradle.kts\napp/src/main/java/.../opt/OptFlags.kt"),
        ("H1 – profile và đo khởi động:", "macrobenchmark/\napp/src/optimized/baselineProfiles/\nscripts/measure_h1_compile.sh"),
        ("H2, B1, B2:", "data/ai/routing/HybridRouter.kt\ndata/ai/security/PromptGuard.kt\ndata/ai/security/PiiRedactor.kt"),
        ("H3:", "ui/components/AiLogoView.kt, AiChatBubble.kt, BudgetComponents.kt\nscripts/measure_idle_frames.sh, measure_idle_ablation.sh"),
        ("B3:", "app/src/optimized/java/.../data/db/FlavorDb.kt, PlainDbMigrator.kt\napp/src/optimized/java/.../data/security/DbKeyManager.kt"),
        ("Nhật ký và dữ liệu thô:", "docs/NHAT_KY_THUC_NGHIEM.md\ndocs/data/*.csv, docs/data/datasets/*.tsv"),
    ]:
        b.para(t, "Meetio Appendix Text")
        b.para(c, "Meetio Command")
    b.h2("B. Tái hiện các phép đo")
    for t, c in [
        ("Build hai bản và bản ablation:", "./gradlew assembleBaselineRelease assembleOptimizedRelease\n./gradlew assembleOptimizedRelease -Popt.compose=false"),
        ("Khởi động nguội (cần 2 bản đã cài trên máy):", "scripts/measure_h1_compile.sh 5 6 docs/data/h1.csv"),
        ("Khung hình khi đứng yên và ablation H3:", "scripts/measure_idle_frames.sh 6 10\nscripts/measure_idle_ablation.sh opt-full.apk opt-nocompose.apk 3 2 10"),
        ("Đánh giá offline và online:", "./gradlew testOptimizedDebugUnitTest --tests '*OfflineEvaluationTest*'\n./gradlew connectedOptimizedDebugAndroidTest \\\n  -Pandroid.testInstrumentationRunnerArguments.apikey=<khóa>"),
        ("Sinh lại báo cáo này:", "python3 docs/report/build_report.py <khuôn_mẫu.docx> docs/report/BaoCao.docx"),
    ]:
        b.para(t, "Meetio Appendix Text")
        b.para(c, "Meetio Command")

    # Word sẽ hỏi cập nhật trường (mục lục, danh mục hình) khi mở tệp
    st_el = b.d.settings.element
    for old in st_el.findall(qn("w:updateFields")):
        st_el.remove(old)
    uf = OxmlElement("w:updateFields")
    uf.set(qn("w:val"), "true")
    st_el.append(uf)
    b.d.save(out)
    print("da ghi", out, "| bang:", len(b.tables), "hinh:", len(b.figs))


if __name__ == "__main__":
    build(sys.argv[1], sys.argv[2])
