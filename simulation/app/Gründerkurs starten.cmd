@echo off
setlocal
set "NODE_EXE=%~dp0runtime\node.exe"
if not exist "%NODE_EXE%" (
    set "NODE_EXE=node.exe"
    where node.exe >nul 2>nul
    if errorlevel 1 (
        if exist "%ProgramFiles%\nodejs\node.exe" (
            set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"
        ) else (
            echo Die portable Laufzeit fehlt. Bitte das vollstaendige Testpaket entpacken.
            pause
            exit /b 1
        )
    )
)
"%NODE_EXE%" "%~dp0start-windows.mjs"
if errorlevel 1 pause
