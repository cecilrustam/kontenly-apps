import React from 'react';
import { LayoutGrid, LogOut, Sparkles } from 'lucide-react';
import { PageHeader } from './LayoutShell';
import type { ContentItem, ScheduleItem, TabKey, UserAccount } from '../types/kontenly';
import { getFullDayName, getNowTimeString, getTodayDateString } from '../utils/date';

interface HomeScreenProps {
  user: UserAccount;
  contents: ContentItem[];
  schedules: ScheduleItem[];
  seeding: boolean;
  onSeedSampleData: () => void;
  onOpenScheduleInCalendar: (date: string) => void;
  onNavigateTab: (tab: TabKey) => void;
  onLogout: () => void;
}

export function HomeScreen({
  user,
  contents,
  schedules,
  seeding,
  onSeedSampleData,
  onOpenScheduleInCalendar,
  onNavigateTab,
  onLogout,
}: HomeScreenProps) {
  const totalCount = contents.length;
  const publishedCount = contents.filter((c) => c.status === 'Published').length;
  const inProgressCount = contents.filter((c) => c.status === 'In Progress').length;
  const todoCount = contents.filter((c) => c.status === 'To Do').length;

  const todayStr = getTodayDateString();
  const nowTime = getNowTimeString();

  const sortedSchedules = [...schedules].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.time.localeCompare(b.time);
  });

  const upcomingSchedules = sortedSchedules
    .filter((s) => s.date > todayStr || (s.date === todayStr && s.time >= nowTime))
    .slice(0, 3);

  const displayedSchedules =
    upcomingSchedules.length > 0 ? upcomingSchedules : sortedSchedules.slice(0, 3);

  return (
    <div className="px-5 pb-6">
      <PageHeader
        subtitle="Ringkasan"
        title="Dashboard Overview"
        iconBg="yellow"
        icon={<LayoutGrid className="w-5 h-5 text-[#0F0F0F]" strokeWidth={2.2} />}
      />

      <div className="grid grid-cols-2 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigateTab('konten')}
          className="text-left bg-[#B7C6C2] kontenly-card p-4 hover:opacity-95 transition-opacity"
        >
          <p className="text-[13px] font-bold text-[#0F0F0F]">Total Konten</p>
          <p className="text-[32px] font-extrabold text-[#0F0F0F] leading-tight mt-1 tabular-nums">
            {totalCount}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('konten')}
          className="text-left bg-[#171E19] kontenly-card p-4 hover:opacity-95 transition-opacity"
        >
          <p className="text-[13px] font-bold text-white">Published</p>
          <p className="text-[32px] font-extrabold text-[#FFE17C] leading-tight mt-1 tabular-nums">
            {publishedCount}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('konten')}
          className="text-left bg-[#FFE17C] kontenly-card p-4 hover:opacity-95 transition-opacity"
        >
          <p className="text-[13px] font-bold text-[#0F0F0F]">In Progress</p>
          <p className="text-[32px] font-extrabold text-[#0F0F0F] leading-tight mt-1 tabular-nums">
            {inProgressCount}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('konten')}
          className="text-left bg-white kontenly-card p-4 hover:bg-[#FFF0BD]/40 transition-colors"
        >
          <p className="text-[13px] font-bold text-[#0F0F0F]">To Do</p>
          <p className="text-[32px] font-extrabold text-[#0F0F0F] leading-tight mt-1 tabular-nums">
            {todoCount}
          </p>
        </button>
      </div>

      <section className="mt-4 bg-[#E9EEEC] kontenly-card p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-[15px] font-extrabold text-[#0F0F0F]">Jadwal Terdekat</h2>
          {schedules.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigateTab('kalender')}
              className="text-[12px] font-bold underline underline-offset-2 text-[#0F0F0F]"
            >
              Lihat Kalender
            </button>
          )}
        </div>

        {displayedSchedules.length === 0 ? (
          <div className="bg-white kontenly-card p-4 text-center">
            <p className="text-[14px] font-bold text-[#0F0F0F]">Belum ada jadwal unggah</p>
            <p className="text-[12px] font-medium text-[#171E19] mt-1">
              Tambahkan konten dan jadwal, atau muat contoh data untuk langsung mencoba.
            </p>
            <div className="mt-3 flex flex-col gap-2">
              <button
                type="button"
                onClick={onSeedSampleData}
                disabled={seeding}
                className="w-full py-2.5 px-3 text-[13px] font-extrabold kontenly-btn-primary flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4" />
                {seeding ? 'Memuat data...' : 'Isi data contoh'}
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('kalender')}
                className="w-full py-2.5 px-3 text-[13px] font-bold kontenly-btn-secondary"
              >
                Atur di Kalender
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {displayedSchedules.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenScheduleInCalendar(item.date)}
                className="w-full text-left bg-white kontenly-card px-4 py-3.5 hover:bg-[#FFF0BD] transition-colors"
              >
                <p className="text-[15px] font-extrabold text-[#0F0F0F] leading-snug">
                  {item.contentTitle}
                </p>
                <p className="text-[13px] font-medium text-[#171E19] mt-1">
                  {item.platform} • {getFullDayName(item.date)}, {item.time} WIB
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      <div className="mt-5 pt-4 border-t-2 border-[#0F0F0F]/15 flex items-center justify-between gap-2 flex-wrap">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-[#171E19]/75">Akun aktif</p>
          <p className="text-[13px] font-extrabold text-[#0F0F0F] truncate max-w-[165px]">
            {user.name}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onSeedSampleData}
            disabled={seeding}
            className="kontenly-btn-secondary px-3 py-2 text-[12px] font-bold flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {seeding ? 'Memuat...' : 'Isi data contoh'}
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="kontenly-btn-secondary px-3 py-2 text-[12px] font-bold text-[#B91C1C] flex items-center gap-1.5 whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </div>
    </div>
  );
}
