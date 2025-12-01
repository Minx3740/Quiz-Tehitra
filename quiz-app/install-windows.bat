@echo off
REM ============================================
REM Quiz Master - Script d'installation Windows
REM ============================================

setlocal enabledelayedexpansion
cd /d "%~dp0\backend"

color 0A
cls


echo    --- Quiz Master - Installation Windows ---  


REM Étape 1 : Vérification de Node.js
echo Etape 1/5 : Verification de Node.js...
node -v >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo  Node.js n'est pas installe.
    set /p choice="-- Voulez-vous l'installer maintenant ? (y/N): "
    if /I "!choice!"=="Y" (
        echo  Telechargement de Node.js...
        start https://nodejs.org/en/download/
        echo Veuillez installer Node.js manuellement puis relancer ce script.
        pause
        exit /b 1
    ) else (
        echo  Installation annulee. Node.js est requis.
        pause
        exit /b 1
    )
) else (
    for /f "tokens=*" %%i in ('node -v') do set NODE_VERSION=%%i
    echo  Node.js trouve : !NODE_VERSION!
)
echo.

REM Étape 2 : Vérification de npm
echo Etape 2/5 : Verification de npm...
npm -v >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo   npm n'est pas installe.
    set /p choice="-- Voulez-vous l'installer maintenant ? (y/N): "
    if /I "!choice!"=="Y" (
        echo  npm est inclus avec Node.js. Veuillez reinstaller Node.js.
        start https://nodejs.org/en/download/
        pause
        exit /b 1
    ) else (
        echo  Installation annulee. npm est requis.
        pause
        exit /b 1
    )
) else (
    for /f "tokens=*" %%i in ('npm -v') do set NPM_VERSION=%%i
    echo  npm trouve : !NPM_VERSION!
)
echo.

REM Étape 3 : Vérification de MySQL
echo   Etape 3/5 : Vérification de MySQL...
mysql --version >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo   MySQL n'est pas installe.
    set /p choice="-- Voulez-vous l'installer maintenant ? (y/N): "
    if /I "!choice!"=="Y" (
        echo  Telechargement de MySQL...
        start https://dev.mysql.com/downloads/installer/
        echo  Veuillez installer MySQL manuellement puis relancer ce script.
        pause
        exit /b 1
    ) else (
        echo  Installation annulee. MySQL est requis.
        pause
        exit /b 1
    )
) else (
    for /f "tokens=*" %%i in ('mysql --version') do set MYSQL_VERSION=%%i
    echo  MySQL trouve : !MYSQL_VERSION!
)
echo.

REM Étape 4 : Installer les dépendances npm
echo   Etape 4/5 : Installation des dependances npm...
call npm install
if %ERRORLEVEL% neq 0 (
    echo  Erreur lors de l'installation des dependances.
    pause
    exit /b 1
)
echo Dependances npm installees
echo.

REM Étape 5 : Importer la base de données
echo  Etape 5/5 : Configuration de la base de donnees...
cd /d "%~dp0\database"
set /p MYSQL_PASSWORD="Entrez votre mot de passe MySQL (ou laissez vide si aucun): "
if "!MYSQL_PASSWORD!"=="" (
    mysql -u root < quiz_db.sql
) else (
    mysql -u root -p!MYSQL_PASSWORD! < quiz_db.sql
)
echo  Base de donnees creee
echo.


echo    Installation terminee !
pause