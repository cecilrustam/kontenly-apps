import React, { useMemo, useState } from 'react';
import { FileText, Plus } from 'lucide-react';
import { Modal, PageHeader } from './LayoutShell';
import type { ContentItem, ContentStatus, Platform } from '../types/kontenly';

interface ContentScreenProps {
  contents: ContentItem[];
  onCreateContent: (payload: {
    title: string;
    concept: string;
    caption: string;
    platform: Platform;
  }) => Promise<void>;
  onUpdateContent: (
    contentId: string,
    payload: Partial<Pick<ContentItem, 'title' | 'concept' | 'caption' | 'platform' | 'status'>>
  ) => Promise<void>;
  onDeleteContent: (contentId: string) => Promise<void>;
}

type FilterOption = 'Semua' | ContentStatus;

const FILTER_OPTIONS: FilterOption[] = ['Semua', 'To Do', 'In Progress', 'Published'];
const PLATFORMS: Platform[] = ['Instagram', 'TikTok', 'Facebook'];

export function ContentScreen({
  contents,
  onCreateContent,
  onUpdateContent,
  onDeleteContent,
}: ContentScreenProps) {
  const [filter, setFilter] = useState<FilterOption>('Semua');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ContentItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ContentItem | null>(null);

  const [title, setTitle] = useState('');
  const [concept, setConcept] = useState('');
  const [caption, setCaption] = useState('');
  const [platform, setPlatform] = useState<Platform>('Instagram');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const filteredContents = useMemo(() => {
    if (filter === 'Semua') return contents;
    return contents.filter((item) => item.status === filter);
  }, [contents, filter]);

  const openCreateModal = () => {
    setEditingItem(null);
    setTitle('');
    setConcept('');
    setCaption('');
    setPlatform('Instagram');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: ContentItem) => {
    setEditingItem(item);
    setTitle(item.title);
    setConcept(item.concept);
    setCaption(item.caption);
    setPlatform(item.platform);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (title.trim().length < 2) {
      setFormError('Judul konten wajib diisi (minimal 2 karakter).');
      return;
    }
    if (concept.trim().length < 3) {
      setFormError('Ide atau konsep wajib diisi.');
      return;
    }
    if (caption.trim().length < 3) {
      setFormError('Caption wajib diisi.');
      return;
    }

    setSaving(true);
    try {
      if (editingItem) {
        await onUpdateContent(editingItem.id, {
          title: title.trim(),
          concept: concept.trim(),
          caption: caption.trim(),
          platform,
        });
      } else {
        await onCreateContent({
          title: title.trim(),
          concept: concept.trim(),
          caption: caption.trim(),
          platform,
        });
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleAdvanceStatus = async (item: ContentItem) => {
    const nextStatus: ContentStatus | null =
      item.status === 'To Do'
        ? 'In Progress'
        : item.status === 'In Progress'
          ? 'Published'
          : null;
    if (!nextStatus) return;
    await onUpdateContent(item.id, { status: nextStatus });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await onDeleteContent(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="px-5 pb-6">
      <PageHeader
        subtitle="Perencanaan"
        title="Content Management"
        iconBg="yellow"
        icon={<FileText className="w-5 h-5 text-[#0F0F0F]" strokeWidth={2.2} />}
      />

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {FILTER_OPTIONS.map((opt) => {
          const active = filter === opt;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => setFilter(opt)}
              aria-pressed={active}
              className={`px-3.5 py-2 rounded-[12px] border-2 border-[#0F0F0F] text-[12px] font-extrabold whitespace-nowrap shrink-0 transition-colors ${
                active ? 'bg-[#FFE17C] text-[#0F0F0F]' : 'bg-white text-[#0F0F0F] hover:bg-[#FFF0BD]/50'
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>

      <div className="mt-4 space-y-3.5">
        {filteredContents.length === 0 ? (
          <div className="bg-white kontenly-card p-5 text-center">
            <p className="text-[15px] font-extrabold text-[#0F0F0F]">
              {filter === 'Semua'
                ? 'Belum ada ide konten'
                : `Belum ada konten berstatus ${filter}`}
            </p>
            <p className="text-[13px] font-medium text-[#171E19] mt-1">
              Catat judul, konsep, dan caption agar rencana unggahanmu rapi.
            </p>
          </div>
        ) : (
          filteredContents.map((item) => {
            const chipClass =
              item.status === 'To Do'
                ? 'bg-white text-[#0F0F0F]'
                : item.status === 'In Progress'
                  ? 'bg-[#FFE17C] text-[#0F0F0F]'
                  : 'bg-[#171E19] text-[#FFE17C]';

            const nextLabel =
              item.status === 'To Do'
                ? 'Ubah ke In Progress'
                : item.status === 'In Progress'
                  ? 'Ubah ke Published'
                  : null;

            return (
              <article key={item.id} className="bg-white kontenly-card p-4">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-block border-2 border-[#0F0F0F] rounded-full px-3 py-0.5 text-[11px] font-extrabold ${chipClass}`}
                  >
                    {item.status}
                  </span>
                  <span className="text-[12px] font-semibold text-[#171E19]/80">
                    {item.platform}
                  </span>
                </div>

                <h2 className="text-[16px] font-extrabold text-[#0F0F0F] leading-snug mt-2.5">
                  {item.title}
                </h2>
                <p className="text-[13px] font-medium text-[#171E19] mt-1 leading-relaxed">
                  {item.caption}
                </p>
                {item.concept && (
                  <p className="text-[12px] font-medium text-[#171E19]/75 mt-1">
                    Ide: {item.concept}
                  </p>
                )}

                <div className="flex items-center justify-between gap-3 mt-3.5">
                  <div>
                    {nextLabel && (
                      <button
                        type="button"
                        onClick={() => handleAdvanceStatus(item)}
                        className="border-2 border-[#0F0F0F] rounded-[10px] px-3 py-1.5 text-[12px] font-extrabold text-[#0F0F0F] bg-white hover:bg-[#FFF0BD] transition-colors whitespace-nowrap"
                      >
                        {nextLabel}
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="text-[13px] font-bold underline underline-offset-2 text-[#0F0F0F]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="text-[13px] font-bold underline underline-offset-2 text-[#B91C1C]"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      <div className="mt-5">
        <button
          type="button"
          onClick={openCreateModal}
          className="w-full py-3.5 px-4 text-[15px] font-extrabold kontenly-btn-primary flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" strokeWidth={2.5} />
          Tambah ide konten
        </button>
      </div>

      <Modal
        open={modalOpen}
        title={editingItem ? 'Edit Konten' : 'Tambah Ide Konten'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label
              htmlFor="content-title"
              className="block text-[13px] font-bold text-[#0F0F0F] mb-1.5"
            >
              Judul Konten
            </label>
            <input
              id="content-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Video Q&A Pengikut"
              className="kontenly-input"
            />
          </div>

          <div>
            <label
              htmlFor="content-concept"
              className="block text-[13px] font-bold text-[#0F0F0F] mb-1.5"
            >
              Ide atau Konsep
            </label>
            <input
              id="content-concept"
              type="text"
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              placeholder="Ringkasan konsep atau angle konten"
              className="kontenly-input"
            />
          </div>

          <div>
            <label
              htmlFor="content-caption"
              className="block text-[13px] font-bold text-[#0F0F0F] mb-1.5"
            >
              Caption
            </label>
            <textarea
              id="content-caption"
              rows={3}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Tulis caption untuk media sosial..."
              className="kontenly-input resize-none"
            />
          </div>

          <div>
            <label
              htmlFor="content-platform"
              className="block text-[13px] font-bold text-[#0F0F0F] mb-1.5"
            >
              Platform
            </label>
            <select
              id="content-platform"
              value={platform}
              onChange={(e) => setPlatform(e.target.value as Platform)}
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
              {saving ? 'Menyimpan...' : editingItem ? 'Simpan Perubahan' : 'Simpan Ide'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        title="Hapus Konten?"
        onClose={() => setDeleteTarget(null)}
      >
        <p className="text-[14px] font-medium text-[#171E19]">
          Konten <strong className="text-[#0F0F0F]">{deleteTarget?.title}</strong> beserta jadwal
          dan data performanya akan dihapus permanen.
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
