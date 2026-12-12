@echo off
setlocal EnableExtensions EnableDelayedExpansion
title CRAFTERS BUILDER - DEV
cd /d "%~dp0"
color 0b
cls
if not defined CRAFTERS_PACK_BRANCH set "CRAFTERS_PACK_BRANCH=2027"

echo ========================================================
echo   CRAFTERS MODPACK - BUILDER TOOL
echo   [Preserva manifiestos, refresca indices y prepara overrides]
echo ========================================================
echo.

if not exist "packwiz.exe" goto :error
if not exist "mods" mkdir "mods"

echo [1/3] Registrando mods privados sin borrar manifiestos existentes...

for %%f in ("mods_github\*.jar") do (
    if exist "%%~f" (
        echo      - Procesando: %%~nxf
        set "FILE_HASH="
        for /f "usebackq delims=" %%H in (`powershell -NoProfile -Command "(Get-FileHash -LiteralPath '%%~ff' -Algorithm SHA256).Hash"`) do set "FILE_HASH=%%H"
        if not defined FILE_HASH goto :error

        copy /Y "%%f" "mods\%%~nxf" >nul
        if errorlevel 1 goto :error
        packwiz.exe url add "mods\%%~nxf" "https://raw.githubusercontent.com/Bksp/Crafters-Modpack/%CRAFTERS_PACK_BRANCH%/.minecraft/mods_github/%%~nxf?v=!FILE_HASH!" --meta-folder mods --force
        if errorlevel 1 goto :error
    )
)

echo [2/3] Refrescando el indice Packwiz...
packwiz.exe refresh
if errorlevel 1 goto :error

echo [3/3] Preparando configuraciones y recursos...
if exist "temp_overrides" rd /s /q "temp_overrides"
mkdir "temp_overrides\config"
mkdir "temp_overrides\shaderpacks"
mkdir "temp_overrides\resourcepacks"

if exist "config" xcopy /E /I /Y "config" "temp_overrides\config" >nul
if exist "resourcepacks" xcopy /E /I /Y "resourcepacks" "temp_overrides\resourcepacks" >nul
if exist "shaderpacks" xcopy /E /I /Y "shaderpacks" "temp_overrides\shaderpacks" >nul
if exist "temp_overrides\shaderpacks\*.toml" del /q "temp_overrides\shaderpacks\*.toml"

echo      - Comprimiendo overrides...
powershell -NoProfile -Command "$ErrorActionPreference='Stop'; Compress-Archive -Path 'temp_overrides\*' -DestinationPath 'config_overrides.zip' -Force"
if errorlevel 1 goto :error
rd /s /q "temp_overrides"

color 0e
echo.
echo Verifica los cambios antes de publicarlos:
echo ========================================================
git status -s
echo.
pause
exit /b 0

:error
color 0c
echo [ERROR] No se pudo preparar el modpack. Revisa el paso que fallo.
if exist "temp_overrides" rd /s /q "temp_overrides"
pause
exit /b 1
