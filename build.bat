@echo off
set JAVA_HOME=C:\Program Files\Java\jdk-21.0.10
cd /d "%~dp0android"
gradlew.bat assembleDebug
