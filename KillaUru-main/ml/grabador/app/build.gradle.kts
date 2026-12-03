// T017 / FR-001, FR-005 — módulo app del grabador (applicationId pe.killauru.grabador)
plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
}

android {
    namespace = "pe.killauru.grabador"
    compileSdk = 35

    defaultConfig {
        applicationId = "pe.killauru.grabador"
        minSdk = 26          // Android 8.0 — R-001
        targetSdk = 35
        versionCode = 7
        versionName = "1.1.5" // los avisos («Marca guardada.») se ven 3 s; se detiene con el ruido del GPS (< 5 km/h)

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_11
        targetCompatibility = JavaVersion.VERSION_11
    }
    kotlinOptions { jvmTarget = "11" }
    buildFeatures { buildConfig = true } // versión del grabador en meta.json
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.appcompat)
    implementation(libs.material)
    implementation(libs.camerax.core)
    implementation(libs.camerax.camera2)
    implementation(libs.camerax.lifecycle)
    implementation(libs.camerax.video)
    implementation(libs.litert)
    implementation(libs.play.services.location) // mismo proveedor de ubicación que la app (LectorGps)
    testImplementation(libs.junit)
    testImplementation(libs.kotlin.test)
    testImplementation(libs.json) // org.json real: el de android.jar no funciona en pruebas JVM
}
