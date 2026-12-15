import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { CalendarScreen } from './components/CalendarScreen';
import { ContentScreen } from './components/ContentScreen';
import { HomeScreen } from './components/HomeScreen';
import { BottomNav, ToastBanner, TopBar } from './components/LayoutShell';
import { MonitorScreen } from './components/MonitorScreen';
import { ReportScreen } from './components/ReportScreen';
import { authRepository, dataRepository, type UserWorkspaceData } from './services/repository';
import type { ContentItem, Platform, TabKey, ToastMessage, UserAccount } from './types/kontenly';
import { getTodayDateString } from './utils/date';

const EMPTY_DATA: UserWorkspaceData = {
  contents: [],
  schedules: [],
  metrics: [],
};

export default function App() {
  const [user, setUser] = useState<UserAccount | null>(() => authRepository.getCurrentSession());
  const [workspace, setWorkspace] = useState<UserWorkspaceData>(EMPTY_DATA);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateString);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: String(Date.now()), type, message });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!user) {
      setWorkspace(EMPTY_DATA);
      return;
    }

    setLoadingWorkspace(true);
    dataRepository
      .loadWorkspace(user.uid)
      .then((data) => {
        if (active) {
          setWorkspace(data);
        }
      })
      .catch(() => {
        if (active) {
          showToast('error', 'Gagal memuat data ruang kerja.');
        }
      })
      .finally(() => {
        if (active) {
          setLoadingWorkspace(false);
        }
      });

    return () => {
      active = false;
    };
  }, [user, showToast]);

  const handleAuthenticated = (loggedInUser: UserAccount) => {
    setUser(loggedInUser);
    setActiveTab('home');
    setSelectedDate(getTodayDateString());
    showToast('success', `Selamat datang, ${loggedInUser.name}!`);
  };

  const handleLogout = async () => {
    await authRepository.logout();
    setUser(null);
    setWorkspace(EMPTY_DATA);
    setActiveTab('home');
    showToast('success', 'Anda telah keluar dari akun.');
  };

  const handleSeedSampleData = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      const seeded = await dataRepository.seedSampleData(user.uid);
      setWorkspace(seeded);
      setSelectedDate(getTodayDateString());
      showToast('success', 'Data contoh berhasil dimuat ke seluruh menu.');
    } catch {
      showToast('error', 'Gagal memuat data contoh.');
    } finally {
      setSeeding(false);
    }
  };

  const handleCreateContent = async (payload: {
    title: string;
    concept: string;
    caption: string;
    platform: Platform;
  }) => {
    if (!user) return;
    const next = await dataRepository.createContent(user.uid, payload);
    setWorkspace(next);
    showToast('success', 'Ide konten baru berhasil ditambahkan.');
  };

  const handleUpdateContent = async (
    contentId: string,
    payload: Partial<Pick<ContentItem, 'title' | 'concept' | 'caption' | 'platform' | 'status'>>
  ) => {
    if (!user) return;
    const next = await dataRepository.updateContent(user.uid, contentId, payload);
    setWorkspace(next);
    showToast(
      'success',
      payload.status ? `Status konten diubah ke ${payload.status}.` : 'Konten berhasil diperbarui.'
    );
  };

  const handleDeleteContent = async (contentId: string) => {
    if (!user) return;
    const next = await dataRepository.deleteContent(user.uid, contentId);
    setWorkspace(next);
    showToast('success', 'Konten berhasil dihapus.');
  };

  const handleCreateSchedule = async (payload: {
    contentId: string;
    contentTitle: string;
    date: string;
    time: string;
    platform: Platform;
  }) => {
    if (!user) return;
    const next = await dataRepository.createSchedule(user.uid, payload);
    setWorkspace(next);
    showToast('success', 'Jadwal konten berhasil disimpan.');
  };

  const handleUpdateSchedule = async (
    scheduleId: string,
    payload: {
      contentId: string;
      contentTitle: string;
      date: string;
      time: string;
      platform: Platform;
    }
  ) => {
    if (!user) return;
    const next = await dataRepository.updateSchedule(user.uid, scheduleId, payload);
    setWorkspace(next);
    showToast('success', 'Jadwal konten berhasil diperbarui.');
  };

  const handleDeleteSchedule = async (scheduleId: string) => {
    if (!user) return;
    const next = await dataRepository.deleteSchedule(user.uid, scheduleId);
    setWorkspace(next);
    showToast('success', 'Jadwal berhasil dihapus.');
  };

  const handleSaveMetric = async (payload: {
    contentId: string;
    contentTitle: string;
    platform: Platform;
    views: number;
    likes: number;
    comments: number;
    shares: number;
    recordedDate: string;
  }) => {
    if (!user) return;
    const next = await dataRepository.upsertPerformanceMetric(user.uid, payload);
    setWorkspace(next);
    showToast('success', 'Data performa berhasil disimpan.');
  };

  const handleOpenScheduleInCalendar = (date: string) => {
    setSelectedDate(date);
    setActiveTab('kalender');
  };

  return (
    <div className="min-h-dvh bg-[#E9EEEC] flex justify-center">
      <div className="w-full max-w-[430px] min-h-dvh bg-white flex flex-col">
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

        {!user ? (
          <AuthScreen onAuthenticated={handleAuthenticated} />
        ) : (
          <>
            <TopBar />

            <main className="flex-1">
              {loadingWorkspace ? (
                <div className="py-24 flex flex-col items-center justify-center gap-3 text-[#171E19]">
                  <Loader2 className="w-7 h-7 animate-spin text-[#0F0F0F]" />
                  <p className="text-[14px] font-bold">Memuat ruang kerja...</p>
                </div>
              ) : (
                <>
                  {activeTab === 'home' && (
                    <HomeScreen
                      user={user}
                      contents={workspace.contents}
                      schedules={workspace.schedules}
                      seeding={seeding}
                      onSeedSampleData={handleSeedSampleData}
                      onOpenScheduleInCalendar={handleOpenScheduleInCalendar}
                      onNavigateTab={setActiveTab}
                      onLogout={handleLogout}
                    />
                  )}
                  {activeTab === 'kalender' && (
                    <CalendarScreen
                      contents={workspace.contents}
                      schedules={workspace.schedules}
                      selectedDate={selectedDate}
                      onSelectDate={setSelectedDate}
                      onCreateSchedule={handleCreateSchedule}
                      onUpdateSchedule={handleUpdateSchedule}
                      onDeleteSchedule={handleDeleteSchedule}
                      onNavigateTab={setActiveTab}
                    />
                  )}
                  {activeTab === 'konten' && (
                    <ContentScreen
                      contents={workspace.contents}
                      onCreateContent={handleCreateContent}
                      onUpdateContent={handleUpdateContent}
                      onDeleteContent={handleDeleteContent}
                    />
                  )}
                  {activeTab === 'monitor' && (
                    <MonitorScreen
                      contents={workspace.contents}
                      metrics={workspace.metrics}
                      onSaveMetric={handleSaveMetric}
                      onNavigateTab={setActiveTab}
                    />
                  )}
                  {activeTab === 'laporan' && <ReportScreen metrics={workspace.metrics} />}
                </>
              )}
            </main>

            <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />
          </>
        )}
      </div>
    </div>
  );
}
