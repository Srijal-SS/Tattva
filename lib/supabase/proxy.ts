import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "./database.types";

/** Refreshes the Supabase auth session cookies and gates Studio for signed-in non-admin users. */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return supabaseResponse;

  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options));
        Object.entries(headers).forEach(([headerKey, value]) => supabaseResponse.headers.set(headerKey, value));
      },
    },
  });

  // Validates the JWT and triggers cookie refresh when needed.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims as { app_metadata?: { role?: string } } | undefined;

  // Signed-in learners/parents shouldn't enter Studio unless granted app_metadata.role = 'admin'.
  // Unauthenticated visitors keep access to demo Studio in localStorage.
  if (claims && request.nextUrl.pathname.startsWith("/admin") && claims.app_metadata?.role !== "admin") {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/learn";
    redirectUrl.search = "";
    const redirectResponse = NextResponse.redirect(redirectUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => redirectResponse.cookies.set(cookie));
    return redirectResponse;
  }

  return supabaseResponse;
}
