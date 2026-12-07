import java.util.Properties

// Key doc tu local.properties (da nam trong .gitignore), KHONG ghi vao ma nguon.
val localProps = Properties().apply {
    val f = rootProject.file("local.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}
fun localProp(name: String, default: String = ""): String = "\"" + localProps.getProperty(name, default) + "\""

plugins {
  alias(libs.plugins.android.application)
  alias(libs.plugins.compose.compiler)
  alias(libs.plugins.kotlin.serialization)
  alias(libs.plugins.hilt)
  alias(libs.plugins.ksp)
}

// Ablation: tat tung ky thuat cua ban optimized, VD ./gradlew assembleOptimizedRelease -Popt.compose=false
fun optFlag(prop: String): String = (project.findProperty(prop) as String?)?.toBoolean()?.toString() ?: "true"

android {
    namespace = "com.example.apptaichinh"
    compileSdk = 36
    defaultConfig {
        applicationId = "com.example.apptaichinh"
        minSdk = 24
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"

        buildConfigField("String", "AI_API_KEY", localProp("AI_API_KEY"))
        buildConfigField("String", "JEV_API_KEY", localProp("JEV_API_KEY"))
        buildConfigField("String", "AI_MODEL", localProp("AI_MODEL", "ag/gemini-4-hydrogen-medium"))
    }

    // Hai phien ban build tu cung ma nguon de so sanh tren cung 1 thiet bi.
    // Moi ky thuat toi uu duoc bat/tat bang mot co BuildConfig (doc qua OptFlags).
    flavorDimensions += "mode"
    productFlavors {
        create("baseline") {
            dimension = "mode"
            applicationIdSuffix = ".base"
            versionNameSuffix = "-base"
            resValue("string", "app_name", "Tài chính – Base")
            buildConfigField("boolean", "OPTIMIZED", "false")
            buildConfigField("boolean", "OPT_HYBRID_ROUTING", "false")
            buildConfigField("boolean", "OPT_COMPOSE_TUNING", "false")
            buildConfigField("boolean", "OPT_PROMPT_GUARD", "false")
            buildConfigField("boolean", "OPT_PII_REDACTION", "false")
            buildConfigField("boolean", "OPT_ENCRYPTED_DB", "false")
            manifestPlaceholders["allowBackup"] = "true"
            manifestPlaceholders["cleartext"] = "true"
        }
        create("optimized") {
            dimension = "mode"
            applicationIdSuffix = ".opt"
            versionNameSuffix = "-opt"
            resValue("string", "app_name", "Tài chính – Opt")
            buildConfigField("boolean", "OPTIMIZED", "true")
            buildConfigField("boolean", "OPT_HYBRID_ROUTING", optFlag("opt.hybrid"))
            buildConfigField("boolean", "OPT_COMPOSE_TUNING", optFlag("opt.compose"))
            buildConfigField("boolean", "OPT_PROMPT_GUARD", optFlag("opt.guard"))
            buildConfigField("boolean", "OPT_PII_REDACTION", optFlag("opt.pii"))
            buildConfigField("boolean", "OPT_ENCRYPTED_DB", optFlag("opt.db"))
            // B3: khong nhung bi mat vao APK; nguoi dung nhap key, luu trong CSDL da ma hoa
            buildConfigField("String", "AI_API_KEY", "\"\"")
            buildConfigField("String", "JEV_API_KEY", "\"\"")
            manifestPlaceholders["allowBackup"] = "false"
            manifestPlaceholders["cleartext"] = "false"
        }
    }

    buildTypes {
        release {
            // Do an mon hoc: ky ban release bang khoa debug de cai truc tiep len may.
            signingConfig = signingConfigs.getByName("debug")
            isMinifyEnabled = false
            isShrinkResources = false
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }

    // H1: chi ban optimized bat R8 (thu gon + toi uu + lam roi ma) va thu gon tai nguyen.
    androidComponents {
        beforeVariants(selector().withFlavor("mode" to "optimized").withBuildType("release")) {
            // -Popt.nominify=true: ban khong R8 chi de sinh Baseline Profile voi ten lop goc
            val noMinify = (project.findProperty("opt.nominify") as String?)?.toBoolean() ?: false
            it.isMinifyEnabled = !noMinify
            it.shrinkResources = !noMinify
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    buildFeatures {
      compose = true
      aidl = false
      buildConfig = true
      resValues = true
      shaders = false
    }

    // Bo du lieu danh gia dung chung cho test online tren thiet bi
    sourceSets {
        getByName("androidTest").assets.srcDir("../docs/data/datasets")
    }

    packaging {
      resources {
        excludes += "/META-INF/{AL2.0,LGPL2.1}"
      }
    }
}

kotlin {
    jvmToolchain(17)
}

dependencies {
  val composeBom = platform(libs.androidx.compose.bom)
  implementation(composeBom)
  androidTestImplementation(composeBom)

  // Core Android dependencies
  implementation(libs.androidx.core.ktx)
  implementation(libs.androidx.lifecycle.runtime.ktx)
  implementation(libs.androidx.activity.compose)

  // Arch Components
  implementation(libs.androidx.lifecycle.runtime.compose)
  implementation(libs.androidx.lifecycle.viewmodel.compose)

  // Compose
  implementation(libs.androidx.compose.ui)
  implementation(libs.androidx.compose.ui.tooling.preview)
  implementation(libs.androidx.compose.material3)
  implementation(libs.androidx.compose.material.icons.extended)
  // Tooling
  debugImplementation(libs.androidx.compose.ui.tooling)
  // Instrumented tests
  androidTestImplementation(libs.androidx.compose.ui.test.junit4)
  debugImplementation(libs.androidx.compose.ui.test.manifest)

  // Local tests: jUnit, coroutines, Android runner
  testImplementation(libs.junit)
  testImplementation(libs.kotlinx.coroutines.test)
  testImplementation("org.json:json:20240303")

  // Instrumented tests: jUnit rules and runners
  androidTestImplementation(libs.androidx.test.core)
  androidTestImplementation(libs.androidx.test.ext.junit)
  androidTestImplementation(libs.androidx.test.runner)
  androidTestImplementation(libs.androidx.test.espresso.core)

  // Navigation
  implementation(libs.androidx.navigation3.ui)
  implementation(libs.androidx.navigation3.runtime)
  implementation(libs.androidx.lifecycle.viewmodel.navigation3)

  // Network (LM Studio & Cloudflare Tunnel)
  implementation(libs.okhttp)
  implementation(libs.okhttp.logging)

  // Dependency injection and persistence
  implementation(libs.hilt.android)
  ksp(libs.hilt.compiler)
  implementation(libs.androidx.hilt.navigation.compose)
  implementation(libs.androidx.room.runtime)
  implementation(libs.androidx.room.ktx)
  ksp(libs.androidx.room.compiler)

  // B3: ma hoa toan bo CSDL bang SQLCipher (chi ban optimized)
  "optimizedImplementation"("net.zetetic:sqlcipher-android:4.20.0@aar")
  "optimizedImplementation"("androidx.sqlite:sqlite:2.7.0")
  // H1: cai Baseline Profile khi app duoc cai ngoai Play Store (adb/sideload)
  "optimizedImplementation"("androidx.profileinstaller:profileinstaller:1.4.1")
}
