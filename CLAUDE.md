# SpaceTV App — Agent Rules

## Release Verification Rule (MANDATORY)

**Every time a new APK is built and exported, BEFORE claiming the task is complete, perform these verification steps:**

### Step 1: Confirm Build Output Exists
```bash
dir "E:\OPENCODE_PROJECTS\SPACETV_APP\release\*.apk"
```
If no APK exists, the build failed. STOP and fix.

### Step 2: Confirm APK Size is Reasonable
- Debug APK should be > 50 MB
- Release APK should be > 50 MB
- If size is < 10 MB, the APK is incomplete. STOP and rebuild.

### Step 3: Confirm Source Files Were Actually Modified
For each file the agent claims to have changed, verify:
```bash
# Check file was modified today (not stale)
forfiles /P "path\to\file" /M "filename" /D +0
```
Or read the file and confirm the expected content is present.

### Step 4: Confirm Sync + Build Were Run
```bash
cd "E:\OPENCODE_PROJECTS\SPACETV_APP"
npx cap sync android
cd android
.\gradlew.bat assembleStandardRelease
```
The build must say BUILD SUCCESSFUL. If not, STOP.

### Step 5: Confirm APK Was Copied to Release Dir
```bash
copy "android\app\build\outputs\apk\standard\release\SpaceTv-Mobile.apk" "release\SpaceTv-Mobile.apk"
```

### Step 6: Compare with Previous APK (if exists)
If a previous release APK exists in `release/`, compare sizes:
- New APK should NOT be identical size to old one (unless no code changes)
- If sizes match exactly and changes were made, the build did not pick up changes

### Step 7: Final Verification Checklist
Before reporting "APK ready", confirm ALL of the following:
- [ ] APK file exists in `release/` directory
- [ ] APK size > 50 MB
- [ ] Source files contain expected changes
- [ ] Build log shows BUILD SUCCESSFUL
- [ ] APK was NOT just copied from an old build

**NEVER skip this verification. NEVER report an APK as ready without completing all steps.**
