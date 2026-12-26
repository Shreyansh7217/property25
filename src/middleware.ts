import { NextResponse, type NextRequest } from "next/server";
export function middleware(request: NextRequest) {
  // A layout cannot see which page was asked for; the dashboard needs it to send buyers to their own page.
  if (request.nextUrl.pathname.startsWith("/dashboard/buyer/")) {
    const headers = new Headers(request.headers);
    headers.set("x-property25-path", request.nextUrl.pathname);
    return NextResponse.next({ request: { headers } });
  }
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
  matcher: ["/images/properties/:path*", "/_next/image", "/dashboard/buyer/:path+"],
};
