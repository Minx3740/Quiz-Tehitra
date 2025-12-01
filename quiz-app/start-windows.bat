@echo off
REM ============================================
REM Quiz Master - Script de lancement Windows
REM ============================================

REM Aller dans le dossier backend
cd /d "%~dp0\backend"

echo Demarrage du serveur...

REM Ouvrir automatiquement le navigateur
start http://localhost:3000

REM Lancer npm start
call npm start

pause