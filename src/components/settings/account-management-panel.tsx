"use client";

import React, { useEffect, useState } from "react";
import { KeyRound, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { UserRole } from "@/db/schema";
import { formatIndonesianDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface ManagedUserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

const ROLE_ITEMS: Record<string, string> = {
  OPERATOR: "Operator",
  ADMIN: "Admin",
};

export function AccountManagementPanel({
  currentUserId,
}: {
  currentUserId: string;
}) {
  const [users, setUsers] = useState<ManagedUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);

  // Add User Dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("OPERATOR");
  const [newPassword, setNewPassword] = useState("");
  const [creating, setCreating] = useState(false);

  // Reset Password Dialog
  const [resetTarget, setResetTarget] = useState<ManagedUserRow | null>(null);
  const [resetPassword, setResetPassword] = useState("");
  const [resetConfirm, setResetConfirm] = useState("");
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    void refreshTick;
    const controller = new AbortController();
    fetch("/api/users", { signal: controller.signal })
      .then(async (res) => {
        const json = (await res.json()) as {
          users?: ManagedUserRow[];
          error?: string;
        };
        if (!res.ok) throw new Error(json.error ?? "Gagal memuat daftar akun.");
        return json.users ?? [];
      })
      .then((list) => setUsers(list))
      .catch((error: unknown) => {
        if ((error as { name?: string })?.name === "AbortError") return;
        toast.error(
          error instanceof Error ? error.message : "Gagal memuat daftar akun."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [refreshTick]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error("Kata sandi awal minimal 8 karakter.");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          email: newEmail.trim(),
          role: newRole,
          password: newPassword,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? "Gagal membuat akun baru.");
      }

      toast.success("Akun petugas baru berhasil dibuat.");
      setCreateOpen(false);
      setNewName("");
      setNewEmail("");
      setNewRole("OPERATOR");
      setNewPassword("");
      setLoading(true);
      setRefreshTick((t) => t + 1);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal membuat akun baru."
      );
    } finally {
      setCreating(false);
    }
  };

  const handleToggleRole = async (row: ManagedUserRow) => {
    const nextRole: UserRole = row.role === "ADMIN" ? "OPERATOR" : "ADMIN";
    const ok = window.confirm(
      `Ubah peran ${row.name} menjadi ${nextRole === "ADMIN" ? "Admin" : "Operator"}?`
    );
    if (!ok) return;

    try {
      const res = await fetch(`/api/users/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? "Gagal mengubah peran akun.");
      }
      toast.success("Peran akun berhasil diperbarui.");
      setLoading(true);
      setRefreshTick((t) => t + 1);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal mengubah peran."
      );
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    if (resetPassword.length < 8) {
      toast.error("Kata sandi baru minimal 8 karakter.");
      return;
    }
    if (resetPassword !== resetConfirm) {
      toast.error("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setResetting(true);
    try {
      const res = await fetch(`/api/users/${resetTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword: resetPassword }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? "Gagal mereset kata sandi.");
      }
      toast.success(
        `Kata sandi ${resetTarget.name} berhasil direset & sesi lama dicabut.`
      );
      setResetTarget(null);
      setResetPassword("");
      setResetConfirm("");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal mereset kata sandi."
      );
    } finally {
      setResetting(false);
    }
  };

  const handleDeleteUser = async (row: ManagedUserRow) => {
    const ok = window.confirm(
      `Hapus permanen akun ${row.name} (${row.email})? Petugas tersebut tidak akan bisa masuk lagi.`
    );
    if (!ok) return;

    try {
      const res = await fetch(`/api/users/${row.id}`, { method: "DELETE" });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? "Gagal menghapus akun.");
      }
      toast.success("Akun pengguna berhasil dihapus.");
      setLoading(true);
      setRefreshTick((t) => t + 1);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal menghapus akun."
      );
    }
  };

  return (
    <Card className="border-slate-200 bg-white">
      <CardHeader className="flex flex-col gap-3 space-y-0 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base font-semibold text-slate-900">
            Manajemen Akun Petugas
          </CardTitle>
          <p className="text-xs text-slate-500">
            Tambah akun staf baru, ubah peran Admin/Operator, atau reset kata
            sandi petugas.
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={() => setCreateOpen(true)}
          className="h-10 w-full bg-[#1E3A5F] text-white hover:bg-[#162D4A] sm:h-9 sm:w-auto"
        >
          <UserPlus className="mr-1.5 size-4" />
          Tambah Akun
        </Button>
      </CardHeader>

      <CardContent className="p-0">
        {/* Tampilan Kartu Mobile */}
        <div className="divide-y divide-slate-200 border-t border-slate-200 md:hidden">
          {loading && users.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-slate-500">
              Memuat daftar akun...
            </div>
          ) : users.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-slate-500">
              Belum ada akun pengguna.
            </div>
          ) : (
            users.map((row) => {
              const isSelf = row.id === currentUserId;
              const createdIso = String(row.createdAt).slice(0, 10);
              return (
                <div key={row.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-semibold text-slate-900">
                          {row.name}
                        </span>
                        {isSelf && (
                          <Badge
                            variant="outline"
                            className="border-sky-200 bg-sky-50 text-[10px] text-sky-800"
                          >
                            Akun Anda
                          </Badge>
                        )}
                      </div>
                      <p className="truncate text-xs text-slate-600">
                        {row.email}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Terdaftar {formatIndonesianDate(createdIso, true)}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className={cn(
                        "shrink-0 text-xs",
                        row.role === "ADMIN"
                          ? "border-[#1E3A5F]/30 bg-[#1E3A5F]/10 text-[#1E3A5F]"
                          : "border-slate-200 bg-slate-50 text-slate-700"
                      )}
                    >
                      {row.role === "ADMIN" ? "Admin" : "Operator"}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isSelf}
                      onClick={() => handleToggleRole(row)}
                      className="h-9 border-slate-200 px-2.5 text-xs text-slate-700"
                    >
                      <ShieldCheck className="mr-1 size-3.5" />
                      {row.role === "ADMIN"
                        ? "Jadikan Operator"
                        : "Jadikan Admin"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setResetTarget(row);
                        setResetPassword("");
                        setResetConfirm("");
                      }}
                      className="h-9 border-slate-200 px-2.5 text-xs text-slate-700"
                    >
                      <KeyRound className="mr-1 size-3.5" />
                      Reset Sandi
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isSelf}
                      onClick={() => handleDeleteUser(row)}
                      className="h-9 border-red-200 px-2.5 text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="mr-1 size-3.5" />
                      Hapus
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Tabel Desktop */}
        <div className="hidden overflow-x-auto border-t border-slate-200 md:block">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead className="text-xs">Nama</TableHead>
                <TableHead className="text-xs">Email</TableHead>
                <TableHead className="text-xs">Peran</TableHead>
                <TableHead className="text-xs">Terdaftar</TableHead>
                <TableHead className="text-right text-xs">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && users.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="h-24 text-center text-sm text-slate-500"
                  >
                    Memuat daftar akun...
                  </TableCell>
                </TableRow>
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="h-24 text-center text-sm text-slate-500"
                  >
                    Belum ada akun pengguna.
                  </TableCell>
                </TableRow>
              ) : (
                users.map((row) => {
                  const isSelf = row.id === currentUserId;
                  const createdIso = String(row.createdAt).slice(0, 10);
                  return (
                    <TableRow key={row.id} className="hover:bg-slate-50/70">
                      <TableCell className="whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-900">
                            {row.name}
                          </span>
                          {isSelf && (
                            <Badge
                              variant="outline"
                              className="border-sky-200 bg-sky-50 text-[10px] text-sky-800"
                            >
                              Akun Anda
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-slate-600">
                        {row.email}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-xs",
                            row.role === "ADMIN"
                              ? "border-[#1E3A5F]/30 bg-[#1E3A5F]/10 text-[#1E3A5F]"
                              : "border-slate-200 bg-slate-50 text-slate-700"
                          )}
                        >
                          {row.role === "ADMIN" ? "Admin" : "Operator"}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-slate-600">
                        {formatIndonesianDate(createdIso, true)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isSelf}
                            onClick={() => handleToggleRole(row)}
                            className="h-8 px-2 text-xs text-slate-700"
                          >
                            <ShieldCheck className="mr-1 size-3.5" />
                            {row.role === "ADMIN"
                              ? "Jadikan Operator"
                              : "Jadikan Admin"}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setResetTarget(row);
                              setResetPassword("");
                              setResetConfirm("");
                            }}
                            className="h-8 px-2 text-xs text-slate-700"
                          >
                            <KeyRound className="mr-1 size-3.5" />
                            Reset Sandi
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isSelf}
                            onClick={() => handleDeleteUser(row)}
                            className="h-8 px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="mr-1 size-3.5" />
                            Hapus
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>

      {/* Dialog Tambah Akun */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Tambah Akun Petugas</DialogTitle>
            <DialogDescription>
              Buat akun baru untuk staf atau admin Subbagian Umum &amp;
              Kepegawaian.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateUser} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Nama Lengkap
              </label>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nama lengkap petugas"
                required
                disabled={creating}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Email
              </label>
              <Input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="petugas@brida.sumselprov.go.id"
                required
                disabled={creating}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Peran
              </label>
              <Select
                value={newRole}
                onValueChange={(v) => setNewRole(v as UserRole)}
                items={ROLE_ITEMS}
                disabled={creating}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="OPERATOR">Operator</SelectItem>
                  <SelectItem value="ADMIN">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Kata Sandi Awal (Min. 8 Karakter)
              </label>
              <Input
                type="password"
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                required
                disabled={creating}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
                disabled={creating}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={creating}
                className="bg-[#1E3A5F] text-white hover:bg-[#162D4A]"
              >
                {creating ? "Menyimpan..." : "Buat Akun"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Reset Kata Sandi */}
      <Dialog
        open={Boolean(resetTarget)}
        onOpenChange={(open) => {
          if (!open) setResetTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reset Kata Sandi</DialogTitle>
            <DialogDescription>
              Atur kata sandi baru untuk{" "}
              <strong>{resetTarget?.name}</strong> ({resetTarget?.email}).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Kata Sandi Baru (Min. 8 Karakter)
              </label>
              <Input
                type="password"
                minLength={8}
                value={resetPassword}
                onChange={(e) => setResetPassword(e.target.value)}
                required
                disabled={resetting}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Konfirmasi Kata Sandi Baru
              </label>
              <Input
                type="password"
                minLength={8}
                value={resetConfirm}
                onChange={(e) => setResetConfirm(e.target.value)}
                required
                disabled={resetting}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setResetTarget(null)}
                disabled={resetting}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={resetting}
                className="bg-[#1E3A5F] text-white hover:bg-[#162D4A]"
              >
                {resetting ? "Menyimpan..." : "Reset Kata Sandi"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
