@echo off
title ChessTramp · Servidor local
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  py -3 server.py
  goto :end
)
where python >nul 2>nul
if %errorlevel%==0 (
  python server.py
  goto :end
)
echo.
echo No se encontro Python. Instala Python 3 desde python.org y vuelve a intentarlo.
echo.
pause
:end
