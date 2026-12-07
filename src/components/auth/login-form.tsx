"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Building2, Eye, EyeOff, LogIn } from "lucide-react";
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
import { signIn } from "@/lib/auth-client";
import { invalidateClientCache } from "@/lib/client-fetch-cache";

function getSafeNextPath(rawNext: string | null): string {
  if (!rawNext) return "/";
  if (rawNext.startsWith("/") && !rawNext.startsWith("//")) {
    return rawNext;
  }
  return "/";
}

function mapLoginErrorMessage(message?: string): string {
  if (!message) return "Gagal masuk. Periksa email dan kata sandi Anda.";
  const lower = message.toLowerCase();
  if (
    lower.includes("invalid email or password") ||
    lower.includes("invalid credentials") ||
    lower.includes("user not found")
  ) {
    return "Email atau kata sandi salah.";
  }
  return message;
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeNext = getSafeNextPath(searchParams.get("next"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      const result = await signIn.email({
        email: email.trim(),
        password,
      });

      if (result.error) {
        const msg = mapLoginErrorMessage(result.error.message);
        setErrorMessage(msg);
        toast.error(msg);
        return;
      }

      invalidateClientCache();
      toast.success("Berhasil masuk.");
      router.push(safeNext);
      router.refresh();
    } catch (error) {
      const msg =
        error instanceof Error
          ? mapLoginErrorMessage(error.message)
          : "Terjadi kesalahan saat masuk ke sistem.";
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
            Masuk ke Sistem
          </CardTitle>
          <CardDescription className="text-xs text-slate-600">
            Gunakan akun petugas atau admin kepegawaian yang terdaftar.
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
              htmlFor="login-email"
              className="text-xs font-medium text-slate-700"
            >
              Email
            </label>
            <Input
              id="login-email"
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
              htmlFor="login-password"
              className="text-xs font-medium text-slate-700"
            >
              Kata Sandi
            </label>
            <div className="relative">
              <Input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="pr-10"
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
        </CardContent>

        <CardFooter className="flex flex-col gap-3 pt-4">
          <Button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#1E3A5F] text-white hover:bg-[#162D4A]"
          >
            <LogIn className="mr-1.5 size-4" />
            {submitting ? "Memproses..." : "Masuk"}
          </Button>

          <p className="text-center text-xs text-slate-600">
            Belum punya akun?{" "}
            <Link
              href="/daftar"
              className="font-semibold text-[#1E3A5F] hover:underline"
            >
              Daftar petugas baru
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
