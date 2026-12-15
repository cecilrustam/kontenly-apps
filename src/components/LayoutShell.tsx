import React from 'react';
import { X } from 'lucide-react';
import type { TabKey, ToastMessage } from '../types/kontenly';

export function TopBar() {
  return (
    <header className="bg-[#0F0F0F] px-5 py-3.5 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-2" aria-hidden="true">
        <span className="w-3 h-3 rounded-full bg-[#EF5350]" />
        <span className="w-3 h-3 rounded-full bg-[#FBC02D]" />
        <span className="w-3 h-3 rounded-full bg-[#22C55E]" />
      </div>
      <span className="text-[#FFE17C] font-extrabold text-[19px] tracking-tight whitespace-nowrap">
        Kontenly
      </span>
    </header>
  );
}

interface PageHeaderProps {
  subtitle: string;
  title: string;
  icon: React.ReactNode;
  iconBg?: 'yellow' | 'sage';
}

export function PageHeader({ subtitle, title, icon, iconBg = 'yellow' }: PageHeaderProps) {
  const bgClass = iconBg === 'yellow' ? 'bg-[#FFE17C]' : 'bg-[#B7C6C2]';
  return (
    <div className="flex items-start justify-between gap-3 pt-5 pb-4">
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-[#171E19] leading-snug">{subtitle}</p>
        <h1 className="text-[24px] font-extrabold text-[#0F0F0F] tracking-tight leading-tight mt-0.5">
          {title}
        </h1>
      </div>
      <div
        className={`w-12 h-12 rounded-[14px] border-2 border-[#0F0F0F] flex items-center justify-center shrink-0 ${bgClass}`}
        aria-hidden="true"
      >
        {icon}
      </div>
    </div>
  );
}

interface BottomNavProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
}

const NAV_ITEMS: { key: TabKey; label: string }[] = [
  { key: 'home', label: 'Home' },
  { key: 'kalender', label: 'Kalender' },
  { key: 'konten', label: 'Konten' },
  { key: 'monitor', label: 'Monitor' },
  { key: 'laporan', label: 'Laporan' },
];

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Navigasi utama"
      className="sticky bottom-0 z-30 bg-white pt-1 pb-3 shrink-0"
    >
      <div className="mx-4 border-t-2 border-[#0F0F0F]" />
      <div className="px-3 pt-2.5 grid grid-cols-5 items-center gap-1">
        {NAV_ITEMS.map((item) => {
          const isActive = item.key === activeTab;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectTab(item.key)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[42px] px-1 py-2 rounded-[14px] text-[13px] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F0F0F] ${
                isActive
                  ? 'bg-[#FFE17C] border-2 border-[#0F0F0F] font-extrabold text-[#0F0F0F]'
                  : 'bg-transparent border-2 border-transparent font-bold text-[#0F0F0F] hover:bg-[#FFF0BD]/60'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

export function Modal({ open, title, onClose, children }: ModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F0F0F]/55 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[430px] bg-white border-2 border-[#0F0F0F] rounded-t-[20px] sm:rounded-[18px] p-5 max-h-[88dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b-2 border-[#0F0F0F]/15">
          <h2 id="modal-title" className="text-[18px] font-extrabold text-[#0F0F0F]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="w-9 h-9 rounded-[10px] border-2 border-[#0F0F0F] bg-[#E9EEEC] flex items-center justify-center hover:bg-[#FFE17C] transition-colors"
          >
            <X className="w-4 h-4 text-[#0F0F0F]" />
          </button>
        </div>
        <div className="pt-4">{children}</div>
      </div>
    </div>
  );
}

interface ToastBannerProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function ToastBanner({ toast, onDismiss }: ToastBannerProps) {
  if (!toast) return null;

  const isSuccess = toast.type === 'success';
  return (
    <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-32px)] max-w-[398px]">
      <div
        role="status"
        className={`flex items-center justify-between gap-3 px-4 py-3 rounded-[14px] border-2 border-[#0F0F0F] shadow-[0_3px_0_#0F0F0F] text-[13px] font-bold ${
          isSuccess ? 'bg-[#FFE17C] text-[#0F0F0F]' : 'bg-[#FEE2E2] text-[#991B1B]'
        }`}
      >
        <span>{toast.message}</span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup notifikasi"
          className="shrink-0 p-1 rounded hover:bg-black/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
