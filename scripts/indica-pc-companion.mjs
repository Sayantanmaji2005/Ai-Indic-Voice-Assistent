import http from "node:http";
import { execFile } from "node:child_process";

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

function isSafeTargetUrl(raw) {
  if (!raw || typeof raw !== "string" || raw.length > 1000) return false;
  const trimmed = raw.trim();
  // execFile spawns explorer.exe directly (no shell), so standard URL '&' params are safe; block shell/whitespace/quote control chars
  if (/[\r\n\s\0"'`|;<>^$]/.test(trimmed)) return false;
  if (/^spotify:(?:track|album|playlist|artist|search):[A-Za-z0-9%._+!*'()~-]+$/i.test(trimmed) || trimmed === "spotify:") {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:" || parsed.protocol === "spotify:";
  } catch {
    return false;
  }
}

function launchOnHost(targetUrl) {
  return new Promise((resolve, reject) => {
    if (process.platform === "win32") {
      execFile("explorer.exe", [targetUrl], { windowsHide: true }, (err) => {
        // explorer.exe often exits with code 1 even when the shell launch succeeds
        if (err && err.code && err.code !== 1) {
          reject(err);
        } else {
          resolve();
        }
      });
      return;
    }
    const opener = process.platform === "darwin" ? "open" : "xdg-open";
    execFile(opener, [targetUrl], (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

function setCorsHeaders(req, res) {
  const origin = req.headers.origin;
  if (origin && isAllowedOrigin(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  } else {
    res.setHeader("Access-Control-Allow-Origin", "http://localhost:3000");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Private-Network", "true");
}

const server = http.createServer(async (req, res) => {
  setCorsHeaders(req, res);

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
    req.on("data", (chunk) => {
      rawBody += chunk;
      if (rawBody.length > 16384) {
        req.destroy();
      }
    });
    req.on("end", async () => {
      try {
        const body = JSON.parse(rawBody || "{}");
        const { type, url, fallbackUrl, deepLinkUrl, preferDesktopApp } = body;
        const primary = preferDesktopApp && isSafeTargetUrl(deepLinkUrl) ? deepLinkUrl : url;
        const target = isSafeTargetUrl(primary) ? primary : (isSafeTargetUrl(fallbackUrl) ? fallbackUrl : "");
        if (!target) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: false, error: "Unsafe or unsupported URL" }));
          return;
        }
        await launchOnHost(target);
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true, launched: target, type: type || "open_site" }));
      } catch (err) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: err?.message || "Launch failed" }));
      }
    });
    return;
  }

  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ ok: false, error: "Not found" }));
});

server.listen(PORT, HOST, () => {
  console.log(`Indica PC Companion listening on http://${HOST}:${PORT}`);
});
