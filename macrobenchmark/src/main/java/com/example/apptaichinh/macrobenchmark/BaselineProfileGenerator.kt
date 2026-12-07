package com.example.apptaichinh.macrobenchmark

import androidx.benchmark.macro.junit4.BaselineProfileRule
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

/**
 * Sinh Baseline Profile + Startup Profile cho app đích.
 * Kết quả: /sdcard/Android/media/com.example.apptaichinh.macrobenchmark/additional_test_output/
 *   *-baseline-prof.txt và *-startup-prof.txt -> chép vào app/src/optimized/baselineProfiles/
 */
@RunWith(AndroidJUnit4::class)
class BaselineProfileGenerator {
    @get:Rule val rule = BaselineProfileRule()

    @Test
    fun generate() = rule.collect(
        packageName = targetPackage,
        includeInStartupProfile = true
    ) {
        mainJourney()
    }
}
