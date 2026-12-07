plugins {
  alias(libs.plugins.android.test)
}

// H1: module do hieu nang (Macrobenchmark) va sinh Baseline/Startup Profile cho app.
// Self-instrumenting: app dich duoc cai rieng bang adb, chon qua tham so instrumentation `target`.
android {
  namespace = "com.example.apptaichinh.macrobenchmark"
  compileSdk = 36

  defaultConfig {
    minSdk = 28
    targetSdk = 36
    testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    missingDimensionStrategy("mode", "optimized")
  }

  compileOptions {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
  }

  buildTypes {
    create("benchmark") {
      isDebuggable = true
      signingConfig = getByName("debug").signingConfig
      matchingFallbacks += listOf("release")
    }
  }

  targetProjectPath = ":app"
  experimentalProperties["android.experimental.self-instrumenting"] = true
}

dependencies {
  implementation("androidx.benchmark:benchmark-macro-junit4:1.5.0")
  implementation("androidx.test.ext:junit:1.3.0")
  implementation("androidx.test:runner:1.7.0")
  implementation("androidx.test.uiautomator:uiautomator:2.4.1")
}

androidComponents {
  beforeVariants(selector().all()) { it.enable = it.buildType == "benchmark" }
}
