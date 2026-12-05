import { createHmac, timingSafeEqual } from "crypto";

export const SESSION_COOKIE_NAME = "indica_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

function getSessionSecret() {
  const secret = process.env.AUTH_SESSION_SECRET;
  if (!secret) throw new Error("AUTH_SESSION_SECRET is required.");
  return secret;
}

function encodeSession(user) {
  const payload = {
    sub: String(user.id || ""),
    email: String(user.email || ""),
    name: String(user.name || "Google User"),
    avatar: String(user.avatar || ""),
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
  };
  if (!payload.sub || !payload.email) throw new Error("Verified Google identity is required.");

  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = createHmac("sha256", getSessionSecret()).update(encoded).digest("base64url");
  return `${encoded}.${signature}`;
}

export function setSessionCookie(response, user) {
  response.cookies.set(SESSION_COOKIE_NAME, encodeSession(user), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie(response) {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

function parseCookies(header) {
  const cookies = new Map();
  for (const part of String(header || "").split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    cookies.set(part.slice(0, separator).trim(), part.slice(separator + 1).trim());
  }
  return cookies;
}

function verifySession(value) {
  if (!value) return null;
  const separator = value.lastIndexOf(".");
  if (separator < 1) return null;

  const encoded = value.slice(0, separator);
  const suppliedSignature = value.slice(separator + 1);
  const expectedSignature = createHmac("sha256", getSessionSecret()).update(encoded).digest("base64url");
  const supplied = Buffer.from(suppliedSignature);
  const expected = Buffer.from(expectedSignature);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!payload.sub || !payload.email || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return { id: String(payload.sub), email: String(payload.email), name: String(payload.name || "") };
  } catch {
    return null;
  }
}

export function getAuthenticatedUser(request) {
  const cookies = parseCookies(request.headers.get("cookie"));
  return verifySession(cookies.get(SESSION_COOKIE_NAME));
}
