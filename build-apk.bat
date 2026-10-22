@echo off
echo Configurando el entorno de Android...
set ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk
set ANDROID_SDK_ROOT=%LOCALAPPDATA%\Android\Sdk
set JAVA_HOME=C:\Program Files\Microsoft\jdk-17.0.19.10-hotspot
set PATH=%PATH%;%LOCALAPPDATA%\Android\Sdk\platform-tools;C:\Program Files\Microsoft\jdk-17.0.19.10-hotspot\bin

echo Construyendo la aplicacion (APK) en modo Release (esto tomara unos minutos)...
cd /d "%~dp0android"
call gradlew assembleRelease

echo.
echo Copiando la APK al Escritorio...
copy /Y "app\build\outputs\apk\release\app-release.apk" "C:\Users\usuario\Desktop\Aura Ingenieria DriveSync.apk"

echo.
echo ¡Proceso Completado! Busca el archivo Aura Ingenieria DriveSync.apk en tu Escritorio.
pause
