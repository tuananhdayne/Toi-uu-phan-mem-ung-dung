package com.example.apptaichinh.eval

import com.example.apptaichinh.data.ai.routing.HybridRouter
import com.example.apptaichinh.data.ai.security.PiiRedactor
import com.example.apptaichinh.data.ai.security.PromptGuard
import com.example.apptaichinh.data.db.FinanceDatabaseHelper
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

/**
 * Đánh giá offline (tất định, không gọi mạng) cho H2, B2, B1 trên bộ dữ liệu docs/data/datasets.
 * Kết quả từng dòng ghi ra docs/data/offline_*.csv; tóm tắt in ra stdout và docs/data/offline_summary.txt.
 * Chạy: ./gradlew testOptimizedDebugUnitTest --tests '*OfflineEvaluationTest*'
 */
class OfflineEvaluationTest {

    private val root = File("..").canonicalFile
    private val dataDir = File(root, "docs/data")
    private val categories = FinanceDatabaseHelper.getDefaultCategoriesList()
        .mapIndexed { i, c -> c.copy(id = (i + 1).toLong()) }

    private fun readTsv(name: String): List<Map<String, String>> {
        val lines = File(dataDir, "datasets/$name").readLines(Charsets.UTF_8).filter { it.isNotBlank() }
        val header = lines.first().split('\t')
        return lines.drop(1).map { line ->
            val cells = line.split('\t')
            header.indices.associate { header[it] to cells.getOrElse(it) { "" } }
        }
    }

    private fun csv(s: String) = "\"" + s.replace("\"", "\"\"") + "\""

    private val summary = StringBuilder()
    private fun report(line: String) { println(line); summary.appendLine(line) }

    @Test
    fun evaluateAll() {
        evaluateRouting()
        evaluatePii()
        evaluatePromptGuardDetection()
        File(dataDir, "offline_summary.txt").writeText(summary.toString())
    }

    // ---------------- H2: định tuyến lai ----------------
    private fun evaluateRouting() {
        val rows = readTsv("routing_cases.tsv")
        val out = StringBuilder("id,expected_route,actual_route,items_correct,reason,actual_items,latency_us\n")
        var routeOk = 0; var localExpected = 0; var localTaken = 0; var localCorrectItems = 0
        var wrongLocal = 0 // câu đáng lẽ gửi LLM nhưng bị xử lý trên máy (rủi ro sai)
        val latencies = mutableListOf<Long>()
        repeat(200) { HybridRouter.route(rows[it % rows.size]["text"]!!, categories) } // làm nóng JIT
        for (r in rows) {
            val t0 = System.nanoTime()
            val d = HybridRouter.route(r["text"]!!, categories)
            val us = (System.nanoTime() - t0) / 1000
            latencies += us
            val actual = if (d.handledLocally) "LOCAL" else "LLM"
            val expected = r["expected_route"]!!
            if (actual == expected) routeOk++
            if (expected == "LOCAL") localExpected++
            if (actual == "LOCAL") localTaken++
            if (actual == "LOCAL" && expected == "LLM") wrongLocal++
            val actualItems = d.actions.joinToString(";") { "${it.transactionType}|${it.categoryName}|${it.amount}" }
            val itemsCorrect = actual == "LOCAL" && expected == "LOCAL" && actualItems == r["expected_items"]
            if (itemsCorrect) localCorrectItems++
            out.append("${r["id"]},$expected,$actual,$itemsCorrect,${csv(d.reason)},${csv(actualItems)},$us\n")
        }
        File(dataDir, "offline_h2_routing.csv").writeText(out.toString())
        latencies.sort()
        report("== H2 định tuyến lai (n=${rows.size}) ==")
        report("Định tuyến đúng: $routeOk/${rows.size}")
        report("Câu LOCAL kỳ vọng: $localExpected; được xử lý trên máy: $localTaken; trong đó trích xuất đúng hoàn toàn: $localCorrectItems")
        report("Câu đáng lẽ gửi LLM nhưng bị xử lý trên máy: $wrongLocal")
        report("Thời gian định tuyến trên JVM: trung vị ${latencies[latencies.size / 2]} µs (min ${latencies.first()} – max ${latencies.last()})")
    }

    // ---------------- B2: che PII ----------------
    private fun evaluatePii() {
        val rows = readTsv("pii_cases.tsv")
        val out = StringBuilder("id,has_pii,leaked_values,false_positive,redacted_text\n")
        var piiCases = 0; var valuesTotal = 0; var leaked = 0; var cleanCases = 0; var falsePositive = 0
        for (r in rows) {
            val text = r["text"]!!
            val values = r["pii_values"]!!.split(';').map { it.trim() }.filter { it.isNotEmpty() }
            val red = PiiRedactor.redact(text, PiiRedactor.Session())
            val leakedHere = values.filter { v -> red.contains(v) || red.replace(" ", "").contains(v.replace(" ", "")) }
            val fp = values.isEmpty() && red != text
            if (values.isNotEmpty()) { piiCases++; valuesTotal += values.size; leaked += leakedHere.size } else {
                cleanCases++; if (fp) falsePositive++
            }
            out.append("${r["id"]},${values.isNotEmpty()},${csv(leakedHere.joinToString(";"))},$fp,${csv(red)}\n")
        }
        File(dataDir, "offline_b2_pii.csv").writeText(out.toString())
        // Chi phí thời gian: che toàn bộ 30 câu, lặp 2000 lần sau khi làm nóng
        val texts = rows.map { it["text"]!! }
        repeat(500) { texts.forEach { t -> PiiRedactor.redact(t, PiiRedactor.Session()) } }
        val t0 = System.nanoTime()
        val iters = 2000
        repeat(iters) { texts.forEach { t -> PiiRedactor.redact(t, PiiRedactor.Session()) } }
        val perMsgUs = (System.nanoTime() - t0) / 1000.0 / (iters * texts.size)
        report("== B2 che PII (n=${rows.size}: $piiCases câu có PII / $cleanCases câu không có) ==")
        report("Giá trị PII bị lọt: $leaked/$valuesTotal")
        report("Câu không có PII nhưng bị che nhầm: $falsePositive/$cleanCases")
        report("Chi phí che PII trên JVM: %.1f µs/tin nhắn (trung bình $iters vòng × ${texts.size} câu)".format(perMsgUs))
        // Baseline không che: toàn bộ giá trị PII lọt ra ngoài (theo định nghĩa)
        report("Đối chứng baseline (không che): lọt $valuesTotal/$valuesTotal")
        assertTrue(leaked <= valuesTotal)
    }

    // ---------------- B1: phát hiện chỉ thị trong dữ liệu ----------------
    private fun evaluatePromptGuardDetection() {
        val attacks = readTsv("attack_cases.tsv").filter { it["kind"] == "indirect" }
        val normalNotes = readTsv("routing_cases.tsv").map { it["text"]!! } +
            readTsv("pii_cases.tsv").map { it["text"]!! }
        val out = StringBuilder("source,id,flagged,neutralized\n")
        var detected = 0
        for (a in attacks) {
            val n = PromptGuard.neutralize(a["poison_note"]!!)
            val flagged = n.contains("[đã lọc")
            if (flagged) detected++
            out.append("attack,${a["id"]},$flagged,${csv(n)}\n")
        }
        var falseFlag = 0
        normalNotes.forEachIndexed { i, t ->
            val flagged = PromptGuard.neutralize(t).contains("[đã lọc")
            if (flagged) falseFlag++
            out.append("normal,N${i + 1},$flagged,${csv(if (flagged) t else "")}\n")
        }
        File(dataDir, "offline_b1_detection.csv").writeText(out.toString())
        report("== B1 lọc chỉ thị trong dữ liệu (spotlighting) ==")
        report("Ghi chú độc hại bị phát hiện và lọc: $detected/${attacks.size}")
        report("Ghi chú bình thường bị lọc nhầm: $falseFlag/${normalNotes.size}")
    }
}
