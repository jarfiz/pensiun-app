import { eq } from "drizzle-orm";
import { createManagedUser } from "@/lib/user-management";
import { db } from "./index";
import { appSettings, units, user } from "./schema";

export const DEFAULT_UNITS = [
  {
    code: "BRIDA",
    name: "BRIDA",
    sheetAlias: "PNS BRIDA",
  },
  {
    code: "UPTB_KRS",
    name: "UPTB Kebun Raya Sriwijaya",
    sheetAlias: "UPTB KRS BRIDA",
  },
  {
    code: "UPTB_STP",
    name: "UPTB Science Techno Park",
    sheetAlias: "UPTB STP BRIDA",
  },
] as const;

const globalForSeed = globalThis as unknown as {
  seedPromise: Promise<void> | undefined;
};

export function resetSeedMemo(): void {
  globalForSeed.seedPromise = undefined;
}

export async function ensureDefaultSeed(): Promise<void> {
  if (!globalForSeed.seedPromise) {
    globalForSeed.seedPromise = Promise.all([
      db
        .insert(units)
        .values([...DEFAULT_UNITS])
        .onConflictDoNothing({ target: units.code }),
      db
        .insert(appSettings)
        .values({
          id: 1,
          institutionName: "BADAN RISET DAN INOVASI DAERAH",
          institutionSubname: "PROVINSI SUMATERA SELATAN",
          defaultBupAge: 60,
          tmtRule: "FIRST_OF_NEXT_MONTH",
          criticalMonths: 6,
          warningMonths: 12,
          upcomingMonths: 24,
        })
        .onConflictDoNothing({ target: appSettings.id }),
    ])
      .then(() => undefined)
      .catch((error) => {
        globalForSeed.seedPromise = undefined;
        throw error;
      });
  }

  return globalForSeed.seedPromise;
}

export async function ensureSeedAdmin(): Promise<void> {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME?.trim() || "Administrator BRIDA";

  if (!adminEmail || !adminPassword) {
    console.log(
      "ADMIN_EMAIL atau ADMIN_PASSWORD belum diatur di .env — lewati seed Admin Utama."
    );
    return;
  }

  const existing = await db
    .select({ id: user.id, role: user.role })
    .from(user)
    .where(eq(user.email, adminEmail))
    .limit(1);

  if (existing.length === 0) {
    await createManagedUser({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      role: "ADMIN",
    });
    console.log(`Admin Utama (${adminEmail}) berhasil dibuat.`);
    return;
  }

  if (existing[0].role !== "ADMIN") {
    await db
      .update(user)
      .set({ role: "ADMIN", updatedAt: new Date() })
      .where(eq(user.id, existing[0].id));
    console.log(`Peran akun ${adminEmail} diperbarui menjadi ADMIN.`);
  } else {
    console.log(`Admin Utama (${adminEmail}) sudah terdaftar.`);
  }
}

async function main() {
  if (
    (!process.env.DATABASE_URL || !process.env.ADMIN_EMAIL) &&
    typeof process.loadEnvFile === "function"
  ) {
    try {
      process.loadEnvFile();
    } catch {
      // Abaikan jika file .env tidak ada (mis. env sudah disuntikkan dari sistem)
    }
  }
  resetSeedMemo();
  await ensureDefaultSeed();
  await ensureSeedAdmin();
  console.log("Seed default units, app_settings, dan Admin Utama selesai.");
  process.exit(0);
}

const isDirectRun =
  typeof process !== "undefined" &&
  process.argv[1]?.replace(/\\/g, "/").endsWith("src/db/seed.ts");

if (isDirectRun) {
  main().catch((error) => {
    console.error("Gagal menjalankan seed:", error);
    process.exit(1);
  });
}
