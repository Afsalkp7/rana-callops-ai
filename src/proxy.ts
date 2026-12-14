import { NextResponse, type NextRequest } from "next/server";
import { PUBLIC_PATHS, SESSION_COOKIE_NAME } from "@/lib/auth/constants";
import { safeReturnPath } from "@/lib/utils/safe-url";

/**
 * Optimistic route protection: requests without a session cookie are sent
 * to /login with a sanitised return path. This is only the first layer —
 * authenticated layouts verify the session against the backend, and the
 * backend authorises every API call.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (isPublic) return NextResponse.next();

  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE_NAME)?.value);
  if (hasSession) return NextResponse.next();

  const loginUrl = new URL("/login", request.url);
  const returnTo = safeReturnPath(`${pathname}${search}`);
  if (returnTo && returnTo !== "/") loginUrl.searchParams.set("returnTo", returnTo);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|ico|jpg|jpeg|webp|txt)$).*)"],
};
