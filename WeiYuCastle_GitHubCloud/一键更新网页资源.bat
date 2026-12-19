@echo off
chcp 65001 >nul
echo ===================================================
echo   维予城堡 Android Studio 网页资源一键更新脚本
echo ===================================================
echo.
set /p SRC="请把新版 WeiYuCastle_v5 文件夹拖到这里，然后按回车: "
set SRC=%SRC:"=%
if not exist "%SRC%\index.html" (
    echo [错误] 找不到 index.html，请确认拖入的是 WeiYuCastle_v5 文件夹！
    pause
    exit /b
)
echo 正在同步最新网页资源到 app\src\main\assets\www ...
xcopy "%SRC%\*" "%~dp0app\src\main\assets\www\" /E /Y /I >nul
echo.
echo [完成] 已更新完毕！现在回到 Android Studio 点 Build APK 即可。
pause
