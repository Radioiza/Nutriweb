@echo off
chcp 65001 >nul
title NutriApp - Servidor de Desarrollo
cd /d "%~dp0"

where python >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Python no esta instalado o no esta en el PATH.
    echo Instalalo desde https://www.python.org/ y vuelve a intentar.
    echo.
    pause
    exit /b 1
)

python iniciar.py

echo.
echo Presiona cualquier tecla para cerrar esta ventana...
pause >nul
