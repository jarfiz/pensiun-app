import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export async function requireApiSession(request: Request) {
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session) {
    return {
      session: null,
      unauthorizedResponse: NextResponse.json(
        {
          error: "Sesi tidak valid atau telah berakhir. Silakan masuk kembali.",
        },
        { status: 401 }
      ),
    };
  }

  return {
    session,
    unauthorizedResponse: null,
  };
}
