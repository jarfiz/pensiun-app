"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, CalendarClock, Clock, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface KpiCardsProps {
  totalActive: number;
  statusBreakdown: { pns: number; pppkFull: number; pppkPart: number };
  criticalAndOverdue: number;
  warningCount: number;
  upcomingCount: number;
}

export function KpiCards({
  totalActive,
  statusBreakdown,
  criticalAndOverdue,
  warningCount,
  upcomingCount,
}: KpiCardsProps) {
  const cards = [
    {
      title: "Total Pegawai Aktif",
      value: totalActive,
      subtitle: `PNS ${statusBreakdown.pns} • PPPK Penuh ${statusBreakdown.pppkFull} • PPPK Paruh ${statusBreakdown.pppkPart}`,
      href: "/monitoring",
      icon: Users,
      accentClass: "text-[#1E3A5F]",
    },
    {
      title: "Lewat BUP & Kritis (≤ 6 Bln)",
      value: criticalAndOverdue,
      subtitle: "Memerlukan pengecekan & pemberkasan segera",
      href: "/monitoring?urgency=CRITICAL_OR_OVERDUE",
      icon: AlertTriangle,
      accentClass: "text-rose-700",
    },
    {
      title: "Pensiun Dalam 1 Tahun",
      value: warningCount,
      subtitle: "Rentang 6–12 bulan menuju TMT pensiun",
      href: "/monitoring?urgency=WARNING",
      icon: Clock,
      accentClass: "text-amber-700",
    },
    {
      title: "Pensiun 1–2 Tahun",
      value: upcomingCount,
      subtitle: "Tahap persiapan administrasi kepegawaian",
      href: "/monitoring?urgency=UPCOMING",
      icon: CalendarClock,
      accentClass: "text-sky-700",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Link key={card.title} href={card.href} className="group block">
            <Card className="h-full border-slate-200 bg-white transition-colors group-hover:border-[#1E3A5F]/50">
              <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 p-3.5 pb-1.5 sm:p-6 sm:pb-2">
                <CardTitle className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:text-xs">
                  {card.title}
                </CardTitle>
                <Icon className={`size-4 shrink-0 ${card.accentClass}`} />
              </CardHeader>
              <CardContent className="p-3.5 pt-0 sm:p-6 sm:pt-0">
                <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 sm:text-3xl">
                  {card.value}
                </div>
                <p className="mt-1 line-clamp-2 text-[11px] text-slate-500 sm:mt-1.5 sm:text-xs">
                  {card.subtitle}
                </p>
              </CardContent>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}
