@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title Neo Music - test run
set "FLUTTER_DIR=%USERPROFILE%\flutter"

rem ---------- 1. Flutter ----------
where flutter >nul 2>nul
if not errorlevel 1 goto :have_flutter
if exist "%FLUTTER_DIR%\bin\flutter.bat" goto :add_path

echo [!] Flutter not found.
choice /m "Install Flutter automatically into %FLUTTER_DIR% (about 1.5 GB)"
if errorlevel 2 goto :fail

where git >nul 2>nul
if not errorlevel 1 goto :have_git
where winget >nul 2>nul
if errorlevel 1 goto :no_winget
echo Installing Git...
winget install --id Git.Git -e --accept-package-agreements --accept-source-agreements
set "PATH=%ProgramFiles%\Git\cmd;%PATH%"
:have_git
echo Downloading Flutter (a few minutes)...
git clone https://github.com/flutter/flutter.git -b stable "%FLUTTER_DIR%"
if errorlevel 1 goto :fail
powershell -NoProfile -Command "[Environment]::SetEnvironmentVariable('Path', [Environment]::GetEnvironmentVariable('Path','User') + ';%FLUTTER_DIR%\bin', 'User')"

:add_path
set "PATH=%FLUTTER_DIR%\bin;%PATH%"

:have_flutter
rem ---------- 2. Visual Studio C++ ----------
set "VSW=%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe"
set "VSPATH="
if exist "%VSW%" for /f "usebackq delims=" %%i in (`"%VSW%" -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath`) do set "VSPATH=%%i"
if defined VSPATH goto :have_vs

echo [!] Visual Studio with "Desktop development with C++" not found.
choice /m "Install Visual Studio 2022 Community with C++ (about 6-8 GB)"
if errorlevel 2 goto :fail
where winget >nul 2>nul
if errorlevel 1 goto :no_winget
winget install --id Microsoft.VisualStudio.2022.Community -e --accept-package-agreements --accept-source-agreements --override "--passive --norestart --wait --add Microsoft.VisualStudio.Workload.NativeDesktop --includeRecommended"

:have_vs
rem ---------- 3. Project ----------
if exist windows goto :have_runner
echo [1/3] Generating Windows runner...
call flutter create . --project-name neo_music --org app.neomusic --platforms=windows
if errorlevel 1 goto :fail
if exist test rmdir /s /q test
:have_runner

echo [2/3] Getting packages...
call flutter pub get
if errorlevel 1 goto :fail

echo [3/3] Starting Neo Music. Press r = hot reload, q = quit.
call flutter run -d windows
if errorlevel 1 goto :fail
exit /b 0

:no_winget
echo [!] winget not found. Install manually:
echo     Git:     https://git-scm.com/download/win
echo     Flutter: https://docs.flutter.dev/get-started/install/windows/desktop
goto :fail

:fail
echo.
echo [!] Stopped. If it failed, run "flutter doctor" and send me the text.
pause
exit /b 1
