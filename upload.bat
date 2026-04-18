@echo on
setlocal enabledelayedexpansion

cd /d %~dp0

echo ============================
echo GitHub SIMPLE AUTO (MANUAL)
echo ============================

:: Git 체크
git --version
if errorlevel 1 (
    echo [ERROR] Git not installed
    pause
    exit /b
)

:: 사용자 정보
git config user.name "poibos1"
git config user.email "poibos1@gmail.com"

:: -------------------------
:: repo 무조건 수동 입력
:: -------------------------
echo.
set /p repo=Enter repository name (ex: my-project): 

if "!repo!"=="" (
    echo [ERROR] repo is empty
    pause
    exit /b
)

echo [INFO] repo = !repo!
pause

:: -------------------------
:: Git 초기화
:: -------------------------
if not exist ".git" (
    echo [INFO] Initializing repository...
    git init
    git branch -M master
)

:: remote 강제 재설정
git remote remove origin >nul 2>&1
git remote add origin git@github.com:poibos1/!repo!.git

echo [INFO] remote set complete
pause

:: -------------------------
:: 커밋
:: -------------------------
set /p msg=Commit message (empty = auto): 
if "!msg!"=="" set msg=auto

git add .
git commit -m "!msg!"

echo [INFO] commit done
pause

:: -------------------------
:: 동기화
:: -------------------------
git fetch origin
git reset --hard origin/master

echo [INFO] sync done
pause

:: -------------------------
:: push
:: -------------------------
git push origin master --force

echo ============================
echo DONE
echo ============================

pause