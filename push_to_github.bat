@echo off
setlocal EnableExtensions
title Push "fart" to GitHub
cd /d "%~dp0"
set "OWNER=myceliation"
set "REPO=fart"
set "SITE=https://%OWNER%.github.io/%REPO%/"
echo.
echo  Push "Brown Trombone" to github.com/%OWNER%/%REPO%
echo  Folder: %CD%
echo  ------------------------------------------------------------

echo [1/6] Checking for git...
where git >nul 2>nul || (echo   [FAIL] git is not installed. Install it with:  winget install --id Git.Git -e & goto :fail)
echo   [OK]

echo [2/6] Checking for the GitHub CLI (gh)...
where gh >nul 2>nul || (echo   [FAIL] gh is not installed. Install it with:  winget install --id GitHub.cli -e   then reopen this window. & goto :fail)
echo   [OK]

echo [3/6] Checking GitHub sign-in...
gh auth status >nul 2>nul
if errorlevel 1 (
  echo   Not signed in. A browser window will open.
  gh auth login --hostname github.com --git-protocol https --web || (echo   [FAIL] Sign-in did not finish. & goto :fail)
)
gh auth setup-git >nul 2>nul
echo   [OK]

echo [4/6] Preparing the local repository...
if not exist "index.html" (echo   [FAIL] index.html is missing. Run this file from the fart folder. & goto :fail)
if not exist ".git" (
  git init -b main >nul || (echo   [FAIL] git init failed. & goto :fail)
)
git config user.name >nul 2>nul || git config user.name "%OWNER%"
git config user.email >nul 2>nul || git config user.email "%OWNER%@users.noreply.github.com"
git add -A
git diff --cached --quiet
if errorlevel 1 (
  git commit -q -m "Update Brown Trombone" || (echo   [FAIL] Commit failed. & goto :fail)
  echo   [OK] Changes committed.
) else (
  echo   [OK] Nothing new to commit.
)

echo [5/6] Creating or updating github.com/%OWNER%/%REPO%...
gh repo view %OWNER%/%REPO% >nul 2>nul
if errorlevel 1 (
  gh repo create %OWNER%/%REPO% --public --description "Brown Trombone: a rear end that answers in farts. Physical-model synthesiser, adjustable anatomy, 3D viewer. VPL." --homepage "%SITE%" --source . --remote origin --push || (echo   [FAIL] Could not create the repository. & goto :fail)
  echo   [OK] Repository created and pushed.
) else (
  git remote get-url origin >nul 2>nul || git remote add origin https://github.com/%OWNER%/%REPO%.git
  git pull --rebase -q origin main 2>nul
  git push -u origin main || (echo   [FAIL] Push failed. Read the message above, then run this file again. & goto :fail)
  echo   [OK] Pushed.
)

echo [6/6] Turning on GitHub Pages (main branch, root folder)...
gh api -X POST repos/%OWNER%/%REPO%/pages -f "source[branch]=main" -f "source[path]=/" >nul 2>nul
gh api repos/%OWNER%/%REPO%/pages >nul 2>nul || (echo   [WARN] Pages is not on yet. Turn it on in Settings ^> Pages: branch main, folder /root. & goto :done)
echo   [OK] Pages is on. The first build takes a minute or two.

:done
echo  ------------------------------------------------------------
echo  Done.
echo  Site: %SITE%
echo  Repo: https://github.com/%OWNER%/%REPO%
echo.
pause
exit /b 0

:fail
echo  ------------------------------------------------------------
echo  Stopped. Fix the step marked [FAIL] and run this file again.
echo.
pause
exit /b 1
