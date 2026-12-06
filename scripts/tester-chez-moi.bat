@echo off
rem Test des chaines depuis ta connexion (Windows). Double-clique sur ce fichier.
rem Il faut Node.js (https://nodejs.org) et Google Chrome ou Microsoft Edge.
chcp 65001 >nul
cd /d "%~dp0.."
where node >nul 2>nul || (echo Node.js n'est pas installe : telecharge-le sur https://nodejs.org puis relance. & pause & exit /b 1)
if not exist node_modules\playwright call npm install --no-audit --no-fund
node scripts\tester-chez-moi.mjs %*
pause
