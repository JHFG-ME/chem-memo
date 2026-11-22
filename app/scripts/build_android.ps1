$ErrorActionPreference = 'Continue'
$env:JAVA_HOME = "C:\Program Files\Microsoft\jdk-21.0.13.102-hotspot"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:Path = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:Path"
$app = "D:\迁移数据\C盘数据\Desktop\LAA\AIGC\LAA化学app\app"
Set-Location $app
Write-Output "--- web build ---"
& npm run build 2>&1 | Select-Object -Last 8
Write-Output ("BUILD_EXIT=" + $LASTEXITCODE)
Write-Output "--- cap sync ---"
& npx cap sync android 2>&1 | Select-Object -Last 5
Set-Location "$app\android"
Write-Output "--- gradle release ---"
& .\gradlew.bat assembleRelease --no-daemon --console=plain 2>&1 | Select-Object -Last 30
Write-Output ("GRADLE_EXIT=" + $LASTEXITCODE)
Get-ChildItem "app\build\outputs\apk\release" -ErrorAction SilentlyContinue | Select-Object Name, Length
