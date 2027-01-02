plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "uk.morndel.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "uk.morndel.app"
        minSdk = 26
        targetSdk = 36
        versionCode = 69
        val ciPlayVersionCode = System.getenv("PLAY_VERSION_CODE")?.trim()?.toIntOrNull()
        if (ciPlayVersionCode != null && ciPlayVersionCode > 69) {
            versionCode = ciPlayVersionCode
        }
        versionName = "36.5.0"

        ndk {
            abiFilters += listOf("armeabi-v7a", "arm64-v8a", "x86", "x86_64")
        }
    }

    flavorDimensions += "product"
    productFlavors {
        create("audio") {
            dimension = "product"
            applicationId = "uk.morndel.audio"
            buildConfigField("String", "SUITE_APP_ID", "\"audio\"")
        }
        create("plan") {
            dimension = "product"
            applicationId = "uk.morndel.plan"
            buildConfigField("String", "SUITE_APP_ID", "\"plan\"")
        }
        create("studio") {
            dimension = "product"
            applicationId = "uk.morndel.studio"
            buildConfigField("String", "SUITE_APP_ID", "\"studio\"")
        }
        create("games") {
            dimension = "product"
            applicationId = "uk.morndel.games"
            buildConfigField("String", "SUITE_APP_ID", "\"games\"")
        }
        create("money") {
            dimension = "product"
            applicationId = "uk.morndel.money"
            buildConfigField("String", "SUITE_APP_ID", "\"money\"")
        }
        create("reset") {
            dimension = "product"
            applicationId = "uk.morndel.reset"
            buildConfigField("String", "SUITE_APP_ID", "\"reset\"")
        }
        create("one") {
            dimension = "product"
            applicationId = "uk.morndel.app"
            buildConfigField("String", "SUITE_APP_ID", "\"one\"")
        }
    }

    signingConfigs {
        create("releaseEnv") {
            val ksPath = System.getenv("KEYSTORE_FILE")
            if (!ksPath.isNullOrBlank() && file(ksPath).exists()) {
                storeFile = file(ksPath)
                storePassword = System.getenv("KEYSTORE_PASSWORD") ?: ""
                keyAlias = System.getenv("KEY_ALIAS") ?: ""
                keyPassword = System.getenv("KEY_PASSWORD") ?: ""
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            val envCfg = signingConfigs.getByName("releaseEnv")
            signingConfig = if (envCfg.storeFile != null) envCfg else signingConfigs.getByName("debug")
        }
        create("benchmark") {
            initWith(buildTypes.getByName("release"))
            signingConfig = signingConfigs.getByName("debug")
            matchingFallbacks += listOf("release")
            isDebuggable = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    buildFeatures {
        compose = true
        buildConfig = true
    }
    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("androidx.activity:activity-ktx:1.10.0")
    implementation("androidx.biometric:biometric:1.1.0")
    implementation("androidx.glance:glance-appwidget:1.1.1")
    implementation("androidx.glance:glance-material3:1.1.1")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
}
