import { NextResponse, type NextRequest } from "next/server";
import { NO_STORE_HEADERS, clearSessionCookie, errorResponse, verifySameOrigin } from "@/lib/server/bff";

/** Clears the session cookie. The backend has no token revocation endpoint. */
export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) return errorResponse(403, "Cross-site request rejected");
  const response = NextResponse.json({ message: "Signed out" }, { headers: NO_STORE_HEADERS });
  return clearSessionCookie(response);
}
