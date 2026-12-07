package com.example.apptaichinh.macrobenchmark

import androidx.benchmark.macro.MacrobenchmarkScope
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.Until

/** Gói app đích, truyền bằng `-e target <package>` (mặc định bản optimized). */
val targetPackage: String
    get() = InstrumentationRegistry.getArguments().getString("target", "com.example.apptaichinh.opt")

/** Hành trình người dùng chính: mở app, chờ trang chủ, cuộn, mở trợ lý AI rồi quay lại. */
fun MacrobenchmarkScope.mainJourney() {
    pressHome()
    startActivityAndWait()
    device.wait(Until.hasObject(By.textContains("Số Dư")), 5_000)
    val w = device.displayWidth; val h = device.displayHeight
    device.swipe(w / 2, h * 3 / 4, w / 2, h / 4, 20)
    device.waitForIdle()
    device.swipe(w / 2, h / 4, w / 2, h * 3 / 4, 20)
    device.waitForIdle()
    device.findObject(By.text("Trợ lý AI"))?.let {
        it.click()
        device.wait(Until.hasObject(By.textContains("Trợ lý")), 3_000)
        device.waitForIdle()
        device.pressBack()
        device.waitForIdle()
    }
}
