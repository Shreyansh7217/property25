import { NextResponse, type NextRequest } from "next/server";
export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/images/properties/")) {
    const target = request.nextUrl.clone();
    target.pathname = "/api/protected-property-file";
    target.search = "";
    target.searchParams.set("path", request.nextUrl.pathname);
    return NextResponse.rewrite(target);
  }
  const source = request.nextUrl.searchParams.get("url") ?? "";
  if (
    source.startsWith("/images/properties/") ||
    source.startsWith("/api/property-media/") ||
    source.startsWith("/api/property-assets/")
  )
    return NextResponse.json(
      { message: "Protected property media must use authenticated delivery." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  return NextResponse.next();
}
export const config = {
  matcher: ["/images/properties/:path*", "/_next/image"],
};
