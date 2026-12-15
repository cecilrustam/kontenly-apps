import React, { useMemo } from 'react';
import { TrendingUp } from 'lucide-react';
import { PageHeader } from './LayoutShell';
import type { PerformanceMetric } from '../types/kontenly';
import { formatMonthYear, formatNumberID, getWeekOfMonthIndex, parseDateString } from '../utils/date';

interface ReportScreenProps {
  metrics: PerformanceMetric[];
}

export function ReportScreen({ metrics }: ReportScreenProps) {
  const totals = useMemo(() => {
    return metrics.reduce(
      (acc, item) => ({
        views: acc.views + item.views,
        likes: acc.likes + item.likes,
        comments: acc.comments + item.comments,
        shares: acc.shares + item.shares,
      }),
      { views: 0, likes: 0, comments: 0, shares: 0 }
    );
  }, [metrics]);

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const weeklyViews = useMemo(() => {
    const buckets = [0, 0, 0, 0];
    for (const item of metrics) {
      const d = parseDateString(item.recordedDate);
      if (d.getMonth() === currentMonth && d.getFullYear() === currentYear) {
        const idx = getWeekOfMonthIndex(item.recordedDate);
        buckets[idx] += item.views;
      }
    }
    return buckets;
  }, [metrics, currentMonth, currentYear]);

  const maxWeekViews = Math.max(...weeklyViews, 0);

  let latestWeekIndex = -1;
  for (let i = 3; i >= 0; i--) {
    if (weeklyViews[i] > 0) {
      latestWeekIndex = i;
      break;
    }
  }
  if (latestWeekIndex === -1) {
    latestWeekIndex = getWeekOfMonthIndex(
      `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    );
  }

  return (
    <div className="px-5 pb-6">
      <PageHeader
        subtitle="Evaluasi"
        title="Performance Report"
        iconBg="yellow"
        icon={<TrendingUp className="w-5 h-5 text-[#0F0F0F]" strokeWidth={2.2} />}
      />

      <div className="grid grid-cols-2 gap-3.5">
        <div className="bg-[#FFE17C] kontenly-card p-4">
          <p className="text-[13px] font-bold text-[#0F0F0F]">Total Views</p>
          <p className="text-[30px] font-extrabold text-[#0F0F0F] leading-tight mt-1 tabular-nums">
            {formatNumberID(totals.views)}
          </p>
        </div>

        <div className="bg-[#B7C6C2] kontenly-card p-4">
          <p className="text-[13px] font-bold text-[#0F0F0F]">Total Likes</p>
          <p className="text-[30px] font-extrabold text-[#0F0F0F] leading-tight mt-1 tabular-nums">
            {formatNumberID(totals.likes)}
          </p>
        </div>

        <div className="bg-white kontenly-card p-4">
          <p className="text-[13px] font-bold text-[#0F0F0F]">Total Komentar</p>
          <p className="text-[28px] font-extrabold text-[#0F0F0F] leading-tight mt-1 tabular-nums">
            {formatNumberID(totals.comments)}
          </p>
        </div>

        <div className="bg-[#E9EEEC] kontenly-card p-4">
          <p className="text-[13px] font-bold text-[#0F0F0F]">Total Share</p>
          <p className="text-[28px] font-extrabold text-[#0F0F0F] leading-tight mt-1 tabular-nums">
            {formatNumberID(totals.shares)}
          </p>
        </div>
      </div>

      <section className="mt-4 bg-white kontenly-card p-4">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="text-[15px] font-extrabold text-[#0F0F0F]">Views per Minggu</h2>
          <span className="text-[12px] font-semibold text-[#171E19]/75">
            {formatMonthYear(now)}
          </span>
        </div>

        {maxWeekViews === 0 ? (
          <div className="py-10 text-center bg-[#E9EEEC] kontenly-card px-4">
            <p className="text-[14px] font-bold text-[#0F0F0F]">Belum ada data views bulan ini</p>
            <p className="text-[12px] font-medium text-[#171E19] mt-1">
              Tambahkan data performa di menu Monitor untuk melihat grafik mingguan M1–M4.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-3 items-end pt-2">
            {weeklyViews.map((value, idx) => {
              const heightPercent = value > 0 ? Math.max(18, Math.round((value / maxWeekViews) * 100)) : 8;
              const isHighlighted = idx === latestWeekIndex;

              return (
                <div key={idx} className="flex flex-col items-center">
                  <span className="text-[12px] font-bold text-[#0F0F0F] tabular-nums mb-1.5">
                    {formatNumberID(value)}
                  </span>
                  <div className="w-full h-[156px] flex items-end">
                    <div
                      style={{ height: `${heightPercent}%` }}
                      className={`w-full border-2 border-[#0F0F0F] rounded-[6px] transition-[height] duration-300 ${
                        isHighlighted ? 'bg-[#FFE17C]' : 'bg-[#B7C6C2]'
                      }`}
                    />
                  </div>
                  <span className="text-[13px] font-bold text-[#0F0F0F] mt-2">M{idx + 1}</span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
