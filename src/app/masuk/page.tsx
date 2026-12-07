import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";

export default function MasukPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <Suspense
        fallback={
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Memuat halaman masuk...
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </div>
  );
}
