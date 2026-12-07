package com.example.apptaichinh.opt

import com.example.apptaichinh.BuildConfig

/**
 * Co bat/tat tung ky thuat toi uu. Gia tri lay tu flavor:
 * baseline = tat ca false, optimized = tat ca true.
 * H1 (R8 + Baseline/Startup Profile) nam o cau hinh build nen khong co co o day.
 */
object OptFlags {
    const val OPTIMIZED = BuildConfig.OPTIMIZED
    const val HYBRID_ROUTING = BuildConfig.OPT_HYBRID_ROUTING // H2
    const val COMPOSE_TUNING = BuildConfig.OPT_COMPOSE_TUNING // H3
    const val PROMPT_GUARD = BuildConfig.OPT_PROMPT_GUARD     // B1
    const val PII_REDACTION = BuildConfig.OPT_PII_REDACTION   // B2
    const val ENCRYPTED_DB = BuildConfig.OPT_ENCRYPTED_DB     // B3
}
