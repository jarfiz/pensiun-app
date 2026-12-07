import { NextRequest, NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import { user } from "@/db/schema";
import { requireAdminSession } from "@/lib/auth-guard";
import { createManagedUser } from "@/lib/user-management";

const createUserSchema = z.object({
  name: z.string().trim().min(2, "Nama lengkap minimal 2 karakter.").max(120),
  email: z.string().trim().email("Format email tidak valid.").max(180),
  password: z.string().min(8, "Kata sandi minimal 8 karakter.").max(128),
  role: z.enum(["ADMIN", "OPERATOR"]).default("OPERATOR"),
});

export async function GET(request: NextRequest) {
  try {
    const { unauthorizedResponse } = await requireAdminSession(request);
    if (unauthorizedResponse) return unauthorizedResponse;

    if (!isDatabaseConfigured()) {
      return NextResponse.json({ users: [] });
    }

    const rows = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      })
      .from(user)
      .orderBy(asc(user.createdAt));

    return NextResponse.json({ users: rows });
  } catch (error) {
    unstable_rethrow(error);
    console.error("GET /api/users error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar akun pengguna." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const { unauthorizedResponse } = await requireAdminSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database PostgreSQL belum dikonfigurasi." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Data akun baru tidak valid.",
        },
        { status: 400 }
      );
    }

    const normalizedEmail = parsed.data.email.toLowerCase();
    const existing = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, normalizedEmail))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: `Email ${normalizedEmail} sudah terdaftar.` },
        { status: 409 }
      );
    }

    const created = await createManagedUser({
      name: parsed.data.name,
      email: normalizedEmail,
      password: parsed.data.password,
      role: parsed.data.role,
    });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/users error:", error);
    return NextResponse.json(
      { error: "Gagal membuat akun pengguna baru." },
      { status: 500 }
    );
  }
}
