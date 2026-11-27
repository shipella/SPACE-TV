@echo off
cd /d E:\OPENCODE_PROJECTS\SPACETV_APP\android
echo Starting assembleRelease at %TIME%
.\gradlew.bat assembleRelease > E:\OPENCODE_PROJECTS\SPACETV_APP\build_log.txt 2>&1
echo Exit code: %ERRORLEVEL% >> E:\OPENCODE_PROJECTS\SPACETV_APP\build_log.txt
echo Build finished at %TIME% >> E:\OPENCODE_PROJECTS\SPACETV_APP\build_log.txt
