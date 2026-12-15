import type {
  ContentItem,
  ContentStatus,
  PerformanceMetric,
  Platform,
  ScheduleItem,
  UserAccount,
} from '../types/kontenly';
import { getCurrentMonthDate, getWeekDates, toDateString } from '../utils/date';

interface StoredUserRecord extends UserAccount {
  passwordHash: string;
}

export interface UserWorkspaceData {
  contents: ContentItem[];
  schedules: ScheduleItem[];
  metrics: PerformanceMetric[];
}

const USERS_KEY = 'kontenly_users_v1';
const SESSION_KEY = 'kontenly_session_v1';
const DATA_KEY_PREFIX = 'kontenly_workspace_v1_';

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const buffer = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return `fb_${Math.abs(hash).toString(16)}`;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

function getUsers(): StoredUserRecord[] {
  return readJson<StoredUserRecord[]>(USERS_KEY, []);
}

function saveUsers(users: StoredUserRecord[]): void {
  writeJson(USERS_KEY, users);
}

function getWorkspaceKey(uid: string): string {
  return `${DATA_KEY_PREFIX}${uid}`;
}

export const authRepository = {
  getCurrentSession(): UserAccount | null {
    const sessionUid = readJson<string | null>(SESSION_KEY, null);
    if (!sessionUid) return null;
    const user = getUsers().find((u) => u.uid === sessionUid);
    if (!user) return null;
    return {
      uid: user.uid,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    };
  },

  async register(params: {
    name: string;
    email: string;
    password: string;
  }): Promise<UserAccount> {
    const normalizedEmail = params.email.trim().toLowerCase();
    const trimmedName = params.name.trim();
    const users = getUsers();

    if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw new Error('Email sudah terdaftar. Silakan masuk menggunakan akun Anda.');
    }

    const uid = createId('usr');
    const passwordHash = await hashPassword(params.password, normalizedEmail);
    const createdAt = new Date().toISOString();

    const record: StoredUserRecord = {
      uid,
      name: trimmedName,
      email: normalizedEmail,
      createdAt,
      passwordHash,
    };

    saveUsers([...users, record]);
    writeJson(SESSION_KEY, uid);

    return {
      uid: record.uid,
      name: record.name,
      email: record.email,
      createdAt: record.createdAt,
    };
  },

  async login(params: { email: string; password: string }): Promise<UserAccount> {
    const normalizedEmail = params.email.trim().toLowerCase();
    const user = getUsers().find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!user) {
      throw new Error('Email atau kata sandi tidak sesuai.');
    }
    const passwordHash = await hashPassword(params.password, normalizedEmail);
    if (user.passwordHash !== passwordHash) {
      throw new Error('Email atau kata sandi tidak sesuai.');
    }
    writeJson(SESSION_KEY, user.uid);
    return {
      uid: user.uid,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    };
  },

  async logout(): Promise<void> {
    localStorage.removeItem(SESSION_KEY);
  },
};

export const dataRepository = {
  async loadWorkspace(uid: string): Promise<UserWorkspaceData> {
    const data = readJson<UserWorkspaceData>(getWorkspaceKey(uid), {
      contents: [],
      schedules: [],
      metrics: [],
    });
    return {
      contents: Array.isArray(data.contents) ? data.contents : [],
      schedules: Array.isArray(data.schedules) ? data.schedules : [],
      metrics: Array.isArray(data.metrics) ? data.metrics : [],
    };
  },

  async saveWorkspace(uid: string, data: UserWorkspaceData): Promise<void> {
    writeJson(getWorkspaceKey(uid), data);
  },

  async createContent(
    uid: string,
    payload: {
      title: string;
      concept: string;
      caption: string;
      platform: Platform;
      status?: ContentStatus;
    }
  ): Promise<UserWorkspaceData> {
    const current = await this.loadWorkspace(uid);
    const now = new Date().toISOString();
    const item: ContentItem = {
      id: createId('cnt'),
      userId: uid,
      title: payload.title.trim(),
      concept: payload.concept.trim(),
      caption: payload.caption.trim(),
      platform: payload.platform,
      status: payload.status ?? 'To Do',
      createdAt: now,
      updatedAt: now,
    };
    const next: UserWorkspaceData = {
      ...current,
      contents: [item, ...current.contents],
    };
    await this.saveWorkspace(uid, next);
    return next;
  },

  async updateContent(
    uid: string,
    contentId: string,
    payload: Partial<Pick<ContentItem, 'title' | 'concept' | 'caption' | 'platform' | 'status'>>
  ): Promise<UserWorkspaceData> {
    const current = await this.loadWorkspace(uid);
    const now = new Date().toISOString();

    let updatedTitle: string | undefined;
    const contents = current.contents.map((item) => {
      if (item.id !== contentId) return item;
      const nextTitle = payload.title !== undefined ? payload.title.trim() : item.title;
      updatedTitle = nextTitle;
      return {
        ...item,
        ...payload,
        title: nextTitle,
        concept: payload.concept !== undefined ? payload.concept.trim() : item.concept,
        caption: payload.caption !== undefined ? payload.caption.trim() : item.caption,
        updatedAt: now,
      };
    });

    const schedules =
      updatedTitle !== undefined
        ? current.schedules.map((s) =>
            s.contentId === contentId
              ? {
                  ...s,
                  contentTitle: updatedTitle!,
                  platform: payload.platform ?? s.platform,
                  updatedAt: now,
                }
              : s
          )
        : current.schedules;

    const metrics =
      updatedTitle !== undefined
        ? current.metrics.map((m) =>
            m.contentId === contentId
              ? {
                  ...m,
                  contentTitle: updatedTitle!,
                  platform: payload.platform ?? m.platform,
                  updatedAt: now,
                }
              : m
          )
        : current.metrics;

    const next = { contents, schedules, metrics };
    await this.saveWorkspace(uid, next);
    return next;
  },

  async deleteContent(uid: string, contentId: string): Promise<UserWorkspaceData> {
    const current = await this.loadWorkspace(uid);
    const next: UserWorkspaceData = {
      contents: current.contents.filter((c) => c.id !== contentId),
      schedules: current.schedules.filter((s) => s.contentId !== contentId),
      metrics: current.metrics.filter((m) => m.contentId !== contentId),
    };
    await this.saveWorkspace(uid, next);
    return next;
  },

  async createSchedule(
    uid: string,
    payload: {
      contentId: string;
      contentTitle: string;
      date: string;
      time: string;
      platform: Platform;
    }
  ): Promise<UserWorkspaceData> {
    const current = await this.loadWorkspace(uid);
    const now = new Date().toISOString();
    const schedule: ScheduleItem = {
      id: createId('sch'),
      userId: uid,
      contentId: payload.contentId,
      contentTitle: payload.contentTitle,
      date: payload.date,
      time: payload.time,
      platform: payload.platform,
      createdAt: now,
      updatedAt: now,
    };
    const next: UserWorkspaceData = {
      ...current,
      schedules: [...current.schedules, schedule],
    };
    await this.saveWorkspace(uid, next);
    return next;
  },

  async updateSchedule(
    uid: string,
    scheduleId: string,
    payload: {
      contentId: string;
      contentTitle: string;
      date: string;
      time: string;
      platform: Platform;
    }
  ): Promise<UserWorkspaceData> {
    const current = await this.loadWorkspace(uid);
    const now = new Date().toISOString();
    const schedules = current.schedules.map((s) =>
      s.id === scheduleId
        ? {
            ...s,
            ...payload,
            updatedAt: now,
          }
        : s
    );
    const next = { ...current, schedules };
    await this.saveWorkspace(uid, next);
    return next;
  },

  async deleteSchedule(uid: string, scheduleId: string): Promise<UserWorkspaceData> {
    const current = await this.loadWorkspace(uid);
    const next = {
      ...current,
      schedules: current.schedules.filter((s) => s.id !== scheduleId),
    };
    await this.saveWorkspace(uid, next);
    return next;
  },

  async upsertPerformanceMetric(
    uid: string,
    payload: {
      contentId: string;
      contentTitle: string;
      platform: Platform;
      views: number;
      likes: number;
      comments: number;
      shares: number;
      recordedDate: string;
    }
  ): Promise<UserWorkspaceData> {
    const current = await this.loadWorkspace(uid);
    const now = new Date().toISOString();
    const existingIndex = current.metrics.findIndex((m) => m.contentId === payload.contentId);

    let metrics: PerformanceMetric[];
    if (existingIndex >= 0) {
      metrics = current.metrics.map((m, idx) =>
        idx === existingIndex
          ? {
              ...m,
              ...payload,
              updatedAt: now,
            }
          : m
      );
    } else {
      const created: PerformanceMetric = {
        id: createId('prf'),
        userId: uid,
        ...payload,
        createdAt: now,
        updatedAt: now,
      };
      metrics = [created, ...current.metrics];
    }

    const next = { ...current, metrics };
    await this.saveWorkspace(uid, next);
    return next;
  },

  async seedSampleData(uid: string): Promise<UserWorkspaceData> {
    const now = new Date().toISOString();
    const weekDates = getWeekDates(new Date());
    const monDate = toDateString(weekDates[0]);
    const wedDate = toDateString(weekDates[2]);
    const friDate = toDateString(weekDates[4]);
    const satDate = toDateString(weekDates[5]);

    const c1 = createId('cnt');
    const c2 = createId('cnt');
    const c3 = createId('cnt');
    const c4 = createId('cnt');
    const c5 = createId('cnt');
    const c6 = createId('cnt');
    const c7 = createId('cnt');
    const c8 = createId('cnt');
    const c9 = createId('cnt');
    const c10 = createId('cnt');
    const c11 = createId('cnt');
    const c12 = createId('cnt');

    const contents: ContentItem[] = [
      {
        id: c1,
        userId: uid,
        title: 'Video Q&A Pengikut',
        concept: 'Menjawab pertanyaan pengikut tentang alur produksi konten harian',
        caption: 'Punya pertanyaan? Tulis di kolom komentar!',
        platform: 'TikTok',
        status: 'To Do',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: c2,
        userId: uid,
        title: 'Carousel Tips Produktivitas',
        concept: '5 langkah menyusun jadwal konten mingguan tanpa terlewat',
        caption: 'Geser untuk lihat tips kerja lebih fokus.',
        platform: 'Instagram',
        status: 'In Progress',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: c3,
        userId: uid,
        title: 'Rekap Acara Komunitas',
        concept: 'Dokumentasi ringkas kegiatan diskusi kreator akhir pekan',
        caption: 'Terima kasih sudah hadir dan berbagi!',
        platform: 'Instagram',
        status: 'Published',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: c4,
        userId: uid,
        title: 'Foto Produk Minggu Ini',
        concept: 'Sesi pemotretan katalog mingguan dengan pencahayaan studio',
        caption: 'Detail pilihan favorit minggu ini sudah siap meluncur.',
        platform: 'Instagram',
        status: 'In Progress',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: c5,
        userId: uid,
        title: 'Behind the Scene Tim',
        concept: 'Momen singkat persiapan rekaman dan penataan set tim',
        caption: 'Intip keseruan tim di balik layar produksi konten minggu ini.',
        platform: 'TikTok',
        status: 'To Do',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: c6,
        userId: uid,
        title: 'Infografis Tren Konten',
        concept: 'Ringkasan format visual yang paling sering disimpan audiens',
        caption: 'Simpan postingan ini untuk referensi ide konten minggu depan.',
        platform: 'Instagram',
        status: 'In Progress',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: c7,
        userId: uid,
        title: 'Teaser Kampanye Akhir Tahun',
        concept: 'Pengumuman singkat program penutup tahun untuk pelanggan',
        caption: 'Siap-siap sambut kejutan spesial di penghujung bulan!',
        platform: 'Facebook',
        status: 'In Progress',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: c8,
        userId: uid,
        title: 'Tips Konten Konsisten',
        concept: 'Cara membangun bank ide konten untuk kebutuhan satu bulan',
        caption: 'Konsisten lebih mudah saat seluruh rencana rapi dalam satu tempat.',
        platform: 'Instagram',
        status: 'Published',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: c9,
        userId: uid,
        title: 'Studi Kasus UMKM',
        concept: 'Perjalanan tim lokal menata ulang jadwal unggah harian',
        caption: 'Jadwal teratur membantu interaksi audiens tumbuh stabil.',
        platform: 'Instagram',
        status: 'Published',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: c10,
        userId: uid,
        title: 'Challenge 30 Detik',
        concept: 'Video transisi cepat dari catatan ide hingga siap tayang',
        caption: 'Dari draf singkat jadi konten tayang dalam 30 detik!',
        platform: 'TikTok',
        status: 'Published',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: c11,
        userId: uid,
        title: 'Quick Tips Editing',
        concept: 'Teknik memotong jeda video agar retensi penonton terjaga',
        caption: 'Tiga detik pembuka menentukan audiens bertahan atau lanjut scroll.',
        platform: 'TikTok',
        status: 'Published',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: c12,
        userId: uid,
        title: 'Rangkuman Insight Bulanan',
        concept: 'Evaluasi jenis konten dengan performa tertinggi bulan berjalan',
        caption: 'Terima kasih sudah terus berinteraksi sepanjang bulan ini!',
        platform: 'TikTok',
        status: 'Published',
        createdAt: now,
        updatedAt: now,
      },
    ];

    const schedules: ScheduleItem[] = [
      {
        id: createId('sch'),
        userId: uid,
        contentId: c1,
        contentTitle: 'Video Q&A Pengikut',
        date: monDate,
        time: '12:00',
        platform: 'TikTok',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: createId('sch'),
        userId: uid,
        contentId: c4,
        contentTitle: 'Foto Produk Minggu Ini',
        date: wedDate,
        time: '09:00',
        platform: 'Instagram',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: createId('sch'),
        userId: uid,
        contentId: c2,
        contentTitle: 'Carousel Tips Produktivitas',
        date: friDate,
        time: '19:00',
        platform: 'Instagram',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: createId('sch'),
        userId: uid,
        contentId: c5,
        contentTitle: 'Behind the Scene Tim',
        date: satDate,
        time: '10:00',
        platform: 'TikTok',
        createdAt: now,
        updatedAt: now,
      },
    ];

    // Totals match design references exactly:
    // Instagram: 10.240 views, 902 likes, 128 comments, 55 shares
    // TikTok:     7.070 views, 630 likes,  86 comments, 42 shares
    // Weeks: M1=3.200, M2=4.100, M3=3.600, M4=6.410 -> Total Views=17.310, Total Likes=1.532
    const metrics: PerformanceMetric[] = [
      {
        id: createId('prf'),
        userId: uid,
        contentId: c8,
        contentTitle: 'Tips Konten Konsisten',
        platform: 'Instagram',
        views: 3200,
        likes: 280,
        comments: 38,
        shares: 15,
        recordedDate: getCurrentMonthDate(3),
        createdAt: now,
        updatedAt: now,
      },
      {
        id: createId('prf'),
        userId: uid,
        contentId: c10,
        contentTitle: 'Challenge 30 Detik',
        platform: 'TikTok',
        views: 4100,
        likes: 355,
        comments: 48,
        shares: 24,
        recordedDate: getCurrentMonthDate(10),
        createdAt: now,
        updatedAt: now,
      },
      {
        id: createId('prf'),
        userId: uid,
        contentId: c9,
        contentTitle: 'Studi Kasus UMKM',
        platform: 'Instagram',
        views: 2320,
        likes: 202,
        comments: 28,
        shares: 12,
        recordedDate: getCurrentMonthDate(16),
        createdAt: now,
        updatedAt: now,
      },
      {
        id: createId('prf'),
        userId: uid,
        contentId: c11,
        contentTitle: 'Quick Tips Editing',
        platform: 'TikTok',
        views: 1280,
        likes: 125,
        comments: 18,
        shares: 8,
        recordedDate: getCurrentMonthDate(18),
        createdAt: now,
        updatedAt: now,
      },
      {
        id: createId('prf'),
        userId: uid,
        contentId: c3,
        contentTitle: 'Rekap Acara Komunitas',
        platform: 'Instagram',
        views: 4720,
        likes: 420,
        comments: 62,
        shares: 28,
        recordedDate: getCurrentMonthDate(22),
        createdAt: now,
        updatedAt: now,
      },
      {
        id: createId('prf'),
        userId: uid,
        contentId: c12,
        contentTitle: 'Rangkuman Insight Bulanan',
        platform: 'TikTok',
        views: 1690,
        likes: 150,
        comments: 20,
        shares: 10,
        recordedDate: getCurrentMonthDate(26),
        createdAt: now,
        updatedAt: now,
      },
    ];

    const seeded: UserWorkspaceData = { contents, schedules, metrics };
    await this.saveWorkspace(uid, seeded);
    return seeded;
  },
};
