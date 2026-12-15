import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Modal, PageHeader } from './LayoutShell';
import type { ContentItem, Platform, ScheduleItem, TabKey } from '../types/kontenly';
import {
  formatDayNumber,
  formatWeekRange,
  getShortDayName,
  getTodayDateString,
  getWeekDates,
  parseDateString,
  toDateString,
} from '../utils/date';

interface CalendarScreenProps {
  contents: ContentItem[];
  schedules: ScheduleItem[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  onCreateSchedule: (payload: {
    contentId: string;
    contentTitle: string;
    date: string;
    time: string;
    platform: Platform;
  }) => Promise<void>;
  onUpdateSchedule: (
    scheduleId: string,
    payload: {
      contentId: string;
      contentTitle: string;
      date: string;
      time: string;
      platform: Platform;
    }
  ) => Promise<void>;
  onDeleteSchedule: (scheduleId: string) => Promise<void>;
  onNavigateTab: (tab: TabKey) => void;
}

const PLATFORMS: Platform[] = ['Instagram', 'TikTok', 'Facebook'];

export function CalendarScreen({
  contents,
  schedules,
  selectedDate,
  onSelectDate,
  onCreateSchedule,
  onUpdateSchedule,
  onDeleteSchedule,
  onNavigateTab,
}: CalendarScreenProps) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<ScheduleItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ScheduleItem | null>(null);

  const [formContentId, setFormContentId] = useState('');
  const [formDate, setFormDate] = useState(selectedDate);
  const [formTime, setFormTime] = useState('09:00');
  const [formPlatform, setFormPlatform] = useState<Platform>('Instagram');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const weekDates = useMemo(() => {
    const base = parseDateString(selectedDate);
    base.setDate(base.getDate() + weekOffset * 7);
    return getWeekDates(base);
  }, [selectedDate, weekOffset]);

  const scheduledDateSet = useMemo(() => {
    return new Set(schedules.map((s) => s.date));
  }, [schedules]);

  const daySchedules = useMemo(() => {
    return schedules
      .filter((s) => s.date === selectedDate)
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [schedules, selectedDate]);

  const handleGoToday = () => {
    const today = getTodayDateString();
    setWeekOffset(0);
    onSelectDate(today);
  };

  const handleSelectDay = (dateStr: string) => {
    setWeekOffset(0);
    onSelectDate(dateStr);
  };

  const openCreateModal = () => {
    setEditingSchedule(null);
    const defaultContent = contents[0];
    setFormContentId(defaultContent?.id ?? '');
    setFormDate(selectedDate);
    setFormTime('09:00');
    setFormPlatform(defaultContent?.platform ?? 'Instagram');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: ScheduleItem) => {
    setEditingSchedule(item);
    setFormContentId(item.contentId);
    setFormDate(item.date);
    setFormTime(item.time);
    setFormPlatform(item.platform);
    setFormError(null);
    setModalOpen(true);
  };

  const handleContentChange = (contentId: string) => {
    setFormContentId(contentId);
    const found = contents.find((c) => c.id === contentId);
    if (found) {
      setFormPlatform(found.platform);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const selectedContent = contents.find((c) => c.id === formContentId);
    if (!selectedContent) {
      setFormError('Pilih konten yang ingin dijadwalkan.');
      return;
    }
    if (!formDate) {
      setFormError('Tanggal jadwal wajib diisi.');
      return;
    }
    if (!formTime) {
      setFormError('Jam unggah wajib diisi.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        contentId: selectedContent.id,
        contentTitle: selectedContent.title,
        date: formDate,
        time: formTime,
        platform: formPlatform,
      };
      if (editingSchedule) {
        await onUpdateSchedule(editingSchedule.id, payload);
      } else {
        await onCreateSchedule(payload);
      }
      setWeekOffset(0);
      onSelectDate(formDate);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await onDeleteSchedule(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="px-5 pb-6">
      <PageHeader
        subtitle="Penjadwalan"
        title="Content Calendar"
        iconBg="sage"
        icon={<CalendarIcon className="w-5 h-5 text-[#0F0F0F]" strokeWidth={2.2} />}
      />

      <section className="bg-white kontenly-card p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-extrabold text-[#0F0F0F] truncate">
            {formatWeekRange(weekDates)}
          </h2>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w - 1)}
              aria-label="Minggu sebelumnya"
              className="w-8 h-8 rounded-[10px] border-2 border-[#0F0F0F] bg-white hover:bg-[#FFF0BD] flex items-center justify-center"
            >
              <ChevronLeft className="w-4 h-4 text-[#0F0F0F]" />
            </button>
            <button
              type="button"
              onClick={handleGoToday}
              className="h-8 px-2.5 rounded-[10px] border-2 border-[#0F0F0F] bg-white hover:bg-[#FFE17C] text-[11px] font-extrabold text-[#0F0F0F] whitespace-nowrap"
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w + 1)}
              aria-label="Minggu berikutnya"
              className="w-8 h-8 rounded-[10px] border-2 border-[#0F0F0F] bg-white hover:bg-[#FFF0BD] flex items-center justify-center"
            >
              <ChevronRight className="w-4 h-4 text-[#0F0F0F]" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 mt-4 text-center">
          {weekDates.map((d) => {
            const dateStr = toDateString(d);
            const isSelected = dateStr === selectedDate;
            const isScheduled = scheduledDateSet.has(dateStr);

            let dayClass =
              'bg-transparent border-2 border-transparent text-[#0F0F0F] hover:border-[#0F0F0F]/30';
            if (isSelected) {
              dayClass = 'bg-[#0F0F0F] border-2 border-[#0F0F0F] text-[#FFE17C]';
            } else if (isScheduled) {
              dayClass = 'bg-[#FFE17C] border-2 border-[#0F0F0F] text-[#0F0F0F]';
            }

            return (
              <div key={dateStr} className="flex flex-col items-center gap-1.5">
                <span className="text-[12px] font-semibold text-[#171E19]">
                  {getShortDayName(d)}
                </span>
                <button
                  type="button"
                  onClick={() => handleSelectDay(dateStr)}
                  aria-label={`${getShortDayName(d)} ${d.getDate()}`}
                  aria-pressed={isSelected}
                  className={`w-full h-11 rounded-[12px] font-extrabold text-[15px] tabular-nums flex flex-col items-center justify-center transition-colors ${dayClass}`}
                >
                  <span>{d.getDate()}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-4 bg-[#FFF0BD] kontenly-card p-4">
        <p className="text-[13px] font-semibold text-[#171E19]">
          Agenda Tanggal {formatDayNumber(selectedDate)}
        </p>

        {daySchedules.length === 0 ? (
          <div className="mt-2.5 bg-white kontenly-card p-3.5">
            <p className="text-[14px] font-bold text-[#0F0F0F]">Belum ada agenda terjadwal</p>
            <p className="text-[12px] font-medium text-[#171E19] mt-0.5">
              Tekan tombol di bawah untuk menambahkan jadwal konten pada tanggal ini.
            </p>
          </div>
        ) : (
          <div className="mt-2.5 space-y-3">
            {daySchedules.map((item, idx) => (
              <div
                key={item.id}
                className={idx > 0 ? 'pt-3 border-t-2 border-[#0F0F0F]/15' : undefined}
              >
                <h3 className="text-[17px] font-extrabold text-[#0F0F0F] leading-snug">
                  {item.contentTitle}
                </h3>
                <div className="flex items-center justify-between gap-2 mt-2.5 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="bg-white border-2 border-[#0F0F0F] rounded-full px-3 py-0.5 text-[12px] font-bold text-[#0F0F0F] tabular-nums">
                      {item.time} WIB
                    </span>
                    <span className="bg-white border-2 border-[#0F0F0F] rounded-full px-3 py-0.5 text-[12px] font-bold text-[#0F0F0F]">
                      {item.platform}
                    </span>
                  </div>

                  <div className="flex items-center gap-3.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="text-[12px] font-bold underline underline-offset-2 text-[#0F0F0F]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="text-[12px] font-bold underline underline-offset-2 text-[#B91C1C]"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="mt-5">
        <button
          type="button"
          onClick={openCreateModal}
          className="w-full py-3.5 px-4 text-[15px] font-extrabold kontenly-btn-primary flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" strokeWidth={2.5} />
          Tambah jadwal
        </button>
      </div>

      <Modal
        open={modalOpen}
        title={editingSchedule ? 'Edit Jadwal Konten' : 'Tambah Jadwal Konten'}
        onClose={() => setModalOpen(false)}
      >
        {contents.length === 0 ? (
          <div className="space-y-4">
            <p className="text-[14px] font-medium text-[#171E19]">
              Belum ada ide konten yang tersimpan. Buat konten terlebih dahulu di menu Konten
              sebelum menjadwalkan unggahan.
            </p>
            <button
              type="button"
              onClick={() => {
                setModalOpen(false);
                onNavigateTab('konten');
              }}
              className="w-full py-3 text-[14px] font-extrabold kontenly-btn-primary"
            >
              Ke Menu Konten
            </button>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-3.5">
            <div>
              <label
                htmlFor="schedule-content"
                className="block text-[13px] font-bold text-[#0F0F0F] mb-1.5"
              >
                Pilih Konten
              </label>
              <select
                id="schedule-content"
                value={formContentId}
                onChange={(e) => handleContentChange(e.target.value)}
                className="kontenly-input"
              >
                {contents.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.status})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="schedule-date"
                  className="block text-[13px] font-bold text-[#0F0F0F] mb-1.5"
                >
                  Tanggal
                </label>
                <input
                  id="schedule-date"
                  type="date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="kontenly-input"
                />
              </div>
              <div>
                <label
                  htmlFor="schedule-time"
                  className="block text-[13px] font-bold text-[#0F0F0F] mb-1.5"
                >
                  Jam (WIB)
                </label>
                <input
                  id="schedule-time"
                  type="time"
                  value={formTime}
                  onChange={(e) => setFormTime(e.target.value)}
                  className="kontenly-input"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="schedule-platform"
                className="block text-[13px] font-bold text-[#0F0F0F] mb-1.5"
              >
                Platform
              </label>
              <select
                id="schedule-platform"
                value={formPlatform}
                onChange={(e) => setFormPlatform(e.target.value as Platform)}
                className="kontenly-input"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-[12px] border-2 border-[#0F0F0F] bg-[#FEE2E2] px-3 py-2 text-[13px] font-bold text-[#991B1B]"
              >
                {formError}
              </div>
            )}

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex-1 py-3 text-[14px] font-bold kontenly-btn-secondary"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-3 text-[14px] font-extrabold kontenly-btn-primary disabled:opacity-60"
              >
                {saving ? 'Menyimpan...' : 'Simpan Jadwal'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        title="Hapus Jadwal?"
        onClose={() => setDeleteTarget(null)}
      >
        <p className="text-[14px] font-medium text-[#171E19]">
          Jadwal untuk <strong className="text-[#0F0F0F]">{deleteTarget?.contentTitle}</strong>{' '}
          pada pukul {deleteTarget?.time} WIB akan dihapus dari kalender.
        </p>
        <div className="flex items-center gap-2.5 mt-4">
          <button
            type="button"
            onClick={() => setDeleteTarget(null)}
            className="flex-1 py-3 text-[14px] font-bold kontenly-btn-secondary"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            disabled={saving}
            className="flex-1 py-3 text-[14px] font-extrabold rounded-[14px] border-2 border-[#0F0F0F] bg-[#FEE2E2] text-[#991B1B] shadow-[0_3px_0_#0F0F0F] disabled:opacity-60"
          >
            {saving ? 'Menghapus...' : 'Ya, Hapus'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
