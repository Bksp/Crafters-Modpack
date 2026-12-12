@echo off
setlocal enabledelayedexpansion
title CRAFTERS MODPACK - CLIENTE
cls

REM ========================================================
REM   CRAFTERS MODPACK - CLIENTE
REM   [Ruta: .minecraft-1.20.1-crafters]
REM ========================================================

REM Directorios clave
set "SCRIPT_DIR=%~dp0"
REM Quitar slash final si existe
if "%SCRIPT_DIR:~-1%"=="\" set "SCRIPT_DIR=%SCRIPT_DIR:~0,-1%"

set "MODPACK_NAME=.minecraft-1.20.1-crafters"
set "TARGET_DIR=%APPDATA%\%MODPACK_NAME%"

REM URLs
if not defined CRAFTERS_PACK_BRANCH set "CRAFTERS_PACK_BRANCH=2027"
set "PACK_URL=https://raw.githubusercontent.com/Bksp/Crafters-Modpack/%CRAFTERS_PACK_BRANCH%/.minecraft/pack.toml?v=%RANDOM%"
set "URL_PACKWIZ=https://github.com/packwiz/packwiz-installer-bootstrap/releases/download/v0.0.3/packwiz-installer-bootstrap.jar"

REM Nombres de archivo
set "BOOTSTRAP_FILE=packwiz-installer-bootstrap.jar"
set "LAUNCHER_FILE=SKlauncher.jar"

echo [1/5] Preparando entorno...
echo      - Directorio: %TARGET_DIR%

if not exist "%TARGET_DIR%" mkdir "%TARGET_DIR%"

REM ---------------------------------------------------------
REM 1. OBTENER SKLAUNCHER (EN CARPETA DE INSTALACION)
REM ---------------------------------------------------------
set "LAUNCHER_EXE=%TARGET_DIR%\%LAUNCHER_FILE%"

REM Preferir SKLauncher instalado oficialmente o su JAR portable oficial.
if not exist "%LAUNCHER_EXE%" if exist "%APPDATA%\sklauncher\SKlauncher.jar" (
    echo [INFO] Usando SKLauncher instalado desde su Setup oficial...
    copy /Y "%APPDATA%\sklauncher\SKlauncher.jar" "%LAUNCHER_EXE%" >nul
)

if not exist "%LAUNCHER_EXE%" if exist "%SCRIPT_DIR%\%LAUNCHER_FILE%" (
    echo [INFO] Copiando el JAR portable oficial de SKLauncher...
    copy /Y "%SCRIPT_DIR%\%LAUNCHER_FILE%" "%LAUNCHER_EXE%" >nul
)

if not exist "%LAUNCHER_EXE%" (
    echo [ERROR] Instala SKLauncher desde https://skmedix.pl/downloads
    echo         o coloca su JAR portable oficial junto a este script.
    start "" "https://skmedix.pl/downloads"
    pause
    exit /b 1
)

REM ---------------------------------------------------------
REM 2. ACTUALIZAR PACK (Packwiz)
REM ---------------------------------------------------------
echo.
echo [2/5] Verificando actualizador...
if not exist "%TARGET_DIR%\%BOOTSTRAP_FILE%" (
    echo      - Descargando Bootstrap...
    curl -fL -o "%TARGET_DIR%\%BOOTSTRAP_FILE%" "%URL_PACKWIZ%"
    if errorlevel 1 (
        echo [ERROR] No se pudo descargar el actualizador Packwiz.
        exit /b 1
    )
)

echo.
echo [3/5] Actualizando Mods...
cd /d "%TARGET_DIR%"
java -jar "%BOOTSTRAP_FILE%" -g -s client "%PACK_URL%"

if %errorlevel% neq 0 (
    echo [ERROR] Fallo la actualizacion del modpack. Se cancela el inicio.
    pause
    exit /b 1
)


REM ---------------------------------------------------------
REM 2.5 ARREGLO MANUAL DE ARCHIVOS (Hash Fix)
REM ---------------------------------------------------------
echo.
echo.
echo [INFO] Descargando y aplicando configuraciones globales (Overrides)...

REM Descargamos el ZIP generado por BUILD_DEV (contiene config/ y ajustes de shaders)
REM Usamos PowerShell en lugar de curl para mejor manejo de errores y redirecciones
powershell -NoProfile -Command "$ErrorActionPreference='Stop'; try { Invoke-WebRequest -Uri 'https://raw.githubusercontent.com/Bksp/Crafters-Modpack/%CRAFTERS_PACK_BRANCH%/.minecraft/config_overrides.zip?v=%RANDOM%' -OutFile '%TARGET_DIR%\config_overrides.zip' } catch { Write-Error $_; exit 1 }"
if errorlevel 1 goto :config_error

REM Verificar si se descargo algo valido (mayor a 1KB)
for %%I in ("%TARGET_DIR%\config_overrides.zip") do if %%~zI LSS 1000 (
    echo [ERROR] El archivo descargado parece corrupto o vacio.
    del "%TARGET_DIR%\config_overrides.zip"
    goto :config_error
)

echo      - Instalando solo archivos de configuracion nuevos...
powershell -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT_DIR%\sync-overrides.ps1" -Archive "%TARGET_DIR%\config_overrides.zip" -Destination "%TARGET_DIR%"
if errorlevel 1 goto :config_error
del "%TARGET_DIR%\config_overrides.zip"


REM ---------------------------------------------------------
REM 2.6 ACTUALIZAR OPTIONS.TXT
REM ---------------------------------------------------------
echo.
echo [INFO] Verificando options.txt...
curl -fL -o "%TARGET_DIR%\options_new.txt" "https://raw.githubusercontent.com/Bksp/Crafters-Modpack/%CRAFTERS_PACK_BRANCH%/.minecraft/options.txt"

if exist "%TARGET_DIR%\options_new.txt" (
    for %%I in ("%TARGET_DIR%\options_new.txt") do if %%~zI LSS 100 del "%TARGET_DIR%\options_new.txt"
)

if exist "%TARGET_DIR%\options_new.txt" (
    echo.
    echo [AVISO] Se ha descargado un archivo options.txt actualizado.
    echo          (RECOMENDADO: SI, para aplicar configuracion optima)
    set /p "OPT_CHOICE=Deseas reemplazar el options.txt existente? (S/N): "
    
    if /i "!OPT_CHOICE!"=="S" (
        move /Y "%TARGET_DIR%\options_new.txt" "%TARGET_DIR%\options.txt" >nul
        echo [INFO] Options.txt actualizado.
    ) else (
        del "%TARGET_DIR%\options_new.txt"
        echo [INFO] Conservando archivo actual.
    )
)


REM ---------------------------------------------------------
REM 3. GESTION DE MODS PRIVADOS (Packwiz Managed)
REM ---------------------------------------------------------
REM Antes se copiaban manualmente. Ahora estan integrados en Packwiz.
REM Esta seccion queda vacia porque el paso 2 ya los descargo.

REM ---------------------------------------------------------
REM 4. INYECCION DE PERFIL (launcher_profiles.json)
REM ---------------------------------------------------------
if not exist "launcher_profiles.json" (
    echo [ALERTA] No se encontro perfil. Se creara uno nuevo.
)

REM ---------------------------------------------------------
REM 5. LANZAMIENTO
REM ---------------------------------------------------------
echo.
echo [5/5] Iniciando SKLauncher...
echo      - Ejecutable: %LAUNCHER_EXE%
echo      - Directorio: %TARGET_DIR%

REM Asegurarnos de estar en el directorio correcto
cd /d "%TARGET_DIR%"

REM Ejecutar EL JAR QUE ESTA EN APPDATA, no el del script
set "JAVA_EXE=javaw"
if exist "%APPDATA%\sklauncher\jre\bin\javaw.exe" set "JAVA_EXE=%APPDATA%\sklauncher\jre\bin\javaw.exe"
start "" "%JAVA_EXE%" -jar "%LAUNCHER_EXE%" --workDir "%TARGET_DIR%"
timeout /t 10 >nul
exit

:config_error
echo [ERROR] No se pudieron aplicar los archivos de configuracion. Se cancela el inicio.
if exist "%TARGET_DIR%\config_overrides.zip" del "%TARGET_DIR%\config_overrides.zip"
pause
exit /b 1