plugins {
    id("com.android.application")
}

android {
    namespace = "ge.avma.play"
    compileSdk = 35

    defaultConfig {
        applicationId = "ge.avma.play"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }

    // ხელმოწერა: CI-ში გასაგზავნი გარემოს ცვლადებიდან (AVMA_KEYSTORE...), ლოკალურად ~/.android/debug.keystore
    val keystorePath = System.getenv("AVMA_KEYSTORE")
        ?: (System.getProperty("user.home") + "/.android/debug.keystore")
    signingConfigs {
        create("sideload") {
            storeFile = file(keystorePath)
            storePassword = System.getenv("AVMA_KEYSTORE_PASSWORD") ?: "android"
            keyAlias = System.getenv("AVMA_KEY_ALIAS") ?: "androiddebugkey"
            keyPassword = System.getenv("AVMA_KEY_PASSWORD") ?: "android"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("sideload")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
        encoding = "UTF-8"
    }
}
