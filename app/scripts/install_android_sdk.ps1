$ErrorActionPreference = 'Continue'
$sdk = "$env:LOCALAPPDATA\Android\Sdk"
$env:JAVA_HOME = "C:\Program Files\Microsoft\jdk-21.0.13.102-hotspot"
$env:ANDROID_HOME = $sdk
$env:ANDROID_SDK_ROOT = $sdk
$env:Path = "$env:JAVA_HOME\bin;$sdk\platform-tools;$env:Path"
$sm = Join-Path $sdk "cmdline-tools\latest\bin\sdkmanager.bat"
Write-Output "JAVA: $(& "$env:JAVA_HOME\bin\java.exe" -version 2>&1 | Select-Object -First 1)"
$yes = "y`n" * 40
$yes | & $sm --sdk_root=$sdk --licenses 2>&1 | Select-Object -Last 3
$yes | & $sm --sdk_root=$sdk "platform-tools" "platforms;android-35" "build-tools;35.0.0" 2>&1 | Select-Object -Last 8
Write-Output "--- installed ---"
Get-ChildItem "$sdk\platforms" -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Name
Get-ChildItem "$sdk\build-tools" -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Name
Test-Path "$sdk\platform-tools\adb.exe"
