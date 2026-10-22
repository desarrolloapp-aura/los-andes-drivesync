@echo off
set ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk
set ANDROID_SDK_ROOT=%LOCALAPPDATA%\Android\Sdk
set JAVA_HOME=C:\Program Files\Microsoft\jdk-17.0.19.10-hotspot
set PATH=%PATH%;%LOCALAPPDATA%\Android\Sdk\platform-tools;C:\Program Files\Microsoft\jdk-17.0.19.10-hotspot\bin
cd /d "%~dp0"
npx expo run:android
