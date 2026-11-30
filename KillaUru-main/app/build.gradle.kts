plugins {
    alias(libs.plugins.android)
    alias(libs.plugins.compose)
    alias(libs.plugins.serialization)
    alias(libs.plugins.ksp)
    alias(libs.plugins.hilt)
    alias(libs.plugins.room)
    alias(libs.plugins.kover)
    alias(libs.plugins.detekt)
}

android {
    namespace = "pe.killauru.app"
    compileSdk = 35
    defaultConfig {
        applicationId = "pe.killauru.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 2
        versionName = "1.0.1"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    buildFeatures {
        compose = true
        buildConfig = true
    }
    buildTypes {
        // URL de la API: la publicada es fija y HTTPS. La de depuración puede apuntar a una API local para probar en el
        // emulador: ./gradlew assembleDebug -Pkillauru.apiUrlDepuracion=http://10.0.2.2:18080/
        // -Pkillauru.cdnUrlDepuracion=http://10.0.2.2:8090/ (ver src/debug).
        debug {
            val url = (findProperty("killauru.apiUrlDepuracion") as String?) ?: "https://api.killauru.pe/"
            val cdn = (findProperty("killauru.cdnUrlDepuracion") as String?) ?: "https://cdn.killauru.pe/"
            buildConfigField("String", "API_URL", "\"$url\"")
            buildConfigField("String", "CDN_URL", "\"$cdn\"")
        }
        release {
            buildConfigField("String", "API_URL", "\"https://api.killauru.pe/\"")
            buildConfigField("String", "CDN_URL", "\"https://cdn.killauru.pe/\"")
        }
        // Demo del sprint 3 en AWS (2026-11-29): igual que la publicada, con el dominio de la demo, también fijo.
        // Se firma con la llave de depuración para instalarla a mano: ./gradlew assembleDemo
        create("demo") {
            initWith(getByName("release"))
            signingConfig = signingConfigs.getByName("debug")
            buildConfigField("String", "API_URL", "\"https://api.killauru.app/\"")
            buildConfigField("String", "CDN_URL", "\"https://cdn.killauru.app/\"")
        }
    }
    testOptions { unitTests.isIncludeAndroidResources = true }
    lint {
        warningsAsErrors = true
        // Las versiones y API 35 se fijan en spec 008; actualizar exige validar compatibilidad.
        // La disponibilidad de versiones nuevas no debe cambiar el resultado del mismo commit.
        disable += setOf("GradleDependency", "NewerVersionAvailable", "AndroidGradlePluginVersion", "OldTargetApi")
    }
    packaging { resources.excludes += setOf("META-INF/AL2.0", "META-INF/LGPL2.1") }
}

kotlin.compilerOptions {
    jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17)
    allWarningsAsErrors.set(true)
}

room { schemaDirectory("$projectDir/schemas") }
detekt {
    // Se ejecutan las reglas constitucionales declaradas en detekt.yml.
    buildUponDefaultConfig = false
    config.setFrom(files("config/detekt/detekt.yml"))
}

// FR-078: los tests leen los contratos originales, sin copias mantenidas a mano.
val copiarContratos = tasks.register<Sync>("copiarContratos") {
    from("../specs") {
        include("001-*/contracts/*", "003-*/contracts/*", "005-*/contracts/*", "006-*/contracts/*")
        include("008-app-android/contracts/cdn.openapi.yaml")
    }
    into(layout.buildDirectory.dir("generated/contratos"))
}
android.sourceSets["test"].resources.directories += "build/generated/contratos"
tasks.matching { it.name.endsWith("UnitTestJavaRes") }.configureEach {
    dependsOn(copiarContratos)
}
tasks.withType<Test>().configureEach { dependsOn(copiarContratos) }

// Robolectric baja su Android de Maven Central al correr las pruebas; en CI esa descarga a veces falla (IOException en
// MavenArtifactFetcher) y tumba todas las pruebas que lo usan. Aquí lo baja Gradle (con reintentos y caché) y Robolectric
// trabaja sin internet. Si una prueba pide otro API, falla avisando qué archivo falta: agregarlo en libs.versions.toml.
// Una configuración por API: en una sola, Gradle vería dos versiones del mismo módulo y se quedaría con la mayor.
val androidRobolectric33: Configuration by configurations.creating { isTransitive = false }
val androidRobolectric35: Configuration by configurations.creating { isTransitive = false }
dependencies {
    androidRobolectric33(libs.robolectric.android.api33)
    androidRobolectric35(libs.robolectric.android.api35)
}
val copiarAndroidRobolectric = tasks.register<Sync>("copiarAndroidRobolectric") {
    from(androidRobolectric33, androidRobolectric35)
    into(layout.buildDirectory.dir("robolectric"))
}
tasks.withType<Test>().configureEach {
    dependsOn(copiarAndroidRobolectric)
    systemProperty("robolectric.offline", "true")
    systemProperty("robolectric.dependency.dir", layout.buildDirectory.dir("robolectric").get().asFile.absolutePath)
}

kover.reports {
    filters {
        includes { packages("pe.killauru.app.*.dominio", "pe.killauru.app.*.dominio.*") }
        // Hilt genera estas factorias; no contienen reglas de negocio mantenidas.
        excludes { classes("*_Factory", "*_MembersInjector") }
    }
    verify { rule { minBound(90) } }
}

dependencies {
    implementation(platform(libs.compose.bom))
    implementation(libs.core)
    implementation(libs.activity)
    implementation(libs.compose.material)
    implementation(libs.compose.ui)
    implementation(libs.navigation)
    implementation(libs.hilt.navigation)
    implementation(libs.compose.icons)
    implementation(libs.lifecycle)
    implementation(libs.room.runtime)
    implementation(libs.room.ktx)
    ksp(libs.room.compiler)
    implementation(libs.work.runtime)
    implementation(libs.hilt.android)
    ksp(libs.hilt.compiler)
    implementation(libs.hilt.work)
    ksp(libs.hilt.work.compiler)
    implementation(libs.datastore)
    implementation(libs.coroutines)
    implementation(libs.serialization)
    implementation(libs.retrofit)
    implementation(libs.retrofit.serialization)
    implementation(libs.okhttp)
    implementation(libs.litert)
    implementation(libs.maplibre)
    implementation(libs.play.services.location)
    testImplementation(libs.junit)
    testImplementation(libs.kotlin.test)
    testImplementation(libs.coroutines.test)
    testImplementation(libs.robolectric)
    testImplementation(libs.android.test)
    testImplementation(libs.room.testing)
    testImplementation(libs.work.testing)
    testImplementation(libs.mockwebserver)
    testImplementation(libs.konsist)
    testImplementation(libs.swagger)
    testImplementation(libs.json.schema)
    testImplementation(libs.compose.test)
    debugImplementation(libs.compose.test.manifest)
    androidTestImplementation(libs.android.runner)
    androidTestImplementation(libs.room.testing)
    androidTestImplementation(libs.junit)
}
