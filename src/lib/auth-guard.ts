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

export async function requireAdminSession(request: Request) {
  const { session, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse || !session) {
    return {
      session: null,
      unauthorizedResponse:
        unauthorizedResponse ??
        NextResponse.json(
          {
            error:
              "Sesi tidak valid atau telah berakhir. Silakan masuk kembali.",
          },
          { status: 401 }
        ),
    };
  }

  if (session.user.role !== "ADMIN") {
    return {
      session: null,
      unauthorizedResponse: NextResponse.json(
        {
          error: "Akses ditolak. Hanya Admin yang dapat mengakses fitur ini.",
        },
        { status: 403 }
      ),
    };
  }

  return {
    session,
    unauthorizedResponse: null,
  };
}
