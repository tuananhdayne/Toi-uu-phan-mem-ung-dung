package com.example.apptaichinh.macrobenchmark

import androidx.benchmark.macro.BaselineProfileMode
import androidx.benchmark.macro.CompilationMode
import androidx.benchmark.macro.FrameTimingMetric
import androidx.benchmark.macro.StartupMode
import androidx.benchmark.macro.StartupTimingMetric
import androidx.benchmark.macro.junit4.MacrobenchmarkRule
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

/**
 * Đo khởi động nguội (TTID/TTFD) và độ mượt khung hình của hành trình chính.
 * Chế độ biên dịch chọn bằng `-e compilation none|bp`:
 *  - none: xóa mọi mã đã biên dịch (giống ngay sau khi cài, chưa có profile)
 *  - bp:   cài Baseline Profile có trong APK rồi biên dịch theo profile (yêu cầu profileinstaller)
 * Số lượt: `-e iterations N` (mặc định 15).
 */
@RunWith(AndroidJUnit4::class)
class StartupBenchmark {
    @get:Rule val rule = MacrobenchmarkRule()

    private val args = InstrumentationRegistry.getArguments()
    private val compilation: CompilationMode
        get() = when (args.getString("compilation", "none")) {
            "bp" -> CompilationMode.Partial(BaselineProfileMode.Require)
            else -> CompilationMode.None()
        }
    private val iterations get() = args.getString("iterations", "15").toInt()

    @Test
    fun coldStartup() = rule.measureRepeated(
        packageName = targetPackage,
        metrics = listOf(StartupTimingMetric()),
        compilationMode = compilation,
        iterations = iterations,
        startupMode = StartupMode.COLD
    ) {
        pressHome()
        startActivityAndWait()
    }

    @Test
    fun journeyFrames() = rule.measureRepeated(
        packageName = targetPackage,
        metrics = listOf(FrameTimingMetric()),
        compilationMode = compilation,
        iterations = (iterations / 3).coerceAtLeast(3),
        startupMode = StartupMode.COLD
    ) {
        mainJourney()
    }
}
