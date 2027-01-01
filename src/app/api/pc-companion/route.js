import { NextResponse } from "next/server";

const COMPANION_JS = String.raw`const http = require("http");
const { execFile } = require("child_process");

const PORT = 4765;
const HOST = "127.0.0.1";

function isAllowedOrigin(origin) {
  if (!origin) return true;
  try {
    const u = new URL(origin);
    if (u.hostname === "localhost" || u.hostname === "127.0.0.1") return true;
    if (u.protocol === "https:" && u.hostname.endsWith(".vercel.app")) return true;
  } catch {
    return false;
  }
  return false;
}

function sanitizeSafeTargetUrl(raw) {
  if (!raw || typeof raw !== "string" || raw.length > 1000) return "";
  const normalized = raw.trim().replace(/\s+/g, "%20");
  if (/[\r\n\0"'\x60|;<>^$]/.test(normalized)) return "";
  if (/^spotify:(?:track|album|playlist|artist|search):[A-Za-z0-9%._+!*'()~:-]+$/i.test(normalized) || normalized === "spotify:") {
    return normalized;
  }
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol === "https:" || parsed.protocol === "http:" || parsed.protocol === "spotify:") {
      return normalized;
    }
    return "";
  } catch {
    return "";
  }
}

function launchOnHost(targetUrl) {
  return new Promise((resolve, reject) => {
    execFile("explorer.exe", [targetUrl], { windowsHide: true }, (err) => {
      if (err && err.code && err.code !== 1) reject(err);
      else resolve();
    });
  });
}

const server = http.createServer((req, res) => {
  const origin = req.headers.origin;
  res.setHeader("Access-Control-Allow-Origin", origin && isAllowedOrigin(origin) ? origin : "http://localhost:3000");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Private-Network", "true");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, service: "indica-pc-companion", platform: process.platform }));
    return;
  }
  if (req.method === "POST" && req.url === "/execute") {
    let rawBody = "";
    req.on("data", (c) => {
      rawBody += c;
      if (rawBody.length > 16384) req.destroy();
    });
    req.on("end", async () => {
      try {
        const body = JSON.parse(rawBody || "{}");
        const primary = body.preferDesktopApp ? sanitizeSafeTargetUrl(body.deepLinkUrl) : "";
        const target = primary || sanitizeSafeTargetUrl(body.url) || sanitizeSafeTargetUrl(body.fallbackUrl);
        if (!target) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: false, error: "Unsafe URL" }));
          return;
        }
        await launchOnHost(target);
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true, launched: target }));
      } catch (e) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: e?.message || "Launch failed" }));
      }
    });
    return;
  }
  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ ok: false }));
});

server.listen(PORT, HOST, () => {
  console.log("Indica PC Companion active on http://" + HOST + ":" + PORT);
});`;

export async function GET() {
  const base64Script = Buffer.from(COMPANION_JS, "utf8").toString("base64");
  const batScript = [
    "@echo off",
    "setlocal",
    'set "APP_DIR=%LOCALAPPDATA%\\IndicaAI"',
    'if not exist "%APP_DIR%" mkdir "%APP_DIR%"',
    'set "COMP_FILE=%APP_DIR%\\indica-pc-companion.cjs"',
    'set "STARTUP_VBS=%APPDATA%\\Microsoft\\Windows\\Start Menu\\Programs\\Startup\\Indica-PC-Companion.vbs"',
    "",
    "where node >nul 2>&1",
    "if errorlevel 1 (",
    "  echo Node.js is required to run Indica PC Companion. Please install Node.js LTS from nodejs.org.",
    "  pause",
    "  exit /b 1",
    ")",
    "",
    `powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \\"CommandLine like '%indica-pc-companion.cjs%'\\" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"`,
    `powershell -NoProfile -Command "[IO.File]::WriteAllBytes('%COMP_FILE%', [Convert]::FromBase64String('${base64Script}'))"`,
    "",
    '> "%STARTUP_VBS%" (',
    '  echo Set WshShell = CreateObject("WScript.Shell"^)',
    '  echo WshShell.Run "node ""%COMP_FILE%""", 0, False',
    ")",
    "",
    'echo Starting Indica PC Companion silently on http://127.0.0.1:4765 ...',
    'start "" /min wscript.exe "%STARTUP_VBS%"',
    "echo Done! Indica can now launch sites, YouTube, and Spotify directly on your PC.",
    "timeout /t 3 >nul",
    "",
  ].join("\r\n");

  return new NextResponse(batScript, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": 'attachment; filename="Indica-PC-Companion.bat"',
      "Cache-Control": "no-store",
    },
  });
}
