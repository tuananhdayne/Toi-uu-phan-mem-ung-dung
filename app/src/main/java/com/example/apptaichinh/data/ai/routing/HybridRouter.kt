package com.example.apptaichinh.data.ai.routing

import com.example.apptaichinh.data.ai.AiService
import com.example.apptaichinh.data.ai.ToolAction
import com.example.apptaichinh.data.ai.ToolActionType
import com.example.apptaichinh.data.ai.tools.LocalToolExecutor
import com.example.apptaichinh.data.model.Category

/**
 * H2 – Định tuyến AI lai (hybrid on-device / cloud).
 *
 * Câu ghi chép thu/chi đơn giản (VD "ăn trưa 45k", "lương 15tr, đổ xăng 70k") được xử lý ngay
 * trên máy bằng parser có sẵn của app, không gọi LLM. Chỉ khi câu có dấu hiệu phức tạp
 * (hỏi đáp, sửa/xóa, ngân sách, danh mục, tư vấn...) hoặc parser không chắc chắn thì mới chuyển
 * sang LLM. Nguyên tắc: thà gửi lên LLM còn hơn xử lý sai trên máy (bảo thủ).
 */
object HybridRouter {

    private const val MAX_LOCAL_CLAUSES = 10

    // Dấu hiệu câu KHÔNG phải ghi chép đơn giản. So khớp theo TỪ trên chuỗi bỏ dấu, chữ thường
    // (tránh "xem" khớp nhầm "xem phim", "huy" khớp nhầm "chuyen"). Cụm nhiều từ so khớp nguyên cụm.
    private val COMPLEX_WORDS = setOf(
        "tong", "tim", "sua", "xoa", "huy", "chinh", "chuyen", "vuot", "giup", "nhac", "liet", "nen"
    )
    private val COMPLEX_PHRASES = listOf(
        "bao nhieu", "con lai", "con bao", "xem lai", "xem giup", "cho xem", "xem cac", "kiem tra",
        "thong ke", "so sanh", "phan tich", "tu van", "goi y", "co nen", "doi danh muc", "doi thanh",
        "cap nhat", "danh muc", "ngan sach", "han muc", "lam sao", "tai sao", "the nao", "bao gio",
        "liet ke", "tiet kiem bao", "loi khuyen"
    )

    private fun complexMarker(norm: String): String? {
        if (norm.contains('?')) return "?"
        val words = norm.split(Regex("[^a-z0-9]+")).filter { it.isNotEmpty() }.toSet()
        COMPLEX_WORDS.firstOrNull { it in words }?.let { return it }
        val spaced = " " + norm.replace(Regex("[^a-z0-9]+"), " ") + " "
        return COMPLEX_PHRASES.firstOrNull { spaced.contains(" $it ") }
    }

    data class Decision(val handledLocally: Boolean, val actions: List<ToolAction>, val reason: String)

    fun route(userMessage: String, categories: List<Category>): Decision {
        val msg = userMessage.trim()
        if (msg.isEmpty() || msg.length > 300) return Decision(false, emptyList(), "rỗng hoặc quá dài")
        val norm = LocalToolExecutor.removeDiacritics(msg.lowercase())
        complexMarker(norm)?.let {
            return Decision(false, emptyList(), "có dấu hiệu câu phức tạp: '$it'")
        }

        val clauses = LocalToolExecutor.splitMultiItemText(msg)
        if (clauses.isEmpty() || clauses.size > MAX_LOCAL_CLAUSES) {
            return Decision(false, emptyList(), "số mệnh đề ngoài miền xử lý")
        }

        val actions = mutableListOf<ToolAction>()
        for (clause in clauses) {
            val amount = LocalToolExecutor.extractAmountFromText(clause)
                ?: return Decision(false, emptyList(), "mệnh đề không có số tiền: '$clause'")
            if (amount <= 0) return Decision(false, emptyList(), "số tiền không hợp lệ")
            val type = if (LocalToolExecutor.isIncomeIntent(clause)) "INCOME" else "EXPENSE"
            // Phần tử thứ hai là isFallback: true = không khớp từ khóa nào, phải lấy danh mục dự phòng.
            val (cat, isFallback) = LocalToolExecutor.matchBestCategory(clause, type, categories)
            if (cat == null || isFallback) {
                return Decision(false, emptyList(), "không chắc chắn danh mục cho '$clause'")
            }
            // Bảo thủ: mệnh đề khớp được cả danh mục thu lẫn danh mục chi -> mơ hồ, để LLM quyết định.
            val otherType = if (type == "INCOME") "EXPENSE" else "INCOME"
            val (_, otherFallback) = LocalToolExecutor.matchBestCategory(clause, otherType, categories)
            if (!otherFallback) {
                return Decision(false, emptyList(), "mơ hồ thu/chi cho '$clause'")
            }
            actions += ToolAction(
                type = ToolActionType.CREATE,
                amount = amount,
                transactionType = type,
                categoryId = cat.id,
                categoryName = cat.name,
                categoryIcon = cat.icon,
                categoryColorHex = cat.colorHex,
                note = AiService.cleanNote("", clause, cat.name)
            )
        }
        return Decision(true, actions, "ghi chép đơn giản: ${actions.size} khoản")
    }
}
