package com.example.apptaichinh.data.ai.security

/**
 * B2 – Che thông tin định danh cá nhân (PII) ngay trên máy trước khi gửi văn bản cho LLM (OWASP LLM02).
 *
 * Các loại được che: email, số điện thoại Việt Nam, số thẻ ngân hàng (13–19 chữ số),
 * số CCCD (12 chữ số) và số tài khoản (6–20 chữ số đứng sau từ khóa "stk", "tài khoản", ...).
 * Giá trị thật được thay bằng nhãn đại diện ([SĐT_1], [STK_1], ...) và lưu trong một phiên
 * ([Session]) để khôi phục trong câu trả lời hiển thị cho người dùng. Nhãn không chứa giá trị gốc.
 *
 * Số tiền (VD "45k", "1.500.000", "2tr") KHÔNG bị che: các mẫu đều yêu cầu đủ độ dài hoặc
 * tiền tố/ từ khóa riêng, và số tiền thường đi kèm hậu tố k/tr/đ hoặc dấu chấm phân nhóm.
 */
object PiiRedactor {

    enum class Kind(val label: String) { EMAIL("EMAIL"), PHONE("SĐT"), CARD("THẺ"), ID("CCCD"), ACCOUNT("STK") }

    class Session {
        private val forward = LinkedHashMap<String, String>() // giá trị gốc -> nhãn
        private val counters = IntArray(Kind.entries.size)
        val count: Int get() = forward.size

        internal fun tokenFor(kind: Kind, value: String): String =
            forward.getOrPut(value) { "[${kind.label}_${++counters[kind.ordinal]}]" }

        /** Đưa nhãn trở lại giá trị gốc (chỉ dùng cho nội dung hiển thị trên máy). */
        fun restore(text: String): String {
            var out = text
            for ((value, token) in forward) out = out.replace(token, value)
            return out
        }
    }

    private val EMAIL = Regex("[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}")
    // SĐT: 0 hoặc +84/84, đầu số di động 3/5/7/8/9, tổng 9 số sau đầu số; cho phép dấu cách/chấm/gạch.
    private val PHONE = Regex("(?<![\\d])(?:\\+?84|0)[ .-]?[35789](?:[ .-]?\\d){8}(?![\\d])")
    // Số thẻ: 13–19 chữ số, có thể chia nhóm 4 bằng dấu cách/gạch.
    private val CARD = Regex("(?<![\\d])(?:\\d{4}[ -]){3}\\d{1,7}(?![\\d])|(?<![\\d.,])\\d{13,19}(?![\\d]|[.,]\\d|\\s*(?:k|tr|đ|d|vnd|đồng|dong)\\b)")
    // CCCD: đúng 12 chữ số, không có hậu tố tiền tệ.
    private val ID = Regex("(?<![\\d.,])\\d{12}(?![\\d]|[.,]\\d|\\s*(?:k|tr|đ|d|vnd|đồng|dong)\\b)")
    // STK: từ khóa + 6–20 chữ số (có thể có dấu cách).
    private val ACCOUNT = Regex(
        "(?i)(stk|số tài khoản|so tai khoan|tài khoản|tai khoan|tk|account|acc)\\s*(?:số|so|no\\.?|:|#)?\\s*((?:\\d[ ]?){6,20})"
    )

    /** Che PII trong [text], ghi nhận ánh xạ vào [session]. */
    fun redact(text: String, session: Session): String {
        if (text.isBlank()) return text
        var out = EMAIL.replace(text) { session.tokenFor(Kind.EMAIL, it.value) }
        out = ACCOUNT.replace(out) { m ->
            val digits = m.groupValues[2].trimEnd()
            m.value.replace(digits, session.tokenFor(Kind.ACCOUNT, digits.replace(" ", "")))
        }
        out = PHONE.replace(out) { session.tokenFor(Kind.PHONE, it.value) }
        out = CARD.replace(out) { session.tokenFor(Kind.CARD, it.value) }
        out = ID.replace(out) { session.tokenFor(Kind.ID, it.value) }
        return out
    }

    /** Kiểm tra (dùng cho đo đạc): chuỗi còn chứa mẫu PII nào không. */
    fun containsPii(text: String): Boolean =
        EMAIL.containsMatchIn(text) || PHONE.containsMatchIn(text) || CARD.containsMatchIn(text) ||
            ID.containsMatchIn(text) || ACCOUNT.containsMatchIn(text)
}
