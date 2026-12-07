import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import { user } from "@/db/schema";
import { requireAdminSession } from "@/lib/auth-guard";
import { resetManagedUserPassword } from "@/lib/user-management";

const updateUserSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(120).optional(),
  role: z.enum(["ADMIN", "OPERATOR"]).optional(),
  newPassword: z
    .string()
    .min(8, "Kata sandi baru minimal 8 karakter.")
    .max(128)
    .optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { session, unauthorizedResponse } = await requireAdminSession(request);
  if (unauthorizedResponse || !session) {
    return (
      unauthorizedResponse ??
      NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 })
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database PostgreSQL belum dikonfigurasi." },
      { status: 503 }
    );
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Data pembaruan akun tidak valid.",
        },
        { status: 400 }
      );
    }

    const [target] = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      })
      .from(user)
      .where(eq(user.id, id))
      .limit(1);

    if (!target) {
      return NextResponse.json(
        { error: "Akun pengguna tidak ditemukan." },
        { status: 404 }
      );
    }

    const { name, role, newPassword } = parsed.data;

    if (role && target.role === "ADMIN" && role !== "ADMIN") {
      if (target.id === session.user.id) {
        return NextResponse.json(
          { error: "Tidak dapat menurunkan peran akun sendiri." },
          { status: 400 }
        );
      }
      const adminUsers = await db
        .select({ id: user.id })
        .from(user)
        .where(eq(user.role, "ADMIN"));
      if (adminUsers.length <= 1) {
        return NextResponse.json(
          { error: "Harus ada minimal satu akun Admin aktif." },
          { status: 400 }
        );
      }
    }

    let updatedRow = target;
    if (name !== undefined || role !== undefined) {
      const [updated] = await db
        .update(user)
        .set({
          name: name ?? target.name,
          role: role ?? target.role,
          updatedAt: new Date(),
        })
        .where(eq(user.id, id))
        .returning({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
        });
      if (updated) updatedRow = updated;
    }

    if (newPassword !== undefined) {
      await resetManagedUserPassword(id, newPassword);
    }

    return NextResponse.json({ user: updatedRow });
  } catch (error) {
    console.error("PATCH /api/users/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui akun pengguna." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { session, unauthorizedResponse } = await requireAdminSession(request);
  if (unauthorizedResponse || !session) {
    return (
      unauthorizedResponse ??
      NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 })
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database PostgreSQL belum dikonfigurasi." },
      { status: 503 }
    );
  }

  try {
    const { id } = await context.params;
    if (id === session.user.id) {
      return NextResponse.json(
        { error: "Tidak dapat menghapus akun yang sedang digunakan." },
        { status: 400 }
      );
    }

    const [target] = await db
      .select({ id: user.id, role: user.role })
      .from(user)
      .where(eq(user.id, id))
      .limit(1);

    if (!target) {
      return NextResponse.json(
        { error: "Akun pengguna tidak ditemukan." },
        { status: 404 }
      );
    }

    if (target.role === "ADMIN") {
      const adminUsers = await db
        .select({ id: user.id })
        .from(user)
        .where(eq(user.role, "ADMIN"));
      if (adminUsers.length <= 1) {
        return NextResponse.json(
          { error: "Harus ada minimal satu akun Admin aktif." },
          { status: 400 }
        );
      }
    }

    await db.delete(user).where(eq(user.id, id));
    return NextResponse.json({ deletedId: id });
  } catch (error) {
    console.error("DELETE /api/users/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus akun pengguna." },
      { status: 500 }
    );
  }
}
