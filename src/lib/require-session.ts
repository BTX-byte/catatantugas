import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export async function requireSession() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return {
      session: null,
      unauthorized: NextResponse.json(
        { error: "Anda harus masuk untuk mengakses data ini." },
        { status: 401 }
      ),
    };
  }

  return { session, unauthorized: null };
}
