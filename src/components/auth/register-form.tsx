"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Eye, EyeOff, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { signUp } from "@/lib/auth-client";
import { invalidateClientCache } from "@/lib/client-fetch-cache";

function mapRegisterErrorMessage(message?: string): string {
  if (!message) return "Gagal mendaftarkan akun. Silakan coba lagi.";
  const lower = message.toLowerCase();
  if (
    lower.includes("already exists") ||
    lower.includes("user already exists") ||
    lower.includes("duplicate")
  ) {
    return "Email ini sudah terdaftar. Silakan gunakan email lain atau masuk.";
  }
  return message;
}

export function RegisterForm() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (name.trim().length < 2) {
      setErrorMessage("Nama lengkap minimal 2 karakter.");
      return;
    }
    if (password.length < 8) {
      setErrorMessage("Kata sandi minimal 8 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
      });

      if (result.error) {
        const msg = mapRegisterErrorMessage(result.error.message);
        setErrorMessage(msg);
        toast.error(msg);
        return;
      }

      invalidateClientCache();
      toast.success("Akun berhasil dibuat.");
      router.push("/");
      router.refresh();
    } catch (error) {
      const msg =
        error instanceof Error
          ? mapRegisterErrorMessage(error.message)
          : "Terjadi kesalahan saat mendaftarkan akun.";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="w-full max-w-md border-slate-200 bg-white shadow-sm">
      <CardHeader className="space-y-3 border-b border-slate-100 pb-5">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-[#1E3A5F] text-white">
            <Building2 className="size-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-slate-900">
              SIM-PENSIUN BRIDA
            </p>
            <p className="text-xs text-slate-500">
              Subbagian Umum &amp; Kepegawaian • Provinsi Sumatera Selatan
            </p>
          </div>
        </div>
        <div>
          <CardTitle className="text-lg font-bold text-slate-900">
            Daftar Akun Petugas
          </CardTitle>
          <CardDescription className="text-xs text-slate-600">
            Buat akun baru untuk mengakses sistem monitoring pensiun pegawai.
          </CardDescription>
        </div>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4 pt-5">
          {errorMessage && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
            >
              {errorMessage}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="register-name"
              className="text-xs font-medium text-slate-700"
            >
              Nama Lengkap
            </label>
            <Input
              id="register-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama lengkap petugas"
              required
              disabled={submitting}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-email"
              className="text-xs font-medium text-slate-700"
            >
              Email
            </label>
            <Input
              id="register-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@brida.sumselprov.go.id"
              required
              disabled={submitting}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-password"
              className="text-xs font-medium text-slate-700"
            >
              Kata Sandi (Min. 8 Karakter)
            </label>
            <div className="relative">
              <Input
                id="register-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                className="pr-10"
                minLength={8}
                required
                disabled={submitting}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-700"
                aria-label={
                  showPassword
                    ? "Sembunyikan kata sandi"
                    : "Tampilkan kata sandi"
                }
                tabIndex={-1}
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-confirm-password"
              className="text-xs font-medium text-slate-700"
            >
              Konfirmasi Kata Sandi
            </label>
            <Input
              id="register-confirm-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi kata sandi"
              minLength={8}
              required
              disabled={submitting}
            />
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3 pt-4">
          <Button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#1E3A5F] text-white hover:bg-[#162D4A]"
          >
            <UserPlus className="mr-1.5 size-4" />
            {submitting ? "Mendaftarkan..." : "Daftar Akun"}
          </Button>

          <p className="text-center text-xs text-slate-600">
            Sudah memiliki akun?{" "}
            <Link
              href="/masuk"
              className="font-semibold text-[#1E3A5F] hover:underline"
            >
              Masuk di sini
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
