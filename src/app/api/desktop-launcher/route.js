import { NextResponse } from "next/server";

function sanitizeOrigin(rawOrigin, fallbackOrigin) {
  try {
    const parsed = new URL(rawOrigin || fallbackOrigin);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.origin;
    }
  } catch {
    // ignore invalid origin
  }
  return fallbackOrigin;
}

export async function GET(request) {
  const reqUrl = new URL(request.url);
  const originParam = reqUrl.searchParams.get("origin");
  const os = (reqUrl.searchParams.get("os") || "windows").toLowerCase();
  const appOrigin = sanitizeOrigin(originParam, reqUrl.origin);
  const launchUrl = `${appOrigin}/?autostart=voice&source=desktop`;

  if (os === "mac") {
    const macScript = [
      "#!/bin/bash",
      `APP_URL="${launchUrl}"`,
      'if [ -d "/Applications/Google Chrome.app" ]; then',
      '  open -na "Google Chrome" --args --app="$APP_URL"',
      'elif [ -d "/Applications/Microsoft Edge.app" ]; then',
      '  open -na "Microsoft Edge" --args --app="$APP_URL"',
      "else",
      '  open "$APP_URL"',
      "fi",
      "",
    ].join("\n");

    return new NextResponse(macScript, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": 'attachment; filename="Indica-Desktop-Launcher.command"',
        "Cache-Control": "no-store",
      },
    });
  }

  // Transparent, user-auditable Windows Desktop App + Startup Auto-Launch script
  const windowsScript = [
    "@echo off",
    "setlocal EnableDelayedExpansion",
    `set "INDICA_URL=${launchUrl}"`,
    'set "STARTUP_DIR=%APPDATA%\\Microsoft\\Windows\\Start Menu\\Programs\\Startup"',
    'set "STARTUP_VBS=%STARTUP_DIR%\\Indica-AI-AutoStart.vbs"',
    'set "DESKTOP_CMD=%USERPROFILE%\\Desktop\\Indica AI.cmd"',
    "",
    'set "BROWSER_EXE="',
    'if exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" set "BROWSER_EXE=%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe"',
    'if not defined BROWSER_EXE if exist "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" set "BROWSER_EXE=%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe"',
    'if not defined BROWSER_EXE if exist "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" set "BROWSER_EXE=%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe"',
    'if not defined BROWSER_EXE if exist "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe" set "BROWSER_EXE=%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe"',
    "",
    "echo =========================================================",
    "echo   Indica AI — Desktop Web App & Windows Startup Setup",
    "echo =========================================================",
    "echo.",
    "if defined BROWSER_EXE (",
    '  echo [1/2] Saving silent PC startup launcher at:',
    '  echo       "%STARTUP_VBS%"',
    '  > "%STARTUP_VBS%" (',
    '    echo Set WshShell = CreateObject("WScript.Shell"^)',
    '    echo WshShell.Run """!BROWSER_EXE!"" --app=!INDICA_URL!", 1, False',
    "  )",
    '  if exist "%USERPROFILE%\\Desktop" (',
    '    > "%DESKTOP_CMD%" (',
    '      echo @echo off',
    '      echo start "" "!BROWSER_EXE!" --app="!INDICA_URL!"',
    "    )",
    "  )",
    "  echo [2/2] Opening Indica AI Desktop App with Hay Indica ready...",
    '  start "" "!BROWSER_EXE!" --app="!INDICA_URL!"',
    ") else (",
    "  echo Edge/Chrome executable not found in standard folders.",
    "  echo Opening Indica in your default browser instead...",
    '  start "" "!INDICA_URL!"',
    ")",
    "echo.",
    "echo Done! From now on, Indica launches automatically when your PC boots.",
    'echo (To disable auto-start anytime, delete "%STARTUP_VBS%".)',
    "timeout /t 4 >nul",
    "",
  ].join("\r\n");

  return new NextResponse(windowsScript, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": 'attachment; filename="Indica-Desktop-Setup.bat"',
      "Cache-Control": "no-store",
    },
  });
}
