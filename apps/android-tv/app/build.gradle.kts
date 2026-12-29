plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.wooplio.tv"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.wooplio.tv"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
        buildConfigField("String", "WOOPLIO_TV_URL", "\"https://wooplio.com\"")
    }

    flavorDimensions += "store"
    productFlavors {
        create("androidTv") {
            dimension = "store"
            buildConfigField("String", "STORE_TARGET", "\"google_play_tv\"")
        }
        create("fireTv") {
            dimension = "store"
            buildConfigField("String", "STORE_TARGET", "\"amazon_fire_tv\"")
        }
    }

    buildFeatures {
        buildConfig = true
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.leanback:leanback:1.0.0")
    implementation("androidx.webkit:webkit:1.12.1")
}
