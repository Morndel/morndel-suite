plugins { id("com.android.application"); id("org.jetbrains.kotlin.android") }
android {
    namespace = "uk.morndel.arcade"; compileSdk = 36
    defaultConfig { applicationId = "uk.morndel.arcade"; minSdk = 26; targetSdk = 36; versionCode = 68; versionName = "36.4.0" }
    flavorDimensions += "distribution"
    productFlavors { create("play") { dimension = "distribution" }; create("direct") { dimension = "distribution"; applicationIdSuffix = ".direct" } }
    buildFeatures { buildConfig = true }
    packaging { jniLibs { useLegacyPackaging = false } }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
}
dependencies { implementation(project(":morndel-core-android")); implementation("androidx.core:core-ktx:1.15.0"); implementation("androidx.appcompat:appcompat:1.7.0") }
