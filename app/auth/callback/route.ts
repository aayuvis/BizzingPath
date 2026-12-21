import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

/** The magic link lands here: exchange the code for a session, then go to Today. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const sb = await supabaseServer();
  if (code && sb) await sb.auth.exchangeCodeForSession(code);
  return NextResponse.redirect(new URL("/today", request.url));
}
