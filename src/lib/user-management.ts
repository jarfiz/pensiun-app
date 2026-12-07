import { and, eq } from "drizzle-orm";
import { generateRandomString, hashPassword } from "better-auth/crypto";
import { db } from "@/db";
import { account, session, user, type UserRole } from "@/db/schema";

export interface CreateManagedUserInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface ManagedUserRecord {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: Date;
}

/**
 * Membuat akun petugas/admin secara terkelola (credential Better Auth)
 * tanpa mengaktifkan registrasi publik.
 */
export async function createManagedUser(
  input: CreateManagedUserInput
): Promise<ManagedUserRecord> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const normalizedName = input.name.trim();
  const userId = generateRandomString(32, "a-z", "A-Z", "0-9");
  const accountRowId = generateRandomString(32, "a-z", "A-Z", "0-9");
  const hashedPassword = await hashPassword(input.password);
  const now = new Date();

  await db.transaction(async (tx) => {
    await tx.insert(user).values({
      id: userId,
      name: normalizedName,
      email: normalizedEmail,
      emailVerified: true,
      role: input.role,
      createdAt: now,
      updatedAt: now,
    });

    await tx.insert(account).values({
      id: accountRowId,
      accountId: userId,
      providerId: "credential",
      userId,
      password: hashedPassword,
      createdAt: now,
      updatedAt: now,
    });
  });

  return {
    id: userId,
    name: normalizedName,
    email: normalizedEmail,
    role: input.role,
    createdAt: now,
  };
}

/**
 * Mengatur ulang kata sandi pengguna oleh Admin dan mencabut seluruh sesi lama.
 */
export async function resetManagedUserPassword(
  userId: string,
  newPassword: string
): Promise<void> {
  const hashedPassword = await hashPassword(newPassword);
  const now = new Date();

  await db.transaction(async (tx) => {
    const existingAccount = await tx
      .select({ id: account.id })
      .from(account)
      .where(
        and(eq(account.userId, userId), eq(account.providerId, "credential"))
      )
      .limit(1);

    if (existingAccount.length > 0) {
      await tx
        .update(account)
        .set({ password: hashedPassword, updatedAt: now })
        .where(eq(account.id, existingAccount[0].id));
    } else {
      await tx.insert(account).values({
        id: generateRandomString(32, "a-z", "A-Z", "0-9"),
        accountId: userId,
        providerId: "credential",
        userId,
        password: hashedPassword,
        createdAt: now,
        updatedAt: now,
      });
    }

    await tx.delete(session).where(eq(session.userId, userId));
  });
}
