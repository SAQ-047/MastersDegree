@echo off
setlocal EnableExtensions EnableDelayedExpansion
chcp 65001 >nul
cd /d "%~dp0"

title QazStyle Lab — Launcher

set "NO_BROWSER=0"
set "FORCE_REBUILD=0"
for %%A in (%*) do (
    if /I "%%~A"=="--no-browser" set "NO_BROWSER=1"
    if /I "%%~A"=="--rebuild" set "FORCE_REBUILD=1"
)

echo ========================================================
echo   QazStyle Lab — Запуск цифровой платформы
echo ========================================================
echo.

where node >nul 2>&1
if errorlevel 1 (
    echo [ОШИБКА] Node.js не найден в PATH. Установите Node.js 20+ и повторите попытку.
    goto :fail
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [ОШИБКА] npm не найден в PATH.
    goto :fail
)

for /f "tokens=*" %%V in ('node -v') do set "NODE_VER=%%V"
echo [OK] Node.js: !NODE_VER!

if not exist ".env" (
    if exist ".env.example" (
        echo [INFO] Файл .env не найден — создаю из .env.example...
        copy /Y ".env.example" ".env" >nul
        if errorlevel 1 (
            echo [ОШИБКА] Не удалось создать .env.
            goto :fail
        )
    ) else (
        echo [ОШИБКА] Не найдены .env и .env.example.
        goto :fail
    )
) else (
    echo [OK] Файл .env найден.
)

if not exist "node_modules" (
    echo [INFO] Папка node_modules не найдена — устанавливаю зависимости...
    call npm install
    if errorlevel 1 (
        echo [ОШИБКА] Ошибка установки зависимостей npm install.
        goto :fail
    )
) else (
    echo [OK] Зависимости node_modules установлены.
)

netstat -ano | findstr /R /C:":3000 .*LISTENING" >nul 2>&1
if not errorlevel 1 (
    echo [ПРЕДУПРЕЖДЕНИЕ] Порт 3000 уже занят другим процессом.
    echo Откройте http://127.0.0.1:3000 в браузере или остановите предыдущий сервер.
    goto :fail
)

echo [INFO] Применяю миграции базы данных PostgreSQL...
call npm run db:migrate
if errorlevel 1 (
    echo [ОШИБКА] Не удалось применить миграции БД.
    goto :fail
)

echo [INFO] Проверяю и заполняю учебные данные (seed)...
call npm run db:seed
if errorlevel 1 (
    echo [ОШИБКА] Не удалось выполнить seed базы данных.
    goto :fail
)

if "!FORCE_REBUILD!"=="1" (
    echo [INFO] Запрошена пересборка проекта --rebuild...
    call npm run build
    if errorlevel 1 (
        echo [ОШИБКА] Ошибка сборки npm run build.
        goto :fail
    )
) else if not exist ".next\BUILD_ID" (
    echo [INFO] Продакшен-сборка не найдена — выполняю npm run build...
    call npm run build
    if errorlevel 1 (
        echo [ОШИБКА] Ошибка сборки npm run build.
        goto :fail
    )
) else (
    echo [OK] Продакшен-сборка .next готова.
)

echo.
echo [INFO] Запускаю сервер QazStyle Lab на http://127.0.0.1:3000
echo [INFO] Для остановки сервера закройте это окно или нажмите Ctrl+C.
echo.

if "!NO_BROWSER!"=="0" (
    start "" /B cmd /c "timeout /t 2 /nobreak >nul && start http://127.0.0.1:3000"
)

call npm run start
if errorlevel 1 (
    echo [ОШИБКА] Сервер завершился с ошибкой.
    goto :fail
)

goto :eof

:fail
echo.
echo Запуск прерван. Проверьте сообщения выше.
if "!NO_BROWSER!"=="0" pause
exit /b 1
