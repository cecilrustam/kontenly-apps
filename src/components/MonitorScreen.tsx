import React, { useMemo, useState } from 'react';
import { Eye, Plus, Star } from 'lucide-react';
import { Modal, PageHeader } from './LayoutShell';
import type { ContentItem, PerformanceMetric, Platform, TabKey } from '../types/kontenly';
import { formatNumberID, getTodayDateString } from '../utils/date';

interface MonitorScreenProps {
  contents: ContentItem[];
  metrics: PerformanceMetric[];
  onSaveMetric: (payload: {
    contentId: string;
    contentTitle: string;
    platform: Platform;
    views: number;
    likes: number;
    comments: number;
    shares: number;
    recordedDate: string;
  }) => Promise<void>;
  onNavigateTab: (tab: TabKey) => void;
}

const PLATFORMS: { name: Platform; pillBg: string }[] = [
  { name: 'Instagram', pillBg: 'bg-[#FFE17C]' },
  { name: 'TikTok', pillBg: 'bg-[#B7C6C2]' },
  { name: 'Facebook', pillBg: 'bg-[#E9EEEC]' },
];

export function MonitorScreen({
  contents,
  metrics,
  onSaveMetric,
  onNavigateTab,
}: MonitorScreenProps) {
  const publishedContents = useMemo(
    () => contents.filter((c) => c.status === 'Published'),
    [contents]
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedContentId, setSelectedContentId] = useState('');
  const [views, setViews] = useState('0');
  const [likes, setLikes] = useState('0');
  const [comments, setComments] = useState('0');
  const [shares, setShares] = useState('0');
  const [recordedDate, setRecordedDate] = useState(getTodayDateString());
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const platformSummaries = useMemo(() => {
    return PLATFORMS.map(({ name, pillBg }) => {
      const items = metrics.filter((m) => m.platform === name);
      return {
        name,
        pillBg,
        views: items.reduce((sum, item) => sum + item.views, 0),
        likes: items.reduce((sum, item) => sum + item.likes, 0),
        comments: items.reduce((sum, item) => sum + item.comments, 0),
        shares: items.reduce((sum, item) => sum + item.shares, 0),
      };
    });
  }, [metrics]);

  const topContent = useMemo(() => {
    if (metrics.length === 0) return null;
    return [...metrics].sort((a, b) => b.views - a.views)[0];
  }, [metrics]);

  const applyContentDefaults = (contentId: string) => {
    setSelectedContentId(contentId);
    const existing = metrics.find((m) => m.contentId === contentId);
    if (existing) {
      setViews(String(existing.views));
      setLikes(String(existing.likes));
      setComments(String(existing.comments));
      setShares(String(existing.shares));
      setRecordedDate(existing.recordedDate);
    } else {
      setViews('0');
      setLikes('0');
      setComments('0');
      setShares('0');
      setRecordedDate(getTodayDateString());
    }
  };

  const openInputModal = () => {
    const firstPublished = publishedContents[0];
    if (firstPublished) {
      applyContentDefaults(firstPublished.id);
    } else {
      setSelectedContentId('');
    }
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const targetContent = publishedContents.find((c) => c.id === selectedContentId);
    if (!targetContent) {
      setFormError('Pilih konten berstatus Published terlebih dahulu.');
      return;
    }

    const parsedViews = Number(views);
    const parsedLikes = Number(likes);
    const parsedComments = Number(comments);
    const parsedShares = Number(shares);

    if (
      [parsedViews, parsedLikes, parsedComments, parsedShares].some(
        (n) => Number.isNaN(n) || n < 0 || !Number.isFinite(n)
      )
    ) {
      setFormError('Nilai views, likes, komentar, dan share harus angka 0 atau lebih.');
      return;
    }
    if (!recordedDate) {
      setFormError('Tanggal pencatatan performa wajib diisi.');
      return;
    }

    setSaving(true);
    try {
      await onSaveMetric({
        contentId: targetContent.id,
        contentTitle: targetContent.title,
        platform: targetContent.platform,
        views: Math.round(parsedViews),
        likes: Math.round(parsedLikes),
        comments: Math.round(parsedComments),
        shares: Math.round(parsedShares),
        recordedDate,
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="px-5 pb-6">
      <PageHeader
        subtitle="Pemantauan"
        title="Social Media Monitoring"
        iconBg="sage"
        icon={<Eye className="w-5 h-5 text-[#0F0F0F]" strokeWidth={2.2} />}
      />

      <div className="space-y-3.5">
        {platformSummaries.map((plat) => (
          <section key={plat.name} className="bg-white kontenly-card p-4">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-block border-2 border-[#0F0F0F] rounded-full px-3.5 py-0.5 text-[12px] font-extrabold text-[#0F0F0F] ${plat.pillBg}`}
              >
                {plat.name}
              </span>
              <p className="text-[22px] font-extrabold text-[#0F0F0F] tabular-nums">
                {formatNumberID(plat.views)}{' '}
                <span className="text-[13px] font-extrabold">views</span>
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 mt-3 text-[13px] font-medium text-[#171E19] tabular-nums">
              <span>{formatNumberID(plat.likes)} likes</span>
              <span>{formatNumberID(plat.comments)} komentar</span>
              <span>{formatNumberID(plat.shares)} share</span>
            </div>
          </section>
        ))}
      </div>

      <section className="mt-4 bg-[#FFF0BD] kontenly-card p-4">
        <div className="flex items-center gap-1.5 text-[13px] font-extrabold text-[#0F0F0F]">
          <Star className="w-3.5 h-3.5 fill-[#0F0F0F] text-[#0F0F0F]" />
          <span>Paling banyak dilihat</span>
        </div>

        {topContent ? (
          <>
            <p className="text-[17px] font-extrabold text-[#0F0F0F] mt-1.5 leading-snug">
              {topContent.contentTitle}
            </p>
            <p className="text-[13px] font-medium text-[#171E19] mt-0.5 tabular-nums">
              {topContent.platform} • {formatNumberID(topContent.views)} views
            </p>
          </>
        ) : (
          <p className="text-[13px] font-medium text-[#171E19] mt-1.5">
            Belum ada data performa yang dicatat. Input hasil insight konten Published di bawah.
          </p>
        )}
      </section>

      <p className="mt-3 text-[12px] font-medium text-[#171E19]/75 text-center">
        Data performa diinput manual berdasarkan catatan insight tiap platform.
      </p>

      <div className="mt-4">
        <button
          type="button"
          onClick={openInputModal}
          className="w-full py-3.5 px-4 text-[15px] font-extrabold kontenly-btn-primary flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" strokeWidth={2.5} />
          Input data performa
        </button>
      </div>

      <Modal
        open={modalOpen}
        title="Input Data Performa"
        onClose={() => setModalOpen(false)}
      >
        {publishedContents.length === 0 ? (
          <div className="space-y-4">
            <p className="text-[14px] font-medium text-[#171E19]">
              Belum ada konten berstatus <strong>Published</strong>. Ubah status konten ke
              Published terlebih dahulu di menu Konten agar dapat dicatat performanya.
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
                htmlFor="metric-content"
                className="block text-[13px] font-bold text-[#0F0F0F] mb-1.5"
              >
                Pilih Konten Published
              </label>
              <select
                id="metric-content"
                value={selectedContentId}
                onChange={(e) => applyContentDefaults(e.target.value)}
                className="kontenly-input"
              >
                {publishedContents.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.platform})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="metric-views"
                  className="block text-[13px] font-bold text-[#0F0F0F] mb-1.5"
                >
                  Views
                </label>
                <input
                  id="metric-views"
                  type="number"
                  min={0}
                  value={views}
                  onChange={(e) => setViews(e.target.value)}
                  className="kontenly-input tabular-nums"
                />
              </div>
              <div>
                <label
                  htmlFor="metric-likes"
                  className="block text-[13px] font-bold text-[#0F0F0F] mb-1.5"
                >
                  Likes
                </label>
                <input
                  id="metric-likes"
                  type="number"
                  min={0}
                  value={likes}
                  onChange={(e) => setLikes(e.target.value)}
                  className="kontenly-input tabular-nums"
                />
              </div>
              <div>
                <label
                  htmlFor="metric-comments"
                  className="block text-[13px] font-bold text-[#0F0F0F] mb-1.5"
                >
                  Komentar
                </label>
                <input
                  id="metric-comments"
                  type="number"
                  min={0}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  className="kontenly-input tabular-nums"
                />
              </div>
              <div>
                <label
                  htmlFor="metric-shares"
                  className="block text-[13px] font-bold text-[#0F0F0F] mb-1.5"
                >
                  Share
                </label>
                <input
                  id="metric-shares"
                  type="number"
                  min={0}
                  value={shares}
                  onChange={(e) => setShares(e.target.value)}
                  className="kontenly-input tabular-nums"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="metric-date"
                className="block text-[13px] font-bold text-[#0F0F0F] mb-1.5"
              >
                Tanggal Pencatatan
              </label>
              <input
                id="metric-date"
                type="date"
                value={recordedDate}
                onChange={(e) => setRecordedDate(e.target.value)}
                className="kontenly-input"
              />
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
                {saving ? 'Menyimpan...' : 'Simpan Data'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
