import { cookies } from "next/headers";

export const AUTH_COOKIE_NAME = process.env.SESSION_COOKIE_NAME?.trim() || "bhumisetu_session";

export async function readAuthCookie() {
  const store = await cookies();
  return store.get(AUTH_COOKIE_NAME)?.value ?? null;
}

function shouldUseSecureCookie(): boolean {
  if (process.env.NODE_ENV !== "production") return false;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().toLowerCase() ?? "";
  if (
    appUrl.startsWith("http://localhost") ||
    appUrl.startsWith("http://127.0.0.1")
  ) {
    return false;
  }
  return true;
}

export async function setAuthCookie(token: string, expiresAt: Date, persistent: boolean) {
  const store = await cookies();
  store.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: shouldUseSecureCookie(),
    sameSite: "lax",
    path: "/",
    ...(persistent ? { expires: expiresAt } : {}),
  });
}

export async function clearAuthCookie() {
  const store = await cookies();
  store.set(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    secure: shouldUseSecureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
