pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories { google(); mavenCentral() }
}
rootProject.name = "MORNDEL-Suite-TreeShaken-v3640"
include(":morndel-core-android", ":app-pulse", ":app-ledger", ":app-canvas", ":app-wave", ":app-reset", ":app-arcade")
